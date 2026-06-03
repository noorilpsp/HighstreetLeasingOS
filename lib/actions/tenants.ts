"use server";

import { db } from "@/lib/db";
import {
  tenants,
  contacts,
  leases,
  leaseTerms,
  units,
  zones,
  opportunities,
  opportunityUnits,
  opportunityTerms,
  activities,
  tasks,
  users,
} from "@/lib/db/schema";
import {
  eq,
  and,
  or,
  ilike,
  asc,
  desc,
  inArray,
  sql,
} from "drizzle-orm";
import {
  type TenantStatus,
  getDerivedTenantStatus,
  isActiveLeaseStatus,
  isActiveOpportunityStage,
  isRenewalOpportunity,
  isUuid,
  tenantNameToSlug,
} from "@/lib/tenants/helpers";
import {
  ACTIVE_PIPELINE_STAGES,
  dbTypeToUiType,
  getOpportunitySlug,
  mapContactRoleLabel,
  parseNumeric,
  formatShortDueDate,
} from "@/lib/opportunities/helpers";
import {
  daysUntilDate,
  formatDateLabel,
  formatMonthYear,
  formatRelativeTime,
  formatMonthlyRent,
  opportunityStageLabel,
} from "@/lib/units/helpers";

export interface TenantPrimaryContact {
  name: string;
  role: string | null;
  phone: string | null;
  email: string | null;
}

export interface TenantActiveLease {
  id: string;
  unitNumber: string;
  endDate: string;
  endDateLabel: string;
  monthlyRent: number | null;
  monthlyRentLabel: string | null;
  status: "active" | "expired" | "terminated" | "pending_commencement";
  daysUntilExpiry: number | null;
}

export interface TenantActiveOpportunity {
  id: string;
  slug: string;
  title: string;
  stage: string;
  stageLabel: string;
  type: string;
  typeLabel: string;
  proposedRent: number | null;
  proposedRentLabel: string | null;
  daysInStage: number;
}

export interface TenantListItem {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  status: TenantStatus;
  primaryContact: TenantPrimaryContact | null;
  activeLeases: TenantActiveLease[];
  activeOpportunity: TenantActiveOpportunity | null;
  lastActivity: string;
  lastActivityAt: Date | null;
}

export interface TenantContactRecord {
  id: string;
  name: string;
  role: string | null;
  phone: string | null;
  email: string | null;
  isPrimary: boolean;
}

export interface TenantLeaseRecord {
  id: string;
  unitNumber: string;
  zoneName: string | null;
  areaSqm: number | null;
  startDate: string;
  startDateLabel: string;
  endDate: string;
  endDateLabel: string;
  periodLabel: string;
  monthlyRent: number | null;
  monthlyRentLabel: string | null;
  status: "active" | "expired" | "terminated" | "pending_commencement";
  daysUntilExpiry: number | null;
  termYears: number | null;
}

export interface TenantOpportunityRecord {
  id: string;
  slug: string;
  title: string;
  stage: string;
  stageLabel: string;
  type: string;
  typeLabel: string;
  unitNumber: string | null;
  assigneeName: string | null;
  proposedRent: number | null;
  proposedRentLabel: string | null;
  isActive: boolean;
}

export interface TenantActivityRecord {
  id: string;
  type: string;
  title: string;
  body: string | null;
  timestamp: string;
  createdByName: string | null;
}

export interface TenantTaskRecord {
  id: string;
  title: string;
  priority: "High" | "Medium" | "Low";
  dueDate: string | null;
  dueDateLabel: string | null;
  overdue: boolean;
}

export interface TenantDetail {
  id: string;
  slug: string;
  name: string;
  tradeName: string | null;
  category: string | null;
  subCategory: string | null;
  nationality: string | null;
  taxId: string | null;
  crNumber: string | null;
  website: string | null;
  notes: string | null;
  status: TenantStatus;
  tenantSinceLabel: string;
  contacts: TenantContactRecord[];
  leases: TenantLeaseRecord[];
  opportunities: TenantOpportunityRecord[];
  activities: TenantActivityRecord[];
  openTasks: TenantTaskRecord[];
  primaryContact: TenantContactRecord | null;
  currentLease: TenantLeaseRecord | null;
  renewalOpportunity: TenantActiveOpportunity | null;
  showRenewalAlert: boolean;
  leaseExpiryDays: number | null;
}

