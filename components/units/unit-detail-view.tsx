"use client";

import Link from "next/link";
import { useState } from "react";
import { AppCard } from "@/components/leasing-os/app-card";
import { StatusBadge } from "@/components/leasing-os/status-badge";
import { UnitActivitiesList } from "@/components/units/unit-activities-list";
import { LogActivityDrawer } from "@/components/leasing-os/form-drawers";
import { AddTaskDrawer } from "@/components/opportunities/form-drawers";
import type { UnitDetail } from "@/lib/actions/units";
import type { UserOption } from "@/lib/actions/users";
import type { DocumentRecord } from "@/lib/documents/helpers";
import { DocumentUpload } from "@/components/documents/document-upload";
import { DocumentList } from "@/components/documents/document-list";
import {
  ChevronLeft,
  Edit,
  FileText,
  Plus,
} from "lucide-react";

const priorityColors: Record<string, string> = {
  high: "#dc2626",
  medium: "#f59e0b",
  low: "#9ca3af",
};

function leaseStatusVariant(
  status: UnitDetail["leases"][number]["status"]
): "active" | "expired" | "lost" | "under-negotiation" {
  switch (status) {
    case "active":
      return "active";
    case "expired":
      return "expired";
    case "terminated":
      return "lost";
    case "pending_commencement":
      return "under-negotiation";
  }
}

function leaseStatusLabel(
  status: UnitDetail["leases"][number]["status"]
): string {
  switch (status) {
    case "active":
      return "Active";
    case "expired":
      return "Expired";
    case "terminated":
      return "Terminated";
    case "pending_commencement":
      return "Pending";
  }
}

function opportunityStageVariant(
  stage: string
): "under-negotiation" | "under-fitout" | "signed" | "lost" | "active" {
  if (stage === "negotiation") return "under-negotiation";
  if (stage === "loi" || stage === "legal") return "under-fitout";
  if (stage === "signed") return "signed";
  if (stage === "lost") return "lost";
  return "active";
}

interface UnitDetailViewProps {
  unit: UnitDetail;
  users: UserOption[];
  documents: DocumentRecord[];
}

