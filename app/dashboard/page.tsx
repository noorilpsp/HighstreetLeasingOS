import {
  getDashboardStats,
  getTodayEvents,
  getTodayTasks,
  getActiveNegotiations,
  getLeaseExpiries,
  getRecentActivity,
} from "@/lib/actions/dashboard";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import {
  formatDashboardDate,
  getGreeting,
} from "@/lib/dashboard/helpers";
import { requireUser } from "@/lib/auth/require-user";
import { greetingFirstName } from "@/lib/auth/helpers";

export default async function DashboardPage() {
  const user = await requireUser();
  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const formattedDate = formatDashboardDate(now);
  const userName = greetingFirstName(user);

  const [
    stats,
    todayEvents,
    todayTasks,
    activeNegotiations,
    leaseExpiries,
    recentActivity,
  ] = await Promise.all([
    getDashboardStats(),
    getTodayEvents(),
    getTodayTasks(),
    getActiveNegotiations(),
    getLeaseExpiries(),
    getRecentActivity(),
  ]);

  return (
    <DashboardView
      greeting={greeting}
      userName={userName}
      formattedDate={formattedDate}
      stats={stats}
      todayEvents={todayEvents}
      todayTasks={todayTasks}
      activeNegotiations={activeNegotiations}
      leaseExpiries={leaseExpiries}
      recentActivity={recentActivity}
    />
  );
}
