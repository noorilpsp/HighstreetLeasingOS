import type { taskPriorityEnum, taskStatusEnum } from "@/lib/db/schema";

export type TaskStatus = (typeof taskStatusEnum.enumValues)[number];
export type TaskPriority = (typeof taskPriorityEnum.enumValues)[number];

export interface TaskPrefill {
  linkedTenantId?: string;
  linkedOpportunityId?: string;
  linkedUnitId?: string;
}

export interface TaskUpdateInput {
  title?: string;
  dueDate?: Date | null;
  assignedTo?: string | null;
  linkedOpportunityId?: string | null;
  linkedTenantId?: string | null;
  linkedUnitId?: string | null;
  priority?: TaskPriority;
  notes?: string | null;
  status?: TaskStatus;
}

export function getUserInitials(fullName: string | null): string {
  if (!fullName) return "?";
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function priorityLabel(priority: TaskPriority): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

export function taskHasNotes(notes: string | null | undefined): boolean {
  return Boolean(notes?.trim());
}