export interface TenantStats {
  total: number;
  active: number;
  negotiating: number;
  expired: number;
  former: number;
}

function buildTenantLookupCondition(idOrSlug: string) {
  if (isUuid(idOrSlug)) {
    return eq(tenants.id, idOrSlug);
  }

  const slug = idOrSlug.toLowerCase();
  return sql`lower(trim(both '-' from regexp_replace(${tenants.name}, '[^a-z0-9]+', '-', 'gi'))) = ${slug}`;
}

function priorityLabel(
  priority: "low" | "medium" | "high"
): TenantTaskRecord["priority"] {
  return priority.charAt(0).toUpperCase() + priority.slice(1) as
    | "High"
    | "Medium"
    | "Low";
}

function calculateDaysInStage(stageChangedAt: Date): number {
  const diffMs = Date.now() - stageChangedAt.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

function calculateTermYears(startDate: string, endDate: string): number | null {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }
  const years = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  return Math.round(years * 10) / 10;
}

async function fetchPrimaryContactsMap(tenantIds: string[]) {
  if (tenantIds.length === 0) {
    return new Map<string, TenantPrimaryContact>();
  }

  const rows = await db
    .select({
      tenantId: contacts.tenantId,
      name: contacts.name,
      role: contacts.role,
      phone: contacts.phone,
      email: contacts.email,
    })
    .from(contacts)
    .where(
      and(
        inArray(contacts.tenantId, tenantIds),
        eq(contacts.isPrimary, true)
      )
    );

  const map = new Map<string, TenantPrimaryContact>();
  for (const row of rows) {
    map.set(row.tenantId, {
      name: row.name,
      role: mapContactRoleLabel(row.role),
      phone: row.phone,
      email: row.email,
    });
  }
  return map;
}

async function fetchLeasesMap(tenantIds: string[]) {
  if (tenantIds.length === 0) {
    return new Map<string, TenantActiveLease[]>();
  }

  const rows = await db
    .select({
      tenantId: leases.tenantId,
      id: leases.id,
      unitNumber: units.unitNumber,
      endDate: leases.endDate,
      status: leases.status,
      monthlyRent: leaseTerms.monthlyRent,
    })
    .from(leases)
    .innerJoin(units, eq(leases.unitId, units.id))
    .leftJoin(leaseTerms, eq(leaseTerms.leaseId, leases.id))
    .where(inArray(leases.tenantId, tenantIds))
    .orderBy(asc(leases.endDate));

  const map = new Map<string, TenantActiveLease[]>();
  for (const row of rows) {
    const list = map.get(row.tenantId) ?? [];
    const daysUntilExpiry = daysUntilDate(row.endDate);
    list.push({
      id: row.id,
      unitNumber: row.unitNumber,
      endDate: row.endDate,
      endDateLabel: formatDateLabel(row.endDate) ?? row.endDate,
      monthlyRent: parseNumeric(row.monthlyRent),
      monthlyRentLabel: formatMonthlyRent(row.monthlyRent),
      status: row.status,
      daysUntilExpiry,
    });
    map.set(row.tenantId, list);
  }
  return map;
}

