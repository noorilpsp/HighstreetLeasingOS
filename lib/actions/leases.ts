"use server";

import { db } from "@/lib/db";
import {
  leases,
  leaseTerms,
  units,
  zones,
  tenants,
  contacts,
  opportunities,
} from "@/lib/db/schema";
import {
  eq,
  and,
  or,
  ilike,
  asc,
  desc,
  inArray,
} from "drizzle-orm";
import { format } from "date-fns";
import { parseNumeric, getOpportunitySlug, mapContactRoleLabel } from "@/lib/opportunities/helpers";
import {
  buildCsvLines,
  formatCsvDate,
  formatCsvNumber,
} from "@/lib/reports/helpers";
import {
  formatDateLabel,
  formatMonthlyRent,
  opportunityStageLabel,
} from "@/lib/units/helpers";
import {
  type LeaseStatusDb,
  type LeaseStatusFilter,
  type ExpiryColor,
  mapDbStatusToUi,
  mapUiStatusToDb,
  calculateTermYears,
  getExpiryColorKey,
  getExpiryText,
  computeDaysRemaining,
  formatLeaseCurrency,
  escapeCsvValue,
} from "@/lib/leases/helpers";

export interface LeaseListItem {
  id: string;
  unitNumber: string;
  zoneId: string;
  zoneName: string;
  floor: string | null;
  tenantName: string;
  tenantCategory: string | null;
  startDate: string;
  startDateLabel: string;
  endDate: string;
  endDateLabel: string;
  monthlyRent: number | null;
  monthlyRentLabel: string | null;
  annualRent: number | null;
  annualRentLabel: string | null;
  termYears: number | null;
  status: LeaseStatusDb;
  uiStatus: ReturnType<typeof mapDbStatusToUi>;
  daysRemaining: number | null;
  expiryColor: ExpiryColor;
  expiryText: string;
}

export interface LeaseSummary {
  total: number;
  active: number;
  expired: number;
  pending: number;
  terminated: number;
  totalMonthlyRent: number;
  totalAnnualRent: number;
  expiringWithin60: number;
  expiringWithin90: number;
  expiringWithin180: number;
}

export interface LeaseTermRecord {
  id: string;
  periodLabel: string | null;
  monthlyRent: number | null;
  monthlyRentLabel: string | null;
  startDate: string | null;
  startDateLabel: string | null;
  endDate: string | null;
  endDateLabel: string | null;
}

export interface LeaseDetailUnit {
  id: string;
  unitNumber: string;
  zoneName: string;
  floor: string | null;
  areaSqm: number | null;
}

export interface LeaseDetailTenant {
  id: string;
  name: string;
  tradeName: string | null;
  category: string | null;
  primaryContact: {
    name: string;
    role: string | null;
    phone: string | null;
    email: string | null;
  } | null;
}

export interface LeaseDetailOpportunity {
  id: string;
  slug: string;
  title: string;
  stage: string;
  stageLabel: string;
}

export interface LeaseDetail {
  id: string;
  unit: LeaseDetailUnit;
  tenant: LeaseDetailTenant;
  startDate: string;
  startDateLabel: string;
  endDate: string;
  endDateLabel: string;
  status: LeaseStatusDb;
  uiStatus: ReturnType<typeof mapDbStatusToUi>;
  terms: LeaseTermRecord[];
  linkedOpportunity: LeaseDetailOpportunity | null;
}

export interface RentRollRow {
  unitNumber: string;
  zoneName: string;
  tenantName: string;
  tenantCategory: string | null;
  startDate: string;
  startDateLabel: string;
  endDate: string;
  endDateLabel: string;
  monthlyRent: number | null;
  annualRent: number | null;
  termYears: number | null;
  daysRemaining: number | null;
  status: LeaseStatusDb;
  uiStatus: ReturnType<typeof mapDbStatusToUi>;
}

export interface LeaseZoneOption {
  id: string;
  name: string;
}

