"use server";

import { db } from "@/lib/db";
import {
  opportunities,
  opportunityUnits,
  units,
  zones,
  leases,
} from "@/lib/db/schema";
import { eq, and, notInArray, inArray, asc, sql } from "drizzle-orm";
import { differenceInDays, startOfDay } from "date-fns";
import { getLeases } from "@/lib/actions/leases";
import { getOpportunities } from "@/lib/actions/opportunities";
import {
  ACTIVE_PIPELINE_STAGES,
  calculateTotalContractValue,
  type OpportunityStage,
} from "@/lib/opportunities/helpers";
import { opportunityStageLabel } from "@/lib/units/helpers";
import {
  buildCsvLines,
  formatCsvDate,
  formatCsvNumber,
  type ExpiryUrgency,
  type RenewalStatusKey,
  urgencySectionTitle,
} from "@/lib/reports/helpers";

export interface RentRollReportRow {
  unitNumber: string;
  zoneName: string;
  tenantName: string;
  monthlyRent: number | null;
  annualRent: number | null;
  leaseEndLabel: string;
  endDate: string;
  statusLabel: string;
}

export interface RentRollReportSummary {
  rows: RentRollReportRow[];
  totalMonthlyRent: number;
  totalAnnualRent: number;
}

export interface PipelineStageReportRow {
  stage: OpportunityStage;
  stageLabel: string;
  count: number;
  totalProposedRent: number;
  avgProposedRent: number;
  avgDaysInStage: number;
}

export interface PipelineDetailReportRow {
  tenantName: string;
  unitNumber: string | null;
  stage: string;
  stageLabel: string;
  typeLabel: string;
  proposedRent: number | null;
  proposedRentLabel: string;
  leaseTermMonths: number | null;
  leaseTermLabel: string;
  totalContractValue: number | null;
  totalContractValueLabel: string;
  assigneeName: string | null;
  expectedClose: string | null;
}

export interface PipelineReport {
  byStage: PipelineStageReportRow[];
  detail: PipelineDetailReportRow[];
  totalContractValue: number;
}

export interface LeaseExpiryReportRow {
  leaseId: string;
  unitNumber: string;
  tenantName: string;
  expiryDateLabel: string;
  endDate: string;
  daysRemaining: number;
  monthlyRent: number | null;
  monthlyRentLabel: string;
  renewalStatus: RenewalStatusKey;
}

export interface LeaseExpiryReport {
  critical: LeaseExpiryReportRow[];
  warning: LeaseExpiryReportRow[];
  upcoming: LeaseExpiryReportRow[];
}

export interface VacantUnitReportRow {
  unitNumber: string;
  zoneName: string;
  floor: string | null;
  areaSqm: number | null;
  daysVacant: number;
  activeInquiries: number;
}

export interface ExpiringVacancyRow {
  unitNumber: string;
  zoneName: string;
  tenantName: string;
  expiryDateLabel: string;
  daysRemaining: number;
  renewalStatus: RenewalStatusKey;
}

export interface VacancyReport {
  vacant: VacantUnitReportRow[];
  expiringWithin90: ExpiringVacancyRow[];
}

async function fetchRenewalInProgressKeys(): Promise<Set<string>> {
  const rows = await db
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

  const keys = new Set<string>();
  for (const row of rows) {
    if (row.tenantId && row.unitId) {
      keys.add(`${row.tenantId}:${row.unitId}`);
    }
  }
  return keys;
}

function renewalStatusForLease(
  tenantId: string,
  unitId: string,
  daysRemaining: number | null,
  renewalKeys: Set<string>
): RenewalStatusKey {
  if (daysRemaining === null || daysRemaining > 365) {
    return "na";
  }
  const key = `${tenantId}:${unitId}`;
  return renewalKeys.has(key) ? "in_progress" : "not_started";
}

export async function getRentRollData(): Promise<RentRollReportSummary> {
  const allLeases = await getLeases();
  const active = allLeases
    .filter((lease) => lease.status === "active")
    .sort((a, b) => a.unitNumber.localeCompare(b.unitNumber));

  let totalMonthlyRent = 0;
  let totalAnnualRent = 0;

  const rows: RentRollReportRow[] = active.map((lease) => {
    if (lease.monthlyRent !== null) {
      totalMonthlyRent += lease.monthlyRent;
    }
    if (lease.annualRent !== null) {
      totalAnnualRent += lease.annualRent;
    }

    return {
      unitNumber: lease.unitNumber,
      zoneName: lease.zoneName,
      tenantName: lease.tenantName,
      monthlyRent: lease.monthlyRent,
      annualRent: lease.annualRent,
      leaseEndLabel: lease.endDateLabel,
      endDate: lease.endDate,
      statusLabel: lease.uiStatus,
    };
  });

  return { rows, totalMonthlyRent, totalAnnualRent };
}

function isActiveOpportunity(stage: OpportunityStage): boolean {
  return stage !== "signed" && stage !== "lost";
}

