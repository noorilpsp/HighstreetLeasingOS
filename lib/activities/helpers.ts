import type { activityTypeEnum } from "@/lib/db/schema";

export type ActivityType = (typeof activityTypeEnum.enumValues)[number];

export interface ActivityPrefill {
  linkedTenantId?: string;
  linkedOpportunityId?: string;
  linkedUnitId?: string;
  linkedLeaseId?: string;
}

export interface ActivityFormOptions {
  tenants: Array<{ id: string; name: string }>;
  opportunities: Array<{ id: string; title: string }>;
  units: Array<{ id: string; unitNumber: string }>;
}

const UI_TO_DB_TYPE: Record<string, ActivityType> = {
  call: "call",
  meeting: "meeting",
  "site-visit": "site_visit",
  site_visit: "site_visit",
  email: "email",
  note: "note",
};

export function mapUiActivityType(value: string): ActivityType {
  return UI_TO_DB_TYPE[value] ?? "note";
}

export function formatDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function parseDateTimeLocalValue(value: string): Date {
  if (!value) return new Date();
  return new Date(value);
}
