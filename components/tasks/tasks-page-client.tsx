"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format, parseISO, isSameDay, isWithinInterval, startOfWeek, endOfWeek } from "date-fns";
import { AppCard } from "@/components/leasing-os/app-card";
import { TaskCheckbox } from "@/components/tasks/task-checkbox";
import { TaskExpandPanel } from "@/components/tasks/task-expand-panel";
import { AddTaskDrawer } from "@/components/opportunities/form-drawers";
import type { TaskListItem, TaskStats } from "@/lib/actions/tasks";
import type { UserOption } from "@/lib/actions/users";
import { taskHasNotes, type TaskPriority } from "@/lib/tasks/helpers";
import { deleteTask } from "@/lib/actions/tasks";
import { toast } from "sonner";
import {
  Plus,
  Search,
  ChevronDown,
  CheckSquare,
  Kanban,
  Users,
  Building2,
} from "lucide-react";

type LinkedRecordType = "opportunity" | "tenant" | "unit";
type ActiveFilter = "all" | "today" | "overdue" | "week" | "completed";

function shortDueLabel(dueDate: string | null): string {
  if (!dueDate) return "No date";
  return format(parseISO(dueDate), "MMM d");
}

function isToday(dueDate: string | null): boolean {
  if (!dueDate) return false;
  return isSameDay(parseISO(dueDate), new Date());
}

function isThisWeek(dueDate: string | null): boolean {
  if (!dueDate) return false;
  const date = parseISO(dueDate);
  const now = new Date();
  return isWithinInterval(date, {
    start: startOfWeek(now, { weekStartsOn: 1 }),
    end: endOfWeek(now, { weekStartsOn: 1 }),
  });
}

function groupTasksByDate(taskList: TaskListItem[]) {
  const overdue: TaskListItem[] = [];
  const today: TaskListItem[] = [];
  const thisWeek: TaskListItem[] = [];
  const later: TaskListItem[] = [];

  taskList.forEach((task) => {
    if (task.overdue) {
      overdue.push(task);
    } else if (isToday(task.dueDate)) {
      today.push(task);
    } else if (isThisWeek(task.dueDate)) {
      thisWeek.push(task);
    } else {
      later.push(task);
    }
  });

  return { overdue, today, thisWeek, later };
}

function getLinkedRecordIcon(type: LinkedRecordType) {
  switch (type) {
    case "opportunity":
      return <Kanban className="w-3.5 h-3.5" />;
    case "tenant":
      return <Users className="w-3.5 h-3.5" />;
    case "unit":
      return <Building2 className="w-3.5 h-3.5" />;
  }
}

function getLinkedRecordLabel(type: LinkedRecordType): string {
  switch (type) {
    case "opportunity":
      return "Opportunity";
    case "tenant":
      return "Tenant";
    case "unit":
      return "Unit";
  }
}

function getPriorityColor(priority: TaskPriority): string {
  switch (priority) {
    case "high":
      return "#dc2626";
    case "medium":
      return "#f59e0b";
    case "low":
      return "#9ca3af";
  }
}

interface TasksPageClientProps {
  tasks: TaskListItem[];
  stats: TaskStats;
  users: UserOption[];
}