async function fetchOpportunitiesMap(tenantIds: string[]) {
  if (tenantIds.length === 0) {
    return new Map<
      string,
      Array<{
        id: string;
        title: string;
        stage: string;
        type: string;
        stageChangedAt: Date;
      }>
    >();
  }

  const rows = await db
    .select({
      tenantId: opportunities.tenantId,
      id: opportunities.id,
      title: opportunities.title,
      stage: opportunities.stage,
      type: opportunities.type,
      stageChangedAt: opportunities.stageChangedAt,
      createdAt: opportunities.createdAt,
    })
    .from(opportunities)
    .where(inArray(opportunities.tenantId, tenantIds))
    .orderBy(desc(opportunities.createdAt));

  const map = new Map<
    string,
    Array<{
      id: string;
      title: string;
      stage: string;
      type: string;
      stageChangedAt: Date;
    }>
  >();

  for (const row of rows) {
    if (!row.tenantId) continue;
    const list = map.get(row.tenantId) ?? [];
    list.push({
      id: row.id,
      title: row.title,
      stage: row.stage,
      type: row.type,
      stageChangedAt: row.stageChangedAt,
    });
    map.set(row.tenantId, list);
  }
  return map;
}

async function fetchLatestTermsMap(opportunityIds: string[]) {
  if (opportunityIds.length === 0) {
    return new Map<string, number | null>();
  }

  const rows = await db
    .select({
      opportunityId: opportunityTerms.opportunityId,
      proposedRent: opportunityTerms.proposedRent,
      version: opportunityTerms.version,
    })
    .from(opportunityTerms)
    .where(inArray(opportunityTerms.opportunityId, opportunityIds))
    .orderBy(desc(opportunityTerms.version));

  const map = new Map<string, number | null>();
  for (const row of rows) {
    if (!map.has(row.opportunityId)) {
      map.set(row.opportunityId, parseNumeric(row.proposedRent));
    }
  }
  return map;
}

async function fetchLastActivityMap(tenantIds: string[]) {
  if (tenantIds.length === 0) {
    return new Map<string, Date>();
  }

  const rows = await db
    .select({
      tenantId: activities.linkedTenantId,
      occurredAt: activities.occurredAt,
    })
    .from(activities)
    .where(inArray(activities.linkedTenantId, tenantIds))
    .orderBy(desc(activities.occurredAt));

  const map = new Map<string, Date>();
  for (const row of rows) {
    if (row.tenantId && !map.has(row.tenantId)) {
      map.set(row.tenantId, row.occurredAt);
    }
  }
  return map;
}

function pickActiveOpportunity(
  opps: Array<{
    id: string;
    title: string;
    stage: string;
    type: string;
    stageChangedAt: Date;
  }>,
  termsMap: Map<string, number | null>
): TenantActiveOpportunity | null {
  const pipeline = opps.filter((opp) => isActiveOpportunityStage(opp.stage));
  if (pipeline.length === 0) return null;

  const renewal = pipeline.find((opp) => opp.type === "renewal");
  const selected =
    renewal ??
    [...pipeline].sort(
      (a, b) =>
        ACTIVE_PIPELINE_STAGES.indexOf(
          b.stage as (typeof ACTIVE_PIPELINE_STAGES)[number]
        ) -
        ACTIVE_PIPELINE_STAGES.indexOf(
          a.stage as (typeof ACTIVE_PIPELINE_STAGES)[number]
        )
    )[0];

  if (!selected) return null;

  const proposedRent = termsMap.get(selected.id) ?? null;

  return {
    id: selected.id,
    slug: getOpportunitySlug(selected.title, selected.id),
    title: selected.title,
    stage: selected.stage,
    stageLabel: opportunityStageLabel(selected.stage),
    type: selected.type,
    typeLabel: selected.type.charAt(0).toUpperCase() + selected.type.slice(1),
    proposedRent,
    proposedRentLabel: proposedRent
      ? `EGP ${proposedRent.toLocaleString("en-US")}/mo`
      : null,
    daysInStage: calculateDaysInStage(selected.stageChangedAt),
  };
}

