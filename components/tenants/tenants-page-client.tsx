"use client";

import Link from "next/link";
import { AppCard } from "@/components/leasing-os/app-card";
import { StatusBadge } from "@/components/leasing-os/status-badge";
import type { TenantListItem, TenantStats } from "@/lib/actions/tenants";
import type { TenantStatus } from "@/lib/tenants/helpers";
import {
  buildTenantsUrl,
  getCategoryBadgeStyle,
  getCategoryColor,
  getLeaseExpiryColor,
} from "@/lib/tenants/helpers";
import {
  Plus,
  Search,
  ChevronDown,
  Building2,
  Calendar,
  Clock,
  User,
  ArrowRight,
} from "lucide-react";

const filterTabs: Array<{ label: string; key: "all" | TenantStatus }> = [
  { label: "All", key: "all" },
  { label: "Active", key: "active" },
  { label: "Negotiating", key: "negotiating" },
  { label: "Expired", key: "expired" },
  { label: "Former", key: "former" },
];

interface TenantsPageClientProps {
  tenants: TenantListItem[];
  stats: TenantStats;
  categories: string[];
  activeStatus?: string;
  activeCategory?: string;
  searchQuery: string;
}

function TenantCard({ tenant }: { tenant: TenantListItem }) {
  const categoryStyle = getCategoryBadgeStyle(tenant.category);
  const isNegotiating = tenant.status === "negotiating";
  const isActive = tenant.status === "active";
  const activeUnits = tenant.activeLeases.map((lease) => lease.unitNumber);
  const unitsDisplay =
    activeUnits.length > 0
      ? activeUnits.length === 1
        ? activeUnits[0]
        : `${activeUnits[0]} +${activeUnits.length - 1} more`
      : "No units";

  const primaryLease = tenant.activeLeases[0];
  const leaseExpiryColor = getLeaseExpiryColor(
    primaryLease?.daysUntilExpiry ?? null
  );

  return (
    <Link href={`/tenants/${tenant.slug}`}>
      <AppCard className="h-full hover:shadow-md">
        <div className="flex flex-col h-full">
          <div className="flex justify-between gap-3 mb-4">
            <div className="flex items-center gap-3 flex-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm shrink-0 ${getCategoryColor(tenant.category)}`}
              >
                {tenant.name.charAt(0)}
              </div>
              <div className="flex flex-col justify-center">
                <p
                  className="font-semibold text-base leading-tight"
                  style={{ color: "var(--text-primary)" }}
                >
                  {tenant.name}
                </p>
                {tenant.category && (
                  <span
                    className={`text-xs font-medium rounded-full px-2 py-0.5 w-fit ${categoryStyle.bg} ${categoryStyle.text}`}
                  >
                    {tenant.category}
                  </span>
                )}
              </div>
            </div>
            <div className="shrink-0">
              {tenant.status === "active" && <StatusBadge variant="active" />}
              {tenant.status === "negotiating" && (
                <StatusBadge variant="under-negotiation" label="Negotiating" />
              )}
              {tenant.status === "expired" && <StatusBadge variant="expired" />}
              {tenant.status === "former" && (
                <StatusBadge variant="lost" label="Former" />
              )}
            </div>
          </div>

          <div className="border-t" style={{ borderColor: "var(--border)" }} />
          <div className="py-3 mt-3 space-y-2">
            <div
              className="flex items-center gap-2 text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              <Building2 className="w-4 h-4" />
              <span>{unitsDisplay}</span>
            </div>

            {isActive && primaryLease && (
              <div
                className="flex items-center gap-2 text-sm"
                style={{ color: leaseExpiryColor }}
              >
                <Calendar className="w-4 h-4" />
                <span>Lease expires {primaryLease.endDateLabel}</span>
              </div>
            )}

            {isNegotiating && tenant.activeOpportunity && (
              <div
                className="flex items-center gap-2 text-sm"
                style={{ color: "var(--text-secondary)" }}
              >
                <ArrowRight className="w-4 h-4" />
                <span>
                  {tenant.activeOpportunity.stageLabel} stage
                  {tenant.activeOpportunity.proposedRent
                    ? ` · EGP ${(tenant.activeOpportunity.proposedRent / 1000).toFixed(0)},000/mo proposed`
                    : ""}
                </span>
              </div>
            )}
          </div>

          <div
            className="border-t mt-3 pt-3 flex flex-col space-y-2 grow"
            style={{ borderColor: "var(--border)" }}
          >
            <div
              className="flex items-center justify-between text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>Last contact: {tenant.lastActivity}</span>
              </div>
            </div>
            <div
              className="flex items-center gap-1 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              <User className="w-3 h-3" />
              <span>{tenant.primaryContact?.name ?? "No contact"}</span>
            </div>
            <div className="mt-auto pt-2">
              <span className="text-xs font-medium" style={{ color: "var(--accent)" }}>
                View profile <ArrowRight className="w-3 h-3 inline" />
              </span>
            </div>
          </div>
        </div>
      </AppCard>
    </Link>
  );
}

export function TenantsPageClient({
  tenants,
  stats,
  categories,
  activeStatus,
  activeCategory,
  searchQuery,
}: TenantsPageClientProps) {
  const tabCounts: Record<string, number> = {
    all: stats.total,
    active: stats.active,
    negotiating: stats.negotiating,
    expired: stats.expired,
    former: stats.former,
  };

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
              Tenants
            </h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Manage tenant information and relationships.
            </p>
          </div>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
          >
            <Plus className="w-5 h-5" />
            Add Tenant
          </button>
        </div>

        <AppCard className="mb-6">
          <form action="/tenants" method="get" className="flex flex-col md:flex-row md:items-center gap-4">
            {activeStatus && activeStatus !== "all" && (
              <input type="hidden" name="status" value={activeStatus} />
            )}
            {activeCategory && activeCategory !== "all" && (
              <input type="hidden" name="category" value={activeCategory} />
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
                placeholder="Search tenants..."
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
                  {activeCategory && activeCategory !== "all"
                    ? activeCategory
                    : "All categories"}
                </span>
                <ChevronDown className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
              </summary>
              <div
                className="absolute z-20 mt-2 min-w-[180px] rounded-lg border bg-white p-2 shadow-sm"
                style={{ borderColor: "var(--border)" }}
              >
                <Link
                  href={buildTenantsUrl({ status: activeStatus, search: searchQuery })}
                  className="block px-3 py-2 text-sm rounded hover:bg-gray-50"
                >
                  All categories
                </Link>
                {categories.map((category) => (
                  <Link
                    key={category}
                    href={buildTenantsUrl({
                      status: activeStatus,
                      category,
                      search: searchQuery,
                    })}
                    className="block px-3 py-2 text-sm rounded hover:bg-gray-50"
                  >
                    {category}
                  </Link>
                ))}
              </div>
            </details>

            <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {stats.total} tenants · {stats.active} active leases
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
                href={buildTenantsUrl({
                  status: tab.key === "all" ? undefined : tab.key,
                  category: activeCategory,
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tenants.map((tenant) => (
            <TenantCard key={tenant.id} tenant={tenant} />
          ))}
        </div>

        {tenants.length === 0 && (
          <AppCard>
            <div className="text-center py-12">
              <p style={{ color: "var(--text-secondary)" }}>No tenants found</p>
            </div>
          </AppCard>
        )}
      </div>
    </div>
  );
}