export function TasksPageClient({ tasks, stats, users }: TasksPageClientProps) {
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [showTaskDrawer, setShowTaskDrawer] = useState(false);
  const [hiddenTaskIds, setHiddenTaskIds] = useState<Set<string>>(new Set());
  const [completedTaskIds, setCompletedTaskIds] = useState<Set<string>>(new Set());
  const [notesByTaskId, setNotesByTaskId] = useState<Record<string, string>>({});

  const isTaskCompleted = (task: TaskListItem) =>
    task.completed || completedTaskIds.has(task.id);

  const getTaskNotes = (task: TaskListItem) =>
    notesByTaskId[task.id] ?? task.notes;

  const showNotePill = (task: TaskListItem) =>
    taskHasNotes(getTaskNotes(task));

  const visibleTasks = useMemo(
    () => tasks.filter((task) => !hiddenTaskIds.has(task.id)),
    [tasks, hiddenTaskIds]
  );

  const openTasks = visibleTasks.filter((task) => !isTaskCompleted(task));

  const filteredTasks = visibleTasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeFilter === "completed") {
      return isTaskCompleted(task) && matchesSearch;
    }

    if (isTaskCompleted(task)) return false;

    let matchesFilter = false;
    if (activeFilter === "all") matchesFilter = true;
    else if (activeFilter === "today") matchesFilter = isToday(task.dueDate);
    else if (activeFilter === "overdue") matchesFilter = task.overdue;
    else if (activeFilter === "week") matchesFilter = isThisWeek(task.dueDate);

    return matchesFilter && matchesSearch;
  });

  const grouped =
    activeFilter === "completed"
      ? { overdue: [], today: [], thisWeek: [], later: filteredTasks }
      : groupTasksByDate(filteredTasks);

  const thisWeekCount = openTasks.filter((t) => isThisWeek(t.dueDate)).length;
  const completedCount = visibleTasks.filter((t) => isTaskCompleted(t)).length;

  const handleDelete = async (taskId: string) => {
    try {
      await deleteTask(taskId);
      setHiddenTaskIds((prev) => new Set(prev).add(taskId));
      toast.success("Task deleted");
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  const renderTasksGroup = (
    groupTasks: TaskListItem[],
    groupLabel: string,
    groupKey: string
  ) => {
    if (groupTasks.length === 0) return null;

    let headerBg = "bg-gray-50";
    let headerBorder = "border-gray-300";
    let headerText = "text-gray-600";

    if (groupKey === "overdue") {
      headerBg = "bg-red-50";
      headerBorder = "border-red-500";
      headerText = "text-red-700";
    } else if (groupKey === "today") {
      headerBg = "bg-amber-50";
      headerBorder = "border-amber-500";
      headerText = "text-amber-700";
    }

    return (
      <div key={groupKey} className="mb-6">
        <div
          className={`${headerBg} border-l-4 px-4 py-2`}
          style={{
            backgroundColor:
              headerBg === "bg-red-50"
                ? "#fef2f2"
                : headerBg === "bg-amber-50"
                  ? "#fffbeb"
                  : "#f3f4f6",
            borderLeftColor:
              headerBorder === "border-red-500"
                ? "#ef4444"
                : headerBorder === "border-amber-500"
                  ? "#f59e0b"
                  : "#d1d5db",
            color:
              headerText === "text-red-700"
                ? "#b91c1c"
                : headerText === "text-amber-700"
                  ? "#b45309"
                  : "#4b5563",
          }}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{groupLabel}</p>
            <span className="text-xs px-2 py-1 rounded bg-white bg-opacity-60">
              {groupTasks.length}
            </span>
          </div>
        </div>

        <div className="bg-white border-b border-gray-200">
          {groupTasks.map((task) => (
            <div key={task.id} className="border-b border-gray-200 last:border-b-0">
              <div
                onClick={() =>
                  setExpandedTaskId(expandedTaskId === task.id ? null : task.id)
                }
                className="px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors"
                style={{ opacity: isTaskCompleted(task) ? 0.6 : 1 }}
              >
                <div className="flex items-start gap-3">
                  <div className="flex items-center gap-3 flex-1">
                    <TaskCheckbox
                      taskId={task.id}
                      completed={isTaskCompleted(task)}
                      onCompleted={(id) =>
                        setCompletedTaskIds((prev) => new Set(prev).add(id))
                      }
                    />
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0 mt-1"
                      style={{ backgroundColor: getPriorityColor(task.priority) }}
                    />
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className="text-sm font-medium"
                          style={{
                            color: "var(--text-primary)",
                            textDecoration: isTaskCompleted(task)
                              ? "line-through"
                              : "none",
                          }}
                        >
                          {task.title}
                        </p>
                        {showNotePill(task) && (
                          <span
                            className="text-xs px-2 py-0.5 rounded-full font-medium"
                            style={{
                              backgroundColor: "#eff6ff",
                              color: "#2563eb",
                            }}
                          >
                            Note
                          </span>
                        )}
                      </div>
                      {task.linkedRecord && (
                        <div className="flex items-center gap-1.5 mt-1.5 text-xs px-2 py-1 rounded bg-gray-100 w-fit">
                          <div style={{ color: "var(--text-secondary)" }}>
                            {getLinkedRecordIcon(task.linkedRecord.type)}
                          </div>
                          <Link
                            href={`/${task.linkedRecord.type === "opportunity" ? "opportunities" : task.linkedRecord.type === "tenant" ? "tenants" : "units"}/${task.linkedRecord.id}`}
                            className="text-gray-600 hover:text-gray-900"
                            style={{ color: "var(--text-secondary)" }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {getLinkedRecordLabel(task.linkedRecord.type)} ·{" "}
                            {task.linkedRecord.name}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <span
                      className="text-sm"
                      style={{
                        color: task.overdue
                          ? "#dc2626"
                          : isToday(task.dueDate)
                            ? "#f59e0b"
                            : "var(--text-secondary)",
                      }}
                    >
                      {shortDueLabel(task.dueDate)}
                    </span>
                    <div
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      {task.assigneeInitials}
                    </div>
                    <span
                      className="text-xs px-2 py-1 rounded-full font-medium flex-shrink-0"
                      style={{
                        backgroundColor:
                          task.priority === "high"
                            ? "#fee2e2"
                            : task.priority === "medium"
                              ? "#fef3c7"
                              : "#f3f4f6",
                        color:
                          task.priority === "high"
                            ? "#dc2626"
                            : task.priority === "medium"
                              ? "#b45309"
                              : "#6b7280",
                      }}
                    >
                      {task.priorityLabel}
                    </span>
                  </div>
                </div>
              </div>

              {expandedTaskId === task.id && (
                <div
                  className="px-4 py-3 border-t border-gray-200 bg-gray-50"
                  style={{ backgroundColor: "var(--surface)" }}
                >
                  {!isTaskCompleted(task) ? (
                    <TaskExpandPanel
                      task={task}
                      onCompleted={(id) =>
                        setCompletedTaskIds((prev) => new Set(prev).add(id))
                      }
                      onNotesUpdated={(id, notes) =>
                        setNotesByTaskId((prev) => ({ ...prev, [id]: notes }))
                      }
                      onDelete={handleDelete}
                    />
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label
                          className="block text-xs font-medium mb-1"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Notes
                        </label>
                        <textarea
                          readOnly
                          placeholder="Add notes..."
                          className="w-full px-3 py-2 rounded border text-sm"
                          style={{
                            borderColor: "var(--border)",
                            backgroundColor: "white",
                            color: "var(--text-primary)",
                          }}
                          defaultValue={task.notes || ""}
                        />
                      </div>
                      <span className="text-xs" style={{ color: "var(--text-secondary)" }}>
                        {task.createdByName
                          ? `Created by ${task.createdByName} · ${task.createdAtLabel}`
                          : task.createdAtLabel}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const hasFilteredTasks = Object.values(grouped).some((arr) => arr.length > 0);

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8 pb-24 md:pb-8">
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
              Tasks
            </h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Manage your leasing tasks and follow-ups.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowTaskDrawer(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors w-fit"
            style={{ backgroundColor: "var(--accent)", color: "var(--accent-foreground)" }}
          >
            <Plus className="w-5 h-5" />
            Add Task
          </button>
        </div>

        <AppCard className="mb-6 px-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                All Tasks
              </p>
              <p style={{ color: "var(--text-primary)" }} className="font-semibold text-lg">
                {stats.totalOpen}
              </p>
            </div>
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                Due Today
              </p>
              <p style={{ color: "#f59e0b", fontWeight: 600 }} className="text-lg">
                {stats.dueToday}
              </p>
            </div>
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                Overdue
              </p>
              <p style={{ color: "#dc2626", fontWeight: 600 }} className="text-lg">
                {stats.overdue}
              </p>
            </div>
            <div>
              <p style={{ color: "var(--text-secondary)" }} className="text-xs mb-1">
                Completed This Week
              </p>
              <p style={{ color: "#16a34a", fontWeight: 600 }} className="text-lg">
                {stats.completedThisWeek}
              </p>
            </div>
          </div>
        </AppCard>

        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {[
            { key: "all" as const, label: "All", count: stats.totalOpen },
            { key: "today" as const, label: "Due Today", count: stats.dueToday },
            { key: "overdue" as const, label: "Overdue", count: stats.overdue },
            { key: "week" as const, label: "This Week", count: thisWeekCount },
            { key: "completed" as const, label: "Completed", count: completedCount },
          ].map((tab) => {
            const isActive = activeFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveFilter(tab.key)}
                className="px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap flex-shrink-0"
                style={{
                  backgroundColor: isActive ? "var(--accent)" : "white",
                  color: isActive ? "white" : "var(--text-secondary)",
                  borderColor: !isActive ? "var(--border)" : "transparent",
                  border: !isActive ? "1px solid" : "none",
                }}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>

        <AppCard className="mb-6">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div
              className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <Search className="w-5 h-5" style={{ color: "var(--text-secondary)" }} />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-transparent flex-1 outline-none text-sm"
                style={{ color: "var(--text-primary)" }}
              />
            </div>
            <button
              type="button"
              className="flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                All assignees
              </span>
              <ChevronDown className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
            </button>
            <button
              type="button"
              className="flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                All priorities
              </span>
              <ChevronDown className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
            </button>
            <button
              type="button"
              className="flex items-center gap-2 px-3 py-2 rounded-lg"
              style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border)" }}
            >
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                Sort by due date
              </span>
              <ChevronDown className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />
            </button>
          </div>
        </AppCard>

        {hasFilteredTasks ? (
          <div>
            {activeFilter === "completed"
              ? renderTasksGroup(grouped.later, "COMPLETED", "completed")
              : (
                <>
                  {renderTasksGroup(grouped.overdue, "OVERDUE", "overdue")}
                  {renderTasksGroup(grouped.today, "TODAY", "today")}
                  {renderTasksGroup(grouped.thisWeek, "THIS WEEK", "week")}
                  {renderTasksGroup(grouped.later, "LATER", "later")}
                </>
              )}
          </div>
        ) : (
          <AppCard className="text-center py-12">
            <CheckSquare
              className="w-12 h-12 mx-auto mb-3 opacity-40"
              style={{ color: "var(--text-secondary)" }}
            />
            <p className="mb-2" style={{ color: "var(--text-primary)" }}>
              {activeFilter === "completed" ? "All caught up!" : "No tasks match this filter"}
            </p>
            {activeFilter !== "completed" && (
              <button
                type="button"
                onClick={() => {
                  setActiveFilter("all");
                  setSearchQuery("");
                }}
                className="text-sm font-medium mt-2 inline-block"
                style={{ color: "var(--accent)" }}
              >
                Clear filters
              </button>
            )}
          </AppCard>
        )}
      </div>

      <AddTaskDrawer
        isOpen={showTaskDrawer}
        onOpenChange={setShowTaskDrawer}
        users={users}
      />
    </div>
  );
}
