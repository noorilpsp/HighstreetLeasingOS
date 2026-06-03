import { format } from "date-fns";

export function getGreeting(hour: number): string {
  if (hour >= 5 && hour <= 11) return "Good morning";
  if (hour >= 12 && hour <= 16) return "Good afternoon";
  return "Good evening";
}

export function formatDashboardDate(date: Date): string {
  return format(date, "EEEE, d MMMM yyyy");
}

export function formatEventTime(date: Date): string {
  return format(date, "h:mm a");
}

export function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes === 1 ? "" : "s"} ago`;
  }
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;
  }
  if (diffDays < 2) return "Yesterday";
  return `${diffDays} days ago`;
}

export function formatPipelineValue(amount: number): string {
  if (amount >= 1_000_000) {
    return `EGP ${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `EGP ${amount.toLocaleString("en-US")}`;
  }
  return `EGP ${amount}`;
}

export function formatMonthlyRent(amount: number | null): string {
  if (amount === null) return "—";
  return `EGP ${amount.toLocaleString("en-US")}/mo`;
}

export function truncateText(text: string | null, maxLength: number): string | null {
  if (!text) return null;
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trim()}…`;
}

export function getEventTypeLabel(type: string | null): string {
  if (!type) return "Event";
  return type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function getEventTypeColor(type: string | null): string {
  switch (type) {
    case "site_visit":
      return "#fbbf24";
    case "call":
      return "#60a5fa";
    case "meeting":
      return "#4ade80";
    case "internal_review":
      return "#9ca3af";
    case "follow_up":
      return "#a78bfa";
    case "lease_expiry_reminder":
      return "#ef4444";
    default:
      return "#9ca3af";
  }
}

export function getStageColor(stage: string): string {
  const colors: Record<string, string> = {
    inquiry: "#d1d5db",
    qualified: "#93c5fd",
    site_visit: "#7dd3fc",
    proposal: "#fcd34d",
    negotiation: "#fb923c",
    loi: "#2dd4bf",
    legal: "#d8b4fe",
    signed: "#86efac",
    lost: "#f87171",
  };
  return colors[stage] ?? "#d1d5db";
}

export function getLeaseExpiryUrgencyColor(daysRemaining: number): string {
  if (daysRemaining < 30) return "#dc2626";
  if (daysRemaining < 90) return "#f59e0b";
  return "var(--text-secondary)";
}

export function getActivityColor(type: string): string {
  switch (type) {
    case "call":
      return "#3b82f6";
    case "email":
      return "#ec4899";
    case "site_visit":
      return "#f59e0b";
    case "meeting":
      return "#10b981";
    case "note":
      return "#8b5cf6";
    default:
      return "#9ca3af";
  }
}

export const NEGOTIATION_STAGES = [
  "proposal",
  "negotiation",
  "loi",
  "legal",
] as const;

export const ACTIVE_PIPELINE_STAGES = [
  "inquiry",
  "qualified",
  "site_visit",
  "proposal",
  "negotiation",
  "loi",
  "legal",
] as const;
