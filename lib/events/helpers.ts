import type { eventTypeEnum } from "@/lib/db/schema";

export type EventType = (typeof eventTypeEnum.enumValues)[number];
export type CalendarViewMode = "week" | "day" | "list";

export interface CalendarEventItem {
  id: string;
  title: string;
  type: EventType | null;
  startTime: Date;
  endTime: Date | null;
  linkedTenantId: string | null;
  linkedTenantName: string | null;
  linkedOpportunityId: string | null;
  linkedOpportunityTitle: string | null;
  linkedUnitId: string | null;
  linkedUnitNumber: string | null;
  linkedContactId: string | null;
  linkedContactName: string | null;
  createdByName: string | null;
  notes: string | null;
}

export interface CalendarMiniEvent {
  id: string;
  startTime: Date;
  type: EventType | null;
}

export interface EventFormOptions {
  tenants: Array<{ id: string; name: string }>;
  opportunities: Array<{ id: string; title: string }>;
  units: Array<{ id: string; unitNumber: string }>;
}

export function eventTypeLabel(type: EventType | null): string {
  if (!type) return "Event";
  return type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function eventTypeColor(type: EventType | null): string {
  switch (type) {
    case "meeting":
      return "#3b82f6";
    case "site_visit":
      return "#16a34a";
    case "call":
      return "#f59e0b";
    case "follow_up":
      return "#f97316";
    case "internal_review":
      return "#a855f7";
    case "lease_expiry_reminder":
      return "#dc2626";
    default:
      return "#9ca3af";
  }
}

export function normalizeDateParam(input?: string): Date {
  if (!input) return new Date();
  const parsed = new Date(`${input}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return new Date();
  return parsed;
}

export function normalizeViewParam(input?: string): CalendarViewMode {
  if (input === "day" || input === "list") return input;
  return "week";
}

export function toDateParam(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function combineDateAndTime(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`);
}

export function toDateInputValue(date: Date): string {
  return toDateParam(date);
}

export function toTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
