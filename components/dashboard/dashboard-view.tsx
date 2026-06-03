import Link from "next/link";
import { AppCard } from "@/components/leasing-os/app-card";
import type {
  DashboardActivity,
  DashboardEvent,
  DashboardLeaseExpiry,
  DashboardNegotiation,
  DashboardStats,
  DashboardTask,
} from "@/lib/actions/dashboard";
import {
  formatEventTime,
  formatPipelineValue,
  formatRelativeTime,
  getActivityColor,
  getEventTypeColor,
  getEventTypeLabel,
  getLeaseExpiryUrgencyColor,
  getStageColor,
} from "@/lib/dashboard/helpers";
import { DashboardTasksList } from "@/components/dashboard/dashboard-tasks-list";
import {
  Clock,
  Kanban,
  CheckSquare,
  CalendarDays,
  Activity,
  Phone,
  FileText,
  BookOpen,
  Mail,
  Handshake,
  MapPin,
} from "lucide-react";

interface DashboardViewProps {
  greeting: string;
  userName: string;
  formattedDate: string;
  stats: DashboardStats;
  todayEvents: DashboardEvent[];
  todayTasks: DashboardTask[];
  activeNegotiations: DashboardNegotiation[];
  leaseExpiries: DashboardLeaseExpiry[];
  recentActivity: DashboardActivity[];
}

function ActivityIcon({ type }: { type: string }) {
  switch (type) {
    case "call":
      return <Phone size={20} style={{ color: getActivityColor(type) }} />;
    case "email":
      return <Mail size={20} style={{ color: getActivityColor(type) }} />;
    case "site_visit":
      return <MapPin size={20} style={{ color: getActivityColor(type) }} />;
    case "meeting":
      return <Handshake size={20} style={{ color: getActivityColor(type) }} />;
    case "note":
      return <BookOpen size={20} style={{ color: getActivityColor(type) }} />;
    default:
      return <FileText size={20} style={{ color: getActivityColor(type) }} />;
  }
}

