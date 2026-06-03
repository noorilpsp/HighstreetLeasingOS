import {
  differenceInDays,
  format,
  parseISO,
  startOfDay,
  isBefore,
  addDays,
} from "date-fns";

export type OpportunityStage =
  | "inquiry"
  | "qualified"
  | "site_visit"
  | "proposal"
  | "negotiation"
  | "loi"
  | "legal"
  | "signed"
  | "lost";

export type OpportunityTypeDb =
  | "new"
  | "renewal"
  | "expansion"
  | "relocation";

export type OpportunityTypeUI =
  | "NEW"
  | "RENEWAL"
  | "EXPANSION"
  | "RELOCATION";

const OPPORTUNITY_SLUG_ALIASES: Record<string, string> = {
  "starbucks-renewal": "55555555-5555-4555-8555-555555555509",
  "opp-9": "55555555-5555-4555-8555-555555555509",
  "nike-proposal": "55555555-5555-4555-8555-555555555507",
  "opp-7": "55555555-5555-4555-8555-555555555507",
  "pottery-barn": "55555555-5555-4555-8555-555555555501",
  "opp-1": "55555555-5555-4555-8555-555555555501",
};

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function slugifyOpportunityTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[—–]/g, "-")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getOpportunitySlug(title: string, id: string): string {
  const alias = Object.entries(OPPORTUNITY_SLUG_ALIASES).find(
    ([, uuid]) => uuid === id
  );
  if (alias) return alias[0];
  return slugifyOpportunityTitle(title);
}

export function resolveOpportunityIdFromSlug(slug: string): string | null {
  return OPPORTUNITY_SLUG_ALIASES[slug.toLowerCase()] ?? null;
}

export function dbTypeToUiType(type: OpportunityTypeDb): OpportunityTypeUI {
  return type.toUpperCase() as OpportunityTypeUI;
}

export function formatShortDueDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  return format(parseISO(dateStr), "MMM d");
}

export function calculateDaysInStage(stageChangedAt: Date): number {
  return Math.max(
    0,
    differenceInDays(startOfDay(new Date()), startOfDay(stageChangedAt))
  );
}

export function formatCurrency(amount: number): string {
  return `EGP ${amount.toLocaleString("en-US")}`;
}

export function formatMonthlyRentAmount(amount: number | null): string | null {
  if (amount === null || Number.isNaN(amount)) return null;
  return `${formatCurrency(amount)}/mo`;
}

export function calculateTotalContractValue(
  proposedRent: number | null,
  leaseTermMonths: number | null,
  rentFreeMonths: number | null
): number | null {
  if (proposedRent === null || leaseTermMonths === null) return null;
  const freeMonths = rentFreeMonths ?? 0;
  return proposedRent * leaseTermMonths - freeMonths * proposedRent;
}

export function mapInquirySubStatusLabel(
  subStatus: string | null
): string | null {
  if (!subStatus) return null;
  const labels: Record<string, string> = {
    new: "New",
    contacted: "Contacted",
    in_review: "In Review",
  };
  return labels[subStatus] ?? subStatus;
}

export function mapQualifiedSubStatusLabel(
  subStatus: string | null
): string | null {
  if (!subStatus) return null;
  const labels: Record<string, string> = {
    requirements_gathering: "Requirements Gathering",
    meeting_scheduled: "Meeting Scheduled",
    meeting_completed: "Meeting Completed",
    waiting_response: "Waiting Response",
  };
  return labels[subStatus] ?? subStatus;
}

export function mapContactRoleLabel(role: string | null): string | null {
  if (!role) return null;
  return role
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function isTaskDueOverdue(dueDate: string | null): boolean {
  if (!dueDate) return false;
  return isBefore(startOfDay(parseISO(dueDate)), startOfDay(new Date()));
}

export function isTaskDueSoon(dueDate: string | null): boolean {
  if (!dueDate) return false;
  const due = startOfDay(parseISO(dueDate));
  const today = startOfDay(new Date());
  const soonEnd = startOfDay(addDays(today, 2));
  return !isBefore(due, today) && !isBefore(soonEnd, due);
}

export function tenantNameToSlug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function parseNumeric(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? null : parsed;
}

export const ACTIVE_PIPELINE_STAGES: OpportunityStage[] = [
  "inquiry",
  "qualified",
  "site_visit",
  "proposal",
  "negotiation",
  "loi",
  "legal",
];

export const ALL_STAGES: OpportunityStage[] = [
  ...ACTIVE_PIPELINE_STAGES,
  "signed",
  "lost",
];
