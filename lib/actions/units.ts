import { db } from "@/lib/db";
import {
  units,
  zones,
  leases,
  leaseTerms,
  tenants,
  opportunityUnits,
  opportunities,
  opportunityTerms,
  activities,
  tasks,
} from "@/lib/db/schema";
import {
  eq,
  and,
  or,
  ilike,
  desc,
  inArray,
  notInArray,
  sql,
} from "drizzle-orm";
import {
  type DbUnitStatus,
  dbStatusToUiStatus,
  unitNumberToSlug,
  formatDateLabel,
  formatMonthYear,
  daysUntilDate,
  formatMonthlyRent,
  formatRelativeTime,
  formatTaskDueLabel,
  opportunityStageLabel,
  uiStatusToDbStatus,
} from "@/lib/units/helpers";

export type UnitStatus = DbUnitStatus;

export interface UnitListItem {
  id: string;
  slug: string;
  unitNumber: string;
  zoneId: string;
  zoneName: string;
  floor: string | null;
  areaSqm: number | null;
  status: DbUnitStatus;
  uiStatus: ReturnType<typeof dbStatusToUiStatus>;
  tenantName: string | null;
  leaseExpiry: string | null;
  leaseExpiryDays: number | null;
  monthlyRent: number | null;
  expectedClose: string | null;
  activeOpportunityCount: number;
}

export interface UnitLeaseRecord {
  id: string;
  tenantName: string;
  startDate: string;
  endDate: string;
  status: "active" | "expired" | "terminated" | "pending_commencement";
  monthlyRent: string | null;
  monthlyRentLabel: string | null;
  periodLabel: string;
}

export interface UnitOpportunityRecord {
  id: string;
  title: string;
  tenantName: string | null;
  stage: string;
  stageLabel: string;
  proposedRent: string | null;
  proposedRentLabel: string | null;
  expectedClose: string | null;
  expectedCloseLabel: string | null;
}

export interface UnitActivityRecord {
  id: string;
  type: "call" | "meeting" | "site_visit" | "email" | "note";
  title: string;
  body: string | null;
  occurredAt: Date;
  timeLabel: string;
}

export interface UnitTaskRecord {
  id: string;
  title: string;
  priority: "low" | "medium" | "high";
  dueDate: string | null;
  dueLabel: string;
}

export interface UnitDetail {
  id: string;
  slug: string;
  unitNumber: string;
  zoneName: string;
  floor: string | null;
  areaSqm: number | null;
  status: DbUnitStatus;
  uiStatus: ReturnType<typeof dbStatusToUiStatus>;
  notes: string | null;
  leases: UnitLeaseRecord[];
  activeOpportunities: UnitOpportunityRecord[];
  primaryOpportunity: UnitOpportunityRecord | null;
  activities: UnitActivityRecord[];
  openTasks: UnitTaskRecord[];
  interestedBrands: string[];
}

const TERMINAL_STAGES = ["signed", "lost"] as const;

function parseArea(areaSqm: string | null): number | null {
  if (!areaSqm) return null;
  const value = Number(areaSqm);
  return Number.isNaN(value) ? null : value;
}

function buildSearchCondition(search: string) {
  const pattern = `%${search.trim()}%`;
  return or(
    ilike(units.unitNumber, pattern),
    ilike(zones.name, pattern),
    sql`exists (
      select 1 from ${leases}
      inner join ${tenants} on ${leases.tenantId} = ${tenants.id}
      where ${leases.unitId} = ${units.id}
      and ${ilike(tenants.name, pattern)}
    )`,
    sql`exists (
      select 1 from ${opportunityUnits}
      inner join ${opportunities} on ${opportunityUnits.opportunityId} = ${opportunities.id}
      left join ${tenants} on ${opportunities.tenantId} = ${tenants.id}
      where ${opportunityUnits.unitId} = ${units.id}
      and (
        ${ilike(opportunities.title, pattern)}
        or ${ilike(tenants.name, pattern)}
      )
    )`
  );
}

