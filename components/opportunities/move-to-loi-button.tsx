"use client";

import { useTransition } from "react";
import { updateOpportunityStage } from "@/lib/actions/opportunities";

interface MoveToLoiButtonProps {
  opportunityId: string;
  disabled?: boolean;
}

export function MoveToLoiButton({
  opportunityId,
  disabled,
}: MoveToLoiButtonProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() =>
        startTransition(async () => {
          await updateOpportunityStage(opportunityId, "loi");
        })
      }
      disabled={disabled || isPending}
      className="px-3 py-1.5 text-sm font-medium rounded-lg text-white disabled:opacity-60"
      style={{ backgroundColor: "var(--accent)" }}
    >
      {isPending ? "Moving..." : "Move to LOI"}
    </button>
  );
}
