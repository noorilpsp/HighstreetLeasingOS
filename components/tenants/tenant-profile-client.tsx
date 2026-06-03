"use client";

import { useState } from "react";
import Link from "next/link";
import { AppCard } from "@/components/leasing-os/app-card";
import { StatusBadge } from "@/components/leasing-os/status-badge";
import type { TenantDetail } from "@/lib/actions/tenants";
import type { DocumentRecord } from "@/lib/documents/helpers";
import { DocumentUpload } from "@/components/documents/document-upload";
import { DocumentList } from "@/components/documents/document-list";
import {
  getCategoryColor,
  getLeaseExpiryColor,
} from "@/lib/tenants/helpers";
import {
  ChevronLeft,
  Edit2,
  Plus,
  Phone,
  Mail,
  AlertCircle,
  FileText,
} from "lucide-react";
import { LogActivityDrawer } from "@/components/leasing-os/form-drawers";
import { AddTaskDrawer } from "@/components/opportunities/form-drawers";
import type { UserOption } from "@/lib/actions/users";

type TabType =
  | "overview"
  | "contacts"
  | "opportunities"
  | "leases"
  | "activities"
  | "documents";

function getActivityIcon(type: string) {
  switch (type) {
    case "call":
      return "☎️";
    case "email":
      return "📧";
    case "site_visit":
      return "📍";
    case "meeting":
      return "📅";
    case "note":
      return "📝";
    default:
      return "●";
  }
}

function getPriorityColor(priority: string) {
  switch (priority) {
    case "High":
      return { bg: "bg-red-50", text: "text-red-700" };
    case "Medium":
      return { bg: "bg-amber-50", text: "text-amber-700" };
    default:
      return { bg: "bg-gray-50", text: "text-gray-700" };
  }
}

function leaseStatusVariant(
  status: TenantDetail["leases"][number]["status"]
): "active" | "expired" | "under-fitout" | "lost" {
  if (status === "active") return "active";
  if (status === "pending_commencement") return "under-fitout";
  if (status === "expired") return "expired";
  return "lost";
}

function leaseStatusLabel(
  status: TenantDetail["leases"][number]["status"]
): string {
  switch (status) {
    case "active":
      return "Active";
    case "pending_commencement":
      return "Pending Commencement";
    case "expired":
      return "Expired";
    case "terminated":
      return "Terminated";
  }
}

interface TenantProfileClientProps {
  tenant: TenantDetail;
  users: UserOption[];
  documents: DocumentRecord[];
}

