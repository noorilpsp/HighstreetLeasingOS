"use server";

import { db } from "@/lib/db";
import {
  activities,
  auditLog,
  opportunities,
  tenants,
  units,
  users,
} from "@/lib/db/schema";
import { eq, and, desc, asc } from "drizzle-orm";
import { getActionUser } from "@/lib/auth/action-user";
import { revalidateLinkedRecordPaths } from "@/lib/revalidation/paths";
import type {
  ActivityFormOptions,
  ActivityPrefill,
  ActivityType,
} from "@/lib/activities/helpers";

export interface CreateActivityInput {
  type: ActivityType;
  title: string;
  body?: string;
  linkedTenantId?: string;
  linkedOpportunityId?: string;
  linkedUnitId?: string;
  linkedLeaseId?: string;
  occurredAt?: Date;
}

export interface ActivityRecord {
  id: string;
  type: ActivityType;
  title: string;
  body: string | null;
  linkedTenantId: string | null;
  linkedOpportunityId: string | null;
  linkedUnitId: string | null;
  linkedLeaseId: string | null;
  occurredAt: Date;
  createdByName: string | null;
}

export interface ActivityFilters {
  linkedOpportunityId?: string;
  linkedTenantId?: string;
  linkedUnitId?: string;
  linkedLeaseId?: string;
  type?: ActivityType;
  limit?: number;
}

function buildLinkedToSummary(input: CreateActivityInput): Record<string, string | undefined> {
  return {
    tenantId: input.linkedTenantId,
    opportunityId: input.linkedOpportunityId,
    unitId: input.linkedUnitId,
    leaseId: input.linkedLeaseId,
  };
}

export async function getActivityFormOptions(): Promise<ActivityFormOptions> {
  const [tenantRows, opportunityRows, unitRows] = await Promise.all([
    db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenants)
      .orderBy(asc(tenants.name)),
    db
      .select({ id: opportunities.id, title: opportunities.title })
      .from(opportunities)
      .orderBy(asc(opportunities.title)),
    db
      .select({ id: units.id, unitNumber: units.unitNumber })
      .from(units)
      .orderBy(asc(units.unitNumber)),
  ]);

  return {
    tenants: tenantRows,
    opportunities: opportunityRows,
    units: unitRows,
  };
}

export async function createActivity(
  data: CreateActivityInput
): Promise<{ success: true; id: string }> {
  if (!data.title.trim()) {
    throw new Error("Title is required");
  }

  const user = await getActionUser();

  const [inserted] = await db
    .insert(activities)
    .values({
      type: data.type,
      title: data.title.trim(),
      body: data.body?.trim() || null,
      linkedTenantId: data.linkedTenantId ?? null,
      linkedOpportunityId: data.linkedOpportunityId ?? null,
      linkedUnitId: data.linkedUnitId ?? null,
      linkedLeaseId: data.linkedLeaseId ?? null,
      occurredAt: data.occurredAt ?? new Date(),
      createdBy: user.id,
    })
    .returning({ id: activities.id });

  await db.insert(auditLog).values({
    entityType: "activity",
    entityId: inserted.id,
    action: "created",
    newValue: {
      type: data.type,
      title: data.title.trim(),
      linkedTo: buildLinkedToSummary(data),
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

  return { success: true, id: inserted.id };
}

export async function getActivities(
  filters: ActivityFilters = {}
): Promise<ActivityRecord[]> {
  const conditions = [];

  if (filters.linkedOpportunityId) {
    conditions.push(
      eq(activities.linkedOpportunityId, filters.linkedOpportunityId)
    );
  }
  if (filters.linkedTenantId) {
    conditions.push(eq(activities.linkedTenantId, filters.linkedTenantId));
  }
  if (filters.linkedUnitId) {
    conditions.push(eq(activities.linkedUnitId, filters.linkedUnitId));
  }
  if (filters.linkedLeaseId) {
    conditions.push(eq(activities.linkedLeaseId, filters.linkedLeaseId));
  }
  if (filters.type) {
    conditions.push(eq(activities.type, filters.type));
  }

  const query = db
    .select({
      id: activities.id,
      type: activities.type,
      title: activities.title,
      body: activities.body,
      linkedTenantId: activities.linkedTenantId,
      linkedOpportunityId: activities.linkedOpportunityId,
      linkedUnitId: activities.linkedUnitId,
      linkedLeaseId: activities.linkedLeaseId,
      occurredAt: activities.occurredAt,
      createdByName: users.fullName,
    })
    .from(activities)
    .leftJoin(users, eq(activities.createdBy, users.id))
    .orderBy(desc(activities.occurredAt))
    .limit(filters.limit ?? 50);

  const rows =
    conditions.length > 0
      ? await query.where(and(...conditions))
      : await query;

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    linkedTenantId: row.linkedTenantId,
    linkedOpportunityId: row.linkedOpportunityId,
    linkedUnitId: row.linkedUnitId,
    linkedLeaseId: row.linkedLeaseId,
    occurredAt: row.occurredAt,
    createdByName: row.createdByName,
  }));
}

export async function deleteActivity(
  id: string
): Promise<{ success: true }> {
  const [existing] = await db
    .select({
      id: activities.id,
      title: activities.title,
      type: activities.type,
      linkedTenantId: activities.linkedTenantId,
      linkedOpportunityId: activities.linkedOpportunityId,
      linkedUnitId: activities.linkedUnitId,
    })
    .from(activities)
    .where(eq(activities.id, id))
    .limit(1);

  if (!existing) {
    throw new Error("Activity not found");
  }

  const user = await getActionUser();

  await db.delete(activities).where(eq(activities.id, id));

  await db.insert(auditLog).values({
    entityType: "activity",
    entityId: id,
    action: "deleted",
    oldValue: {
      type: existing.type,
      title: existing.title,
    },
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

  return { success: true };
}
