"use client";

import { useEffect, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { TaskListItem } from "@/lib/actions/tasks";
import { updateTaskNotes, updateTaskStatus } from "@/lib/actions/tasks";

interface TaskExpandPanelProps {
  task: TaskListItem;
  onCompleted: (id: string) => void;
  onNotesUpdated: (id: string, notes: string) => void;
  onDelete: (id: string) => void;
}

export function TaskExpandPanel({
  task,
  onCompleted,
  onNotesUpdated,
  onDelete,
}: TaskExpandPanelProps) {
  const [notes, setNotes] = useState(task.notes ?? "");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setNotes(task.notes ?? "");
  }, [task.id, task.notes]);

  const handleDone = () => {
    startTransition(async () => {
      try {
        const savedNotes = task.notes ?? "";
        if (notes !== savedNotes) {
          await updateTaskNotes(task.id, notes);
        }
        await updateTaskStatus(task.id, "done");
        onNotesUpdated(task.id, notes);
        onCompleted(task.id);
        toast.success("Task marked as complete");
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <label
          className="block text-xs font-medium mb-1"
          style={{ color: "var(--text-secondary)" }}
        >
          Notes
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add notes..."
          className="w-full px-3 py-2 rounded border text-sm"
          style={{
            borderColor: "var(--border)",
            backgroundColor: "white",
            color: "var(--text-primary)",
          }}
        />
      </div>
      <div className="flex items-center justify-between text-xs">
        <span style={{ color: "var(--text-secondary)" }}>
          {task.createdByName
            ? `Created by ${task.createdByName} · ${task.createdAtLabel}`
            : task.createdAtLabel}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDone}
            disabled={isPending}
            className="font-medium px-3 py-1 rounded flex items-center gap-1.5"
            style={{
              backgroundColor: "#16a34a",
              color: "white",
            }}
          >
            {isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              "Done"
            )}
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            disabled={isPending}
            className="font-medium"
            style={{ color: "#dc2626" }}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
