import { ACTIVE_PIPELINE_STAGES } from "@/lib/opportunities/helpers";

export type TenantStatus = "active" | "negotiating" | "expired" | "former";

export interface LeaseForStatus {
  status: "active" | "expired" | "terminated" | "pending_commencement";
  endDate: string;
}

export interface OpportunityForStatus {
  stage: string;
  type?: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

export function tenantNameToSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getCategoryColor(category: string | null): string {
  switch (category) {
    case "F&B":
      return "bg-orange-500";
    case "Fashion":
      return "bg-blue-500";
    case "Sports":
      return "bg-green-500";
    case "Luxury":
      return "bg-purple-500";
    case "Home & Lifestyle":
      return "bg-teal-500";
    case "Anchor":
      return "bg-gray-500";
    default:
      return "bg-gray-400";
  }
}

export function getCategoryBadgeStyle(category: string | null): {
  bg: string;
  text: string;
  avatar: string;
} {
  switch (category) {
    case "F&B":
      return { bg: "bg-orange-50", text: "text-orange-700", avatar: "#f97316" };
    case "Fashion":
      return { bg: "bg-blue-50", text: "text-blue-700", avatar: "#3b82f6" };
    case "Sports":
      return { bg: "bg-green-50", text: "text-green-700", avatar: "#16a34a" };
    case "Luxury":
      return { bg: "bg-purple-50", text: "text-purple-700", avatar: "#a855f7" };
    case "Home & Lifestyle":
      return { bg: "bg-teal-50", text: "text-teal-700", avatar: "#14b8a6" };
    case "Anchor":
      return { bg: "bg-gray-50", text: "text-gray-700", avatar: "#9ca3af" };
    default:
      return { bg: "bg-gray-50", text: "text-gray-700", avatar: "#9ca3af" };
  }
}

export function isActiveLeaseStatus(
  status: LeaseForStatus["status"]
): boolean {
  return status === "active" || status === "pending_commencement";
}

export function isActiveOpportunityStage(stage: string): boolean {
  return ACTIVE_PIPELINE_STAGES.includes(
    stage as (typeof ACTIVE_PIPELINE_STAGES)[number]
  );
}

export function isRenewalOpportunity(
  type: string | undefined,
  stage: string
): boolean {
  return type === "renewal" && isActiveOpportunityStage(stage);
}

export function getDerivedTenantStatus(
  leases: LeaseForStatus[],
  opportunities: OpportunityForStatus[]
): TenantStatus {
  const hasActiveOpportunity = opportunities.some((opp) =>
    isActiveOpportunityStage(opp.stage)
  );
  if (hasActiveOpportunity) return "negotiating";

  const hasActiveLease = leases.some((lease) =>
    isActiveLeaseStatus(lease.status)
  );
  if (hasActiveLease) return "active";

  if (leases.length === 0) return "former";

  if (leases.every((lease) => lease.status === "terminated")) {
    return "former";
  }

  const mostRecent = [...leases].sort((a, b) =>
    b.endDate.localeCompare(a.endDate)
  )[0];

  if (mostRecent?.status === "expired") return "expired";
  if (mostRecent?.status === "terminated") return "former";

  return "former";
}

export function getTenantStatus(input: {
  leases: LeaseForStatus[];
  opportunities: OpportunityForStatus[];
}): TenantStatus {
  return getDerivedTenantStatus(input.leases, input.opportunities);
}

export function getLeaseExpiryColor(daysRemaining: number | null): string {
  if (daysRemaining === null) return "var(--text-secondary)";
  if (daysRemaining < 60) return "#dc2626";
  if (daysRemaining <= 180) return "#f59e0b";
  return "var(--text-secondary)";
}

export function buildTenantsUrl(params: {
  status?: string;
  category?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params.category && params.category !== "all") {
    query.set("category", params.category);
  }
  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }
  const value = query.toString();
  return value ? `/tenants?${value}` : "/tenants";
}