export function TenantProfileClient({
  tenant,
  users,
  documents,
}: TenantProfileClientProps) {
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [showTaskDrawer, setShowTaskDrawer] = useState(false);
  const hasActiveOpportunity = tenant.opportunities.some((opp) => opp.isActive);
  const categoryFull = [tenant.category, tenant.subCategory]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <Link
          href="/tenants"
          className="flex items-center gap-1 text-sm mb-6"
          style={{ color: "var(--text-secondary)" }}
        >
          <ChevronLeft className="w-4 h-4" />
          Tenants
        </Link>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-8">
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg ${getCategoryColor(tenant.category)}`}
            >
              {tenant.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-1" style={{ color: "var(--text-primary)" }}>
                {tenant.name}
              </h1>
              <div className="flex items-center gap-2">
                {categoryFull && (
                  <span className="text-xs font-medium rounded-full px-2 py-0.5 bg-blue-50 text-blue-700">
                    {categoryFull}
                  </span>
                )}
                {tenant.tenantSinceLabel && (
                  <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
                    {tenant.tenantSinceLabel}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            {tenant.status === "active" && <StatusBadge variant="active" />}
            {tenant.status === "negotiating" && (
              <StatusBadge variant="under-negotiation" label="Negotiating" />
            )}
            {tenant.status === "expired" && <StatusBadge variant="expired" />}
            {tenant.status === "former" && (
              <StatusBadge variant="lost" label="Former" />
            )}
            <button
              type="button"
              onClick={() => setShowActivityDrawer(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
              style={{
                backgroundColor: "white",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            >
              Log Activity
            </button>
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
              style={{ backgroundColor: "var(--accent)", color: "white" }}
            >
              <Plus className="w-5 h-5" />
              New Opportunity
            </button>
          </div>
        </div>

        <div className="flex gap-8 mb-8 border-b overflow-x-auto" style={{ borderColor: "var(--border)" }}>
          {(
            [
              "overview",
              "contacts",
              "opportunities",
              "leases",
              "activities",
              "documents",
            ] as TabType[]
          ).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className="pb-4 text-sm font-medium transition-colors capitalize whitespace-nowrap"
              style={{
                color: activeTab === tab ? "var(--accent)" : "var(--text-secondary)",
                borderBottom: activeTab === tab ? "2px solid var(--accent)" : "none",
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {tenant.showRenewalAlert && tenant.renewalOpportunity && (
                <div
                  className="p-4 rounded-lg flex items-start gap-3"
                  style={{ backgroundColor: "#fef3c7", border: "1px solid #fcd34d" }}
                >
                  <AlertCircle className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
                  <div className="text-sm text-amber-800">
                    <p className="font-semibold mb-1">
                      Lease expiring in {tenant.leaseExpiryDays} days — renewal in{" "}
                      {tenant.renewalOpportunity.stageLabel} stage
                    </p>
                  </div>
                </div>
              )}

              <AppCard header={{ title: "Current Situation" }}>
                <div className="space-y-4">
                  {!tenant.currentLease && !hasActiveOpportunity && (
                    <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                      No active lease
                    </p>
                  )}

                  {tenant.currentLease && (
                    <div>
                      <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                        {hasActiveOpportunity ? "Current Unit" : "Unit"}
                      </p>
                      <p className="text-sm mt-1" style={{ color: "var(--text-primary)" }}>
                        {tenant.currentLease.unitNumber}
                        {tenant.currentLease.areaSqm
                          ? ` · ${tenant.currentLease.areaSqm} sqm`
                          : ""}
                        {tenant.currentLease.zoneName
                          ? ` · ${tenant.currentLease.zoneName}`
                          : ""}
                      </p>
                    </div>
                  )}

                  {tenant.renewalOpportunity && tenant.currentLease ? (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                            Current Monthly Rent
                          </p>
                          <p className="text-sm mt-1" style={{ color: "var(--text-primary)" }}>
                            {tenant.currentLease.monthlyRentLabel ?? "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                            Proposed Renewal Rent
                          </p>
                          <p className="text-sm mt-1" style={{ color: "var(--text-primary)" }}>
                            {tenant.renewalOpportunity.proposedRentLabel ?? "—"}
                          </p>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                          Renewal Opportunity
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-sm" style={{ color: "var(--text-primary)" }}>
                            {tenant.renewalOpportunity.stageLabel} stage ·{" "}
                            {tenant.renewalOpportunity.daysInStage}d
                          </span>
                          <Link href={`/opportunities/${tenant.renewalOpportunity.slug}`}>
                            <span className="text-xs font-medium" style={{ color: "var(--accent)" }}>
                              View opportunity →
                            </span>
                          </Link>
                        </div>
                      </div>
                    </>
                  ) : tenant.currentLease && !hasActiveOpportunity ? (
                    <div>
                      <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                        Monthly Rent
                      </p>
                      <p className="text-sm mt-1" style={{ color: "var(--text-primary)" }}>
                        {tenant.currentLease.monthlyRentLabel ?? "—"}
                      </p>
                    </div>
                  ) : hasActiveOpportunity ? (
                    tenant.opportunities
                      .filter((opp) => opp.isActive)
                      .slice(0, 1)
                      .map((opp) => (
                        <div key={opp.id}>
                          <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                            Active Opportunity
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-sm" style={{ color: "var(--text-primary)" }}>
                              {opp.stageLabel} · {opp.proposedRentLabel ?? "—"}
                            </span>
                            <Link href={`/opportunities/${opp.slug}`}>
                              <span className="text-xs font-medium" style={{ color: "var(--accent)" }}>
                                View opportunity →
                              </span>
                            </Link>
                          </div>
                        </div>
                      ))
                  ) : null}
                </div>
              </AppCard>

              <AppCard
                header={{
                  title: "Recent Activities",
                  action: (
                    <button
                      type="button"
                      className="text-xs font-medium"
                      style={{ color: "var(--accent)" }}
                      onClick={() => setActiveTab("activities")}
                    >
                      View all
                    </button>
                  ),
                }}
              >
                <div className="space-y-4">
                  {tenant.activities.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                      No activities recorded
                    </p>
                  ) : (
                    tenant.activities.slice(0, 5).map((activity) => (
                      <div key={activity.id} className="flex gap-3">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center text-xs shrink-0"
                          style={{ backgroundColor: "var(--surface)" }}
                        >
                          {getActivityIcon(activity.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm" style={{ color: "var(--text-primary)" }}>
                            {activity.title}
                            {activity.body ? ` — ${activity.body}` : ""}
                          </p>
                          <div
                            className="flex items-center gap-2 mt-1 text-xs"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            <span>{activity.timestamp}</span>
                            {activity.createdByName && (
                              <>
                                <span>·</span>
                                <span>{activity.createdByName}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <button
                    type="button"
                    onClick={() => setShowActivityDrawer(true)}
                    className="text-xs font-medium mt-4"
                    style={{ color: "var(--accent)" }}
                  >
                    + Log activity
                  </button>
                </div>
              </AppCard>

              <AppCard
                header={{
                  title: "Open Tasks",
                  action: (
                    <button
                      type="button"
                      onClick={() => setShowTaskDrawer(true)}
                      className="text-xs font-medium"
                      style={{ color: "var(--accent)" }}
                    >
                      + Add task
                    </button>
                  ),
                }}
              >
                <div className="space-y-3">
                  {tenant.openTasks.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                      No open tasks
                    </p>
                  ) : (
                    tenant.openTasks.map((task) => {
                      const priorityColor = getPriorityColor(task.priority);
                      return (
                        <div
                          key={task.id}
                          className="flex items-start gap-3 p-3 rounded-lg"
                          style={{ backgroundColor: "var(--surface)" }}
                        >
                          <input type="checkbox" className="mt-1" readOnly />
                          <div className="flex-1">
                            <p className="text-sm" style={{ color: "var(--text-primary)" }}>
                              {task.title}
                            </p>
                            <div
                              className="flex items-center gap-2 mt-1 text-xs"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              <span
                                className={`px-2 py-0.5 rounded font-medium ${priorityColor.bg} ${priorityColor.text}`}
                              >
                                {task.priority}
                              </span>
                              {task.dueDateLabel && (
                                <span className={task.overdue ? "text-red-600" : ""}>
                                  Due {task.dueDateLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </AppCard>
            </div>

            <div className="space-y-6">
              <AppCard
                header={{
                  title: "Tenant Details",
                  action: <Edit2 className="w-4 h-4" style={{ color: "var(--text-secondary)" }} />,
                }}
              >
                <div className="space-y-3 text-sm">
                  {[
                    { label: "Legal Name", value: tenant.name },
                    { label: "Trade Name", value: tenant.tradeName },
                    { label: "Category", value: categoryFull || tenant.category },
                    { label: "Nationality", value: tenant.nationality },
                    { label: "Tax ID", value: tenant.taxId },
                    { label: "CR Number", value: tenant.crNumber },
                    { label: "Website", value: tenant.website },
                    { label: "Notes", value: tenant.notes },
                  ].map((item) => (
                    <div key={item.label}>
                      <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                        {item.label}
                      </p>
                      <p className="mt-1" style={{ color: "var(--text-primary)" }}>
                        {item.value ?? "—"}
                      </p>
                    </div>
                  ))}
                </div>
              </AppCard>

              {tenant.primaryContact && (
                <AppCard
                  header={{
                    title: "Primary Contact",
                    action: (
                      <button
                        type="button"
                        className="text-xs font-medium"
                        style={{ color: "var(--accent)" }}
                        onClick={() => setActiveTab("contacts")}
                      >
                        View all →
                      </button>
                    ),
                  }}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm ${getCategoryColor(tenant.category)}`}
                    >
                      {tenant.primaryContact.name.charAt(0)}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                        {tenant.primaryContact.name}
                      </p>
                      {tenant.primaryContact.role && (
                        <span className="text-xs font-medium rounded-full px-2 py-0.5 bg-amber-50 text-amber-700">
                          {tenant.primaryContact.role}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {tenant.primaryContact.phone && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        <span>{tenant.primaryContact.phone}</span>
                      </div>
                    )}
                    {tenant.primaryContact.email && (
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        <span>{tenant.primaryContact.email}</span>
                      </div>
                    )}
                  </div>
                </AppCard>
              )}

              {tenant.currentLease && (
                <AppCard header={{ title: "Current Lease" }}>
                  <div className="space-y-3 text-sm">
                    <div>
                      <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                        Unit
                      </p>
                      <p className="mt-1" style={{ color: "var(--text-primary)" }}>
                        {tenant.currentLease.unitNumber}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                          Start Date
                        </p>
                        <p className="mt-1" style={{ color: "var(--text-primary)" }}>
                          {tenant.currentLease.startDateLabel}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                          End Date
                        </p>
                        <p className="mt-1" style={{ color: "var(--text-primary)" }}>
                          {tenant.currentLease.endDateLabel}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                          Monthly Rent
                        </p>
                        <p className="mt-1" style={{ color: "var(--text-primary)" }}>
                          {tenant.currentLease.monthlyRentLabel ?? "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                          Lease Term
                        </p>
                        <p className="mt-1" style={{ color: "var(--text-primary)" }}>
                          {tenant.currentLease.termYears
                            ? `${tenant.currentLease.termYears} years`
                            : "—"}
                        </p>
                      </div>
                    </div>
                    <div
                      className="flex items-center justify-between pt-2 border-t"
                      style={{ borderColor: "var(--border)" }}
                    >
                      <span className="text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
                        Status
                      </span>
                      <div className="flex items-center gap-2">
                        <StatusBadge variant={leaseStatusVariant(tenant.currentLease.status)} />
                        {tenant.currentLease.daysUntilExpiry !== null && (
                          <span
                            className="text-xs font-medium"
                            style={{
                              color: getLeaseExpiryColor(
                                tenant.currentLease.daysUntilExpiry
                              ),
                            }}
                          >
                            {tenant.currentLease.daysUntilExpiry} days remaining
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </AppCard>
              )}
            </div>
          </div>
        )}

        {activeTab === "contacts" && (
          <div className="space-y-4">
            {tenant.contacts.length === 0 ? (
              <AppCard>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  No contacts on file
                </p>
              </AppCard>
            ) : (
              tenant.contacts.map((contact) => (
                <AppCard key={contact.id}>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold text-sm ${getCategoryColor(tenant.category)}`}
                      >
                        {contact.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                          {contact.name}
                          {contact.isPrimary && (
                            <span className="ml-2 text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                              Primary
                            </span>
                          )}
                        </p>
                        {contact.role && (
                          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                            {contact.role}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {contact.phone && (
                        <button
                          type="button"
                          className="p-2 rounded-lg hover:bg-gray-100"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                      )}
                      {contact.email && (
                        <button
                          type="button"
                          className="p-2 rounded-lg hover:bg-gray-100"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 text-xs" style={{ color: "var(--text-secondary)" }}>
                    {contact.phone && <div>{contact.phone}</div>}
                    {contact.email && <div>{contact.email}</div>}
                  </div>
                </AppCard>
              ))
            )}
            <button type="button" className="text-sm font-medium" style={{ color: "var(--accent)" }}>
              + Add contact
            </button>
          </div>
        )}

        {activeTab === "opportunities" && (
          <div className="space-y-4">
            {tenant.opportunities.length === 0 ? (
              <AppCard>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  No opportunities linked to this tenant
                </p>
              </AppCard>
            ) : (
              tenant.opportunities.map((opp) => (
                <Link key={opp.id} href={`/opportunities/${opp.slug}`}>
                  <AppCard>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                          {opp.title}
                        </p>
                        <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                          {opp.unitNumber ?? "—"} · {opp.stageLabel} · {opp.typeLabel}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                          {opp.proposedRent
                            ? `EGP ${(opp.proposedRent / 1000).toFixed(0)},000/mo`
                            : "—"}
                        </p>
                        <StatusBadge
                          variant={opp.isActive ? "under-negotiation" : "signed"}
                          label={opp.isActive ? "Active" : "Closed"}
                        />
                      </div>
                    </div>
                  </AppCard>
                </Link>
              ))
            )}
          </div>
        )}

        {activeTab === "leases" && (
          <AppCard header={{ title: "Lease History" }}>
            {tenant.leases.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                No lease history recorded for this tenant.
              </p>
            ) : (
              <div style={{ position: "relative", paddingLeft: "24px" }}>
                <div
                  style={{
                    position: "absolute",
                    left: "5px",
                    top: "0",
                    bottom: "0",
                    width: "2px",
                    backgroundColor: "#e5e7eb",
                  }}
                />
                {tenant.leases.map((lease, idx) => (
                  <div
                    key={lease.id}
                    style={{
                      marginBottom: idx < tenant.leases.length - 1 ? "24px" : "0",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: "-24px",
                        top: "6px",
                        width: "12px",
                        height: "12px",
                        borderRadius: "50%",
                        backgroundColor:
                          lease.status === "active" ||
                          lease.status === "pending_commencement"
                            ? "var(--accent)"
                            : "#9ca3af",
                        border: "3px solid white",
                        boxShadow:
                          lease.status === "active" ||
                          lease.status === "pending_commencement"
                            ? "0 0 0 1px var(--accent)"
                            : "0 0 0 1px var(--border)",
                        zIndex: 1,
                      }}
                    />
                    <p style={{ color: "var(--text-primary)", fontWeight: 500, marginBottom: "4px" }}>
                      Unit {lease.unitNumber}
                      {lease.zoneName ? ` · ${lease.zoneName}` : ""}
                    </p>
                    <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                      {lease.periodLabel}
                    </p>
                    {lease.monthlyRentLabel && (
                      <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
                        {lease.monthlyRentLabel}
                      </p>
                    )}
                    <div className="mt-2">
                      <StatusBadge
                        variant={leaseStatusVariant(lease.status)}
                        label={leaseStatusLabel(lease.status)}
                      />
                    </div>
                    {lease.daysUntilExpiry !== null &&
                      (lease.status === "active" ||
                        lease.status === "pending_commencement") && (
                        <p
                          className="text-xs font-medium mt-2"
                          style={{
                            color: getLeaseExpiryColor(lease.daysUntilExpiry),
                          }}
                        >
                          {lease.daysUntilExpiry} days remaining
                        </p>
                      )}
                  </div>
                ))}
              </div>
            )}
          </AppCard>
        )}

        {activeTab === "activities" && (
          <div className="space-y-4">
            {tenant.activities.length === 0 ? (
              <AppCard>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  No activities recorded
                </p>
              </AppCard>
            ) : (
              tenant.activities.map((activity) => (
                <AppCard key={activity.id}>
                  <div className="flex gap-4">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center text-sm shrink-0"
                      style={{ backgroundColor: "var(--surface)" }}
                    >
                      {getActivityIcon(activity.type)}
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-sm" style={{ color: "var(--text-primary)" }}>
                        {activity.title}
                      </p>
                      {activity.body && (
                        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
                          {activity.body}
                        </p>
                      )}
                      <div
                        className="flex items-center gap-2 mt-2 text-xs"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        <span>{activity.timestamp}</span>
                        {activity.createdByName && (
                          <>
                            <span>·</span>
                            <span>{activity.createdByName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </AppCard>
              ))
            )}
          </div>
        )}

        {activeTab === "documents" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <DocumentUpload linkedTenantId={tenant.id} />
            </div>
            <AppCard>
              <DocumentList documents={documents} />
            </AppCard>
          </div>
        )}
      </div>

      <LogActivityDrawer
        isOpen={showActivityDrawer}
        onOpenChange={setShowActivityDrawer}
        prefill={{ linkedTenantId: tenant.id }}
      />
      <AddTaskDrawer
        isOpen={showTaskDrawer}
        onOpenChange={setShowTaskDrawer}
        users={users}
        prefill={{ linkedTenantId: tenant.id }}
      />
    </div>
  );
}
