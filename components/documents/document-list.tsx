"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteDocument,
  generateDownloadUrl,
} from "@/lib/actions/documents";
import type { DocumentRecord } from "@/lib/documents/helpers";

interface DocumentListProps {
  documents: DocumentRecord[];
  emptyMessage?: string;
  variant?: "card" | "compact";
}

export function DocumentList({
  documents,
  emptyMessage = "No documents uploaded",
  variant = "card",
}: DocumentListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDownload(doc: DocumentRecord) {
    startTransition(async () => {
      const result = await generateDownloadUrl(doc.id);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      window.open(result.url, "_blank", "noopener,noreferrer");
    });
  }

  function handleDelete(doc: DocumentRecord) {
    if (!window.confirm(`Delete "${doc.name}"? This cannot be undone.`)) {
      return;
    }

    startTransition(async () => {
      const result = await deleteDocument(doc.id);
      if (!result.success) {
        toast.error(result.error ?? "Delete failed");
        return;
      }
      toast.success("Document deleted");
      router.refresh();
    });
  }

  if (documents.length === 0) {
    return (
      <p
        className="text-sm"
        style={{ color: variant === "compact" ? "var(--text-secondary)" : undefined }}
      >
        {emptyMessage}
      </p>
    );
  }

  if (variant === "compact") {
    return (
      <div className="space-y-3">
        {documents.map((doc, idx) => (
          <div
            key={doc.id}
            className="group flex items-center justify-between py-2"
            style={{
              borderBottom:
                idx < documents.length - 1
                  ? "1px solid var(--border)"
                  : "none",
            }}
          >
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <FileText
                className="w-5 h-5 flex-shrink-0"
                style={{ color: "var(--text-secondary)" }}
              />
              <div className="min-w-0">
                <p
                  className="text-sm truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  {doc.name}
                </p>
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  {doc.typeLabel} · {doc.uploadedAt}
                  {doc.uploadedByName ? ` · ${doc.uploadedByName}` : ""}
                </p>
              </div>
            </div>
            <DocumentRowActions
              doc={doc}
              isPending={isPending}
              onDownload={() => handleDownload(doc)}
              onDelete={() => handleDelete(doc)}
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center justify-between p-3 border rounded-lg hover:border-accent/50 transition-colors group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <FileText size={18} className="text-secondary flex-shrink-0" />
            <div className="min-w-0">
              <p className="font-medium text-foreground text-sm truncate">
                {doc.name}
              </p>
              <p className="text-xs text-secondary">
                {doc.typeLabel} · {doc.uploadedAt}
                {doc.uploadedByName ? ` · ${doc.uploadedByName}` : ""}
              </p>
            </div>
          </div>
          <DocumentRowActions
            doc={doc}
            isPending={isPending}
            onDownload={() => handleDownload(doc)}
            onDelete={() => handleDelete(doc)}
            className="flex-shrink-0"
          />
        </div>
      ))}
    </div>
  );
}

function DocumentRowActions({
  isPending,
  onDownload,
  onDelete,
  className,
}: {
  doc: DocumentRecord;
  isPending: boolean;
  onDownload: () => void;
  onDelete: () => void;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-1 ${className ?? ""}`}>
      <button
        type="button"
        className="p-1 text-secondary hover:text-accent opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
        onClick={onDownload}
        disabled={isPending}
        aria-label="Download"
      >
        <Download size={16} />
      </button>
      <button
        type="button"
        className="p-1 text-secondary hover:text-destructive opacity-0 group-hover:opacity-100 transition-all disabled:opacity-50"
        onClick={onDelete}
        disabled={isPending}
        aria-label="Delete"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}