async function fetchLeaseMap(unitIds: string[]) {
  type LeaseInfo = {
    tenantName: string;
    endDate: string;
    startDate: string;
    monthlyRent: number | null;
    status: string;
  };

  if (unitIds.length === 0) return new Map<string, LeaseInfo>();

  const leaseRows = await db
    .select({
      unitId: leases.unitId,
      tenantName: tenants.name,
      endDate: leases.endDate,
      monthlyRent: leaseTerms.monthlyRent,
      status: leases.status,
      startDate: leases.startDate,
    })
    .from(leases)
    .innerJoin(tenants, eq(leases.tenantId, tenants.id))
    .leftJoin(leaseTerms, eq(leaseTerms.leaseId, leases.id))
    .where(
      and(
        inArray(leases.unitId, unitIds),
        inArray(leases.status, ["active", "pending_commencement"])
      )
    )
    .orderBy(desc(leases.endDate));

  const map = new Map<string, LeaseInfo>();

  for (const row of leaseRows) {
    if (!map.has(row.unitId)) {
      map.set(row.unitId, {
        tenantName: row.tenantName,
        endDate: row.endDate,
        startDate: row.startDate,
        monthlyRent: row.monthlyRent ? Number(row.monthlyRent) : null,
        status: row.status,
      });
    }
  }

  return map;
}

async function fetchOpportunityCountMap(unitIds: string[]) {
  if (unitIds.length === 0) return new Map<string, number>();

  const rows = await db
    .select({
      unitId: opportunityUnits.unitId,
      count: sql<number>`count(*)::int`,
    })
    .from(opportunityUnits)
    .innerJoin(
      opportunities,
      eq(opportunityUnits.opportunityId, opportunities.id)
    )
    .where(
      and(
        inArray(opportunityUnits.unitId, unitIds),
        eq(opportunityUnits.status, "active"),
        notInArray(opportunities.stage, [...TERMINAL_STAGES])
      )
    )
    .groupBy(opportunityUnits.unitId);

  return new Map(rows.map((row) => [row.unitId, row.count]));
}

async function fetchPrimaryOpportunityMap(unitIds: string[]) {
  if (unitIds.length === 0) return new Map<string, { tenantName: string | null; expectedClose: string | null }>();

  const rows = await db
    .select({
      unitId: opportunityUnits.unitId,
      tenantName: tenants.name,
      expectedCloseDate: opportunities.expectedCloseDate,
      stage: opportunities.stage,
    })
    .from(opportunityUnits)
    .innerJoin(
      opportunities,
      eq(opportunityUnits.opportunityId, opportunities.id)
    )
    .leftJoin(tenants, eq(opportunities.tenantId, tenants.id))
    .where(
      and(
        inArray(opportunityUnits.unitId, unitIds),
        eq(opportunityUnits.status, "active"),
        notInArray(opportunities.stage, [...TERMINAL_STAGES])
      )
    )
    .orderBy(desc(opportunityUnits.isPrimary), desc(opportunities.updatedAt));

  const map = new Map<
    string,
    { tenantName: string | null; expectedClose: string | null }
  >();

  for (const row of rows) {
    if (!map.has(row.unitId)) {
      map.set(row.unitId, {
        tenantName: row.tenantName,
        expectedClose: row.expectedCloseDate,
      });
    }
  }

  return map;
}

function mapUnitRow(
  row: {
    id: string;
    unitNumber: string;
    zoneId: string;
    zoneName: string;
    floor: string | null;
    areaSqm: string | null;
    status: DbUnitStatus;
  },
  leaseMap: Map<
    string,
    {
      tenantName: string;
      endDate: string;
      startDate: string;
      monthlyRent: number | null;
      status: string;
    }
  >,
  oppCountMap: Map<string, number>,
  primaryOppMap: Map<
    string,
    { tenantName: string | null; expectedClose: string | null }
  >
): UnitListItem {
  const lease = leaseMap.get(row.id);
  const primaryOpp = primaryOppMap.get(row.id);
  const leaseExpiryDays = lease ? daysUntilDate(lease.endDate) : null;

  let tenantName = lease?.tenantName ?? primaryOpp?.tenantName ?? null;
  if (row.status === "vacant") {
    tenantName = null;
  }

  let expectedClose: string | null = null;
  if (primaryOpp?.expectedClose) {
    expectedClose = formatMonthYear(primaryOpp.expectedClose);
  } else if (
    lease?.status === "pending_commencement" &&
    (row.status === "under_fitout" || row.status === "vacant")
  ) {
    expectedClose = formatMonthYear(lease.startDate);
  }

  return {
    id: row.id,
    slug: unitNumberToSlug(row.unitNumber),
    unitNumber: row.unitNumber,
    zoneId: row.zoneId,
    zoneName: row.zoneName,
    floor: row.floor,
    areaSqm: parseArea(row.areaSqm),
    status: row.status,
    uiStatus: dbStatusToUiStatus(row.status),
    tenantName,
    leaseExpiry: lease ? formatDateLabel(lease.endDate) : null,
    leaseExpiryDays,
    monthlyRent: lease?.monthlyRent ?? null,
    expectedClose,
    activeOpportunityCount: oppCountMap.get(row.id) ?? 0,
  };
}

