import { getTasks, getTaskStats } from "@/lib/actions/tasks";
import { getUsers } from "@/lib/actions/users";
import { TasksPageClient } from "@/components/tasks/tasks-page-client";

export default async function TasksPage() {
  const [tasks, stats, users] = await Promise.all([
    getTasks(),
    getTaskStats(),
    getUsers(),
  ]);

  return <TasksPageClient tasks={tasks} stats={stats} users={users} />;
}
