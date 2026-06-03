"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { updateTaskStatus } from "@/lib/actions/tasks";

interface TaskCheckboxProps {
  taskId: string;
  completed: boolean;
  onCompleted?: (taskId: string) => void;
}

export function TaskCheckbox({ taskId, completed, onCompleted }: TaskCheckboxProps) {
  const [localCompleted, setLocalCompleted] = useState(completed);
  const [isPending, startTransition] = useTransition();

  const handleChange = () => {
    if (localCompleted || isPending) return;

    setLocalCompleted(true);
    startTransition(async () => {
      try {
        await updateTaskStatus(taskId, "done");
        toast.success("Task marked as complete");
        onCompleted?.(taskId);
      } catch {
        setLocalCompleted(false);
        toast.error("Something went wrong. Please try again.");
      }
    });
  };

  return (
    <input
      type="checkbox"
      checked={localCompleted}
      onChange={(e) => {
        e.stopPropagation();
        handleChange();
      }}
      disabled={isPending}
      className="w-5 h-5 mt-0.5 cursor-pointer"
    />
  );
}