export function UnitDetailView({ unit, users, documents }: UnitDetailViewProps) {
  const primaryOpp = unit.primaryOpportunity;
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [showTaskDrawer, setShowTaskDrawer] = useState(false);

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <Link
          href="/units"
          className="flex items-center gap-1 text-sm mb-6"
          style={{ color: "var(--text-secondary)" }}
        >
          <ChevronLeft className="w-4 h-4" />
          Units
        </Link>

        <div className="flex items-start justify-between mb-8">
          <div>
            <h1
              className="text-3xl font-bold mb-1"
              style={{ color: "var(--text-primary)" }}
            >
              {unit.unitNumber}
            </h1>
            <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {unit.zoneName} · {unit.floor} · {unit.areaSqm ?? "—"} sqm
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge variant={unit.uiStatus} />
            <button
              className="flex items-center gap-2 px-3 py-2 rounded-lg border transition-colors"
              style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}
            >
              <Edit className="w-4 h-4" />
              Edit Unit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <AppCard header={{ title: "Current Status" }}>
              {primaryOpp ? (
                <div className="space-y-4">
                  <p style={{ color: "var(--text-primary)" }}>
                    Active negotiation with{" "}
                    {primaryOpp.tenantName ?? primaryOpp.title}
                  </p>
                  <div className="flex items-center gap-2">
                    <span style={{ color: "var(--text-secondary)" }}>Stage:</span>
                    <StatusBadge
                      variant={opportunityStageVariant(primaryOpp.stage)}
                      label={primaryOpp.stageLabel}
                    />
                  </div>
                  {primaryOpp.proposedRentLabel && (
                    <div className="flex items-center justify-between">
                      <span style={{ color: "var(--text-secondary)" }}>
                        Proposed rent:
                      </span>
                      <span
                        style={{ color: "var(--text-primary)", fontWeight: 500 }}
                      >
                        {primaryOpp.proposedRentLabel}
                      </span>
                    </div>
                  )}
                  {primaryOpp.expectedCloseLabel && (
                    <div className="flex items-center justify-between">
                      <span style={{ color: "var(--text-secondary)" }}>
                        Expected close:
                      </span>
                      <span
                        style={{ color: "var(--text-primary)", fontWeight: 500 }}
                      >
                        {primaryOpp.expectedCloseLabel}
                      </span>
                    </div>
                  )}
                  <div
                    style={{
                      borderTop: "1px solid var(--border)",
                      paddingTop: "12px",
                      marginTop: "12px",
                    }}
                  >
                    <Link
                      href={`/opportunities/${primaryOpp.id}`}
                      className="text-sm font-medium"
                      style={{ color: "var(--accent)" }}
                    >
                      View opportunity →
                    </Link>
                  </div>
                </div>
              ) : (
                <p style={{ color: "var(--text-secondary)" }}>
                  No active negotiations
                </p>
              )}
            </AppCard>

            <AppCard header={{ title: "Lease History" }}>
              {unit.leases.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  No lease history recorded for this unit.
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

                  {unit.leases.map((lease, idx) => (
                    <div
                      key={lease.id}
                      style={{
                        marginBottom: idx < unit.leases.length - 1 ? "24px" : "0",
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
                      <p
                        style={{
                          color: "var(--text-primary)",
                          fontWeight: 500,
                          marginBottom: "4px",
                        }}
                      >
                        {lease.tenantName}
                      </p>
                      <p
                        className="text-sm"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {lease.periodLabel}
                      </p>
                      {lease.monthlyRentLabel && (
                        <p
                          className="text-sm mt-1"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {lease.monthlyRentLabel}
                        </p>
                      )}
                      <div className="mt-2">
                        <StatusBadge
                          variant={leaseStatusVariant(lease.status)}
                          label={leaseStatusLabel(lease.status)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AppCard>

            <AppCard
              header={{
                title: "Recent Activity",
                action: (
                  <button
                    type="button"
                    onClick={() => setShowActivityDrawer(true)}
                    className="text-sm"
                    style={{ color: "var(--accent)" }}
                  >
                    Log activity +
                  </button>
                ),
              }}
            >
              <UnitActivitiesList activities={unit.activities} />
            </AppCard>

            <AppCard
              header={{
                title: "Open Tasks",
                action: (
                  <button
                    type="button"
                    onClick={() => setShowTaskDrawer(true)}
                    className="text-sm"
                    style={{ color: "var(--accent)" }}
                  >
                    Add task +
                  </button>
                ),
              }}
            >
              {unit.openTasks.length === 0 ? (
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  No open tasks for this unit.
                </p>
              ) : (
                <div className="space-y-3">
                  {unit.openTasks.map((task) => (
                    <div key={task.id} className="flex items-start gap-3">
                      <div
                        style={{
                          width: "20px",
                          height: "20px",
                          border: "2px solid var(--border)",
                          borderRadius: "4px",
                          marginTop: "2px",
                          flexShrink: 0,
                        }}
                      />
                      <div className="flex-1">
                        <p style={{ color: "var(--text-primary)" }}>{task.title}</p>
                        <p
                          className="text-xs mt-1"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Due {task.dueLabel}
                        </p>
                        <div
                          style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            marginTop: "4px",
                            backgroundColor: priorityColors[task.priority],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AppCard>
          </div>

          <div className="space-y-8">
            <AppCard
              header={{
                title: "Unit Details",
                action: (
                  <Edit
                    className="w-4 h-4"
                    style={{ color: "var(--text-secondary)" }}
                  />
                ),
              }}
            >
              <div className="space-y-4">
                {[
                  { label: "Unit Number", value: unit.unitNumber },
                  { label: "Zone", value: unit.zoneName },
                  { label: "Floor", value: unit.floor ?? "—" },
                  { label: "Area", value: `${unit.areaSqm ?? "—"} sqm` },
                  { label: "Status", value: unit.uiStatus.replace(/-/g, " ") },
                  ...(unit.notes
                    ? [{ label: "Notes", value: unit.notes }]
                    : []),
                ].map((item, idx, arr) => (
                  <div
                    key={item.label}
                    className="flex justify-between py-2"
                    style={{
                      borderBottom:
                        idx < arr.length - 1
                          ? "1px solid var(--border)"
                          : "none",
                    }}
                  >
                    <span
                      className="text-sm"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {item.label}
                    </span>
                    <span
                      className="text-sm font-medium text-right max-w-[60%]"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </AppCard>

            <AppCard
              header={{
                title: "Interested Brands",
                action: (
                  <Plus className="w-4 h-4" style={{ color: "var(--accent)" }} />
                ),
              }}
            >
              <div className="space-y-3">
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Brands that have enquired about this unit
                </p>
                {unit.interestedBrands.length === 0 ? (
                  <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                    No brand interest recorded yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {unit.interestedBrands.map((brand, idx) => (
                      <span
                        key={brand}
                        className="px-3 py-1 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor:
                            idx === 0 ? "var(--accent)" : "#e5e7eb",
                          color: idx === 0 ? "white" : "var(--text-primary)",
                        }}
                      >
                        {brand}
                      </span>
                    ))}
                  </div>
                )}
                <button
                  className="text-sm font-medium mt-3 w-full py-2 rounded-lg transition-colors"
                  style={{
                    borderColor: "var(--border)",
                    border: "1px solid",
                    color: "var(--text-primary)",
                  }}
                >
                  + Add brand interest
                </button>
              </div>
            </AppCard>

            <AppCard
              header={{
                title: "Documents",
                action: <DocumentUpload linkedUnitId={unit.id} />,
              }}
            >
              <DocumentList
                documents={documents}
                variant="compact"
                emptyMessage="No documents attached to this unit."
              />
            </AppCard>
          </div>
        </div>
      </div>

      <LogActivityDrawer
        isOpen={showActivityDrawer}
        onOpenChange={setShowActivityDrawer}
        prefill={{ linkedUnitId: unit.id }}
      />
      <AddTaskDrawer
        isOpen={showTaskDrawer}
        onOpenChange={setShowTaskDrawer}
        users={users}
        prefill={{ linkedUnitId: unit.id }}
      />
    </div>
  );
}
