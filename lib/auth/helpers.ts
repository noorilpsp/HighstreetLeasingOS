import type { AppUser } from "./types";

export function userInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.charAt(0).toUpperCase();
  return `${parts[0]!.charAt(0)}${parts[parts.length - 1]!.charAt(0)}`.toUpperCase();
}

export function greetingFirstName(user: AppUser): string {
  const first = user.fullName.trim().split(/\s+/)[0];
  return first || user.fullName;
}
