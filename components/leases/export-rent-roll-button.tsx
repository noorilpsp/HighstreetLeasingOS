"use client";

import { useTransition } from "react";
import { Download } from "lucide-react";
import { exportRentRoll } from "@/lib/actions/leases";

export function ExportRentRollButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() =>
        startTransition(async () => {
          const csv = await exportRentRoll();
          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          const today = new Date().toISOString().slice(0, 10);
          link.href = url;
          link.download = `rent-roll-${today}.csv`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        })
      }
      className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-60"
      style={{
        backgroundColor: "var(--surface)",
        border: "1px solid var(--border)",
        color: "var(--text-secondary)",
      }}
    >
      <Download className="w-4 h-4" />
      {isPending ? "Exporting..." : "Export"}
    </button>
  );
}
