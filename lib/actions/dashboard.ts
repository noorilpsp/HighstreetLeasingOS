"use server";

import { db } from "@/lib/db";
import {
  units,
  opportunities,
  opportunityTerms,
  opportunityUnits,
  leases,
  events,
  tasks,
  activities,
  tenants,
  users,
} from "@/lib/db/schema";
import {
  eq,
  and,
  notInArray,
  inArray,
  asc,
  desc,
  gte,
  lte,
  ne,
  sql,
} from "drizzle-orm";
import { endOfDay, format, startOfDay } from "date-fns";
import {
  parseNumeric,
  getOpportunitySlug,
  calculateTotalContractValue,
} from "@/lib/opportunities/helpers";
import { daysUntilDate, opportunityStageLabel } from "@/lib/units/helpers";
import {
  NEGOTIATION_STAGES,
  truncateText,
} from "@/lib/dashboard/helpers";

export interface DashboardStats {
  availableUnits: number;
  activeNegotiations: number;
  negotiationsInProposal: number;
  expiringLeases90: number;
  criticalLeases30: number;
  pipelineValue: number;
  pipelineOpportunityCount: number;
  renewalsAtRisk: number;
}

export interface DashboardEvent {
  id: string;
  title: string;
  type: string | null;
  startTime: Date;
  endTime: Date | null;
  tenantName: string | null;
  unitNumber: string | null;
}

export interface DashboardTask {
  id: string;
  title: string;
  priority: "low" | "medium" | "high";
  linkedLabel: string | null;
}

export interface DashboardNegotiation {
  id: string;
  slug: string;
  tenantName: string;
  unitNumber: string | null;
  stage: string;
  stageLabel: string;
  proposedRent: number | null;
  proposedRentLabel: string;
}

export interface DashboardLeaseExpiry {
  id: string;
  tenantName: string;
  unitNumber: string;
  endDate: string;
  daysRemaining: number;
}

export interface DashboardActivity {
  id: string;
  type: string;
  title: string;
  body: string | null;
  tenantName: string | null;
  opportunityTitle: string | null;
  occurredAt: Date;
  createdByName: string | null;
  linkedLabel: string;
}

async function fetchLatestTermsMap(opportunityIds: string[]) {
  if (opportunityIds.length === 0) {
    return new Map<
      string,
      {
        proposedRent: number | null;
        leaseTermMonths: number | null;
        rentFreeMonths: number | null;
      }
    >();
  }

  const rows = await db
    .select({
      opportunityId: opportunityTerms.opportunityId,
      proposedRent: opportunityTerms.proposedRent,
      leaseTermMonths: opportunityTerms.leaseTermMonths,
      rentFreeMonths: opportunityTerms.rentFreeMonths,
    })
    .from(opportunityTerms)
    .where(inArray(opportunityTerms.opportunityId, opportunityIds))
    .orderBy(desc(opportunityTerms.version));

  const map = new Map<
    string,
    {
      proposedRent: number | null;
      leaseTermMonths: number | null;
      rentFreeMonths: number | null;
    }
  >();
  for (const row of rows) {
    if (!map.has(row.opportunityId)) {
      map.set(row.opportunityId, {
        proposedRent: parseNumeric(row.proposedRent),
        leaseTermMonths: row.leaseTermMonths,
        rentFreeMonths: row.rentFreeMonths,
      });
    }
  }
  return map;
}

