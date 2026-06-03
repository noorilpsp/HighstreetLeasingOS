"use server";

import { revalidatePath } from "next/cache";
import { and, asc, desc, eq, gte, lte } from "drizzle-orm";
import { endOfDay, endOfMonth, startOfDay, startOfMonth } from "date-fns";
import { db } from "@/lib/db";
import {
  auditLog,
  contacts,
  events,
  opportunities,
  tenants,
  units,
  users,
} from "@/lib/db/schema";
import { getActionUser } from "@/lib/auth/action-user";
import { revalidateLinkedRecordPaths } from "@/lib/revalidation/paths";
import type {
  CalendarEventItem,
  CalendarMiniEvent,
  EventFormOptions,
  EventType,
} from "@/lib/events/helpers";

export interface EventFilters {
  startDate?: Date;
  endDate?: Date;
  type?: EventType;
  linkedTenantId?: string;
  linkedOpportunityId?: string;
  linkedUnitId?: string;
}

export interface CreateEventInput {
  title: string;
  startTime: Date;
  endTime?: Date;
  type?: EventType;
  linkedTenantId?: string;
  linkedOpportunityId?: string;
  linkedUnitId?: string;
  linkedContactId?: string;
  notes?: string;
}

export interface UpdateEventInput {
  title?: string;
  startTime?: Date;
  endTime?: Date | null;
  type?: EventType | null;
  linkedTenantId?: string | null;
  linkedOpportunityId?: string | null;
  linkedUnitId?: string | null;
  linkedContactId?: string | null;
  notes?: string | null;
}

function baseEventSelect() {
  return {
    id: events.id,
    title: events.title,
    type: events.type,
    startTime: events.startTime,
    endTime: events.endTime,
    linkedTenantId: events.linkedTenantId,
    linkedTenantName: tenants.name,
    linkedOpportunityId: events.linkedOpportunityId,
    linkedOpportunityTitle: opportunities.title,
    linkedUnitId: events.linkedUnitId,
    linkedUnitNumber: units.unitNumber,
    linkedContactId: events.linkedContactId,
    linkedContactName: contacts.name,
    createdByName: users.fullName,
    notes: events.notes,
  };
}

function applyFilters(filters: EventFilters) {
  const conditions = [];
  if (filters.startDate) conditions.push(gte(events.startTime, filters.startDate));
  if (filters.endDate) conditions.push(lte(events.startTime, filters.endDate));
  if (filters.type) conditions.push(eq(events.type, filters.type));
  if (filters.linkedTenantId) conditions.push(eq(events.linkedTenantId, filters.linkedTenantId));
  if (filters.linkedOpportunityId) {
    conditions.push(eq(events.linkedOpportunityId, filters.linkedOpportunityId));
  }
  if (filters.linkedUnitId) conditions.push(eq(events.linkedUnitId, filters.linkedUnitId));
  return conditions;
}

export async function getEventFormOptions(): Promise<EventFormOptions> {
  const [tenantRows, opportunityRows, unitRows] = await Promise.all([
    db.select({ id: tenants.id, name: tenants.name }).from(tenants).orderBy(asc(tenants.name)),
    db
      .select({ id: opportunities.id, title: opportunities.title })
      .from(opportunities)
      .orderBy(asc(opportunities.title)),
    db.select({ id: units.id, unitNumber: units.unitNumber }).from(units).orderBy(asc(units.unitNumber)),
  ]);

  return {
    tenants: tenantRows,
    opportunities: opportunityRows,
    units: unitRows,
  };
}

export async function getEvents(filters: EventFilters = {}): Promise<CalendarEventItem[]> {
  const conditions = applyFilters(filters);
  const query = db
    .select(baseEventSelect())
    .from(events)
    .leftJoin(tenants, eq(events.linkedTenantId, tenants.id))
    .leftJoin(opportunities, eq(events.linkedOpportunityId, opportunities.id))
    .leftJoin(units, eq(events.linkedUnitId, units.id))
    .leftJoin(contacts, eq(events.linkedContactId, contacts.id))
    .leftJoin(users, eq(events.createdBy, users.id))
    .orderBy(asc(events.startTime));

  const rows = conditions.length > 0 ? await query.where(and(...conditions)) : await query;
  return rows;
}

export async function getEventsForMonth(
  year: number,
  month: number
): Promise<CalendarMiniEvent[]> {
  const monthStart = startOfMonth(new Date(year, month - 1, 1));
  const monthEnd = endOfMonth(monthStart);

  const rows = await db
    .select({ id: events.id, startTime: events.startTime, type: events.type })
    .from(events)
    .where(and(gte(events.startTime, monthStart), lte(events.startTime, monthEnd)))
    .orderBy(asc(events.startTime));

  return rows;
}

export async function getEventsForDay(date: Date): Promise<CalendarEventItem[]> {
  return getEvents({ startDate: startOfDay(date), endDate: endOfDay(date) });
}

