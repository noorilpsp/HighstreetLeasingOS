"use client";

import { useTransition } from "react";
import { Download } from "lucide-react";

interface CsvExportButtonProps {
  label?: string;
  filename: string;
  onExport: () => Promise<string>;
}

export function CsvExportButton({
  label = "Export CSV",
  filename,
  onExport,
}: CsvExportButtonProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const csv = await onExport();
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        })
      }
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
      style={{
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--text-secondary)",
      }}
    >
      <Download className="w-4 h-4" />
      {isPending ? "Exporting…" : label}
    </button>
  );
}
