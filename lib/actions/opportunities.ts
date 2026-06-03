"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import {
  opportunities,
  opportunityUnits,
  opportunityTerms,
  tenants,
  users,
  units,
  zones,
  leases,
  activities,
  tasks,
  auditLog,
  contacts,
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
import { getActionUser } from "@/lib/auth/action-user";
import {
  type OpportunityStage,
  type OpportunityTypeDb,
  type OpportunityTypeUI,
  calculateDaysInStage,
  calculateTotalContractValue,
  dbTypeToUiType,
  formatCurrency,
  formatMonthlyRentAmount,
  formatShortDueDate,
  getOpportunitySlug,
  isUuid,
  mapContactRoleLabel,
  mapInquirySubStatusLabel,
  mapQualifiedSubStatusLabel,
  parseNumeric,
  resolveOpportunityIdFromSlug,
  slugifyOpportunityTitle,
  tenantNameToSlug,
  ACTIVE_PIPELINE_STAGES,
  ALL_STAGES,
} from "@/lib/opportunities/helpers";
import {
  formatDateLabel,
  formatRelativeTime,
  opportunityStageLabel,
  daysUntilDate,
  unitNumberToSlug,
} from "@/lib/units/helpers";

export interface OpportunityTermsSummary {
  version: number;
  proposedRent: number | null;
  askingRent: number | null;
  leaseTermMonths: number | null;
  rentFreeMonths: number | null;
  fitoutContribution: number | null;
  serviceCharge: number | null;
  escalationPct: number | null;
}

export interface LinkedUnitSummary {
  id: string;
  slug: string;
  unitNumber: string;
  zoneName: string;
  floor: string | null;
  areaSqm: number | null;
  unitStatus: string;
  opportunityUnitStatus: "active" | "on_hold" | "rejected";
  isPrimary: boolean;
}

export interface OpportunityListItem {
  id: string;
  slug: string;
  title: string;
  tenantName: string;
  tenantCategory: string | null;
  stage: OpportunityStage;
  type: OpportunityTypeUI;
  subStatus: string | null;
  inquirySubStatus: string | null;
  qualifiedSubStatus: string | null;
  lossReason: string | null;
  daysInStage: number;
  assigneeId: string | null;
  assigneeName: string | null;
  assigneeInitials: string;
  primaryUnitNumber: string | null;
  primaryUnitArea: number | null;
  primaryZoneName: string | null;
  proposedRent: number | null;
  leaseTermYears: number | null;
  latestTerms: OpportunityTermsSummary | null;
  linkedUnits: LinkedUnitSummary[];
  lastActivity: string;
  nextAction: string | null;
  nextActionDueDate: string | null;
  nextActionDueDateRaw: string | null;
  leaseExpiryDays: number | null;
}

export interface OpportunityTermsVersion {
  id: string;
  version: number;
  date: string;
  creator: string | null;
  status: "current" | "superseded";
  askingRent: string | null;
  proposedRent: string | null;
  leaseTerm: string | null;
  rentFreePeriod: string | null;
  fitOutContribution: string | null;
  serviceCharge: string | null;
  annualEscalation: string | null;
  notes: string | null;
  totalContractValue: string | null;
}

export interface OpportunityActivityRecord {
  id: string;
  type: string;
  title: string;
  description: string | null;
  timestamp: string;
  color: "amber" | "blue" | "green" | "gray";
}

export interface OpportunityTaskRecord {
  id: string;
  title: string;
  priority: "High" | "Medium" | "Low";
  dueDate: string | null;
  overdue: boolean;
}