async function fetchLatestRentMap(leaseIds: string[]) {
  if (leaseIds.length === 0) {
    return new Map<string, number | null>();
  }

  const rows = await db
    .select({
      leaseId: leaseTerms.leaseId,
      monthlyRent: leaseTerms.monthlyRent,
      startDate: leaseTerms.startDate,
      createdAt: leaseTerms.createdAt,
    })
    .from(leaseTerms)
    .where(inArray(leaseTerms.leaseId, leaseIds))
    .orderBy(desc(leaseTerms.startDate), desc(leaseTerms.createdAt));

  const map = new Map<string, number | null>();
  for (const row of rows) {
    if (!map.has(row.leaseId)) {
      map.set(row.leaseId, parseNumeric(row.monthlyRent));
    }
  }
  return map;
}

function mapLeaseRow(
  row: {
    id: string;
    unitNumber: string;
    zoneId: string;
    zoneName: string;
    floor: string | null;
    tenantName: string;
    tenantCategory: string | null;
    startDate: string;
    endDate: string;
    status: LeaseStatusDb;
  },
  monthlyRent: number | null
): LeaseListItem {
  const daysRemaining = computeDaysRemaining(
    row.status,
    row.startDate,
    row.endDate
  );
  const expiryColor = getExpiryColorKey(daysRemaining, row.status);
  const annualRent = monthlyRent !== null ? monthlyRent * 12 : null;

  return {
    id: row.id,
    unitNumber: row.unitNumber,
    zoneId: row.zoneId,
    zoneName: row.zoneName,
    floor: row.floor,
    tenantName: row.tenantName,
    tenantCategory: row.tenantCategory,
    startDate: row.startDate,
    startDateLabel: formatDateLabel(row.startDate) ?? row.startDate,
    endDate: row.endDate,
    endDateLabel: formatDateLabel(row.endDate) ?? row.endDate,
    monthlyRent,
    monthlyRentLabel: formatMonthlyRent(
      monthlyRent !== null ? String(monthlyRent) : null
    ),
    annualRent,
    annualRentLabel:
      annualRent !== null ? `${formatLeaseCurrency(annualRent)}/yr` : null,
    termYears: calculateTermYears(row.startDate, row.endDate),
    status: row.status,
    uiStatus: mapDbStatusToUi(row.status),
    daysRemaining,
    expiryColor,
    expiryText: getExpiryText({ status: row.status, daysRemaining }),
  };
}

async function fetchLeaseRows(filters?: {
  status?: LeaseStatusFilter;
  search?: string;
  zoneId?: string;
  expiringWithinDays?: number;
}) {
  const conditions = [];

  if (filters?.zoneId && filters.zoneId !== "all") {
    conditions.push(eq(units.zoneId, filters.zoneId));
  }

  if (filters?.search?.trim()) {
    const pattern = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(units.unitNumber, pattern),
        ilike(tenants.name, pattern),
        ilike(zones.name, pattern)
      )
    );
  }

  if (filters?.status && filters.status !== ("all" as LeaseStatusFilter)) {
    if (filters.status === "expiring") {
      conditions.push(eq(leases.status, "active"));
    } else {
      const dbStatus = mapUiStatusToDb(filters.status);
      if (dbStatus) {
        conditions.push(eq(leases.status, dbStatus));
      }
    }
  }

  const rows = await db
    .select({
      id: leases.id,
      unitNumber: units.unitNumber,
      zoneId: zones.id,
      zoneName: zones.name,
      floor: units.floor,
      tenantName: tenants.name,
      tenantCategory: tenants.category,
      startDate: leases.startDate,
      endDate: leases.endDate,
      status: leases.status,
    })
    .from(leases)
    .innerJoin(units, eq(leases.unitId, units.id))
    .innerJoin(zones, eq(units.zoneId, zones.id))
    .innerJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(leases.endDate));

  const rentMap = await fetchLatestRentMap(rows.map((row) => row.id));

  let items = rows.map((row) =>
    mapLeaseRow(row, rentMap.get(row.id) ?? null)
  );

  if (filters?.status === "expiring" || filters?.expiringWithinDays) {
    const withinDays = filters.expiringWithinDays ?? 90;
    items = items.filter(
      (lease) =>
        lease.status === "active" &&
        lease.daysRemaining !== null &&
        lease.daysRemaining >= 0 &&
        lease.daysRemaining < withinDays
    );
  }

  return items;
}

export async function getLeases(filters?: {
  status?: LeaseStatusFilter;
  search?: string;
  zoneId?: string;
  expiringWithinDays?: number;
}): Promise<LeaseListItem[]> {
  return fetchLeaseRows(filters);
}