export async function getPipelineReport(): Promise<PipelineReport> {
  const allOpps = await getOpportunities();
  const active = allOpps.filter((opp) => isActiveOpportunity(opp.stage));

  const stageMap = new Map<
    OpportunityStage,
    { count: number; totalRent: number; totalDays: number }
  >();

  for (const stage of ACTIVE_PIPELINE_STAGES) {
    stageMap.set(stage, { count: 0, totalRent: 0, totalDays: 0 });
  }

  const closeDateRows =
    active.length > 0
      ? await db
          .select({
            id: opportunities.id,
            expectedCloseDate: opportunities.expectedCloseDate,
          })
          .from(opportunities)
          .where(
            inArray(
              opportunities.id,
              active.map((opp) => opp.id)
            )
          )
      : [];

  const closeDateMap = new Map(
    closeDateRows.map((row) => [row.id, row.expectedCloseDate])
  );

  let totalContractValue = 0;
  const detail: PipelineDetailReportRow[] = [];

  for (const opp of active) {
    const bucket = stageMap.get(opp.stage);
    if (bucket) {
      bucket.count += 1;
      bucket.totalRent += opp.proposedRent ?? 0;
      bucket.totalDays += opp.daysInStage;
    }

    const terms = opp.latestTerms;
    const contractValue = terms
      ? calculateTotalContractValue(
          terms.proposedRent,
          terms.leaseTermMonths,
          terms.rentFreeMonths
        )
      : null;

    if (contractValue !== null) {
      totalContractValue += contractValue;
    }

    detail.push({
      tenantName: opp.tenantName,
      unitNumber: opp.primaryUnitNumber,
      stage: opp.stage,
      stageLabel: opportunityStageLabel(opp.stage),
      typeLabel: opp.type,
      proposedRent: opp.proposedRent,
      proposedRentLabel:
        opp.proposedRent !== null
          ? `EGP ${Math.round(opp.proposedRent).toLocaleString("en-US")}/mo`
          : "—",
      leaseTermMonths: terms?.leaseTermMonths ?? null,
      leaseTermLabel: terms?.leaseTermMonths
        ? `${terms.leaseTermMonths} months`
        : "—",
      totalContractValue: contractValue,
      totalContractValueLabel:
        contractValue !== null
          ? `EGP ${Math.round(contractValue).toLocaleString("en-US")}`
          : "—",
      assigneeName: opp.assigneeName,
      expectedClose: closeDateMap.get(opp.id)
        ? formatCsvDate(closeDateMap.get(opp.id))
        : null,
    });
  }

  const byStage: PipelineStageReportRow[] = ACTIVE_PIPELINE_STAGES.map(
    (stage) => {
      const bucket = stageMap.get(stage)!;
      return {
        stage,
        stageLabel: opportunityStageLabel(stage),
        count: bucket.count,
        totalProposedRent: bucket.totalRent,
        avgProposedRent:
          bucket.count > 0 ? Math.round(bucket.totalRent / bucket.count) : 0,
        avgDaysInStage:
          bucket.count > 0 ? Math.round(bucket.totalDays / bucket.count) : 0,
      };
    }
  ).filter((row) => row.count > 0);

  return {
    byStage,
    detail: detail.sort((a, b) =>
      a.stage.localeCompare(b.stage) || a.tenantName.localeCompare(b.tenantName)
    ),
    totalContractValue,
  };
}

export async function getLeaseExpiryReport(): Promise<LeaseExpiryReport> {
  const renewalKeys = await fetchRenewalInProgressKeys();

  const leaseMeta = await db
    .select({
      id: leases.id,
      tenantId: leases.tenantId,
      unitId: leases.unitId,
    })
    .from(leases)
    .where(eq(leases.status, "active"));

  const metaMap = new Map(leaseMeta.map((row) => [row.id, row]));

  const critical: LeaseExpiryReportRow[] = [];
  const warning: LeaseExpiryReportRow[] = [];
  const upcoming: LeaseExpiryReportRow[] = [];

  const activeLeases = (await getLeases()).filter(
    (lease) => lease.status === "active"
  );

  for (const lease of activeLeases) {
    const daysRemaining = lease.daysRemaining;
    if (daysRemaining === null || daysRemaining < 0 || daysRemaining > 365) {
      continue;
    }

    const meta = metaMap.get(lease.id);
    const item: LeaseExpiryReportRow = {
      leaseId: lease.id,
      unitNumber: lease.unitNumber,
      tenantName: lease.tenantName,
      expiryDateLabel: formatCsvDate(lease.endDate),
      endDate: lease.endDate,
      daysRemaining,
      monthlyRent: lease.monthlyRent,
      monthlyRentLabel:
        lease.monthlyRent !== null
          ? `EGP ${Math.round(lease.monthlyRent).toLocaleString("en-US")}`
          : "—",
      renewalStatus: meta
        ? renewalStatusForLease(
            meta.tenantId,
            meta.unitId,
            daysRemaining,
            renewalKeys
          )
        : "not_started",
    };

    if (daysRemaining < 60) {
      critical.push(item);
    } else if (daysRemaining <= 180) {
      warning.push(item);
    } else {
      upcoming.push(item);
    }
  }

  critical.sort((a, b) => a.daysRemaining - b.daysRemaining);
  warning.sort((a, b) => a.daysRemaining - b.daysRemaining);
  upcoming.sort((a, b) => a.daysRemaining - b.daysRemaining);

  return { critical, warning, upcoming };
}

