"use server";

import { db } from "@/lib/db";
import { tasks, auditLog, tenants, opportunities, units, users } from "@/lib/db/schema";
import {
  eq,
  and,
  ilike,
  gte,
  lte,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { format, startOfWeek, endOfWeek } from "date-fns";
import { getActionUser } from "@/lib/auth/action-user";
import { revalidateLinkedRecordPaths } from "@/lib/revalidation/paths";
import { getOpportunitySlug } from "@/lib/opportunities/helpers";
import { tenantNameToSlug } from "@/lib/tenants/helpers";
import { unitNumberToSlug } from "@/lib/units/helpers";
import {
  formatDateLabel,
  formatRelativeTime,
} from "@/lib/units/helpers";
import {
  getUserInitials,
  priorityLabel,
  type TaskPriority,
  type TaskPrefill,
  type TaskStatus,
  type TaskUpdateInput,
} from "@/lib/tasks/helpers";

export interface CreateTaskInput {
  title: string;
  dueDate?: Date;
  assignedTo?: string;
  linkedOpportunityId?: string;
  linkedTenantId?: string;
  linkedUnitId?: string;
  priority?: TaskPriority;
  notes?: string;
}

export interface TaskFilters {
  status?: TaskStatus;
  assignedTo?: string;
  linkedOpportunityId?: string;
  linkedTenantId?: string;
  linkedUnitId?: string;
  dueBefore?: Date;
  dueAfter?: Date;
  search?: string;
}

export interface TaskLinkedRecord {
  type: "opportunity" | "tenant" | "unit";
  name: string;
  id: string;
}

export interface TaskListItem {
  id: string;
  title: string;
  priority: TaskPriority;
  priorityLabel: string;
  dueDate: string | null;
  dueDateLabel: string;
  assigneeName: string | null;
  assigneeInitials: string;
  status: TaskStatus;
  completed: boolean;
  overdue: boolean;
  linkedRecord: TaskLinkedRecord | null;
  notes: string | null;
  createdByName: string | null;
  createdAtLabel: string;
}

export interface TaskStats {
  totalOpen: number;
  dueToday: number;
  overdue: number;
  completedThisWeek: number;
}

function todayStr(): string {
  return format(new Date(), "yyyy-MM-dd");
}

function buildLinkedRecord(input: {
  linkedOpportunityId: string | null;
  linkedTenantId: string | null;
  linkedUnitId: string | null;
  opportunityTitle: string | null;
  tenantName: string | null;
  unitNumber: string | null;
  opportunityUuid: string | null;
  tenantUuid: string | null;
  unitUuid: string | null;
}): TaskLinkedRecord | null {
  if (input.opportunityTitle && input.opportunityUuid) {
    return {
      type: "opportunity",
      name: input.opportunityTitle,
      id: getOpportunitySlug(input.opportunityTitle, input.opportunityUuid),
    };
  }
  if (input.tenantName && input.tenantUuid) {
    return {
      type: "tenant",
      name: input.tenantName,
      id: tenantNameToSlug(input.tenantName),
    };
  }
  if (input.unitNumber && input.unitUuid) {
    return {
      type: "unit",
      name: input.unitNumber,
      id: unitNumberToSlug(input.unitNumber),
    };
  }
  return null;
}

function mapTaskRow(row: {
  id: string;
  title: string;
  priority: TaskPriority;
  dueDate: string | null;
  status: TaskStatus;
  notes: string | null;
  assigneeName: string | null;
  createdByName: string | null;
  createdAt: Date;
  linkedOpportunityId: string | null;
  linkedTenantId: string | null;
  linkedUnitId: string | null;
  opportunityTitle: string | null;
  tenantName: string | null;
  unitNumber: string | null;
}): TaskListItem {
  const today = todayStr();
  const overdue =
    row.status !== "done" &&
    row.dueDate !== null &&
    row.dueDate < today;

  return {
    id: row.id,
    title: row.title,
    priority: row.priority,
    priorityLabel: priorityLabel(row.priority),
    dueDate: row.dueDate,
    dueDateLabel: row.dueDate ? (formatDateLabel(row.dueDate) ?? "No date") : "No date",
    assigneeName: row.assigneeName,
    assigneeInitials: getUserInitials(row.assigneeName),
    status: row.status,
    completed: row.status === "done",
    overdue,
    linkedRecord: buildLinkedRecord({
      linkedOpportunityId: row.linkedOpportunityId,
      linkedTenantId: row.linkedTenantId,
      linkedUnitId: row.linkedUnitId,
      opportunityTitle: row.opportunityTitle,
      tenantName: row.tenantName,
      unitNumber: row.unitNumber,
      opportunityUuid: row.linkedOpportunityId,
      tenantUuid: row.linkedTenantId,
      unitUuid: row.linkedUnitId,
    }),
    notes: row.notes,
    createdByName: row.createdByName,
    createdAtLabel: formatRelativeTime(row.createdAt),
  };
}

async function fetchTaskLinks(taskId: string) {
  const [row] = await db
    .select({
      linkedOpportunityId: tasks.linkedOpportunityId,
      linkedTenantId: tasks.linkedTenantId,
      linkedUnitId: tasks.linkedUnitId,
    })
    .from(tasks)
    .where(eq(tasks.id, taskId))
    .limit(1);

  return row ?? null;
}

export async function createTask(
  data: CreateTaskInput
): Promise<{ success: true; id: string }> {
  if (!data.title.trim()) {
    throw new Error("Title is required");
  }

  const user = await getActionUser();
  const dueDateStr = data.dueDate ? format(data.dueDate, "yyyy-MM-dd") : null;

  const [inserted] = await db
    .insert(tasks)
    .values({
      title: data.title.trim(),
      dueDate: dueDateStr,
      assignedTo: data.assignedTo ?? user.id,
      linkedOpportunityId: data.linkedOpportunityId ?? null,
      linkedTenantId: data.linkedTenantId ?? null,
      linkedUnitId: data.linkedUnitId ?? null,
      priority: data.priority ?? "medium",
      notes: data.notes?.trim() || null,
      status: "open",
      createdBy: user.id,
    })
    .returning({ id: tasks.id });

  await db.insert(auditLog).values({
    entityType: "task",
    entityId: inserted.id,
    action: "created",
    newValue: {
      title: data.title.trim(),
      linkedTo: {
        opportunityId: data.linkedOpportunityId,
        tenantId: data.linkedTenantId,
        unitId: data.linkedUnitId,
      },
    },
    userId: user.id,
  });

  await revalidateLinkedRecordPaths(
    {
      linkedOpportunityId: data.linkedOpportunityId,
      linkedTenantId: data.linkedTenantId,
      linkedUnitId: data.linkedUnitId,
    },
    { includeTasks: true, includeDashboard: true }
  );

  return { success: true, id: inserted.id };
}

export async function updateTaskStatus(
  id: string,
  status: TaskStatus
): Promise<{ success: true }> {
  const [existing] = await db
    .select({
      id: tasks.id,
      status: tasks.status,
      linkedOpportunityId: tasks.linkedOpportunityId,
      linkedTenantId: tasks.linkedTenantId,
      linkedUnitId: tasks.linkedUnitId,
    })
    .from(tasks)
    .where(eq(tasks.id, id))
    .limit(1);

  if (!existing) {
    throw new Error("Task not found");
  }

  const previousStatus = existing.status;

  await db
    .update(tasks)
    .set({
      status,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, id));

  await db.insert(auditLog).values({
    entityType: "task",
    entityId: id,
    action: "status_changed",
    oldValue: { status: previousStatus },
    newValue: { status },
    userId: (await getActionUser()).id,
  });

  await revalidateLinkedRecordPaths(
    {
      linkedOpportunityId: existing.linkedOpportunityId,
      linkedTenantId: existing.linkedTenantId,
      linkedUnitId: existing.linkedUnitId,
    },
    { includeTasks: true, includeDashboard: true }
  );

  return { success: true };
}

export async function updateTask(
  id: string,
  data: TaskUpdateInput
): Promise<{ success: true }> {
  const links = await fetchTaskLinks(id);
  if (!links) {
    throw new Error("Task not found");
  }

  const updateValues: Partial<typeof tasks.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (data.title !== undefined) updateValues.title = data.title.trim();
  if (data.dueDate !== undefined) {
    updateValues.dueDate = data.dueDate
      ? format(data.dueDate, "yyyy-MM-dd")
      : null;
  }
  if (data.assignedTo !== undefined) updateValues.assignedTo = data.assignedTo;
  if (data.linkedOpportunityId !== undefined) {
    updateValues.linkedOpportunityId = data.linkedOpportunityId;
  }
  if (data.linkedTenantId !== undefined) {
    updateValues.linkedTenantId = data.linkedTenantId;
  }
  if (data.linkedUnitId !== undefined) {
    updateValues.linkedUnitId = data.linkedUnitId;
  }
  if (data.priority !== undefined) updateValues.priority = data.priority;
  if (data.notes !== undefined) updateValues.notes = data.notes;
  if (data.status !== undefined) updateValues.status = data.status;

  await db.update(tasks).set(updateValues).where(eq(tasks.id, id));

  await db.insert(auditLog).values({
    entityType: "task",
    entityId: id,
    action: "updated",
    newValue: data,
    userId: (await getActionUser()).id,
  });

  await revalidateLinkedRecordPaths(
    {
      linkedOpportunityId:
        data.linkedOpportunityId ?? links.linkedOpportunityId,
      linkedTenantId: data.linkedTenantId ?? links.linkedTenantId,
      linkedUnitId: data.linkedUnitId ?? links.linkedUnitId,
    },
    { includeTasks: true, includeDashboard: true }
  );

  return { success: true };
}

export async function updateTaskNotes(
  id: string,
  notes: string
): Promise<{ success: true }> {
  const links = await fetchTaskLinks(id);
  if (!links) {
    throw new Error("Task not found");
  }

  const trimmed = notes.trim();

  await db
    .update(tasks)
    .set({
      notes: trimmed || null,
      updatedAt: new Date(),
    })
    .where(eq(tasks.id, id));

  await db.insert(auditLog).values({
    entityType: "task",
    entityId: id,
    action: "notes_updated",
    newValue: { notes: trimmed },
    userId: (await getActionUser()).id,
  });

  await revalidateLinkedRecordPaths(
    {
      linkedOpportunityId: links.linkedOpportunityId,
      linkedTenantId: links.linkedTenantId,
      linkedUnitId: links.linkedUnitId,
    },
    { includeTasks: true, includeDashboard: true }
  );

  return { success: true };
}

export async function deleteTask(id: string): Promise<{ success: true }> {
  const [existing] = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      linkedOpportunityId: tasks.linkedOpportunityId,
      linkedTenantId: tasks.linkedTenantId,
      linkedUnitId: tasks.linkedUnitId,
    })
    .from(tasks)
    .where(eq(tasks.id, id))
    .limit(1);

  if (!existing) {
    throw new Error("Task not found");
  }

  await db.delete(tasks).where(eq(tasks.id, id));

  await db.insert(auditLog).values({
    entityType: "task",
    entityId: id,
    action: "deleted",
    oldValue: { title: existing.title },
    userId: (await getActionUser()).id,
  });

  await revalidateLinkedRecordPaths(
    {
      linkedOpportunityId: existing.linkedOpportunityId,
      linkedTenantId: existing.linkedTenantId,
      linkedUnitId: existing.linkedUnitId,
    },
    { includeTasks: true, includeDashboard: true }
  );

  return { success: true };
}

