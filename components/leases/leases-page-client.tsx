"use client";

import { useState } from "react";
import Link from "next/link";
import { AppCard } from "@/components/leasing-os/app-card";
import { StatusBadge } from "@/components/leasing-os/status-badge";
import { ExportRentRollButton } from "@/components/leases/export-rent-roll-button";
import type { LeaseListItem, LeaseSummary, LeaseZoneOption } from "@/lib/actions/leases";
import {
  buildLeasesUrl,
  getExpiryColorCss,
} from "@/lib/leases/helpers";
import {
  Plus,
  Search,
  ChevronDown,
  AlertTriangle,
  X,
  ArrowUp,
  ArrowDown,
  LayoutGrid,
  Table2,
} from "lucide-react";

const filterTabs = [
  { label: "All", key: "all" },
  { label: "Active", key: "active" },
  { label: "Expiring Soon", key: "expiring" },
  { label: "Expired", key: "expired" },
  { label: "Pending", key: "pending" },
  { label: "Terminated", key: "terminated" },
] as const;

interface LeasesPageClientProps {
  leases: LeaseListItem[];
  summary: LeaseSummary;
  zones: LeaseZoneOption[];
  expiringSoonLeases: LeaseListItem[];
  activeStatus?: string;
  activeZoneId?: string;
  searchQuery: string;
}

function formatRentDisplay(amount: number | null): string {
  if (amount === null) return "—";
  return `EGP ${(amount / 1000).toFixed(0)},000`;
}

function LeaseStatusBadge({ lease }: { lease: LeaseListItem }) {
  if (lease.uiStatus === "active") return <StatusBadge variant="active" />;
  if (lease.uiStatus === "expired") return <StatusBadge variant="expired" />;
  if (lease.uiStatus === "pending") {
    return <StatusBadge variant="under-negotiation" label="Pending" />;
  }
  return <StatusBadge variant="lost" label="Terminated" />;
}

function LeaseTableRow({
  lease,
  idx,
}: {
  lease: LeaseListItem;
  idx: number;
}) {
  return (
    <tr
      style={{
        backgroundColor: idx % 2 === 0 ? "white" : "var(--surface)",
        borderBottom: "1px solid var(--border)",
        transition: "background-color 150ms",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "#eff6ff";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor =
          idx % 2 === 0 ? "white" : "var(--surface)";
      }}
    >
      <td style={{ padding: "16px", color: "var(--text-primary)" }}>
        <p className="font-semibold">{lease.unitNumber}</p>
        <p style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {lease.zoneName}
        </p>
      </td>
      <td style={{ padding: "16px", color: "var(--text-primary)" }}>
        <p className="font-medium">{lease.tenantName}</p>
        <p style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {lease.tenantCategory ?? "—"}
        </p>
      </td>
      <td style={{ padding: "16px", color: "var(--text-primary)" }}>
        <p style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {lease.startDateLabel}
        </p>
        <p style={{ fontWeight: 500 }}>{lease.endDateLabel}</p>
      </td>
      <td style={{ padding: "16px", color: "var(--text-primary)" }}>
        <p className="font-medium">{formatRentDisplay(lease.monthlyRent)}</p>
        <p style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {lease.annualRentLabel ?? "—"}
        </p>
      </td>
      <td style={{ padding: "16px", color: "var(--text-primary)" }}>
        {lease.termYears !== null
          ? `${lease.termYears} year${lease.termYears !== 1 ? "s" : ""}`
          : "—"}
      </td>
      <td style={{ padding: "16px" }}>
        <LeaseStatusBadge lease={lease} />
      </td>
      <td
        style={{
          padding: "16px",
          color: getExpiryColorCss(lease.expiryColor),
          fontWeight: lease.daysRemaining === 0 ? 600 : 500,
        }}
      >
        {lease.expiryText}
      </td>
      <td style={{ padding: "16px" }}>
        <Link
          href={`/leases/${lease.id}`}
          style={{ color: "var(--accent)", fontWeight: 500, fontSize: "13px" }}
        >
          View
        </Link>
      </td>
    </tr>
  );
}

