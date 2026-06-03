export const AUDIT_ENTITY_TYPES = [
  "opportunity",
  "tenant",
  "unit",
  "lease",
  "activity",
  "task",
  "event",
  "document",
] as const;

export const AUDIT_ACTIONS = [
  "created",
  "updated",
  "deleted",
  "stage_changed",
  "status_changed",
  "notes_updated",
  "uploaded",
] as const;

export type AuditEntityType = (typeof AUDIT_ENTITY_TYPES)[number];
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_PAGE_SIZE = 50;

export function formatAuditActionLabel(action: string): string {
  return action
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function truncateEntityId(id: string): string {
  if (id.length <= 12) return id;
  return `${id.slice(0, 8)}…`;
}

export function isComplexAuditValue(
  value: Record<string, unknown> | null
): boolean {
  if (!value) return false;
  const keys = Object.keys(value);
  if (keys.length > 3) return true;
  return keys.some((key) => {
    const v = value[key];
    return typeof v === "object" && v !== null;
  });
}

export function summarizeAuditChanges(
  action: string,
  oldValue: Record<string, unknown> | null,
  newValue: Record<string, unknown> | null
): string[] {
  const lines: string[] = [];

  if (action === "stage_changed" && oldValue?.stage && newValue?.stage) {
    lines.push(`stage: ${String(oldValue.stage)} → ${String(newValue.stage)}`);
    return lines;
  }

  if (action === "status_changed" && oldValue?.status && newValue?.status) {
    lines.push(`status: ${String(oldValue.status)} → ${String(newValue.status)}`);
    return lines;
  }

  if (action === "notes_updated" && newValue?.notes !== undefined) {
    lines.push("notes updated");
    return lines;
  }

  const keys = new Set([
    ...Object.keys(oldValue ?? {}),
    ...Object.keys(newValue ?? {}),
  ]);

  for (const key of keys) {
    if (key === "linkedTo") continue;
    const oldV = oldValue?.[key];
    const newV = newValue?.[key];
    if (JSON.stringify(oldV) !== JSON.stringify(newV)) {
      if (oldV !== undefined && newV !== undefined) {
        lines.push(
          `${key}: ${formatPrimitive(oldV)} → ${formatPrimitive(newV)}`
        );
      } else if (newV !== undefined) {
        lines.push(`${key}: ${formatPrimitive(newV)}`);
      } else if (oldV !== undefined) {
        lines.push(`${key}: ${formatPrimitive(oldV)} (removed)`);
      }
    }
  }

  if (lines.length === 0 && newValue?.title) {
    lines.push(String(newValue.title));
  }

  return lines.slice(0, 4);
}

function formatPrimitive(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value);
}

export function auditActionBadgeClass(action: string): string {
  switch (action) {
    case "created":
    case "uploaded":
      return "bg-green-100 text-green-800";
    case "updated":
      return "bg-blue-100 text-blue-800";
    case "deleted":
      return "bg-red-100 text-red-800";
    case "stage_changed":
      return "bg-purple-100 text-purple-800";
    case "status_changed":
      return "bg-amber-100 text-amber-800";
    case "notes_updated":
      return "bg-amber-100 text-amber-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
}
