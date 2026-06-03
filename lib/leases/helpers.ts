import { daysUntilDate } from "@/lib/units/helpers";

export type LeaseStatusDb =
  | "active"
  | "expired"
  | "terminated"
  | "pending_commencement";

export type LeaseStatusUI = "active" | "expired" | "pending" | "terminated";

export type LeaseStatusFilter =
  | LeaseStatusUI
  | "expiring";

export type ExpiryColor = "red" | "amber" | "gray";

export function mapDbStatusToUi(status: LeaseStatusDb): LeaseStatusUI {
  if (status === "pending_commencement") return "pending";
  return status;
}

export function mapUiStatusToDb(
  status: LeaseStatusUI
): LeaseStatusDb | undefined {
  if (status === "pending") return "pending_commencement";
  return status;
}

export function calculateTermYears(
  startDate: string,
  endDate: string
): number | null {
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }
  const years =
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
  return Math.round(years * 10) / 10;
}

export function getExpiryColorKey(
  daysRemaining: number | null,
  status: LeaseStatusDb
): ExpiryColor {
  if (daysRemaining === null) return "gray";
  if (status === "expired" || status === "terminated") return "gray";
  if (status === "pending_commencement") {
    if (daysRemaining < 60) return "red";
    if (daysRemaining <= 180) return "amber";
    return "gray";
  }
  if (daysRemaining < 0) return "gray";
  if (daysRemaining < 60) return "red";
  if (daysRemaining <= 180) return "amber";
  return "gray";
}

export function getExpiryColorCss(color: ExpiryColor): string {
  switch (color) {
    case "red":
      return "#dc2626";
    case "amber":
      return "#f59e0b";
    case "gray":
      return "var(--text-secondary)";
  }
}

export function getExpiryText(input: {
  status: LeaseStatusDb;
  daysRemaining: number | null;
}): string {
  const { status, daysRemaining } = input;

  if (status === "pending_commencement") {
    if (daysRemaining === null) return "Pending";
    if (daysRemaining === 0) return "Starts today";
    if (daysRemaining < 0) return `Started ${Math.abs(daysRemaining)} days ago`;
    return `Starts in ${daysRemaining} days`;
  }

  if (status === "expired" || status === "terminated") {
    if (daysRemaining === null) return status === "expired" ? "Expired" : "Terminated";
    if (daysRemaining >= 0) return status === "expired" ? "Expired" : "Terminated";
    return `Expired ${Math.abs(daysRemaining)} days ago`;
  }

  if (daysRemaining === null) return "N/A";
  if (daysRemaining === 0) return "Expires today";
  if (daysRemaining < 0) {
    return `Expired ${Math.abs(daysRemaining)} days ago`;
  }
  return `${daysRemaining} days left`;
}

export function computeDaysRemaining(
  status: LeaseStatusDb,
  startDate: string,
  endDate: string
): number | null {
  if (status === "pending_commencement") {
    return daysUntilDate(startDate);
  }
  return daysUntilDate(endDate);
}

export function formatLeaseCurrency(amount: number | null): string {
  if (amount === null || Number.isNaN(amount)) return "—";
  return `EGP ${amount.toLocaleString("en-US")}`;
}

export function buildLeasesUrl(params: {
  status?: string;
  zoneId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params.zoneId && params.zoneId !== "all") {
    query.set("zoneId", params.zoneId);
  }
  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }
  const value = query.toString();
  return value ? `/leases?${value}` : "/leases";
}

export function escapeCsvValue(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const stringValue = String(value);
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
}
