"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppCard } from "@/components/leasing-os/app-card";
import { StatusBadge } from "@/components/leasing-os/status-badge";
import type { UnitListItem } from "@/lib/actions/units";
import { getLeaseExpiryColor } from "@/lib/units/helpers";
import {
  Plus,
  Search,
  Grid3x3,
  List,
  Ruler,
  Building2,
} from "lucide-react";

interface UnitsPageClientProps {
  units: UnitListItem[];
  allUnits: UnitListItem[];
  activeFilter: string;
  searchQuery: string;
}

const FILTER_KEYS = [
  { label: "All", key: "all" },
  { label: "Vacant", key: "vacant" },
  { label: "Occupied", key: "occupied" },
  { label: "Under Negotiation", key: "under-negotiation" },
  { label: "Under Fitout", key: "under-fitout" },
] as const;

function buildUnitsUrl(status: string, search: string) {
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (search.trim()) params.set("search", search.trim());
  const query = params.toString();
  return query ? `/units?${query}` : "/units";
}

export function UnitsPageClient({
  units,
  allUnits,
  activeFilter,
  searchQuery,
}: UnitsPageClientProps) {
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const router = useRouter();

  const filters = FILTER_KEYS.map((filter) => ({
    ...filter,
    count:
      filter.key === "all"
        ? allUnits.length
        : allUnits.filter((unit) => unit.uiStatus === filter.key).length,
  }));

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1
                className="text-3xl font-bold mb-1"
                style={{ color: "var(--text-primary)" }}
              >
                Units
              </h1>
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Manage and track all your units across properties.
              </p>
            </div>
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
              style={{ backgroundColor: "var(--accent)", color: "white" }}
            >
              <Plus className="w-5 h-5" />
              Add Unit
            </button>
          </div>
        </div>

        <div className="mb-6 space-y-4">
          <div className="flex gap-2 flex-wrap">
            {filters.map((filter) => (
              <Link
                key={filter.key}
                href={buildUnitsUrl(filter.key, searchQuery)}
                className="px-4 py-2 rounded-full text-sm font-medium transition-all"
                style={{
                  backgroundColor:
                    activeFilter === filter.key ? "var(--accent)" : "white",
                  color:
                    activeFilter === filter.key
                      ? "white"
                      : "var(--text-secondary)",
                  border:
                    activeFilter === filter.key
                      ? "none"
                      : "1px solid var(--border)",
                }}
              >
                {filter.label} ({filter.count})
              </Link>
            ))}
          </div>

          <form
            action="/units"
            method="get"
            className="flex gap-3 items-center"
          >
            {activeFilter !== "all" && (
              <input type="hidden" name="status" value={activeFilter} />
            )}
            <div
              className="flex-1 flex items-center gap-3 px-4 py-2 rounded-lg"
              style={{
                backgroundColor: "white",
                border: "1px solid var(--border)",
              }}
            >
              <Search
                className="w-5 h-5"
                style={{ color: "var(--text-secondary)" }}
              />
              <input
                type="text"
                name="search"
                defaultValue={searchQuery}
                placeholder="Search units..."
                className="flex-1 outline-none bg-transparent"
                style={{ color: "var(--text-primary)" }}
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{
                backgroundColor: "white",
                border: "1px solid var(--border)",
                color: "var(--text-secondary)",
              }}
            >
              Search
            </button>
            <div
              className="flex gap-2 bg-white rounded-lg p-1"
              style={{ border: "1px solid var(--border)" }}
            >
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className="p-2 rounded transition-colors"
                style={{
                  backgroundColor:
                    viewMode === "grid" ? "var(--surface)" : "transparent",
                }}
              >
                <Grid3x3
                  className="w-5 h-5"
                  style={{ color: "var(--text-secondary)" }}
                />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="p-2 rounded transition-colors"
                style={{
                  backgroundColor:
                    viewMode === "list" ? "var(--surface)" : "transparent",
                }}
              >
                <List
                  className="w-5 h-5"
                  style={{ color: "var(--text-secondary)" }}
                />
              </button>
            </div>
          </form>
        </div>

        {viewMode === "grid" &&
          (units.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {units.map((unit) => (
                <Link href={`/units/${unit.slug}`} key={unit.id}>
                  <div
                    className="block rounded-xl p-5 cursor-pointer transition-all"
                    style={{
                      backgroundColor: "white",
                      border: "1px solid var(--border)",
                      boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow =
                        "0 4px 6px rgba(0, 0, 0, 0.1)";
                      e.currentTarget.style.borderColor = "var(--accent)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow =
                        "0 1px 2px rgba(0, 0, 0, 0.05)";
                      e.currentTarget.style.borderColor = "var(--border)";
                    }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <p
                          className="text-lg font-bold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {unit.unitNumber}
                        </p>
                        <p
                          className="text-sm"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {unit.zoneName} · {unit.floor}
                        </p>
                      </div>
                      <StatusBadge variant={unit.uiStatus} />
                    </div>

                    <div className="space-y-2 mb-4">
                      <div
                        className="flex items-center gap-2 text-sm"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        <Ruler className="w-4 h-4" />
                        <span>{unit.areaSqm ?? "—"} sqm</span>
                      </div>
                      {unit.status === "occupied" && unit.tenantName && (
                        <div
                          className="flex items-center gap-2 text-sm"
                          style={{ color: "var(--text-primary)" }}
                        >
                          <Building2 className="w-4 h-4" />
                          <span>{unit.tenantName}</span>
                        </div>
                      )}
                      {unit.status === "vacant" && (
                        <p
                          className="text-sm italic"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Vacant
                        </p>
                      )}
                      {unit.status === "under_negotiation" && unit.tenantName && (
                        <p className="text-sm" style={{ color: "#f59e0b" }}>
                          {unit.tenantName} (negotiating)
                        </p>
                      )}
                    </div>

                    <div
                      className="pt-3 mt-3 flex items-center justify-between"
                      style={{ borderTop: "1px solid var(--border)" }}
                    >
                      <div>
                        {unit.status === "occupied" && unit.leaseExpiry && (
                          <p
                            className="text-xs"
                            style={{
                              color: getLeaseExpiryColor(unit.leaseExpiryDays),
                            }}
                          >
                            Lease expires {unit.leaseExpiry}
                          </p>
                        )}
                        {unit.status === "vacant" && (
                          <p className="text-xs" style={{ color: "#16a34a" }}>
                            Available immediately
                          </p>
                        )}
                        {unit.status === "under_negotiation" &&
                          unit.expectedClose && (
                            <p className="text-xs" style={{ color: "#f59e0b" }}>
                              Expected close: {unit.expectedClose}
                            </p>
                          )}
                        {unit.status === "under_fitout" && unit.expectedClose && (
                          <p className="text-xs" style={{ color: "#f59e0b" }}>
                            Opening: {unit.expectedClose}
                          </p>
                        )}
                      </div>
                      <span
                        className="text-sm font-medium"
                        style={{ color: "var(--accent)" }}
                      >
                        View →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <AppCard>
              <div className="flex flex-col items-center justify-center py-16">
                <Building2
                  className="w-12 h-12 mb-4"
                  style={{ color: "var(--text-secondary)" }}
                />
                <p
                  className="text-lg font-medium mb-2"
                  style={{ color: "var(--text-primary)" }}
                >
                  No units match this filter
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/units")}
                  className="text-sm mt-2"
                  style={{ color: "var(--accent)" }}
                >
                  Clear filters
                </button>
              </div>
            </AppCard>
          ))}

        {viewMode === "list" &&
          (units.length > 0 ? (
            <AppCard>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      {[
                        "Unit",
                        "Zone",
                        "Area",
                        "Status",
                        "Tenant",
                        "Lease Expiry",
                        "Action",
                      ].map((header) => (
                        <th
                          key={header}
                          className="text-left px-4 py-3 font-semibold text-sm"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {units.map((unit, idx) => (
                      <tr
                        key={unit.id}
                        style={{
                          backgroundColor:
                            idx % 2 === 0 ? "white" : "var(--surface)",
                          borderBottom: "1px solid var(--border)",
                        }}
                      >
                        <td
                          className="px-4 py-3 font-semibold"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {unit.unitNumber}
                        </td>
                        <td
                          className="px-4 py-3 text-sm"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {unit.zoneName}
                        </td>
                        <td
                          className="px-4 py-3 text-sm"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {unit.areaSqm ?? "—"} sqm
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge variant={unit.uiStatus} />
                        </td>
                        <td
                          className="px-4 py-3 text-sm"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {unit.tenantName || "—"}
                        </td>
                        <td
                          className="px-4 py-3 text-sm"
                          style={{
                            color: getLeaseExpiryColor(unit.leaseExpiryDays),
                          }}
                        >
                          {unit.leaseExpiry || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/units/${unit.slug}`}
                            className="text-sm font-medium"
                            style={{ color: "var(--accent)" }}
                          >
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </AppCard>
          ) : (
            <AppCard>
              <div className="flex flex-col items-center justify-center py-16">
                <Building2
                  className="w-12 h-12 mb-4"
                  style={{ color: "var(--text-secondary)" }}
                />
                <p
                  className="text-lg font-medium mb-2"
                  style={{ color: "var(--text-primary)" }}
                >
                  No units match this filter
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/units")}
                  className="text-sm mt-2"
                  style={{ color: "var(--accent)" }}
                >
                  Clear filters
                </button>
              </div>
            </AppCard>
          ))}
      </div>
    </div>
  );
}