function countExpiringLeases(
  leaseRows: Array<{ endDate: string; status: string }>,
  withinDays: number
): number {
  return leaseRows.filter((lease) => {
    if (lease.status !== "active") return false;
    const days = daysUntilDate(lease.endDate);
    return days !== null && days >= 0 && days < withinDays;
  }).length;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [
    vacantUnits,
    negotiationRows,
    proposalCount,
    activePipelineRows,
    activeLeaseRows,
  ] = await Promise.all([
    db
      .select({ id: units.id })
      .from(units)
      .where(eq(units.status, "vacant")),
    db
      .select({ id: opportunities.id })
      .from(opportunities)
      .where(inArray(opportunities.stage, [...NEGOTIATION_STAGES])),
    db
      .select({ id: opportunities.id })
      .from(opportunities)
      .where(eq(opportunities.stage, "proposal")),
    db
      .select({ id: opportunities.id, stage: opportunities.stage })
      .from(opportunities)
      .where(notInArray(opportunities.stage, ["signed", "lost"])),
    db
      .select({
        endDate: leases.endDate,
        status: leases.status,
      })
      .from(leases)
      .where(eq(leases.status, "active")),
  ]);

  const pipelineIds = activePipelineRows.map((row) => row.id);
  const termsMap = await fetchLatestTermsMap(pipelineIds);

  let pipelineValue = 0;
  for (const id of pipelineIds) {
    const terms = termsMap.get(id);
    if (!terms) continue;
    const contractValue = calculateTotalContractValue(
      terms.proposedRent,
      terms.leaseTermMonths,
      terms.rentFreeMonths
    );
    if (contractValue !== null) {
      pipelineValue += contractValue;
    }
  }

  const renewalKeys = await db
    .select({
      tenantId: opportunities.tenantId,
      unitId: opportunityUnits.unitId,
    })
    .from(opportunities)
    .innerJoin(
      opportunityUnits,
      eq(opportunityUnits.opportunityId, opportunities.id)
    )
    .where(
      and(
        eq(opportunities.type, "renewal"),
        notInArray(opportunities.stage, ["signed", "lost"]),
        eq(opportunityUnits.status, "active")
      )
    );

  const renewalKeySet = new Set<string>();
  for (const row of renewalKeys) {
    if (row.tenantId && row.unitId) {
      renewalKeySet.add(`${row.tenantId}:${row.unitId}`);
    }
  }

  const activeLeaseMeta = await db
    .select({
      tenantId: leases.tenantId,
      unitId: leases.unitId,
      endDate: leases.endDate,
    })
    .from(leases)
    .where(eq(leases.status, "active"));

  let renewalsAtRisk = 0;
  for (const lease of activeLeaseMeta) {
    const days = daysUntilDate(lease.endDate);
    if (days === null || days < 0 || days >= 90) continue;
    if (!renewalKeySet.has(`${lease.tenantId}:${lease.unitId}`)) {
      renewalsAtRisk += 1;
    }
  }

  return {
    availableUnits: vacantUnits.length,
    activeNegotiations: negotiationRows.length,
    negotiationsInProposal: proposalCount.length,
    expiringLeases90: countExpiringLeases(activeLeaseRows, 90),
    criticalLeases30: countExpiringLeases(activeLeaseRows, 30),
    pipelineValue,
    pipelineOpportunityCount: activePipelineRows.length,
    renewalsAtRisk,
  };
}

export async function getTodayEvents(): Promise<DashboardEvent[]> {
  const now = new Date();
  const dayStart = startOfDay(now);
  const dayEnd = endOfDay(now);

  const rows = await db
    .select({
      id: events.id,
      title: events.title,
      type: events.type,
      startTime: events.startTime,
      endTime: events.endTime,
      tenantName: tenants.name,
      unitNumber: units.unitNumber,
    })
    .from(events)
    .leftJoin(tenants, eq(events.linkedTenantId, tenants.id))
    .leftJoin(units, eq(events.linkedUnitId, units.id))
    .where(
      and(gte(events.startTime, dayStart), lte(events.startTime, dayEnd))
    )
    .orderBy(asc(events.startTime))
    .limit(10);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    type: row.type,
    startTime: row.startTime,
    endTime: row.endTime,
    tenantName: row.tenantName,
    unitNumber: row.unitNumber,
  }));
}

function buildTaskLinkedLabel(input: {
  tenantName: string | null;
  opportunityTitle: string | null;
  unitNumber: string | null;
}): string | null {
  if (input.opportunityTitle) return input.opportunityTitle;
  if (input.tenantName) return input.tenantName;
  if (input.unitNumber) return `Unit ${input.unitNumber}`;
  return null;
}

