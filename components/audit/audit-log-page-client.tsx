"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";
import { ClipboardList } from "lucide-react";
import type { AuditLogEntry, AuditLogResult } from "@/lib/actions/audit";
import { AUDIT_ENTITY_TYPES, AUDIT_PAGE_SIZE } from "@/lib/audit/helpers";
import { auditActionBadgeClass } from "@/lib/audit/helpers";
import type { UserOption } from "@/lib/actions/users";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const ACTION_FILTER_OPTIONS = [
  "created",
  "updated",
  "deleted",
  "stage_changed",
  "status_changed",
  "notes_updated",
  "uploaded",
] as const;

interface AuditLogPageClientProps {
  initialData: AuditLogResult;
  users: UserOption[];
  currentPage: number;
}

export function AuditLogPageClient({
  initialData,
  users,
  currentPage,
}: AuditLogPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const search = searchParams.get("search") ?? "";
  const entityType = searchParams.get("entityType") ?? "";
  const action = searchParams.get("action") ?? "";
  const userId = searchParams.get("userId") ?? "";
  const dateFrom = searchParams.get("from") ?? "";
  const dateTo = searchParams.get("to") ?? "";

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }
      if (!("page" in updates)) {
        params.delete("page");
      }
      startTransition(() => {
        router.push(`/audit?${params.toString()}`);
      });
    },
    [router, searchParams]
  );

  const total = initialData.total;
  const limit = initialData.limit || AUDIT_PAGE_SIZE;
  const offset = initialData.offset;
  const start = total === 0 ? 0 : offset + 1;
  const end = Math.min(offset + limit, total);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="md:ml-60 min-h-screen bg-gray-50">
      <div className="px-6 py-6 md:py-8 max-w-6xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Audit Log</h1>
          <p className="text-sm text-muted-foreground mt-1">
            All system changes and actions
          </p>
        </div>

        <div className="bg-white rounded-xl border border-border shadow-sm p-4 mb-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <Input
              placeholder="Search entity type or action…"
              defaultValue={search}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  updateParams({
                    search: (e.target as HTMLInputElement).value,
                  });
                }
              }}
              onBlur={(e) => {
                if (e.target.value !== search) {
                  updateParams({ search: e.target.value });
                }
              }}
            />
            <Select
              value={entityType || "all"}
              onValueChange={(v) =>
                updateParams({ entityType: v === "all" ? null : v })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All entity types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All entity types</SelectItem>
                {AUDIT_ENTITY_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={action || "all"}
              onValueChange={(v) =>
                updateParams({ action: v === "all" ? null : v })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All actions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All actions</SelectItem>
                {ACTION_FILTER_OPTIONS.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a
                      .split("_")
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(" ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={userId || "all"}
              onValueChange={(v) =>
                updateParams({ userId: v === "all" ? null : v })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="All users" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All users</SelectItem>
                {users.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="date"
              defaultValue={dateFrom}
              onChange={(e) => updateParams({ from: e.target.value || null })}
            />
            <Input
              type="date"
              defaultValue={dateTo}
              onChange={(e) => updateParams({ to: e.target.value || null })}
            />
          </div>
          {isPending && (
            <p className="text-xs text-muted-foreground">Updating…</p>
          )}
        </div>

        {initialData.entries.length === 0 ? (
          <div className="bg-white rounded-xl border border-border p-12 text-center">
            <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
            <p className="text-muted-foreground">No audit log entries yet</p>
          </div>
        ) : (
          <>
            <div className="hidden md:block bg-white rounded-xl border border-border shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="py-3 px-4 font-medium">Timestamp</th>
                    <th className="py-3 px-4 font-medium">User</th>
                    <th className="py-3 px-4 font-medium">Entity</th>
                    <th className="py-3 px-4 font-medium">Action</th>
                    <th className="py-3 px-4 font-medium">Changes</th>
                  </tr>
                </thead>
                <tbody>
                  {initialData.entries.map((entry, idx) => (
                    <AuditTableRow
                      key={entry.id}
                      entry={entry}
                      striped={idx % 2 === 1}
                      expanded={expandedId === entry.id}
                      onToggleExpand={() =>
                        setExpandedId((id) =>
                          id === entry.id ? null : entry.id
                        )
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {initialData.entries.map((entry) => (
                <AuditMobileCard key={entry.id} entry={entry} />
              ))}
            </div>

            <div className="flex items-center justify-between mt-6">
              <p className="text-sm text-muted-foreground">
                Showing {start}–{end} of {total} entries
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    updateParams({ page: String(currentPage - 1) })
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    updateParams({ page: String(currentPage + 1) })
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AuditTableRow({
  entry,
  striped,
  expanded,
  onToggleExpand,
}: {
  entry: AuditLogEntry;
  striped: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  return (
    <>
      <tr
        className={cn(
          "border-b transition-colors hover:bg-blue-50",
          striped ? "bg-gray-50" : "bg-white"
        )}
      >
        <td className="py-3 px-4" title={entry.absoluteTime}>
          <span className="font-medium text-foreground">
            {entry.relativeTime}
          </span>
        </td>
        <td className="py-3 px-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-[10px] font-semibold text-white">
              {entry.userInitials}
            </span>
            <span className="text-foreground">
              {entry.userName ?? "System"}
            </span>
          </div>
        </td>
        <td className="py-3 px-4">
          <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-700">
            {entry.entityType}
          </span>
          <span className="block text-xs text-muted-foreground mt-0.5 font-mono">
            {entry.entityIdShort}
          </span>
        </td>
        <td className="py-3 px-4">
          <span
            className={cn(
              "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
              auditActionBadgeClass(entry.action)
            )}
          >
            {entry.actionLabel}
          </span>
        </td>
        <td className="py-3 px-4 text-muted-foreground">
          <AuditChangesCell
            entry={entry}
            expanded={expanded}
            onToggleExpand={onToggleExpand}
          />
        </td>
      </tr>
      {expanded && entry.hasComplexDetails && (
        <tr className={striped ? "bg-gray-50" : "bg-white"}>
          <td colSpan={5} className="px-4 pb-3">
            <AuditJsonDetails entry={entry} />
          </td>
        </tr>
      )}
    </>
  );
}

function AuditChangesCell({
  entry,
  expanded,
  onToggleExpand,
}: {
  entry: AuditLogEntry;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  if (entry.changeSummary.length === 0 && !entry.hasComplexDetails) {
    return <span>—</span>;
  }

  return (
    <div className="space-y-1">
      {entry.changeSummary.map((line) => (
        <p key={line} className="text-xs text-foreground">
          {line}
        </p>
      ))}
      {entry.hasComplexDetails && (
        <button
          type="button"
          className="text-xs text-accent hover:underline"
          onClick={onToggleExpand}
        >
          {expanded ? "Hide details" : "View details"}
        </button>
      )}
    </div>
  );
}

function AuditJsonDetails({ entry }: { entry: AuditLogEntry }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono bg-gray-50 rounded-lg p-3 border">
      <div>
        <p className="font-semibold text-foreground mb-1">Previous</p>
        <pre className="whitespace-pre-wrap break-all text-muted-foreground">
          {JSON.stringify(entry.oldValue, null, 2) ?? "null"}
        </pre>
      </div>
      <div>
        <p className="font-semibold text-foreground mb-1">New</p>
        <pre className="whitespace-pre-wrap break-all text-muted-foreground">
          {JSON.stringify(entry.newValue, null, 2) ?? "null"}
        </pre>
      </div>
    </div>
  );
}

function AuditMobileCard({ entry }: { entry: AuditLogEntry }) {
  return (
    <div className="bg-white rounded-xl border border-border p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <p className="text-sm font-medium text-foreground">
            {entry.relativeTime}
          </p>
          <p className="text-xs text-muted-foreground">{entry.absoluteTime}</p>
        </div>
        <span
          className={cn(
            "inline-flex rounded-full px-2 py-0.5 text-xs font-medium shrink-0",
            auditActionBadgeClass(entry.action)
          )}
        >
          {entry.actionLabel}
        </span>
      </div>
      <p className="text-sm text-foreground mb-1">
        {entry.userName ?? "System"} ·{" "}
        <span className="capitalize">{entry.entityType}</span>
      </p>
      {entry.changeSummary.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {entry.changeSummary.join(" · ")}
        </p>
      )}
    </div>
  );
}