export interface OpportunityDetail {
  id: string;
  slug: string;
  title: string;
  stage: OpportunityStage;
  stageLabel: string;
  type: OpportunityTypeUI;
  typeLabel: string;
  priority: string | null;
  leadSource: string | null;
  assigneeName: string | null;
  assigneeInitials: string;
  daysInStage: number;
  daysInPipeline: number;
  opened: string;
  lastActivity: string;
  expectedClose: string | null;
  subStatus: string | null;
  subStatusLabel: string | null;
  lossReason: string | null;
  leaseExpiryDays: number | null;
  leaseEndDate: string | null;
  tenant: {
    id: string | null;
    slug: string | null;
    name: string;
    category: string | null;
    tradeName: string | null;
    primaryContact: string | null;
    contactRole: string | null;
  };
  termsVersions: OpportunityTermsVersion[];
  linkedUnits: LinkedUnitSummary[];
  activities: OpportunityActivityRecord[];
  openTasks: OpportunityTaskRecord[];
}

export interface PipelineStageSummary {
  count: number;
  totalProposedRent: number;
}

export interface PipelineSummary {
  byStage: Record<OpportunityStage, PipelineStageSummary>;
  renewalsExpiringSoon: number;
  totalPipelineValue: number;
}

export interface AssigneeOption {
  id: string;
  fullName: string;
}

function buildOpportunityLookupCondition(idOrSlug: string) {
  if (isUuid(idOrSlug)) {
    return eq(opportunities.id, idOrSlug);
  }

  const aliasId = resolveOpportunityIdFromSlug(idOrSlug);
  if (aliasId) {
    return eq(opportunities.id, aliasId);
  }

  const slug = idOrSlug.toLowerCase();
  return sql`lower(regexp_replace(regexp_replace(${opportunities.title}, '[—–]', '-', 'g'), '[^a-z0-9-]+', '-', 'g')) = ${slug}`;
}

function buildSearchCondition(search: string) {
  const pattern = `%${search.trim()}%`;
  return or(
    ilike(opportunities.title, pattern),
    ilike(tenants.name, pattern),
    sql`exists (
      select 1 from ${opportunityUnits}
      inner join ${units} on ${opportunityUnits.unitId} = ${units.id}
      where ${opportunityUnits.opportunityId} = ${opportunities.id}
      and ${ilike(units.unitNumber, pattern)}
    )`
  );
}

function activityColor(
  type: string
): OpportunityActivityRecord["color"] {
  switch (type) {
    case "call":
      return "amber";
    case "email":
      return "blue";
    case "site_visit":
      return "green";
    case "note":
      return "gray";
    default:
      return "gray";
  }
}

function priorityLabel(
  priority: "low" | "medium" | "high"
): OpportunityTaskRecord["priority"] {
  return priority.charAt(0).toUpperCase() + priority.slice(1) as
    | "High"
    | "Medium"
    | "Low";
}

async function fetchLinkedUnitsMap(opportunityIds: string[]) {
  if (opportunityIds.length === 0) {
    return new Map<string, LinkedUnitSummary[]>();
  }

  const rows = await db
    .select({
      opportunityId: opportunityUnits.opportunityId,
      id: units.id,
      unitNumber: units.unitNumber,
      zoneName: zones.name,
      floor: units.floor,
      areaSqm: units.areaSqm,
      unitStatus: units.status,
      opportunityUnitStatus: opportunityUnits.status,
      isPrimary: opportunityUnits.isPrimary,
    })
    .from(opportunityUnits)
    .innerJoin(units, eq(opportunityUnits.unitId, units.id))
    .innerJoin(zones, eq(units.zoneId, zones.id))
    .where(inArray(opportunityUnits.opportunityId, opportunityIds))
    .orderBy(desc(opportunityUnits.isPrimary), units.unitNumber);

  const map = new Map<string, LinkedUnitSummary[]>();
  for (const row of rows) {
    const list = map.get(row.opportunityId) ?? [];
    list.push({
      id: row.id,
      slug: unitNumberToSlug(row.unitNumber),
      unitNumber: row.unitNumber,
      zoneName: row.zoneName,
      floor: row.floor,
      areaSqm: row.areaSqm ? Number(row.areaSqm) : null,
      unitStatus: row.unitStatus,
      opportunityUnitStatus: row.opportunityUnitStatus,
      isPrimary: row.isPrimary,
    });
    map.set(row.opportunityId, list);
  }

  return map;
}