export async function getTodayTasks(): Promise<DashboardTask[]> {
  const todayStr = format(new Date(), "yyyy-MM-dd");

  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      priority: tasks.priority,
      tenantName: tenants.name,
      opportunityTitle: opportunities.title,
      unitNumber: units.unitNumber,
    })
    .from(tasks)
    .leftJoin(tenants, eq(tasks.linkedTenantId, tenants.id))
    .leftJoin(
      opportunities,
      eq(tasks.linkedOpportunityId, opportunities.id)
    )
    .leftJoin(units, eq(tasks.linkedUnitId, units.id))
    .where(and(eq(tasks.dueDate, todayStr), ne(tasks.status, "done")))
    .orderBy(
      sql`case ${tasks.priority} when 'high' then 1 when 'medium' then 2 else 3 end`
    );

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    priority: row.priority,
    linkedLabel: buildTaskLinkedLabel({
      tenantName: row.tenantName,
      opportunityTitle: row.opportunityTitle,
      unitNumber: row.unitNumber,
    }),
  }));
}

export async function getActiveNegotiations(): Promise<DashboardNegotiation[]> {
  const rows = await db
    .select({
      id: opportunities.id,
      title: opportunities.title,
      stage: opportunities.stage,
      stageChangedAt: opportunities.stageChangedAt,
      tenantName: tenants.name,
    })
    .from(opportunities)
    .leftJoin(tenants, eq(opportunities.tenantId, tenants.id))
    .where(inArray(opportunities.stage, [...NEGOTIATION_STAGES]))
    .orderBy(asc(opportunities.stageChangedAt))
    .limit(5);

  const opportunityIds = rows.map((row) => row.id);

  const [termsMap, unitRows] = await Promise.all([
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
  ]);

  const unitMap = new Map(
    unitRows.map((row) => [row.opportunityId, row.unitNumber])
  );

  return rows.map((row) => {
    const proposedRent = termsMap.get(row.id)?.proposedRent ?? null;
    return {
      id: row.id,
      slug: getOpportunitySlug(row.title, row.id),
      tenantName: row.tenantName ?? row.title,
      unitNumber: unitMap.get(row.id) ?? null,
      stage: row.stage,
      stageLabel: opportunityStageLabel(row.stage),
      proposedRent,
      proposedRentLabel:
        proposedRent !== null
          ? `EGP ${proposedRent.toLocaleString("en-US")}/mo`
          : "—",
    };
  });
}

export async function getLeaseExpiries(): Promise<DashboardLeaseExpiry[]> {
  const rows = await db
    .select({
      id: leases.id,
      tenantName: tenants.name,
      unitNumber: units.unitNumber,
      endDate: leases.endDate,
    })
    .from(leases)
    .innerJoin(tenants, eq(leases.tenantId, tenants.id))
    .innerJoin(units, eq(leases.unitId, units.id))
    .where(eq(leases.status, "active"))
    .orderBy(asc(leases.endDate))
    .limit(5);

  return rows.map((row) => ({
    id: row.id,
    tenantName: row.tenantName,
    unitNumber: row.unitNumber,
    endDate: row.endDate,
    daysRemaining: daysUntilDate(row.endDate) ?? 0,
  }));
}

export async function getRecentActivity(): Promise<DashboardActivity[]> {
  const sevenDaysAgo = startOfDay(new Date());
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const rows = await db
    .select({
      id: activities.id,
      type: activities.type,
      title: activities.title,
      body: activities.body,
      occurredAt: activities.occurredAt,
      tenantName: tenants.name,
      opportunityTitle: opportunities.title,
      createdByName: users.fullName,
    })
    .from(activities)
    .leftJoin(tenants, eq(activities.linkedTenantId, tenants.id))
    .leftJoin(
      opportunities,
      eq(activities.linkedOpportunityId, opportunities.id)
    )
    .leftJoin(users, eq(activities.createdBy, users.id))
    .where(gte(activities.occurredAt, sevenDaysAgo))
    .orderBy(desc(activities.occurredAt))
    .limit(6);

  return rows.map((row) => {
    const linkedLabel =
      row.opportunityTitle ??
      row.tenantName ??
      row.title;

    return {
      id: row.id,
      type: row.type,
      title: row.title,
      body: truncateText(row.body, 100),
      tenantName: row.tenantName,
      opportunityTitle: row.opportunityTitle,
      occurredAt: row.occurredAt,
      createdByName: row.createdByName,
      linkedLabel,
    };
  });
}
