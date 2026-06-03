import { format, parseISO } from "date-fns";
import { escapeCsvValue } from "@/lib/leases/helpers";
import { opportunityStageLabel } from "@/lib/units/helpers";
import type { OpportunityStage } from "@/lib/opportunities/helpers";

export type ExpiryUrgency = "critical" | "warning" | "upcoming";

export type RenewalStatusKey = "in_progress" | "not_started" | "na";

export function formatCsvDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  try {
    return format(parseISO(dateStr), "dd/MM/yyyy");
  } catch {
    return dateStr;
  }
}

export function formatCsvNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "";
  return String(Math.round(value));
}

export function formatReportCurrency(amount: number | null): string {
  if (amount === null || Number.isNaN(amount)) return "—";
  return `EGP ${Math.round(amount).toLocaleString("en-US")}`;
}

export function renewalStatusLabel(status: RenewalStatusKey): string {
  switch (status) {
    case "in_progress":
      return "Renewal in progress";
    case "not_started":
      return "No renewal started";
    case "na":
      return "N/A";
  }
}

export function renewalStatusColor(status: RenewalStatusKey): string {
  switch (status) {
    case "in_progress":
      return "#16a34a";
    case "not_started":
      return "#dc2626";
    case "na":
      return "var(--text-secondary)";
  }
}

export function stageLabelForReport(stage: OpportunityStage): string {
  return opportunityStageLabel(stage);
}

export function buildCsvLines(rows: string[][]): string {
  return rows.map((row) => row.map((cell) => escapeCsvValue(cell)).join(",")).join("\n");
}

export function urgencySectionTitle(urgency: ExpiryUrgency): string {
  switch (urgency) {
    case "critical":
      return "Critical (< 60 days)";
    case "warning":
      return "Warning (60–180 days)";
    case "upcoming":
      return "Upcoming (180–365 days)";
  }
}

export function urgencyHeaderColor(urgency: ExpiryUrgency): string {
  switch (urgency) {
    case "critical":
      return "#dc2626";
    case "warning":
      return "#f59e0b";
    case "upcoming":
      return "#6b7280";
  }
}