export async function getLeaseSummary(
  leasesList?: LeaseListItem[]
): Promise<LeaseSummary> {
  const list = leasesList ?? (await getLeases());

  let totalMonthlyRent = 0;

  for (const lease of list) {
    if (lease.status === "active" && lease.monthlyRent !== null) {
      totalMonthlyRent += lease.monthlyRent;
    }
  }

  const activeLeases = list.filter((lease) => lease.status === "active");

  const countExpiring = (days: number) =>
    activeLeases.filter(
      (lease) =>
        lease.daysRemaining !== null &&
        lease.daysRemaining >= 0 &&
        lease.daysRemaining < days
    ).length;

  return {
    total: list.length,
    active: list.filter((lease) => lease.uiStatus === "active").length,
    expired: list.filter((lease) => lease.uiStatus === "expired").length,
    pending: list.filter((lease) => lease.uiStatus === "pending").length,
    terminated: list.filter((lease) => lease.uiStatus === "terminated").length,
    totalMonthlyRent,
    totalAnnualRent: totalMonthlyRent * 12,
    expiringWithin60: countExpiring(60),
    expiringWithin90: countExpiring(90),
    expiringWithin180: countExpiring(180),
  };
}

export async function getLeaseZones(): Promise<LeaseZoneOption[]> {
  const rows = await db
    .selectDistinct({
      id: zones.id,
      name: zones.name,
    })
    .from(zones)
    .innerJoin(units, eq(units.zoneId, zones.id))
    .innerJoin(leases, eq(leases.unitId, units.id))
    .orderBy(asc(zones.name));

  return rows;
}

export async function getLeaseById(id: string): Promise<LeaseDetail | null> {
  const [row] = await db
    .select({
      id: leases.id,
      startDate: leases.startDate,
      endDate: leases.endDate,
      status: leases.status,
      opportunityId: leases.opportunityId,
      unitId: units.id,
      unitNumber: units.unitNumber,
      zoneName: zones.name,
      floor: units.floor,
      areaSqm: units.areaSqm,
      tenantId: tenants.id,
      tenantName: tenants.name,
      tenantTradeName: tenants.tradeName,
      tenantCategory: tenants.category,
    })
    .from(leases)
    .innerJoin(units, eq(leases.unitId, units.id))
    .innerJoin(zones, eq(units.zoneId, zones.id))
    .innerJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(eq(leases.id, id))
    .limit(1);

  if (!row) return null;

  const [termRows, primaryContact, linkedOpportunity] = await Promise.all([
    db
      .select({
        id: leaseTerms.id,
        periodLabel: leaseTerms.periodLabel,
        monthlyRent: leaseTerms.monthlyRent,
        startDate: leaseTerms.startDate,
        endDate: leaseTerms.endDate,
      })
      .from(leaseTerms)
      .where(eq(leaseTerms.leaseId, id))
      .orderBy(asc(leaseTerms.startDate)),
    db
      .select({
        name: contacts.name,
        role: contacts.role,
        phone: contacts.phone,
        email: contacts.email,
      })
      .from(contacts)
      .where(
        and(eq(contacts.tenantId, row.tenantId), eq(contacts.isPrimary, true))
      )
      .limit(1)
      .then((rows) => rows[0] ?? null),
    row.opportunityId
      ? db
          .select({
            id: opportunities.id,
            title: opportunities.title,
            stage: opportunities.stage,
          })
          .from(opportunities)
          .where(eq(opportunities.id, row.opportunityId))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      : Promise.resolve(null),
  ]);

  return {
    id: row.id,
    unit: {
      id: row.unitId,
      unitNumber: row.unitNumber,
      zoneName: row.zoneName,
      floor: row.floor,
      areaSqm: row.areaSqm ? Number(row.areaSqm) : null,
    },
    tenant: {
      id: row.tenantId,
      name: row.tenantName,
      tradeName: row.tenantTradeName,
      category: row.tenantCategory,
      primaryContact: primaryContact
        ? {
            name: primaryContact.name,
            role: mapContactRoleLabel(primaryContact.role),
            phone: primaryContact.phone,
            email: primaryContact.email,
          }
        : null,
    },
    startDate: row.startDate,
    startDateLabel: formatDateLabel(row.startDate) ?? row.startDate,
    endDate: row.endDate,
    endDateLabel: formatDateLabel(row.endDate) ?? row.endDate,
    status: row.status,
    uiStatus: mapDbStatusToUi(row.status),
    terms: termRows.map((term) => ({
      id: term.id,
      periodLabel: term.periodLabel,
      monthlyRent: parseNumeric(term.monthlyRent),
      monthlyRentLabel: formatMonthlyRent(term.monthlyRent),
      startDate: term.startDate,
      startDateLabel: term.startDate
        ? formatDateLabel(term.startDate)
        : null,
      endDate: term.endDate,
      endDateLabel: term.endDate ? formatDateLabel(term.endDate) : null,
    })),
    linkedOpportunity: linkedOpportunity
      ? {
          id: linkedOpportunity.id,
          slug: getOpportunitySlug(linkedOpportunity.title, linkedOpportunity.id),
          title: linkedOpportunity.title,
          stage: linkedOpportunity.stage,
          stageLabel: opportunityStageLabel(linkedOpportunity.stage),
        }
      : null,
  };
}

