import { formatDateLabel } from "@/lib/units/helpers";

export const DOCUMENTS_BUCKET = "documents";

export const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;

export const ALLOWED_DOCUMENT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export type DocumentType =
  | "proposal"
  | "loi"
  | "lease_draft"
  | "signed_lease"
  | "floor_plan"
  | "tenant_submission"
  | "other";

export const DOCUMENT_TYPE_OPTIONS: { value: DocumentType; label: string }[] = [
  { value: "proposal", label: "Proposal" },
  { value: "loi", label: "LOI" },
  { value: "lease_draft", label: "Lease draft" },
  { value: "signed_lease", label: "Signed lease" },
  { value: "floor_plan", label: "Floor plan" },
  { value: "tenant_submission", label: "Tenant submission" },
  { value: "other", label: "Other" },
];

export function documentTypeLabel(type: DocumentType | null): string {
  if (!type) return "Document";
  return DOCUMENT_TYPE_OPTIONS.find((o) => o.value === type)?.label ?? type;
}

export interface DocumentRecord {
  id: string;
  name: string;
  type: DocumentType | null;
  typeLabel: string;
  version: number;
  uploadedAt: string;
  uploadedByName: string | null;
  signedUrl: string | null;
}

export interface DocumentFilters {
  linkedOpportunityId?: string;
  linkedTenantId?: string;
  linkedUnitId?: string;
  linkedLeaseId?: string;
}

export interface DocumentEntityLinks {
  linkedOpportunityId?: string;
  linkedTenantId?: string;
  linkedUnitId?: string;
  linkedLeaseId?: string;
}

export function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "file";
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  return cleaned.length > 0 ? cleaned.slice(0, 200) : "file";
}

export function buildStoragePath(
  links: DocumentEntityLinks,
  fileName: string
): string {
  const entity = resolveStorageEntity(links);
  if (!entity) {
    throw new Error("At least one linked record is required");
  }
  const safeName = sanitizeFileName(fileName);
  return `${entity.folder}/${entity.id}/${Date.now()}-${safeName}`;
}

export function resolveStorageEntity(links: DocumentEntityLinks): {
  folder: string;
  id: string;
} | null {
  if (links.linkedOpportunityId) {
    return { folder: "opportunities", id: links.linkedOpportunityId };
  }
  if (links.linkedLeaseId) {
    return { folder: "leases", id: links.linkedLeaseId };
  }
  if (links.linkedTenantId) {
    return { folder: "tenants", id: links.linkedTenantId };
  }
  if (links.linkedUnitId) {
    return { folder: "units", id: links.linkedUnitId };
  }
  return null;
}

export function hasDocumentLink(filters: DocumentFilters): boolean {
  return Boolean(
    filters.linkedOpportunityId ||
      filters.linkedTenantId ||
      filters.linkedUnitId ||
      filters.linkedLeaseId
  );
}

export function validateDocumentFile(file: File): string | null {
  if (file.size > MAX_DOCUMENT_BYTES) {
    return "File must be 50MB or smaller";
  }
  if (
    !ALLOWED_DOCUMENT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
    )
  ) {
    return "File type not allowed. Use PDF, Word, JPEG, or PNG.";
  }
  return null;
}

export function formatDocumentUploadedAt(date: Date): string {
  return (
    formatDateLabel(date.toISOString().slice(0, 10)) ??
    date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  );
}