function mapListItem(
  row: {
    id: string;
    name: string;
    category: string | null;
  },
  primaryContact: TenantPrimaryContact | null,
  allLeases: TenantActiveLease[],
  allOpportunities: Array<{
    id: string;
    title: string;
    stage: string;
    type: string;
    stageChangedAt: Date;
  }>,
  termsMap: Map<string, number | null>,
  lastActivityAt: Date | undefined
): TenantListItem {
  const activeLeases = allLeases.filter((lease) =>
    isActiveLeaseStatus(lease.status)
  );

  const status = getDerivedTenantStatus(
    allLeases.map((lease) => ({
      status: lease.status,
      endDate: lease.endDate,
    })),
    allOpportunities.map((opp) => ({
      stage: opp.stage,
      type: opp.type,
    }))
  );

  return {
    id: row.id,
    slug: tenantNameToSlug(row.name),
    name: row.name,
    category: row.category,
    status,
    primaryContact,
    activeLeases,
    activeOpportunity: pickActiveOpportunity(allOpportunities, termsMap),
    lastActivity: lastActivityAt
      ? formatRelativeTime(lastActivityAt)
      : "No activity",
    lastActivityAt: lastActivityAt ?? null,
  };
}

export async function getTenants(filters?: {
  status?: TenantStatus;
  category?: string;
  search?: string;
}): Promise<TenantListItem[]> {
  const conditions = [];

  if (filters?.category && filters.category !== "all") {
    conditions.push(eq(tenants.category, filters.category));
  }

  if (filters?.search?.trim()) {
    conditions.push(ilike(tenants.name, `%${filters.search.trim()}%`));
  }

  const rows = await db
    .select({
      id: tenants.id,
      name: tenants.name,
      category: tenants.category,
    })
    .from(tenants)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(tenants.name));

  const tenantIds = rows.map((row) => row.id);

  const [contactsMap, leasesMap, oppsMap, activityMap] = await Promise.all([
    fetchPrimaryContactsMap(tenantIds),
    fetchLeasesMap(tenantIds),
    fetchOpportunitiesMap(tenantIds),
    fetchLastActivityMap(tenantIds),
  ]);

  const allOppIds = Array.from(oppsMap.values())
    .flat()
    .map((opp) => opp.id);
  const termsMap = await fetchLatestTermsMap(allOppIds);

  const items = rows.map((row) =>
    mapListItem(
      row,
      contactsMap.get(row.id) ?? null,
      leasesMap.get(row.id) ?? [],
      oppsMap.get(row.id) ?? [],
      termsMap,
      activityMap.get(row.id)
    )
  );

  if (filters?.status) {
    return items.filter((item) => item.status === filters.status);
  }

  return items;
}

export async function getTenantStats(
  tenantsList?: TenantListItem[]
): Promise<TenantStats> {
  const list = tenantsList ?? (await getTenants());

  return {
    total: list.length,
    active: list.filter((t) => t.status === "active").length,
    negotiating: list.filter((t) => t.status === "negotiating").length,
    expired: list.filter((t) => t.status === "expired").length,
    former: list.filter((t) => t.status === "former").length,
  };
}