export function DashboardView({
  greeting,
  userName,
  formattedDate,
  stats,
  todayEvents,
  todayTasks,
  activeNegotiations,
  leaseExpiries,
  recentActivity,
}: DashboardViewProps) {
  const upcomingLeaseExpiries = leaseExpiries.filter(
    (lease) => lease.daysRemaining < 90
  );

  const kpiData = [
    {
      label: "Available Units",
      value: stats.availableUnits,
      trend: "+1 since last month",
      trendColor: "#16a34a",
    },
    {
      label: "Active Negotiations",
      value: stats.activeNegotiations,
      trend: `${stats.negotiationsInProposal} in proposal stage`,
      trendColor: "var(--text-secondary)",
    },
    {
      label: "Expiring in 90 days",
      value: stats.expiringLeases90,
      trend: `${stats.criticalLeases30} critical (< 30 days)`,
      trendColor: "#dc2626",
      valueColor:
        stats.expiringLeases90 > 0 ? "#dc2626" : "var(--text-primary)",
    },
    {
      label: "Pipeline Value",
      value: formatPipelineValue(stats.pipelineValue),
      trend: `Total contract value · ${stats.pipelineOpportunityCount} deals`,
      trendColor: "var(--text-secondary)",
      valueColor: "var(--accent)",
      valueLarge: true,
    },
    {
      label: "Renewals at Risk",
      value: stats.renewalsAtRisk,
      trend: "No renewal started",
      trendColor: stats.renewalsAtRisk > 0 ? "#dc2626" : "var(--text-secondary)",
      valueColor:
        stats.renewalsAtRisk > 0 ? "#dc2626" : "var(--text-secondary)",
    },
  ];

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
            {greeting}, {userName}
          </h1>
          <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {formattedDate}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {kpiData.map((kpi) => (
            <AppCard key={kpi.label}>
              <div>
                <div
                  className={`font-bold mb-2 ${kpi.valueLarge ? "text-xl" : "text-3xl"}`}
                  style={{ color: kpi.valueColor ?? "var(--text-primary)" }}
                >
                  {kpi.value}
                </div>
                <p className="text-sm mb-3" style={{ color: "var(--text-secondary)" }}>
                  {kpi.label}
                </p>
                <p className="text-xs" style={{ color: kpi.trendColor }}>
                  {kpi.trend}
                </p>
              </div>
            </AppCard>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          <div className="lg:col-span-2 space-y-8">
            <AppCard
              header={{
                title: "Today's Agenda",
                action: (
                  <Link href="/calendar" className="text-sm" style={{ color: "var(--accent)" }}>
                    View all
                  </Link>
                ),
              }}
            >
              <div className="space-y-4">
                {todayEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <CalendarDays
                      className="w-10 h-10 mb-2"
                      style={{ color: "var(--text-secondary)" }}
                    />
                    <p style={{ color: "var(--text-secondary)" }}>
                      No events scheduled today
                    </p>
                  </div>
                ) : (
                  todayEvents.map((event, idx) => {
                    const typeColor = getEventTypeColor(event.type);
                    const linkedLabel = [
                      event.unitNumber ? `Unit ${event.unitNumber}` : null,
                      event.tenantName,
                    ]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <div key={event.id}>
                        <div className="flex items-start gap-4">
                          <span
                            className="text-sm font-mono"
                            style={{
                              color: "var(--text-secondary)",
                              minWidth: "80px",
                            }}
                          >
                            {formatEventTime(event.startTime)}
                          </span>
                          <div className="flex-1">
                            <p style={{ color: "var(--text-primary)" }}>{event.title}</p>
                            {linkedLabel && (
                              <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                                {linkedLabel}
                              </p>
                            )}
                          </div>
                          <div
                            style={{
                              backgroundColor: `${typeColor}20`,
                              color: typeColor,
                              padding: "4px 12px",
                              borderRadius: "16px",
                              fontSize: "12px",
                              fontWeight: 500,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {getEventTypeLabel(event.type)}
                          </div>
                        </div>
                        {idx < todayEvents.length - 1 && (
                          <div className="my-3" style={{ borderTop: "1px solid var(--border)" }} />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </AppCard>

            <AppCard
              header={{
                title: "Active Negotiations",
                action: (
                  <Link href="/opportunities" className="text-sm" style={{ color: "var(--accent)" }}>
                    View pipeline
                  </Link>
                ),
              }}
            >
              <div className="space-y-3">
                {activeNegotiations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <Kanban className="w-10 h-10 mb-2" style={{ color: "var(--text-secondary)" }} />
                    <p style={{ color: "var(--text-secondary)" }}>No active negotiations</p>
                  </div>
                ) : (
                  activeNegotiations.map((opp) => (
                    <Link
                      key={opp.id}
                      href={`/opportunities/${opp.slug}`}
                      className="flex items-center justify-between p-3 rounded-lg transition-colors hover:bg-gray-100"
                      style={{
                        backgroundColor: "var(--surface)",
                        border: "1px solid transparent",
                      }}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div
                          style={{
                            width: "8px",
                            height: "24px",
                            backgroundColor: getStageColor(opp.stage),
                            borderRadius: "4px",
                          }}
                        />
                        <div className="flex-1">
                          <p style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                            {opp.tenantName}
                          </p>
                          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                            {opp.unitNumber ? `Unit ${opp.unitNumber}` : opp.stageLabel}
                          </p>
                        </div>
                      </div>
                      <p
                        style={{
                          color: "var(--text-primary)",
                          fontWeight: 500,
                          textAlign: "right",
                        }}
                      >
                        {opp.proposedRentLabel}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </AppCard>
          </div>

          <div className="space-y-8">
            <AppCard
              header={{
                title: "Tasks Due Today",
                action: (
                  <span
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "white",
                      padding: "2px 8px",
                      borderRadius: "12px",
                      fontSize: "12px",
                      fontWeight: 600,
                    }}
                  >
                    {todayTasks.length}
                  </span>
                ),
              }}
            >
              <div className="space-y-3">
                {todayTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <CheckSquare
                      className="w-10 h-10 mb-2"
                      style={{ color: "var(--text-secondary)" }}
                    />
                    <p style={{ color: "var(--text-secondary)" }}>All caught up</p>
                  </div>
                ) : (
                  <DashboardTasksList tasks={todayTasks} />
                )}
              </div>
            </AppCard>

            <AppCard
              header={{
                title: "Lease Expiries",
                action: (
                  <Link href="/leases" className="text-sm" style={{ color: "var(--accent)" }}>
                    View all
                  </Link>
                ),
              }}
            >
              <div className="space-y-3">
                {upcomingLeaseExpiries.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8">
                    <Clock className="w-10 h-10 mb-2" style={{ color: "var(--text-secondary)" }} />
                    <p style={{ color: "var(--text-secondary)" }}>
                      No expiries in the next 90 days
                    </p>
                  </div>
                ) : (
                  upcomingLeaseExpiries.map((lease) => (
                    <Link
                      key={lease.id}
                      href="/leases"
                      className="flex items-center justify-between py-2 hover:opacity-80"
                    >
                      <div>
                        <p style={{ color: "var(--text-primary)", fontWeight: 500 }}>
                          {lease.tenantName}
                        </p>
                        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                          Unit {lease.unitNumber}
                        </p>
                      </div>
                      <p
                        style={{
                          color: getLeaseExpiryUrgencyColor(lease.daysRemaining),
                          fontWeight: 500,
                          fontSize: "14px",
                        }}
                      >
                        {lease.daysRemaining}d
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </AppCard>
          </div>
        </div>

        <AppCard header={{ title: "Recent Activity" }}>
          <div className="mb-2">
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Last 7 days
            </p>
          </div>
          <div className="space-y-4">
            {recentActivity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8">
                <Activity className="w-10 h-10 mb-2" style={{ color: "var(--text-secondary)" }} />
                <p style={{ color: "var(--text-secondary)" }}>No recent activity</p>
              </div>
            ) : (
              recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-center gap-4">
                  <div
                    style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "50%",
                      backgroundColor: `${getActivityColor(activity.type)}20`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <ActivityIcon type={activity.type} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      style={{
                        color: "var(--text-primary)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {activity.title}
                      {activity.body ? ` — ${activity.body}` : ""}
                    </p>
                    <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                      {activity.linkedLabel}
                      {activity.createdByName ? ` · ${activity.createdByName}` : ""}
                    </p>
                  </div>
                  <p
                    className="text-xs whitespace-nowrap"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {formatRelativeTime(activity.occurredAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </AppCard>
      </div>
    </div>
  );
}