export async function getUpcomingEvents(limit = 5): Promise<CalendarEventItem[]> {
  const now = startOfDay(new Date());
  const rows = await db
    .select(baseEventSelect())
    .from(events)
    .leftJoin(tenants, eq(events.linkedTenantId, tenants.id))
    .leftJoin(opportunities, eq(events.linkedOpportunityId, opportunities.id))
    .leftJoin(units, eq(events.linkedUnitId, units.id))
    .leftJoin(contacts, eq(events.linkedContactId, contacts.id))
    .leftJoin(users, eq(events.createdBy, users.id))
    .where(gte(events.startTime, now))
    .orderBy(asc(events.startTime))
    .limit(limit);

  return rows;
}

export async function createEvent(
  data: CreateEventInput
): Promise<{ success: true; id: string }> {
  if (!data.title.trim()) throw new Error("Title is required");

  const user = await getActionUser();

  const [inserted] = await db
    .insert(events)
    .values({
      title: data.title.trim(),
      startTime: data.startTime,
      endTime: data.endTime ?? null,
      type: data.type ?? null,
      linkedTenantId: data.linkedTenantId ?? null,
      linkedOpportunityId: data.linkedOpportunityId ?? null,
      linkedUnitId: data.linkedUnitId ?? null,
      linkedContactId: data.linkedContactId ?? null,
      notes: data.notes?.trim() || null,
      createdBy: user.id,
    })
    .returning({ id: events.id });

  await db.insert(auditLog).values({
    entityType: "event",
    entityId: inserted.id,
    action: "created",
    newValue: {
      title: data.title.trim(),
      type: data.type ?? null,
      startTime: data.startTime.toISOString(),
      linkedTo: {
        tenantId: data.linkedTenantId,
        opportunityId: data.linkedOpportunityId,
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
    { includeDashboard: true }
  );

  revalidatePath("/calendar");
  revalidatePath("/dashboard");

  return { success: true, id: inserted.id };
}

export async function updateEvent(
  id: string,
  data: UpdateEventInput
): Promise<{ success: true }> {
  const [existing] = await db
    .select({
      id: events.id,
      linkedTenantId: events.linkedTenantId,
      linkedOpportunityId: events.linkedOpportunityId,
      linkedUnitId: events.linkedUnitId,
      title: events.title,
      type: events.type,
      startTime: events.startTime,
    })
    .from(events)
    .where(eq(events.id, id))
    .limit(1);

  if (!existing) throw new Error("Event not found");

  const user = await getActionUser();

  const updateData: Partial<typeof events.$inferInsert> = {};
  if (data.title !== undefined) updateData.title = data.title.trim();
  if (data.startTime !== undefined) updateData.startTime = data.startTime;
  if (data.endTime !== undefined) updateData.endTime = data.endTime;
  if (data.type !== undefined) updateData.type = data.type;
  if (data.linkedTenantId !== undefined) updateData.linkedTenantId = data.linkedTenantId;
  if (data.linkedOpportunityId !== undefined) {
    updateData.linkedOpportunityId = data.linkedOpportunityId;
  }
  if (data.linkedUnitId !== undefined) updateData.linkedUnitId = data.linkedUnitId;
  if (data.linkedContactId !== undefined) updateData.linkedContactId = data.linkedContactId;
  if (data.notes !== undefined) updateData.notes = data.notes?.trim() || null;

  await db.update(events).set(updateData).where(eq(events.id, id));

  await db.insert(auditLog).values({
    entityType: "event",
    entityId: id,
    action: "updated",
    oldValue: {
      title: existing.title,
      type: existing.type,
      startTime: existing.startTime.toISOString(),
    },
    newValue: data,
    userId: user.id,
  });

  await revalidateLinkedRecordPaths(
    {
      linkedOpportunityId:
        data.linkedOpportunityId !== undefined
          ? data.linkedOpportunityId
          : existing.linkedOpportunityId,
      linkedTenantId:
        data.linkedTenantId !== undefined
          ? data.linkedTenantId
          : existing.linkedTenantId,
      linkedUnitId:
        data.linkedUnitId !== undefined ? data.linkedUnitId : existing.linkedUnitId,
    },
    { includeDashboard: true }
  );

  revalidatePath("/calendar");
  return { success: true };
}

export async function deleteEvent(id: string): Promise<{ success: true }> {
  const [existing] = await db
    .select({
      id: events.id,
      title: events.title,
      linkedTenantId: events.linkedTenantId,
      linkedOpportunityId: events.linkedOpportunityId,
      linkedUnitId: events.linkedUnitId,
    })
    .from(events)
    .where(eq(events.id, id))
    .limit(1);

  if (!existing) throw new Error("Event not found");

  const user = await getActionUser();

  await db.delete(events).where(eq(events.id, id));

  await db.insert(auditLog).values({
    entityType: "event",
    entityId: id,
    action: "deleted",
    oldValue: { title: existing.title },
    userId: user.id,
  });

  await revalidateLinkedRecordPaths(
    {
      linkedOpportunityId: existing.linkedOpportunityId,
      linkedTenantId: existing.linkedTenantId,
      linkedUnitId: existing.linkedUnitId,
    },
    { includeDashboard: true }
  );

  revalidatePath("/calendar");
  revalidatePath("/");
  return { success: true };
}