export async function getTenantById(
  idOrSlug: string
): Promise<TenantDetail | null> {
  const [row] = await db
    .select()
    .from(tenants)
    .where(buildTenantLookupCondition(idOrSlug))
    .limit(1);

  if (!row) return null;

  const tenantId = row.id;
  const slug = tenantNameToSlug(row.name);

  const [contactRows, leaseRows, opportunityRows, activityRows] =
    await Promise.all([
    db
      .select({
        id: contacts.id,
        name: contacts.name,
        role: contacts.role,
        phone: contacts.phone,
        email: contacts.email,
        isPrimary: contacts.isPrimary,
      })
      .from(contacts)
      .where(eq(contacts.tenantId, tenantId))
      .orderBy(desc(contacts.isPrimary), asc(contacts.name)),
    db
      .select({
        id: leases.id,
        unitNumber: units.unitNumber,
        zoneName: zones.name,
        areaSqm: units.areaSqm,
        startDate: leases.startDate,
        endDate: leases.endDate,
        status: leases.status,
        monthlyRent: leaseTerms.monthlyRent,
        periodLabel: leaseTerms.periodLabel,
      })
      .from(leases)
      .innerJoin(units, eq(leases.unitId, units.id))
      .innerJoin(zones, eq(units.zoneId, zones.id))
      .leftJoin(leaseTerms, eq(leaseTerms.leaseId, leases.id))
      .where(eq(leases.tenantId, tenantId))
      .orderBy(desc(leases.startDate)),
    db
      .select({
        id: opportunities.id,
        title: opportunities.title,
        stage: opportunities.stage,
        type: opportunities.type,
        stageChangedAt: opportunities.stageChangedAt,
        createdAt: opportunities.createdAt,
        assigneeName: users.fullName,
      })
      .from(opportunities)
      .leftJoin(users, eq(opportunities.assignedTo, users.id))
      .where(eq(opportunities.tenantId, tenantId))
      .orderBy(desc(opportunities.createdAt)),
    db
      .select({
        id: activities.id,
        type: activities.type,
        title: activities.title,
        body: activities.body,
        occurredAt: activities.occurredAt,
        createdByName: users.fullName,
      })
      .from(activities)
      .leftJoin(users, eq(activities.createdBy, users.id))
      .where(eq(activities.linkedTenantId, tenantId))
      .orderBy(desc(activities.occurredAt))
      .limit(10),
  ]);

  const opportunityIds = opportunityRows.map((opp) => opp.id);

  const [termsMap, unitMap, taskRows] = await Promise.all([
    fetchLatestTermsMap(opportunityIds),
    opportunityIds.length > 0
      ? db
          .select({
            opportunityId: opportunityUnits.opportunityId,
            unitNumber: units.unitNumber,
          })
          .from(opportunityUnits)
          .innerJoin(units, eq(opportunityUnits.unitId, units.id))
          .where(
            and(
              inArray(opportunityUnits.opportunityId, opportunityIds),
              eq(opportunityUnits.isPrimary, true)
            )
          )
      : Promise.resolve([]),
    db
      .select({
        id: tasks.id,
        title: tasks.title,
        priority: tasks.priority,
        dueDate: tasks.dueDate,
      })
      .from(tasks)
      .where(
        and(
          eq(tasks.status, "open"),
          or(
            eq(tasks.linkedTenantId, tenantId),
            opportunityIds.length > 0
              ? inArray(tasks.linkedOpportunityId, opportunityIds)
              : sql`false`
          )
        )
      )
      .orderBy(asc(tasks.dueDate)),
  ]);

  const primaryUnitMap = new Map(
    unitMap.map((item) => [item.opportunityId, item.unitNumber])
  );

  const leaseRecords: TenantLeaseRecord[] = leaseRows.map((lease) => {
    const daysUntilExpiry = daysUntilDate(lease.endDate);
    return {
      id: lease.id,
      unitNumber: lease.unitNumber,
      zoneName: lease.zoneName,
      areaSqm: lease.areaSqm ? Number(lease.areaSqm) : null,
      startDate: lease.startDate,
      startDateLabel: formatDateLabel(lease.startDate) ?? lease.startDate,
      endDate: lease.endDate,
      endDateLabel: formatDateLabel(lease.endDate) ?? lease.endDate,
      periodLabel: `${formatMonthYear(lease.startDate) ?? lease.startDate} – ${formatMonthYear(lease.endDate) ?? lease.endDate}`,
      monthlyRent: parseNumeric(lease.monthlyRent),
      monthlyRentLabel: formatMonthlyRent(lease.monthlyRent),
      status: lease.status,
      daysUntilExpiry,
      termYears: calculateTermYears(lease.startDate, lease.endDate),
    };
  });

  const opportunitiesList: TenantOpportunityRecord[] = opportunityRows.map(
    (opp) => {
      const proposedRent = termsMap.get(opp.id) ?? null;
      return {
        id: opp.id,
        slug: getOpportunitySlug(opp.title, opp.id),
        title: opp.title,
        stage: opp.stage,
        stageLabel: opportunityStageLabel(opp.stage),
        type: opp.type,
        typeLabel: dbTypeToUiType(opp.type),
        unitNumber: primaryUnitMap.get(opp.id) ?? null,
        assigneeName: opp.assigneeName,
        proposedRent,
        proposedRentLabel: proposedRent
          ? `EGP ${proposedRent.toLocaleString("en-US")}/mo`
          : null,
        isActive: isActiveOpportunityStage(opp.stage),
      };
    }
  );

  const contactRecords: TenantContactRecord[] = contactRows.map((contact) => ({
    id: contact.id,
    name: contact.name,
    role: mapContactRoleLabel(contact.role),
    phone: contact.phone,
    email: contact.email,
    isPrimary: contact.isPrimary,
  }));

  const status = getDerivedTenantStatus(
    leaseRecords.map((lease) => ({ status: lease.status, endDate: lease.endDate })),
    opportunitiesList.map((opp) => ({ stage: opp.stage, type: opp.type }))
  );

  const currentLease =
    leaseRecords.find((lease) => isActiveLeaseStatus(lease.status)) ?? null;

  const renewalOpportunity = pickActiveOpportunity(
    opportunityRows.map((opp) => ({
      id: opp.id,
      title: opp.title,
      stage: opp.stage,
      type: opp.type,
      stageChangedAt: opp.stageChangedAt,
    })),
    termsMap
  );

  const renewalOpp =
    opportunitiesList.find(
      (opp) => isRenewalOpportunity(opp.type, opp.stage)
    ) ?? null;

  const leaseExpiryDays = currentLease?.daysUntilExpiry ?? null;

  const showRenewalAlert =
    leaseExpiryDays !== null &&
    leaseExpiryDays < 60 &&
    renewalOpp !== null;

  const primaryContact = contactRecords.find((c) => c.isPrimary) ?? contactRecords[0] ?? null;

  const tenantSinceLabel = row.createdAt
    ? `Tenant since ${formatDateLabel(row.createdAt.toISOString().slice(0, 10)) ?? ""}`
    : "";

  return {
    id: row.id,
    slug,
    name: row.name,
    tradeName: row.tradeName,
    category: row.category,
    subCategory: row.subCategory,
    nationality: row.nationality,
    taxId: row.taxId,
    crNumber: row.crNumber,
    website: row.website,
    notes: row.notes,
    status,
    tenantSinceLabel,
    contacts: contactRecords,
    leases: leaseRecords,
    opportunities: opportunitiesList,
    activities: activityRows.map((activity) => ({
      id: activity.id,
      type: activity.type,
      title: activity.title,
      body: activity.body,
      timestamp: formatRelativeTime(activity.occurredAt),
      createdByName: activity.createdByName,
    })),
    openTasks: taskRows.map((task) => ({
      id: task.id,
      title: task.title,
      priority: priorityLabel(task.priority),
      dueDate: task.dueDate,
      dueDateLabel: formatShortDueDate(task.dueDate),
      overdue: task.dueDate
        ? (daysUntilDate(task.dueDate) ?? 0) < 0
        : false,
    })),
    primaryContact,
    currentLease,
    renewalOpportunity: renewalOpp
      ? {
          id: renewalOpp.id,
          slug: renewalOpp.slug,
          title: renewalOpp.title,
          stage: renewalOpp.stage,
          stageLabel: renewalOpp.stageLabel,
          type: renewalOpp.type,
          typeLabel: renewalOpp.typeLabel,
          proposedRent: renewalOpp.proposedRent,
          proposedRentLabel: renewalOpp.proposedRentLabel,
          daysInStage: renewalOpportunity?.daysInStage ?? 0,
        }
      : null,
    showRenewalAlert,
    leaseExpiryDays,
  };
}

export async function getTenantCategories(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: tenants.category })
    .from(tenants)
    .where(sql`${tenants.category} is not null`)
    .orderBy(asc(tenants.category));

  return rows
    .map((row) => row.category)
    .filter((category): category is string => Boolean(category));
}
