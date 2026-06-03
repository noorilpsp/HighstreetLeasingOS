"use server";

import { db } from "@/lib/db";
import { auditLog, users } from "@/lib/db/schema";
import { and, count, desc, eq, gte, ilike, lte, or } from "drizzle-orm";
import {
  AUDIT_PAGE_SIZE,
  formatAuditActionLabel,
  isComplexAuditValue,
  summarizeAuditChanges,
  truncateEntityId,
} from "@/lib/audit/helpers";
import { formatRelativeTime } from "@/lib/units/helpers";
import { format } from "date-fns";

export interface AuditLogFilters {
  entityType?: string;
  entityId?: string;
  userId?: string;
  action?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  limit?: number;
  offset?: number;
}

export interface AuditLogEntry {
  id: string;
  entityType: string;
  entityId: string;
  entityIdShort: string;
  action: string;
  actionLabel: string;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown> | null;
  changeSummary: string[];
  hasComplexDetails: boolean;
  userId: string | null;
  userName: string | null;
  userInitials: string;
  timestamp: Date;
  relativeTime: string;
  absoluteTime: string;
}

export interface AuditLogResult {
  entries: AuditLogEntry[];
  total: number;
  limit: number;
  offset: number;
}

function userInitialsFromName(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase();
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
}

function buildConditions(filters: AuditLogFilters) {
  const conditions = [];

  if (filters.entityType) {
    conditions.push(eq(auditLog.entityType, filters.entityType));
  }
  if (filters.entityId) {
    conditions.push(eq(auditLog.entityId, filters.entityId));
  }
  if (filters.userId) {
    conditions.push(eq(auditLog.userId, filters.userId));
  }
  if (filters.action) {
    conditions.push(eq(auditLog.action, filters.action));
  }
  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      or(
        ilike(auditLog.entityType, term),
        ilike(auditLog.action, term)
      )!
    );
  }
  if (filters.dateFrom) {
    conditions.push(gte(auditLog.timestamp, new Date(filters.dateFrom)));
  }
  if (filters.dateTo) {
    const end = new Date(filters.dateTo);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(auditLog.timestamp, end));
  }

  return conditions.length > 0 ? and(...conditions) : undefined;
}

export async function getAuditLog(
  filters: AuditLogFilters = {}
): Promise<AuditLogResult> {
  const limit = filters.limit ?? AUDIT_PAGE_SIZE;
  const offset = filters.offset ?? 0;
  const whereClause = buildConditions(filters);

  const baseQuery = db
    .select({
      id: auditLog.id,
      entityType: auditLog.entityType,
      entityId: auditLog.entityId,
      action: auditLog.action,
      oldValue: auditLog.oldValue,
      newValue: auditLog.newValue,
      userId: auditLog.userId,
      userName: users.fullName,
      timestamp: auditLog.timestamp,
    })
    .from(auditLog)
    .leftJoin(users, eq(auditLog.userId, users.id))
    .orderBy(desc(auditLog.timestamp))
    .limit(limit)
    .offset(offset);

  const countQuery = db
    .select({ total: count() })
    .from(auditLog);

  const [rows, totalRow] = await Promise.all([
    whereClause ? baseQuery.where(whereClause) : baseQuery,
    whereClause ? countQuery.where(whereClause) : countQuery,
  ]);

  const entries: AuditLogEntry[] = rows.map((row) => {
    const oldValue = (row.oldValue as Record<string, unknown> | null) ?? null;
    const newValue = (row.newValue as Record<string, unknown> | null) ?? null;
    const changeSummary = summarizeAuditChanges(
      row.action,
      oldValue,
      newValue
    );
    const hasComplexDetails =
      isComplexAuditValue(oldValue) || isComplexAuditValue(newValue);

    return {
      id: row.id,
      entityType: row.entityType,
      entityId: row.entityId,
      entityIdShort: truncateEntityId(row.entityId),
      action: row.action,
      actionLabel: formatAuditActionLabel(row.action),
      oldValue,
      newValue,
      changeSummary,
      hasComplexDetails,
      userId: row.userId,
      userName: row.userName,
      userInitials: userInitialsFromName(row.userName),
      timestamp: row.timestamp,
      relativeTime: formatRelativeTime(row.timestamp),
      absoluteTime: format(row.timestamp, "dd MMM yyyy, HH:mm"),
    };
  });

  return {
    entries,
    total: Number(totalRow[0]?.total ?? 0),
    limit,
    offset,
  };
}
