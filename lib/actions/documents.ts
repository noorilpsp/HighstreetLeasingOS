"use server";

import { db } from "@/lib/db";
import { auditLog, documents, users } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { getActionUser } from "@/lib/auth/action-user";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidateLinkedRecordPaths } from "@/lib/revalidation/paths";
import {
  ALLOWED_DOCUMENT_MIME_TYPES,
  DOCUMENTS_BUCKET,
  MAX_DOCUMENT_BYTES,
  buildStoragePath,
  documentTypeLabel,
  formatDocumentUploadedAt,
  hasDocumentLink,
  resolveStorageEntity,
  type DocumentEntityLinks,
  type DocumentFilters,
  type DocumentRecord,
  type DocumentType,
} from "@/lib/documents/helpers";

const SIGNED_URL_TTL_SECONDS = 3600;

function buildWhereClause(filters: DocumentFilters) {
  const conditions = [];
  if (filters.linkedOpportunityId) {
    conditions.push(
      eq(documents.linkedOpportunityId, filters.linkedOpportunityId)
    );
  }
  if (filters.linkedTenantId) {
    conditions.push(eq(documents.linkedTenantId, filters.linkedTenantId));
  }
  if (filters.linkedUnitId) {
    conditions.push(eq(documents.linkedUnitId, filters.linkedUnitId));
  }
  if (filters.linkedLeaseId) {
    conditions.push(eq(documents.linkedLeaseId, filters.linkedLeaseId));
  }
  return conditions.length === 1 ? conditions[0] : and(...conditions);
}

async function signStoragePath(path: string): Promise<string | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

  if (error) {
    console.error("createSignedUrl failed:", error.message);
    return null;
  }
  return data.signedUrl;
}

export async function getDocuments(
  filters: DocumentFilters
): Promise<DocumentRecord[]> {
  if (!hasDocumentLink(filters)) {
    return [];
  }

  const rows = await db
    .select({
      id: documents.id,
      name: documents.name,
      type: documents.type,
      fileUrl: documents.fileUrl,
      version: documents.version,
      uploadedAt: documents.uploadedAt,
      uploadedByName: users.fullName,
    })
    .from(documents)
    .leftJoin(users, eq(documents.uploadedBy, users.id))
    .where(buildWhereClause(filters))
    .orderBy(desc(documents.uploadedAt));

  const signed = await Promise.all(
    rows.map(async (row) => {
      const signedUrl = await signStoragePath(row.fileUrl);
      const type = row.type as DocumentType | null;
      return {
        id: row.id,
        name: row.name,
        type,
        typeLabel: documentTypeLabel(type),
        version: row.version,
        uploadedAt: formatDocumentUploadedAt(row.uploadedAt),
        uploadedByName: row.uploadedByName,
        signedUrl,
      };
    })
  );

  return signed;
}

export async function uploadDocument(
  formData: FormData
): Promise<{ success: boolean; error?: string; documentId?: string }> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { success: false, error: "No file provided" };
  }

  const typeRaw = formData.get("type");
  const type =
    typeof typeRaw === "string" && typeRaw.length > 0
      ? (typeRaw as DocumentType)
      : "other";

  const links: DocumentEntityLinks = {
    linkedOpportunityId:
      (formData.get("linkedOpportunityId") as string) || undefined,
    linkedTenantId: (formData.get("linkedTenantId") as string) || undefined,
    linkedUnitId: (formData.get("linkedUnitId") as string) || undefined,
    linkedLeaseId: (formData.get("linkedLeaseId") as string) || undefined,
  };

  if (!resolveStorageEntity(links)) {
    return { success: false, error: "Link document to a record first" };
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return { success: false, error: "File must be 50MB or smaller" };
  }

  if (
    !ALLOWED_DOCUMENT_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_DOCUMENT_MIME_TYPES)[number]
    )
  ) {
    return {
      success: false,
      error: "File type not allowed. Use PDF, Word, JPEG, or PNG.",
    };
  }

  const displayName =
    (formData.get("name") as string)?.trim() || file.name || "Document";
  const storagePath = buildStoragePath(links, file.name);
  const user = await getActionUser();

  const supabase = createAdminClient();
  const buffer = Buffer.from(await file.arrayBuffer());
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(storagePath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    console.error("storage upload failed:", uploadError.message);
    return { success: false, error: "Upload failed. Please try again." };
  }

  const [inserted] = await db
    .insert(documents)
    .values({
      name: displayName,
      type,
      fileUrl: storagePath,
      version: 1,
      linkedOpportunityId: links.linkedOpportunityId ?? null,
      linkedTenantId: links.linkedTenantId ?? null,
      linkedUnitId: links.linkedUnitId ?? null,
      linkedLeaseId: links.linkedLeaseId ?? null,
      uploadedBy: user.id,
    })
    .returning({ id: documents.id });

  if (!inserted) {
    await supabase.storage.from(DOCUMENTS_BUCKET).remove([storagePath]);
    return { success: false, error: "Failed to save document record" };
  }

  await db.insert(auditLog).values({
    entityType: "document",
    entityId: inserted.id,
    action: "uploaded",
    newValue: { name: displayName, type, path: storagePath, ...links },
    userId: user.id,
  });

  await revalidateLinkedRecordPaths(links);

  return { success: true, documentId: inserted.id };
}

export async function deleteDocument(
  documentId: string
): Promise<{ success: boolean; error?: string }> {
  const [row] = await db
    .select({
      id: documents.id,
      name: documents.name,
      fileUrl: documents.fileUrl,
      linkedOpportunityId: documents.linkedOpportunityId,
      linkedTenantId: documents.linkedTenantId,
      linkedUnitId: documents.linkedUnitId,
      linkedLeaseId: documents.linkedLeaseId,
    })
    .from(documents)
    .where(eq(documents.id, documentId))
    .limit(1);

  if (!row) {
    return { success: false, error: "Document not found" };
  }

  const user = await getActionUser();
  const supabase = createAdminClient();
  const { error: storageError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .remove([row.fileUrl]);

  if (storageError) {
    console.error("storage remove failed:", storageError.message);
  }

  await db.delete(documents).where(eq(documents.id, documentId));

  await db.insert(auditLog).values({
    entityType: "document",
    entityId: documentId,
    action: "deleted",
    oldValue: { name: row.name, path: row.fileUrl },
    userId: user.id,
  });

  await revalidateLinkedRecordPaths({
    linkedOpportunityId: row.linkedOpportunityId,
    linkedTenantId: row.linkedTenantId,
    linkedUnitId: row.linkedUnitId,
    linkedLeaseId: row.linkedLeaseId,
  });

  return { success: true };
}

export async function generateDownloadUrl(
  documentId: string
): Promise<{ url: string } | { error: string }> {
  const [row] = await db
    .select({ fileUrl: documents.fileUrl })
    .from(documents)
    .where(eq(documents.id, documentId))
    .limit(1);

  if (!row) {
    return { error: "Document not found" };
  }

  const signedUrl = await signStoragePath(row.fileUrl);
  if (!signedUrl) {
    return { error: "Could not generate download link" };
  }

  return { url: signedUrl };
}
