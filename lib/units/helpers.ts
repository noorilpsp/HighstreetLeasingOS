import { format, parseISO, differenceInDays, startOfDay } from "date-fns";

export type DbUnitStatus =
  | "vacant"
  | "occupied"
  | "under_negotiation"
  | "under_fitout"
  | "reserved";

export type UnitUiStatus =
  | "vacant"
  | "occupied"
  | "under-negotiation"
  | "under-fitout"
  | "reserved"
  | "active"
  | "expired"
  | "lost"
  | "signed";

export function dbStatusToUiStatus(status: DbUnitStatus): UnitUiStatus {
  switch (status) {
    case "under_negotiation":
      return "under-negotiation";
    case "under_fitout":
      return "under-fitout";
    case "reserved":
      return "reserved";
    default:
      return status as UnitUiStatus;
  }
}

export function uiStatusToDbStatus(
  status: string
): DbUnitStatus | undefined {
  switch (status) {
    case "all":
      return undefined;
    case "under-negotiation":
      return "under_negotiation";
    case "under-fitout":
      return "under_fitout";
    case "vacant":
    case "occupied":
    case "reserved":
      return status;
    default:
      return undefined;
  }
}

export function unitNumberToSlug(unitNumber: string): string {
  return unitNumber.toLowerCase();
}

export function formatDateLabel(dateStr: string | null): string | null {
  if (!dateStr) return null;
  return format(parseISO(dateStr), "dd MMM yyyy");
}

export function formatMonthYear(dateStr: string | null): string | null {
  if (!dateStr) return null;
  return format(parseISO(dateStr), "MMM yyyy");
}

export function daysUntilDate(dateStr: string | null): number | null {
  if (!dateStr) return null;
  return differenceInDays(startOfDay(parseISO(dateStr)), startOfDay(new Date()));
}

export function getLeaseExpiryColor(daysRemaining: number | null): string {
  if (daysRemaining === null) return "var(--text-secondary)";
  if (daysRemaining < 60) return "#dc2626";
  if (daysRemaining <= 180) return "#f59e0b";
  return "var(--text-secondary)";
}

export function formatMonthlyRent(rent: string | null): string | null {
  if (!rent) return null;
  const amount = Number(rent);
  if (Number.isNaN(amount)) return null;
  return `EGP ${amount.toLocaleString("en-US")}/mo`;
}

export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 14) return "1 week ago";
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return format(date, "dd MMM yyyy");
}

export function formatTaskDueLabel(dueDate: string | null): string {
  if (!dueDate) return "No due date";
  const days = daysUntilDate(dueDate);
  if (days === null) return "No due date";
  if (days < 0) return `${Math.abs(days)} days overdue`;
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}

export function opportunityStageLabel(
  stage: string
): string {
  return stage
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