async function fetchLatestTermsMap(opportunityIds: string[]) {
  if (opportunityIds.length === 0) {
    return new Map<string, OpportunityTermsSummary>();
  }

  const rows = await db
    .select({
      opportunityId: opportunityTerms.opportunityId,
      version: opportunityTerms.version,
      proposedRent: opportunityTerms.proposedRent,
      askingRent: opportunityTerms.askingRent,
      leaseTermMonths: opportunityTerms.leaseTermMonths,
      rentFreeMonths: opportunityTerms.rentFreeMonths,
      fitoutContribution: opportunityTerms.fitoutContribution,
      serviceCharge: opportunityTerms.serviceCharge,
      escalationPct: opportunityTerms.escalationPct,
    })
    .from(opportunityTerms)
    .where(inArray(opportunityTerms.opportunityId, opportunityIds))
    .orderBy(desc(opportunityTerms.version));

  const map = new Map<string, OpportunityTermsSummary>();
  for (const row of rows) {
    if (!map.has(row.opportunityId)) {
      map.set(row.opportunityId, {
        version: row.version,
        proposedRent: parseNumeric(row.proposedRent),
        askingRent: parseNumeric(row.askingRent),
        leaseTermMonths: row.leaseTermMonths,
        rentFreeMonths: row.rentFreeMonths,
        fitoutContribution: parseNumeric(row.fitoutContribution),
        serviceCharge: parseNumeric(row.serviceCharge),
        escalationPct: parseNumeric(row.escalationPct),
      });
    }
  }

  return map;
}

async function fetchLastActivityMap(opportunityIds: string[]) {
  if (opportunityIds.length === 0) {
    return new Map<string, string>();
  }

  const rows = await db
    .select({
      opportunityId: activities.linkedOpportunityId,
      occurredAt: activities.occurredAt,
    })
    .from(activities)
    .where(inArray(activities.linkedOpportunityId, opportunityIds))
    .orderBy(desc(activities.occurredAt));

  const map = new Map<string, string>();
  for (const row of rows) {
    if (row.opportunityId && !map.has(row.opportunityId)) {
      map.set(row.opportunityId, formatRelativeTime(row.occurredAt));
    }
  }

  return map;
}

async function fetchNextTaskMap(opportunityIds: string[]) {
  if (opportunityIds.length === 0) {
    return new Map<
      string,
      { title: string; dueDate: string | null }
    >();
  }

  const rows = await db
    .select({
      opportunityId: tasks.linkedOpportunityId,
      title: tasks.title,
      dueDate: tasks.dueDate,
    })
    .from(tasks)
    .where(
      and(
        inArray(tasks.linkedOpportunityId, opportunityIds),
        inArray(tasks.status, ["open", "in_progress"])
      )
    )
    .orderBy(asc(tasks.dueDate), asc(tasks.createdAt));

  const map = new Map<string, { title: string; dueDate: string | null }>();
  for (const row of rows) {
    if (row.opportunityId && !map.has(row.opportunityId)) {
      map.set(row.opportunityId, {
        title: row.title,
        dueDate: row.dueDate,
      });
    }
  }

  return map;
}

async function fetchRenewalLeaseExpiryMap(
  items: Array<{
    id: string;
    type: OpportunityTypeDb;
    tenantId: string | null;
    linkedUnits: LinkedUnitSummary[];
  }>
) {
  const renewalItems = items.filter(
    (item) => item.type === "renewal" && item.tenantId
  );
  if (renewalItems.length === 0) return new Map<string, number>();

  const unitIds = [
    ...new Set(
      renewalItems.flatMap((item) =>
        item.linkedUnits.filter((u) => u.isPrimary).map((u) => u.id)
      )
    ),
  ];

  if (unitIds.length === 0) return new Map<string, number>();

  const leaseRows = await db
    .select({
      unitId: leases.unitId,
      tenantId: leases.tenantId,
      endDate: leases.endDate,
      status: leases.status,
    })
    .from(leases)
    .where(
      and(
        inArray(leases.unitId, unitIds),
        inArray(leases.status, ["active", "pending_commencement"])
      )
    )
    .orderBy(desc(leases.endDate));

  const map = new Map<string, number>();
  for (const item of renewalItems) {
    const primaryUnit = item.linkedUnits.find((unit) => unit.isPrimary);
    if (!primaryUnit) continue;

    const lease = leaseRows.find(
      (row) =>
        row.unitId === primaryUnit.id && row.tenantId === item.tenantId
    );
    if (!lease) continue;

    const days = daysUntilDate(lease.endDate);
    if (days !== null) {
      map.set(item.id, days);
    }
  }

  return map;
}