export async function getTasks(filters: TaskFilters = {}): Promise<TaskListItem[]> {
  const creator = alias(users, "task_creator");
  const conditions = [];

  if (filters.status) {
    conditions.push(eq(tasks.status, filters.status));
  }
  if (filters.assignedTo) {
    conditions.push(eq(tasks.assignedTo, filters.assignedTo));
  }
  if (filters.linkedOpportunityId) {
    conditions.push(eq(tasks.linkedOpportunityId, filters.linkedOpportunityId));
  }
  if (filters.linkedTenantId) {
    conditions.push(eq(tasks.linkedTenantId, filters.linkedTenantId));
  }
  if (filters.linkedUnitId) {
    conditions.push(eq(tasks.linkedUnitId, filters.linkedUnitId));
  }
  if (filters.dueBefore) {
    conditions.push(lte(tasks.dueDate, format(filters.dueBefore, "yyyy-MM-dd")));
  }
  if (filters.dueAfter) {
    conditions.push(gte(tasks.dueDate, format(filters.dueAfter, "yyyy-MM-dd")));
  }
  if (filters.search?.trim()) {
    conditions.push(ilike(tasks.title, `%${filters.search.trim()}%`));
  }

  const query = db
    .select({
      id: tasks.id,
      title: tasks.title,
      priority: tasks.priority,
      dueDate: tasks.dueDate,
      status: tasks.status,
      notes: tasks.notes,
      linkedOpportunityId: tasks.linkedOpportunityId,
      linkedTenantId: tasks.linkedTenantId,
      linkedUnitId: tasks.linkedUnitId,
      assigneeName: users.fullName,
      createdByName: creator.fullName,
      createdAt: tasks.createdAt,
      opportunityTitle: opportunities.title,
      tenantName: tenants.name,
      unitNumber: units.unitNumber,
    })
    .from(tasks)
    .leftJoin(users, eq(tasks.assignedTo, users.id))
    .leftJoin(creator, eq(tasks.createdBy, creator.id))
    .leftJoin(opportunities, eq(tasks.linkedOpportunityId, opportunities.id))
    .leftJoin(tenants, eq(tasks.linkedTenantId, tenants.id))
    .leftJoin(units, eq(tasks.linkedUnitId, units.id))
    .orderBy(
      sql`${tasks.dueDate} asc nulls last`,
      sql`case ${tasks.priority} when 'high' then 1 when 'medium' then 2 else 3 end`
    );

  const rows =
    conditions.length > 0 ? await query.where(and(...conditions)) : await query;

  return rows.map(mapTaskRow);
}

export async function getTaskStats(): Promise<TaskStats> {
  const today = todayStr();
  const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
  const weekEnd = endOfWeek(new Date(), { weekStartsOn: 1 });

  const allTasks = await db
    .select({
      status: tasks.status,
      dueDate: tasks.dueDate,
      updatedAt: tasks.updatedAt,
    })
    .from(tasks);

  let totalOpen = 0;
  let dueToday = 0;
  let overdue = 0;
  let completedThisWeek = 0;

  for (const task of allTasks) {
    if (task.status !== "done") {
      totalOpen += 1;
      if (task.dueDate === today) dueToday += 1;
      if (task.dueDate && task.dueDate < today) overdue += 1;
    } else if (
      task.updatedAt >= weekStart &&
      task.updatedAt <= weekEnd
    ) {
      completedThisWeek += 1;
    }
  }

  return { totalOpen, dueToday, overdue, completedThisWeek };
}