function LeaseCard({ lease }: { lease: LeaseListItem }) {
  return (
    <AppCard className="h-full">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
            {lease.unitNumber}
          </p>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {lease.zoneName}
          </p>
        </div>
        <LeaseStatusBadge lease={lease} />
      </div>
      <div className="space-y-2 text-sm">
        <div>
          <p className="font-medium" style={{ color: "var(--text-primary)" }}>
            {lease.tenantName}
          </p>
          <p style={{ color: "var(--text-secondary)" }}>
            {lease.tenantCategory ?? "—"}
          </p>
        </div>
        <div style={{ color: "var(--text-secondary)" }}>
          {lease.startDateLabel} – {lease.endDateLabel}
        </div>
        <div style={{ color: "var(--text-primary)" }}>
          {formatRentDisplay(lease.monthlyRent)} ·{" "}
          {lease.termYears !== null ? `${lease.termYears} years` : "—"}
        </div>
        <div
          style={{
            color: getExpiryColorCss(lease.expiryColor),
            fontWeight: lease.daysRemaining === 0 ? 600 : 500,
          }}
        >
          {lease.expiryText}
        </div>
      </div>
      <div className="mt-4 pt-3 border-t" style={{ borderColor: "var(--border)" }}>
        <Link
          href={`/leases/${lease.id}`}
          className="text-sm font-medium"
          style={{ color: "var(--accent)" }}
        >
          View lease →
        </Link>
      </div>
    </AppCard>
  );
}