function mapListItem(
  row: {
    id: string;
    title: string;
    stage: OpportunityStage;
    type: OpportunityTypeDb;
    subStatus: string | null;
    lossReason: string | null;
    stageChangedAt: Date;
    tenantId: string | null;
    tenantName: string | null;
    tenantCategory: string | null;
    assigneeId: string | null;
    assigneeName: string | null;
  },
  linkedUnits: LinkedUnitSummary[],
  latestTerms: OpportunityTermsSummary | null,
  lastActivity: string,
  nextTask: { title: string; dueDate: string | null } | undefined,
  leaseExpiryDays: number | null
): OpportunityListItem {
  const tenantName =
    row.tenantName ?? row.title.split(" — ")[0]?.split(" - ")[0] ?? row.title;
  const primaryUnit =
    linkedUnits.find((unit) => unit.isPrimary) ?? linkedUnits[0] ?? null;

  return {
    id: row.id,
    slug: getOpportunitySlug(row.title, row.id),
    title: row.title,
    tenantName,
    tenantCategory: row.tenantCategory,
    stage: row.stage,
    type: dbTypeToUiType(row.type),
    subStatus: row.subStatus,
    inquirySubStatus: mapInquirySubStatusLabel(row.subStatus),
    qualifiedSubStatus: mapQualifiedSubStatusLabel(row.subStatus),
    lossReason: row.lossReason,
    daysInStage: calculateDaysInStage(row.stageChangedAt),
    assigneeId: row.assigneeId,
    assigneeName: row.assigneeName,
    assigneeInitials: row.assigneeName?.charAt(0)?.toUpperCase() ?? "?",
    primaryUnitNumber: primaryUnit?.unitNumber ?? null,
    primaryUnitArea: primaryUnit?.areaSqm ?? null,
    primaryZoneName: primaryUnit?.zoneName ?? null,
    proposedRent: latestTerms?.proposedRent ?? null,
    leaseTermYears: latestTerms?.leaseTermMonths
      ? Math.round(latestTerms.leaseTermMonths / 12)
      : null,
    latestTerms,
    linkedUnits,
    lastActivity: lastActivity || "No activity",
    nextAction: nextTask?.title ?? null,
    nextActionDueDate: formatShortDueDate(nextTask?.dueDate ?? null),
    nextActionDueDateRaw: nextTask?.dueDate ?? null,
    leaseExpiryDays,
  };
}

export async function getAssignees(): Promise<AssigneeOption[]> {
  return db
    .select({ id: users.id, fullName: users.fullName })
    .from(users)
    .orderBy(users.fullName);
}

