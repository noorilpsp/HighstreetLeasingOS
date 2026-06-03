"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { DashboardTask } from "@/lib/actions/dashboard";
import { updateTaskStatus } from "@/lib/actions/tasks";
import { CheckSquare } from "lucide-react";

interface DashboardTasksListProps {
  tasks: DashboardTask[];
}

function TaskRow({
  task,
  onComplete,
}: {
  task: DashboardTask;
  onComplete: (id: string) => void;
}) {
  const [isPending, startTransition] = useTransition();

  const handleComplete = () => {
    if (isPending) return;
    startTransition(async () => {
      try {
        await updateTaskStatus(task.id, "done");
        toast.success("Task marked as complete");
        onComplete(task.id);
      } catch {
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <div className="flex items-start gap-3">
      <div
        role="checkbox"
        aria-checked={false}
        tabIndex={0}
        onClick={handleComplete}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleComplete();
          }
        }}
        style={{
          width: "20px",
          height: "20px",
          border: "2px solid var(--border)",
          borderRadius: "4px",
          marginTop: "2px",
          flexShrink: 0,
          cursor: isPending ? "wait" : "pointer",
          opacity: isPending ? 0.6 : 1,
        }}
      />
      <div className="flex-1">
        <p style={{ color: "var(--text-primary)" }}>{task.title}</p>
        {task.linkedLabel && (
          <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
            {task.linkedLabel}
          </p>
        )}
        <div
          style={{
            width: "8px",
            height: "8px",
            borderRadius: "50%",
            marginTop: "4px",
            backgroundColor:
              task.priority === "high"
                ? "#dc2626"
                : task.priority === "medium"
                  ? "#f59e0b"
                  : "#9ca3af",
          }}
        />
      </div>
    </div>
  );
}

export function DashboardTasksList({ tasks }: DashboardTasksListProps) {
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const visibleTasks = tasks.filter((task) => !completedIds.has(task.id));

  if (visibleTasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-8">
        <CheckSquare
          className="w-10 h-10 mb-2"
          style={{ color: "var(--text-secondary)" }}
        />
        <p style={{ color: "var(--text-secondary)" }}>All caught up</p>
      </div>
    );
  }

  return (
    <>
      {visibleTasks.map((task) => (
        <TaskRow
          key={task.id}
          task={task}
          onComplete={(id) => setCompletedIds((prev) => new Set(prev).add(id))}
        />
      ))}
    </>
  );
}