export function LeasesPageClient({
  leases,
  summary,
  zones,
  expiringSoonLeases,
  activeStatus,
  activeZoneId,
  searchQuery,
}: LeasesPageClientProps) {
  const [dismissedAlert, setDismissedAlert] = useState(false);
  const [viewMode, setViewMode] = useState<"table" | "card">("table");

  const tabCounts: Record<string, number> = {
    all: summary.total,
    active: summary.active,
    expiring: summary.expiringWithin90,
    expired: summary.expired,
    pending: summary.pending,
    terminated: summary.terminated,
  };

  const activeZoneName =
    zones.find((zone) => zone.id === activeZoneId)?.name ?? "All zones";

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
              Leases
            </h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              The rent roll - all leases, units, and financial terms.
            </p>
          </div>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
          >
            <Plus className="w-5 h-5" />
            New Lease
          </button>
        </div>

        <AppCard className="mb-6 px-6 py-4">
          <div className="flex items-center justify-between text-sm">
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                Total Leases
              </p>
              <p style={{ color: "var(--text-primary)" }} className="font-semibold text-lg">
                {summary.total}
              </p>
            </div>
            <div style={{ height: "32px", width: "1px", backgroundColor: "var(--border)" }} />
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                Active
              </p>
              <p style={{ color: "var(--text-primary)" }} className="font-semibold text-lg">
                {summary.active}
              </p>
            </div>
            <div style={{ height: "32px", width: "1px", backgroundColor: "var(--border)" }} />
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                Expiring in 90 days
              </p>
              <p style={{ color: "#dc2626", fontWeight: 600 }} className="text-lg">
                {summary.expiringWithin90}
              </p>
            </div>
            <div style={{ height: "32px", width: "1px", backgroundColor: "var(--border)" }} />
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                Total Monthly Rent
              </p>
              <p style={{ color: "var(--accent)", fontWeight: 700 }} className="text-xl">
                EGP {summary.totalMonthlyRent.toLocaleString("en-US")}
              </p>
            </div>
          </div>
        </AppCard>

        {!dismissedAlert && expiringSoonLeases.length > 0 && (
          <div
            style={{
              backgroundColor: "#fef2f2",
              borderLeft: "4px solid #dc2626",
              borderRadius: "8px",
              padding: "16px",
              marginBottom: "24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div className="flex items-center gap-3 flex-1">
              <AlertTriangle
                className="w-5 h-5 shrink-0"
                style={{ color: "#dc2626" }}
              />
              <div>
                <p style={{ color: "#dc2626", fontWeight: 600, fontSize: "14px" }}>
                  {expiringSoonLeases.length} lease
                  {expiringSoonLeases.length !== 1 ? "s" : ""} expiring within 60 days
                </p>
                <p style={{ color: "#991b1b", fontSize: "13px", marginTop: "4px" }}>
                  {expiringSoonLeases
                    .map((lease) => {
                      const days =
                        lease.daysRemaining === 0
                          ? "(today)"
                          : `(${lease.daysRemaining} days)`;
                      return `${lease.tenantName} ${days}`;
                    })
                    .join(", ")}
                </p>
              </div>
            </div>
            <Link
              href={buildLeasesUrl({ status: "expiring", zoneId: activeZoneId, search: searchQuery })}
              className="shrink-0 flex items-center gap-1 px-3 py-1 rounded text-sm font-medium"
              style={{ color: "#dc2626" }}
            >
              Review
            </Link>
            <button
              type="button"
              onClick={() => setDismissedAlert(true)}
              className="ml-2 shrink-0 p-1 hover:bg-white rounded transition"
            >
              <X className="w-4 h-4" style={{ color: "#991b1b" }} />
            </button>
          </div>
        )}

        <AppCard className="mb-6">
          <form action="/leases" method="get" className="flex flex-col md:flex-row md:items-center gap-4">
            {activeStatus && activeStatus !== "all" && (
              <input type="hidden" name="status" value={activeStatus} />
            )}
            {activeZoneId && activeZoneId !== "all" && (
              <input type="hidden" name="zoneId" value={activeZoneId} />
            )}
            <div
              className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <Search className="w-5 h-5" style={{ color: "var(--text-secondary)" }} />
              <input
                type="text"
                name="search"
                defaultValue={searchQuery}
                placeholder="Search leases..."
                className="bg-transparent flex-1 outline-none text-sm"
                style={{ color: "var(--text-primary)" }}
              />
            </div>

            <details className="relative">
              <summary
                className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer list-none"
                style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
              >
                <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  {activeZoneName}
                </span>
                <ChevronDown className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
              </summary>
              <div
                className="absolute z-20 mt-2 min-w-[180px] rounded-lg border bg-white p-2 shadow-sm"
                style={{ borderColor: "var(--border)" }}
              >
                <Link
                  href={buildLeasesUrl({ status: activeStatus, search: searchQuery })}
                  className="block px-3 py-2 text-sm rounded hover:bg-gray-50"
                >
                  All zones
                </Link>
                {zones.map((zone) => (
                  <Link
                    key={zone.id}
                    href={buildLeasesUrl({
                      status: activeStatus,
                      zoneId: zone.id,
                      search: searchQuery,
                    })}
                    className="block px-3 py-2 text-sm rounded hover:bg-gray-50"
                  >
                    {zone.name}
                  </Link>
                ))}
              </div>
            </details>

            <ExportRentRollButton />

            <div
              className="flex gap-1 rounded-lg p-1"
              style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className="p-2 rounded transition-colors"
                style={{
                  backgroundColor:
                    viewMode === "table" ? "white" : "transparent",
                }}
                aria-label="Table view"
              >
                <Table2 className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("card")}
                className="p-2 rounded transition-colors"
                style={{
                  backgroundColor:
                    viewMode === "card" ? "white" : "transparent",
                }}
                aria-label="Card view"
              >
                <LayoutGrid className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
              </button>
            </div>
          </form>
        </AppCard>

        <div className="flex gap-2 mb-6 overflow-x-auto">
          {filterTabs.map((tab) => {
            const count = tabCounts[tab.key];
            const isActive = (activeStatus ?? "all") === tab.key;
            return (
              <Link
                key={tab.key}
                href={buildLeasesUrl({
                  status: tab.key === "all" ? undefined : tab.key,
                  zoneId: activeZoneId,
                  search: searchQuery,
                })}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive ? "text-white" : "border"
                }`}
                style={{
                  backgroundColor: isActive ? "var(--accent)" : "white",
                  color: isActive ? "white" : "var(--text-secondary)",
                  borderColor: !isActive ? "var(--border)" : "transparent",
                }}
              >
                {tab.label} ({count})
              </Link>
            );
          })}
        </div>

        {viewMode === "table" ? (
          <AppCard className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead
                  style={{
                    backgroundColor: "var(--surface)",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <tr>
                    {[
                      { label: "Unit", sortable: true },
                      { label: "Tenant", sortable: true },
                      { label: "Lease Period", sortable: false },
                      { label: "Monthly Rent", sortable: true },
                      { label: "Term", sortable: false },
                      { label: "Status", sortable: false },
                      { label: "Expiry", sortable: true },
                      { label: "Action", sortable: false },
                    ].map((column) => (
                      <th
                        key={column.label}
                        style={{
                          color: "var(--text-secondary)",
                          fontWeight: 600,
                          fontSize: "11px",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          padding: "16px",
                        }}
                        className="text-left"
                      >
                        <span className="inline-flex items-center gap-1">
                          {column.label}
                          {column.sortable && (
                            <span className="inline-flex flex-col">
                              <ArrowUp className="w-3 h-3 opacity-40" />
                              <ArrowDown className="w-3 h-3 opacity-40 -mt-1" />
                            </span>
                          )}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {leases.map((lease, idx) => (
                    <LeaseTableRow key={lease.id} lease={lease} idx={idx} />
                  ))}
                </tbody>
              </table>
            </div>
            <div
              style={{
                padding: "16px",
                borderTop: "1px solid var(--border)",
                backgroundColor: "var(--surface)",
                fontSize: "12px",
                color: "var(--text-secondary)",
              }}
            >
              Showing {leases.length} of {summary.total} leases
            </div>
          </AppCard>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {leases.map((lease) => (
                <LeaseCard key={lease.id} lease={lease} />
              ))}
            </div>
            {leases.length === 0 && (
              <AppCard>
                <div className="text-center py-12">
                  <p style={{ color: "var(--text-secondary)" }}>No leases found</p>
                </div>
              </AppCard>
            )}
            {leases.length > 0 && (
              <p className="mt-4 text-sm" style={{ color: "var(--text-secondary)" }}>
                Showing {leases.length} of {summary.total} leases
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