export async function getOpportunities(filters?: {
  stage?: OpportunityStage;
  assignedTo?: string;
  search?: string;
}): Promise<OpportunityListItem[]> {
  const conditions = [];

  if (filters?.stage) {
    conditions.push(eq(opportunities.stage, filters.stage));
  }

  if (filters?.assignedTo) {
    conditions.push(eq(opportunities.assignedTo, filters.assignedTo));
  }

  if (filters?.search?.trim()) {
    conditions.push(buildSearchCondition(filters.search));
  }

  const rows = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      stage: opportunities.stage,
      type: opportunities.type,
      subStatus: opportunities.subStatus,
      lossReason: opportunities.lossReason,
      stageChangedAt: opportunities.stageChangedAt,
      tenantId: opportunities.tenantId,
      tenantName: tenants.name,
      tenantCategory: tenants.category,
      assigneeId: opportunities.assignedTo,
      assigneeName: users.fullName,
    })
    .from(opportunities)
    .leftJoin(tenants, eq(opportunities.tenantId, tenants.id))
    .leftJoin(users, eq(opportunities.assignedTo, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(opportunities.stageChangedAt));

  const opportunityIds = rows.map((row) => row.id);
  const [linkedUnitsMap, latestTermsMap, lastActivityMap, nextTaskMap] =
    await Promise.all([
      fetchLinkedUnitsMap(opportunityIds),
      fetchLatestTermsMap(opportunityIds),
      fetchLastActivityMap(opportunityIds),
      fetchNextTaskMap(opportunityIds),
    ]);

  const interimItems = rows.map((row) => ({
    id: row.id,
    type: row.type,
    tenantId: row.tenantId,
    linkedUnits: linkedUnitsMap.get(row.id) ?? [],
  }));

  const renewalExpiryMap = await fetchRenewalLeaseExpiryMap(interimItems);

  return rows.map((row) =>
    mapListItem(
      row,
      linkedUnitsMap.get(row.id) ?? [],
      latestTermsMap.get(row.id) ?? null,
      lastActivityMap.get(row.id) ?? "No activity",
      nextTaskMap.get(row.id),
      renewalExpiryMap.get(row.id) ?? null
    )
  );
}

export async function getPipelineSummary(
  opportunitiesList?: OpportunityListItem[]
): Promise<PipelineSummary> {
  const list = opportunitiesList ?? (await getOpportunities());

  const byStage = ALL_STAGES.reduce(
    (acc, stage) => {
      acc[stage] = { count: 0, totalProposedRent: 0 };
      return acc;
    },
    {} as Record<OpportunityStage, PipelineStageSummary>
  );

  let totalPipelineValue = 0;
  let renewalsExpiringSoon = 0;

  for (const opp of list) {
    byStage[opp.stage].count += 1;
    byStage[opp.stage].totalProposedRent += opp.proposedRent ?? 0;

    if (
      ACTIVE_PIPELINE_STAGES.includes(opp.stage) &&
      opp.proposedRent
    ) {
      totalPipelineValue += opp.proposedRent;
    }

    if (
      opp.type === "RENEWAL" &&
      opp.leaseExpiryDays !== null &&
      opp.leaseExpiryDays < 60
    ) {
      renewalsExpiringSoon += 1;
    }
  }

  return {
    byStage,
    renewalsExpiringSoon,
    totalPipelineValue,
  };
}