export async function getUnits(filters?: {
  status?: UnitStatus;
  zoneId?: string;
  search?: string;
}): Promise<UnitListItem[]> {
  const conditions = [];

  if (filters?.status) {
    conditions.push(eq(units.status, filters.status));
  }

  if (filters?.zoneId) {
    conditions.push(eq(units.zoneId, filters.zoneId));
  }

  if (filters?.search?.trim()) {
    conditions.push(buildSearchCondition(filters.search));
  }

  const unitRows = await db
    .select({
      id: units.id,
      unitNumber: units.unitNumber,
      zoneId: units.zoneId,
      zoneName: zones.name,
      floor: units.floor,
      areaSqm: units.areaSqm,
      status: units.status,
    })
    .from(units)
    .innerJoin(zones, eq(units.zoneId, zones.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(units.unitNumber);

  const unitIds = unitRows.map((row) => row.id);
  const [leaseMap, oppCountMap, primaryOppMap] = await Promise.all([
    fetchLeaseMap(unitIds),
    fetchOpportunityCountMap(unitIds),
    fetchPrimaryOpportunityMap(unitIds),
  ]);

  return unitRows.map((row) =>
    mapUnitRow(row, leaseMap, oppCountMap, primaryOppMap)
  );
}

export async function getUnitById(id: string): Promise<UnitDetail | null> {
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id
    );

  const [unitRow] = await db
    .select({
      id: units.id,
      unitNumber: units.unitNumber,
      zoneName: zones.name,
      floor: units.floor,
      areaSqm: units.areaSqm,
      status: units.status,
      notes: units.notes,
    })
    .from(units)
    .innerJoin(zones, eq(units.zoneId, zones.id))
    .where(
      isUuid
        ? eq(units.id, id)
        : sql`lower(${units.unitNumber}) = ${id.toLowerCase()}`
    )
    .limit(1);

  if (!unitRow) return null;

  const unitId = unitRow.id;

  const leaseRows = await db
    .select({
      id: leases.id,
      tenantName: tenants.name,
      startDate: leases.startDate,
      endDate: leases.endDate,
      status: leases.status,
      monthlyRent: leaseTerms.monthlyRent,
    })
    .from(leases)
    .innerJoin(tenants, eq(leases.tenantId, tenants.id))
    .leftJoin(leaseTerms, eq(leaseTerms.leaseId, leases.id))
    .where(eq(leases.unitId, unitId))
    .orderBy(desc(leases.startDate));

  const opportunityRows = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      tenantName: tenants.name,
      stage: opportunities.stage,
      expectedCloseDate: opportunities.expectedCloseDate,
    })
    .from(opportunityUnits)
    .innerJoin(
      opportunities,
      eq(opportunityUnits.opportunityId, opportunities.id)
    )
    .leftJoin(tenants, eq(opportunities.tenantId, tenants.id))
    .where(
      and(
        eq(opportunityUnits.unitId, unitId),
        eq(opportunityUnits.status, "active"),
        notInArray(opportunities.stage, [...TERMINAL_STAGES])
      )
    )
    .orderBy(desc(opportunityUnits.isPrimary), desc(opportunities.updatedAt));

  const opportunityIds = opportunityRows.map((row) => row.id);
  const termsRows =
    opportunityIds.length > 0
      ? await db
          .select({
            opportunityId: opportunityTerms.opportunityId,
            proposedRent: opportunityTerms.proposedRent,
            version: opportunityTerms.version,
          })
          .from(opportunityTerms)
          .where(inArray(opportunityTerms.opportunityId, opportunityIds))
          .orderBy(desc(opportunityTerms.version))
      : [];

  const latestTermsByOpp = new Map<string, string | null>();
  for (const row of termsRows) {
    if (!latestTermsByOpp.has(row.opportunityId)) {
      latestTermsByOpp.set(row.opportunityId, row.proposedRent);
    }
  }

  const activeOpportunities: UnitOpportunityRecord[] = opportunityRows.map(
    (row) => {
      const proposedRent = latestTermsByOpp.get(row.id) ?? null;
      return {
        id: row.id,
        title: row.title,
        tenantName: row.tenantName,
        stage: row.stage,
        stageLabel: opportunityStageLabel(row.stage),
        proposedRent,
        proposedRentLabel: formatMonthlyRent(proposedRent),
        expectedClose: row.expectedCloseDate,
        expectedCloseLabel: row.expectedCloseDate
          ? formatMonthYear(row.expectedCloseDate)
          : null,
      };
    }
  );

  const activityConditions = [eq(activities.linkedUnitId, unitId)];
  if (opportunityIds.length > 0) {
    activityConditions.push(
      inArray(activities.linkedOpportunityId, opportunityIds)
    );
  }

  const activityRows = await db
    .select({
      id: activities.id,
      type: activities.type,
      title: activities.title,
      body: activities.body,
      occurredAt: activities.occurredAt,
    })
    .from(activities)
    .where(or(...activityConditions))
    .orderBy(desc(activities.occurredAt))
    .limit(5);

  const taskConditions = [eq(tasks.linkedUnitId, unitId)];
  if (opportunityIds.length > 0) {
    taskConditions.push(inArray(tasks.linkedOpportunityId, opportunityIds));
  }

  const taskRows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
    })
    .from(tasks)
    .where(
      and(or(...taskConditions), notInArray(tasks.status, ["done"]))
    )
    .orderBy(tasks.dueDate);

  const interestedBrandRows = await db
    .select({
      tenantName: tenants.name,
      title: opportunities.title,
    })
    .from(opportunityUnits)
    .innerJoin(
      opportunities,
      eq(opportunityUnits.opportunityId, opportunities.id)
    )
    .leftJoin(tenants, eq(opportunities.tenantId, tenants.id))
    .where(
      and(
        eq(opportunityUnits.unitId, unitId),
        notInArray(opportunities.stage, ["signed", "lost"])
      )
    )
    .orderBy(desc(opportunities.createdAt));

  const interestedBrands = [
    ...new Set(
      interestedBrandRows
        .map((row) => row.tenantName ?? row.title.split(" — ")[0] ?? row.title)
        .filter(Boolean)
    ),
  ];

  const mappedLeases: UnitLeaseRecord[] = leaseRows.map((lease) => ({
    id: lease.id,
    tenantName: lease.tenantName,
    startDate: lease.startDate,
    endDate: lease.endDate,
    status: lease.status,
    monthlyRent: lease.monthlyRent,
    monthlyRentLabel: formatMonthlyRent(lease.monthlyRent),
    periodLabel: `${formatDateLabel(lease.startDate)} – ${formatDateLabel(lease.endDate)}`,
  }));

  return {
    id: unitRow.id,
    slug: unitNumberToSlug(unitRow.unitNumber),
    unitNumber: unitRow.unitNumber,
    zoneName: unitRow.zoneName,
    floor: unitRow.floor,
    areaSqm: parseArea(unitRow.areaSqm),
    status: unitRow.status,
    uiStatus: dbStatusToUiStatus(unitRow.status),
    notes: unitRow.notes,
    leases: mappedLeases,
    activeOpportunities,
    primaryOpportunity: activeOpportunities[0] ?? null,
    activities: activityRows.map((activity) => ({
      id: activity.id,
      type: activity.type,
      title: activity.title,
      body: activity.body,
      occurredAt: activity.occurredAt,
      timeLabel: formatRelativeTime(activity.occurredAt),
    })),
    openTasks: taskRows.map((task) => ({
      id: task.id,
      title: task.title,
      priority: task.priority,
      dueDate: task.dueDate,
      dueLabel: formatTaskDueLabel(task.dueDate),
    })),
    interestedBrands,
  };
}

export { uiStatusToDbStatus };