export async function getVacancyReport(): Promise<VacancyReport> {
  const renewalKeys = await fetchRenewalInProgressKeys();
  const today = startOfDay(new Date());

  const vacantRows = await db
    .select({
      unitNumber: units.unitNumber,
      zoneName: zones.name,
      floor: units.floor,
      areaSqm: units.areaSqm,
      updatedAt: units.updatedAt,
      unitId: units.id,
    })
    .from(units)
    .innerJoin(zones, eq(units.zoneId, zones.id))
    .where(eq(units.status, "vacant"))
    .orderBy(asc(units.unitNumber));

  const inquiryStages: OpportunityStage[] = ["inquiry", "qualified"];

  const inquiryCounts = await db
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
        inArray(opportunities.stage, inquiryStages),
        eq(opportunityUnits.status, "active")
      )
    )
    .groupBy(opportunityUnits.unitId);

  const inquiryMap = new Map(
    inquiryCounts.map((row) => [row.unitId, Number(row.count)])
  );

  const vacant: VacantUnitReportRow[] = vacantRows.map((row) => ({
    unitNumber: row.unitNumber,
    zoneName: row.zoneName,
    floor: row.floor,
    areaSqm: row.areaSqm ? Number(row.areaSqm) : null,
    daysVacant: Math.max(
      0,
      differenceInDays(today, startOfDay(row.updatedAt))
    ),
    activeInquiries: inquiryMap.get(row.unitId) ?? 0,
  }));

  const expiringLeases = await getLeases({
    status: "expiring",
    expiringWithinDays: 90,
  });

  const leaseMeta = await db
    .select({
      id: leases.id,
      tenantId: leases.tenantId,
      unitId: leases.unitId,
    })
    .from(leases)
    .where(eq(leases.status, "active"));

  const leaseLookup = new Map(leaseMeta.map((l) => [l.id, l]));

  const expiringWithin90: ExpiringVacancyRow[] = expiringLeases
    .filter((lease) => lease.status === "active")
    .map((lease) => {
      const meta = leaseLookup.get(lease.id);
      return {
        unitNumber: lease.unitNumber,
        zoneName: lease.zoneName,
        tenantName: lease.tenantName,
        expiryDateLabel: lease.endDateLabel,
        daysRemaining: lease.daysRemaining ?? 0,
        renewalStatus: meta
          ? renewalStatusForLease(
              meta.tenantId,
              meta.unitId,
              lease.daysRemaining,
              renewalKeys
            )
          : ("not_started" as RenewalStatusKey),
      };
    })
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return { vacant, expiringWithin90 };
}

export async function exportPipelineCSV(): Promise<string> {
  const { detail } = await getPipelineReport();

  const header = [
    "Tenant",
    "Unit",
    "Stage",
    "Type",
    "Proposed Rent (EGP/mo)",
    "Lease Term (months)",
    "Total Contract Value (EGP)",
    "Assigned To",
    "Expected Close",
  ];

  const dataRows = detail.map((row) => [
    row.tenantName,
    row.unitNumber ?? "",
    row.stageLabel,
    row.typeLabel,
    formatCsvNumber(row.proposedRent),
    row.leaseTermMonths !== null ? String(row.leaseTermMonths) : "",
    formatCsvNumber(row.totalContractValue),
    row.assigneeName ?? "",
    row.expectedClose ?? "",
  ]);

  return buildCsvLines([header, ...dataRows]);
}

export async function exportExpiryCSV(
  urgency: ExpiryUrgency
): Promise<string> {
  const report = await getLeaseExpiryReport();
  const section =
    urgency === "critical"
      ? report.critical
      : urgency === "warning"
        ? report.warning
        : report.upcoming;

  const header = [
    "Unit",
    "Tenant",
    "Expiry Date",
    "Days Remaining",
    "Monthly Rent (EGP)",
    "Renewal Status",
  ];

  const dataRows = section.map((row) => [
    row.unitNumber,
    row.tenantName,
    row.expiryDateLabel,
    String(row.daysRemaining),
    formatCsvNumber(row.monthlyRent),
    row.renewalStatus === "in_progress"
      ? "Renewal in progress"
      : row.renewalStatus === "not_started"
        ? "No renewal started"
        : "N/A",
  ]);

  const titleRow = [`${urgencySectionTitle(urgency)}`];
  return buildCsvLines([titleRow, header, ...dataRows]);
}