export async function getOpportunityById(
  idOrSlug: string
): Promise<OpportunityDetail | null> {
  const [row] = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      stage: opportunities.stage,
      type: opportunities.type,
      priority: opportunities.priority,
      source: opportunities.source,
      subStatus: opportunities.subStatus,
      lossReason: opportunities.lossReason,
      stageChangedAt: opportunities.stageChangedAt,
      createdAt: opportunities.createdAt,
      expectedCloseDate: opportunities.expectedCloseDate,
      tenantId: opportunities.tenantId,
      tenantName: tenants.name,
      tenantCategory: tenants.category,
      tenantTradeName: tenants.tradeName,
      assigneeName: users.fullName,
    })
    .from(opportunities)
    .leftJoin(tenants, eq(opportunities.tenantId, tenants.id))
    .leftJoin(users, eq(opportunities.assignedTo, users.id))
    .where(buildOpportunityLookupCondition(idOrSlug))
    .limit(1);

  if (!row) return null;

  const opportunityId = row.id;
  const slug = getOpportunitySlug(row.title, row.id);
  const tenantName =
    row.tenantName ?? row.title.split(" — ")[0]?.split(" - ")[0] ?? row.title;

  const [linkedUnits, termsRows, activityRows, taskRows, primaryContact] =
    await Promise.all([
      fetchLinkedUnitsMap([opportunityId]).then(
        (map) => map.get(opportunityId) ?? []
      ),
      db
        .select({
          id: opportunityTerms.id,
          version: opportunityTerms.version,
          askingRent: opportunityTerms.askingRent,
          proposedRent: opportunityTerms.proposedRent,
          leaseTermMonths: opportunityTerms.leaseTermMonths,
          rentFreeMonths: opportunityTerms.rentFreeMonths,
          fitoutContribution: opportunityTerms.fitoutContribution,
          serviceCharge: opportunityTerms.serviceCharge,
          escalationPct: opportunityTerms.escalationPct,
          notes: opportunityTerms.notes,
          createdAt: opportunityTerms.createdAt,
          creatorName: users.fullName,
        })
        .from(opportunityTerms)
        .leftJoin(users, eq(opportunityTerms.createdBy, users.id))
        .where(eq(opportunityTerms.opportunityId, opportunityId))
        .orderBy(asc(opportunityTerms.version)),
      db
        .select({
          id: activities.id,
          type: activities.type,
          title: activities.title,
          body: activities.body,
          occurredAt: activities.occurredAt,
        })
        .from(activities)
        .where(eq(activities.linkedOpportunityId, opportunityId))
        .orderBy(desc(activities.occurredAt))
        .limit(10),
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
            eq(tasks.linkedOpportunityId, opportunityId),
            inArray(tasks.status, ["open", "in_progress"])
          )
        )
        .orderBy(asc(tasks.dueDate)),
      row.tenantId
        ? db
            .select({
              name: contacts.name,
              role: contacts.role,
            })
            .from(contacts)
            .where(
              and(
                eq(contacts.tenantId, row.tenantId),
                eq(contacts.isPrimary, true)
              )
            )
            .limit(1)
            .then((rows) => rows[0] ?? null)
        : Promise.resolve(null),
    ]);

  const latestVersion =
    termsRows.length > 0 ? termsRows[termsRows.length - 1]!.version : null;

  const termsVersions: OpportunityTermsVersion[] = termsRows.map((term) => {
    const proposedRent = parseNumeric(term.proposedRent);
    const leaseTermMonths = term.leaseTermMonths;
    const rentFreeMonths = term.rentFreeMonths ?? 0;
    const totalValue = calculateTotalContractValue(
      proposedRent,
      leaseTermMonths,
      rentFreeMonths
    );

    return {
      id: term.id,
      version: term.version,
      date: formatDateLabel(term.createdAt.toISOString().slice(0, 10)) ?? "",
      creator: term.creatorName,
      status: term.version === latestVersion ? "current" : "superseded",
      askingRent: formatMonthlyRentAmount(parseNumeric(term.askingRent)),
      proposedRent: formatMonthlyRentAmount(proposedRent),
      leaseTerm: leaseTermMonths
        ? `${Math.round(leaseTermMonths / 12)} years`
        : null,
      rentFreePeriod:
        rentFreeMonths > 0 ? `${rentFreeMonths} months` : null,
      fitOutContribution: term.fitoutContribution
        ? formatCurrency(parseNumeric(term.fitoutContribution) ?? 0)
        : null,
      serviceCharge: term.serviceCharge
        ? `${formatCurrency(parseNumeric(term.serviceCharge) ?? 0)}/mo`
        : null,
      annualEscalation: term.escalationPct
        ? `${term.escalationPct}%`
        : null,
      notes: term.notes,
      totalContractValue:
        totalValue !== null ? formatCurrency(totalValue) : null,
    };
  });

  const renewalExpiryMap = await fetchRenewalLeaseExpiryMap([
    {
      id: row.id,
      type: row.type,
      tenantId: row.tenantId,
      linkedUnits,
    },
  ]);
  const leaseExpiryDays = renewalExpiryMap.get(row.id) ?? null;

  let leaseEndDate: string | null = null;
  if (row.type === "renewal" && row.tenantId) {
    const primaryUnit = linkedUnits.find((unit) => unit.isPrimary);
    if (primaryUnit) {
      const [lease] = await db
        .select({ endDate: leases.endDate })
        .from(leases)
        .where(
          and(
            eq(leases.unitId, primaryUnit.id),
            eq(leases.tenantId, row.tenantId),
            inArray(leases.status, ["active", "pending_commencement"])
          )
        )
        .orderBy(desc(leases.endDate))
        .limit(1);
      leaseEndDate = lease ? formatDateLabel(lease.endDate) : null;
    }
  }

  const subStatusLabel =
    row.stage === "inquiry"
      ? mapInquirySubStatusLabel(row.subStatus)
      : row.stage === "qualified"
        ? mapQualifiedSubStatusLabel(row.subStatus)
        : row.subStatus;

  return {
    id: row.id,
    slug,
    title: row.title,
    stage: row.stage,
    stageLabel: opportunityStageLabel(row.stage),
    type: dbTypeToUiType(row.type),
    typeLabel:
      row.type.charAt(0).toUpperCase() + row.type.slice(1),
    priority: row.priority
      ? row.priority.charAt(0).toUpperCase() + row.priority.slice(1)
      : null,
    leadSource: row.source,
    assigneeName: row.assigneeName,
    assigneeInitials: row.assigneeName?.charAt(0)?.toUpperCase() ?? "?",
    daysInStage: calculateDaysInStage(row.stageChangedAt),
    daysInPipeline: calculateDaysInStage(row.createdAt),
    opened: formatDateLabel(row.createdAt.toISOString().slice(0, 10)) ?? "",
    lastActivity:
      activityRows[0]
        ? formatRelativeTime(activityRows[0].occurredAt)
        : "No activity",
    expectedClose: row.expectedCloseDate
      ? formatDateLabel(row.expectedCloseDate)
      : null,
    subStatus: row.subStatus,
    subStatusLabel,
    lossReason: row.lossReason,
    leaseExpiryDays,
    leaseEndDate,
    tenant: {
      id: row.tenantId,
      slug: row.tenantName ? tenantNameToSlug(row.tenantName) : null,
      name: tenantName,
      category: row.tenantCategory,
      tradeName: row.tenantTradeName,
      primaryContact: primaryContact?.name ?? null,
      contactRole: mapContactRoleLabel(primaryContact?.role ?? null),
    },
    termsVersions,
    linkedUnits,
    activities: activityRows.map((activity) => ({
      id: activity.id,
      type: activity.type,
      title: activity.title,
      description: activity.body,
      timestamp: formatRelativeTime(activity.occurredAt),
      color: activityColor(activity.type),
    })),
    openTasks: taskRows.map((task) => ({
      id: task.id,
      title: task.title,
      priority: priorityLabel(task.priority),
      dueDate: formatShortDueDate(task.dueDate),
      overdue: task.dueDate
        ? (daysUntilDate(task.dueDate) ?? 0) < 0
        : false,
    })),
  };
}

export async function updateOpportunityStage(
  opportunityId: string,
  newStage: OpportunityStage
): Promise<{ success: boolean; slug: string }> {
  const [existing] = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      stage: opportunities.stage,
    })
    .from(opportunities)
    .where(eq(opportunities.id, opportunityId))
    .limit(1);

  if (!existing) {
    throw new Error("Opportunity not found");
  }

  const previousStage = existing.stage;
  const slug = getOpportunitySlug(existing.title, existing.id);
  const user = await getActionUser();

  await db
    .update(opportunities)
    .set({
      stage: newStage,
      stageChangedAt: new Date(),
      daysInStage: 0,
      updatedAt: new Date(),
    })
    .where(eq(opportunities.id, opportunityId));

  await db.insert(auditLog).values({
    entityType: "opportunity",
    entityId: opportunityId,
    action: "stage_changed",
    oldValue: { stage: previousStage },
    newValue: { stage: newStage },
    userId: user.id,
  });

  revalidatePath("/opportunities");
  revalidatePath(`/opportunities/${slug}`);
  revalidatePath(`/opportunities/${opportunityId}`);

  return { success: true, slug };
}