export async function getRentRoll(): Promise<RentRollRow[]> {
  const rows = await db
    .select({
      unitNumber: units.unitNumber,
      zoneName: zones.name,
      tenantName: tenants.name,
      tenantCategory: tenants.category,
      startDate: leases.startDate,
      endDate: leases.endDate,
      status: leases.status,
      leaseId: leases.id,
    })
    .from(leases)
    .innerJoin(units, eq(leases.unitId, units.id))
    .innerJoin(zones, eq(units.zoneId, zones.id))
    .innerJoin(tenants, eq(leases.tenantId, tenants.id))
    .where(eq(leases.status, "active"))
    .orderBy(asc(units.unitNumber));

  const rentMap = await fetchLatestRentMap(rows.map((row) => row.leaseId));

  return rows.map((row) => {
    const monthlyRent = rentMap.get(row.leaseId) ?? null;
    const daysRemaining = computeDaysRemaining(
      row.status,
      row.startDate,
      row.endDate
    );

    return {
      unitNumber: row.unitNumber,
      zoneName: row.zoneName,
      tenantName: row.tenantName,
      tenantCategory: row.tenantCategory,
      startDate: row.startDate,
      startDateLabel: formatDateLabel(row.startDate) ?? row.startDate,
      endDate: row.endDate,
      endDateLabel: formatDateLabel(row.endDate) ?? row.endDate,
      monthlyRent,
      annualRent: monthlyRent !== null ? monthlyRent * 12 : null,
      termYears: calculateTermYears(row.startDate, row.endDate),
      daysRemaining,
      status: row.status,
      uiStatus: mapDbStatusToUi(row.status),
    };
  });
}

export async function exportRentRoll(): Promise<string> {
  const rows = await getRentRoll();

  const headers = [
    "Unit",
    "Zone",
    "Tenant",
    "Category",
    "Lease Start",
    "Lease End",
    "Monthly Rent (EGP)",
    "Annual Rent (EGP)",
    "Term (Years)",
    "Days Remaining",
    "Status",
  ];

  let totalMonthly = 0;
  let totalAnnual = 0;

  const dataRows = rows.map((row) => {
    if (row.monthlyRent !== null) totalMonthly += row.monthlyRent;
    if (row.annualRent !== null) totalAnnual += row.annualRent;

    return [
      row.unitNumber,
      row.zoneName,
      row.tenantName,
      row.tenantCategory ?? "",
      formatCsvDate(row.startDate),
      formatCsvDate(row.endDate),
      formatCsvNumber(row.monthlyRent),
      formatCsvNumber(row.annualRent),
      row.termYears !== null ? String(row.termYears) : "",
      row.daysRemaining !== null ? String(row.daysRemaining) : "",
      row.uiStatus,
    ];
  });

  const totalsRow = [
    "TOTAL",
    "",
    "",
    "",
    "",
    "",
    formatCsvNumber(totalMonthly),
    formatCsvNumber(totalAnnual),
    "",
    "",
    "",
  ];

  return buildCsvLines([
    ["LeasingOS — Rent Roll"],
    [`Generated: ${format(new Date(), "dd/MM/yyyy")}`],
    ["All amounts in EGP"],
    [],
    headers,
    ...dataRows,
    totalsRow,
  ]);
}
