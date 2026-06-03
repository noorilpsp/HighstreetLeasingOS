"use client";

import { useState } from "react";
import Link from "next/link";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  isTaskDueOverdue,
  isTaskDueSoon,
} from "@/lib/opportunities/helpers";
import type {
  AssigneeOption,
  OpportunityListItem,
  PipelineSummary,
} from "@/lib/actions/opportunities";
import type { OpportunityStage } from "@/lib/opportunities/helpers";
import {
  Search,
  Kanban,
  List,
  Plus,
  ChevronDown,
  Building2,
  ArrowRight,
  Clock,
} from "lucide-react";

type OpportunityType = OpportunityListItem["type"];

const stageConfig: Record<
  OpportunityStage,
  { label: string; color: string; bgColor: string }
> = {
  inquiry: { label: 'Inquiry', color: '#9ca3af', bgColor: '#f3f4f6' },
  qualified: { label: 'Qualified', color: '#6366f1', bgColor: '#eef2ff' },
  site_visit: { label: 'Site Visit', color: '#0ea5e9', bgColor: '#ecf8ff' },
  proposal: { label: 'Proposal', color: '#f59e0b', bgColor: '#fffbeb' },
  negotiation: { label: 'Negotiation', color: '#f97316', bgColor: '#fff7ed' },
  loi: { label: 'LOI', color: '#0d9488', bgColor: '#f0fdfa' },
  legal: { label: 'Legal', color: '#8b5cf6', bgColor: '#faf5ff' },
  signed: { label: 'Signed', color: '#16a34a', bgColor: '#f0fdf4' },
  lost: { label: 'Lost', color: '#ef4444', bgColor: '#fef2f2' },
};

const stages: OpportunityStage[] = [
  "inquiry",
  "qualified",
  "site_visit",
  "proposal",
  "negotiation",
  "loi",
  "legal",
  "signed",
  "lost",
];

function buildOpportunitiesUrl(params: {
  stage?: string;
  assignedTo?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params.stage) query.set("stage", params.stage);
  if (params.assignedTo) query.set("assignedTo", params.assignedTo);
  if (params.search?.trim()) query.set("search", params.search.trim());
  const value = query.toString();
  return value ? `/opportunities?${value}` : "/opportunities";
}

function getDaysInStagePillColor(days: number) {
  if (days < 14) return { bg: 'bg-green-50', text: 'text-green-700' }
  if (days <= 30) return { bg: 'bg-amber-50', text: 'text-amber-700' }
  return { bg: 'bg-red-50', text: 'text-red-700' }
}

function getTypePillColor(type: OpportunityType) {
  switch (type) {
    case "NEW":
      return { bg: "bg-blue-50", text: "text-blue-700" };
    case "RENEWAL":
      return { bg: "bg-purple-50", text: "text-purple-700" };
    case "EXPANSION":
      return { bg: "bg-teal-50", text: "text-teal-700" };
    case "RELOCATION":
      return { bg: "bg-orange-50", text: "text-orange-700" };
  }
}

function OpportunityCard({ opp }: { opp: OpportunityListItem }) {
  const stageInfo = stageConfig[opp.stage]
  const isLost = opp.stage === 'lost'
  const isSigned = opp.stage === 'signed'
  const daysColor = getDaysInStagePillColor(opp.daysInStage)
  const typeColor = getTypePillColor(opp.type)
  const isOverdue = isTaskDueOverdue(opp.nextActionDueDateRaw);
  const isSoon = isTaskDueSoon(opp.nextActionDueDateRaw);

  return (
    <Link href={`/opportunities/${opp.slug}`}>
      <div
        className="p-4 rounded-xl bg-white border transition-all cursor-pointer"
        style={{
          borderColor: 'var(--border)',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.1)'
          e.currentTarget.style.borderColor = stageInfo.color
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)'
          e.currentTarget.style.borderColor = 'var(--border)'
        }}
      >
        {/* 1. Tenant name */}
        <p style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '14px', marginBottom: '8px' }}>
          {opp.tenantName}
        </p>

        {/* 2. Type pill + Days-in-stage pill */}
        <div className="flex gap-2 mb-2">
          <div className={`${typeColor.bg} ${typeColor.text} px-2 py-1 rounded-lg text-xs font-medium`}>
            {opp.type}
          </div>
          <div className={`${daysColor.bg} ${daysColor.text} px-2 py-1 rounded-lg text-xs font-medium`}>
            {opp.daysInStage}d
          </div>
        </div>

        {/* 3. RENEWAL ONLY: expiry countdown line */}
        {opp.type === "RENEWAL" && opp.leaseExpiryDays !== null && (
          <div className="flex items-center gap-2 mb-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <Clock className="w-3 h-3" />
            <span style={{ color: opp.leaseExpiryDays < 60 ? '#ef4444' : opp.leaseExpiryDays < 120 ? '#f59e0b' : 'var(--text-secondary)' }}>
              Lease expires in {opp.leaseExpiryDays} days
            </span>
          </div>
        )}

        {/* 4. Unit number + area */}
        <div className="flex items-center gap-2 mb-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <Building2 className="w-3 h-3" />
          <span>{opp.primaryUnitNumber ?? "—"} · {opp.primaryUnitArea ?? "—"} sqm</span>
        </div>

        {/* 5. Financial row */}
        <p style={{ color: 'var(--text-primary)', fontWeight: 500, fontSize: '14px', marginBottom: '8px', textDecoration: isLost ? 'line-through' : 'none' }}>
          {opp.proposedRent
            ? `EGP ${(opp.proposedRent / 1000).toFixed(0)},000/mo · ${opp.leaseTermYears ?? "—"} years`
            : "No terms yet"}
        </p>

        {/* 6. Next action line OR Loss reason for lost deals */}
        {!isLost && !isSigned && opp.nextAction && (
          <div className="flex items-center gap-2 mb-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <ArrowRight className="w-3 h-3" />
            <span>{opp.nextAction}</span>
            <span>·</span>
            <span style={{ color: isOverdue ? '#ef4444' : isSoon ? '#f59e0b' : 'var(--text-secondary)' }}>
              {opp.nextActionDueDate}
            </span>
          </div>
        )}
        
        {isSigned && (
          <div className="flex items-center gap-2 mb-3 text-xs font-medium text-green-700">
            ✓ Signed
          </div>
        )}

        {isLost && opp.lossReason && (
          <div className="flex items-center gap-2 mb-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <div
              style={{
                backgroundColor: '#ef4444',
                color: 'white',
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 600,
              }}
            >
              {opp.lossReason}
            </div>
          </div>
        )}

        {/* 7. Divider line */}
        <div style={{ borderTop: '1px solid var(--border)', marginBottom: '12px' }} />

        {/* 8. Bottom row: initials avatar + assignee name | activity icon + last activity */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              style={{
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                backgroundColor: 'var(--accent)',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '10px',
                fontWeight: 600,
              }}
            >
              {opp.assigneeName?.charAt(0) ?? "?"}
            </div>
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{opp.assigneeName ?? "Unassigned"}</span>
          </div>
          <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <Clock className="w-3 h-3" />
            <span>{opp.lastActivity}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}

interface OpportunitiesPageClientProps {
  opportunities: OpportunityListItem[];
  pipeline: PipelineSummary;
  assignees: AssigneeOption[];
  activeStage?: string;
  activeAssignee?: string;
  searchQuery: string;
}

export function OpportunitiesPageClient({
  opportunities,
  pipeline,
  assignees,
  activeStage,
  activeAssignee,
  searchQuery,
}: OpportunitiesPageClientProps) {
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const [expandedStages, setExpandedStages] = useState<Set<OpportunityStage>>(
    new Set([
      "inquiry",
      "qualified",
      "site_visit",
      "proposal",
      "negotiation",
      "loi",
      "legal",
      "signed",
    ])
  );
  const isMobile = useIsMobile();

  const totalPipeline = pipeline.totalPipelineValue;
  const totalOpps = opportunities.length;
  const renewalsExpiringSoon = pipeline.renewalsExpiringSoon;

  const toggleStage = (stage: OpportunityStage) => {
    setExpandedStages(prev => {
      const next = new Set(prev)
      if (next.has(stage)) {
        next.delete(stage)
      } else {
        next.add(stage)
      }
      return next
    })
  }

  if (!isMobile && viewMode === 'kanban') {
    return (
      <div className="md:ml-60 min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
        <div className="px-6 py-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                Opportunities
              </h1>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Pipeline negotiation board
              </p>
            </div>
            <button
              className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
              style={{ backgroundColor: 'var(--accent)', color: 'white' }}
            >
              <Plus className="w-5 h-5" />
              New Opportunity
            </button>
          </div>

          <form action="/opportunities" method="get" className="flex items-center gap-3 mb-6">
            {activeStage && <input type="hidden" name="stage" value={activeStage} />}
            {activeAssignee && <input type="hidden" name="assignedTo" value={activeAssignee} />}
            <div className="flex-1 flex items-center gap-3 px-4 py-2 rounded-lg" style={{ backgroundColor: 'white', border: '1px solid var(--border)' }}>
              <Search className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              <input
                type="text"
                name="search"
                defaultValue={searchQuery}
                placeholder="Search opportunities..."
                className="flex-1 outline-none bg-transparent"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>

            <details className="relative">
              <summary
                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer list-none"
                style={{ backgroundColor: 'white', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
              >
                {activeAssignee
                  ? assignees.find((a) => a.id === activeAssignee)?.fullName ?? "Assignee"
                  : "All assignees"}
                <ChevronDown className="w-4 h-4" />
              </summary>
              <div className="absolute z-20 mt-2 min-w-[180px] rounded-lg border bg-white p-2 shadow-sm" style={{ borderColor: 'var(--border)' }}>
                <Link href={buildOpportunitiesUrl({ stage: activeStage, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">All assignees</Link>
                {assignees.map((assignee) => (
                  <Link key={assignee.id} href={buildOpportunitiesUrl({ stage: activeStage, assignedTo: assignee.id, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">
                    {assignee.fullName}
                  </Link>
                ))}
              </div>
            </details>

            <details className="relative">
              <summary
                className="px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer list-none"
                style={{ backgroundColor: 'white', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
              >
                {activeStage ? stageConfig[activeStage as OpportunityStage]?.label ?? "Stage" : "All stages"}
                <ChevronDown className="w-4 h-4" />
              </summary>
              <div className="absolute z-20 mt-2 min-w-[180px] rounded-lg border bg-white p-2 shadow-sm" style={{ borderColor: 'var(--border)' }}>
                <Link href={buildOpportunitiesUrl({ assignedTo: activeAssignee, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">All stages</Link>
                {stages.map((stage) => (
                  <Link key={stage} href={buildOpportunitiesUrl({ stage, assignedTo: activeAssignee, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">
                    {stageConfig[stage].label}
                  </Link>
                ))}
              </div>
            </details>

            <div className="flex items-center gap-3 ml-auto">
              <div className="flex items-center gap-2">
                <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
                  EGP {(totalPipeline / 1000000).toFixed(1)}M est.
                </span>
                {renewalsExpiringSoon > 0 && (
                  <div
                    style={{
                      backgroundColor: '#fee2e2',
                      color: '#dc2626',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span style={{ fontSize: '10px' }}>●</span>
                    {renewalsExpiringSoon} renewals expiring soon
                  </div>
                )}
              </div>
              <div className="flex gap-2 bg-white rounded-lg p-1" style={{ border: '1px solid var(--border)' }}>
                <button
                  onClick={() => setViewMode('kanban')}
                  className="p-2 rounded transition-colors"
                  style={{ backgroundColor: viewMode === 'kanban' ? 'var(--surface)' : 'transparent' }}
                >
                  <Kanban className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className="p-2 rounded transition-colors"
                  style={{ backgroundColor: 'transparent' }}
                >
                  <List className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
                </button>
              </div>
            </div>
          </form>

          <div style={{ display: 'flex', gap: '20px', overflowX: 'auto', paddingBottom: '16px' }}>
            {stages.map(stage => {
              const stageOps = opportunities.filter(o => o.stage === stage)
              const stageTotalRent = stageOps.reduce(
                (sum, o) => sum + (o.proposedRent || 0),
                0
              );
              const config = stageConfig[stage]
              const isLost = stage === 'lost'

              // Sub-status breakdown for Inquiry
              const inquiryBreakdown = stage === 'inquiry' && {
                new: stageOps.filter(o => o.inquirySubStatus === 'New').length,
                contacted: stageOps.filter(o => o.inquirySubStatus === 'Contacted').length,
                inReview: stageOps.filter(o => o.inquirySubStatus === 'In Review').length,
              }

              // Sub-status breakdown for Qualified
              const qualifiedBreakdown = stage === 'qualified' && {
                reqGathering: stageOps.filter(o => o.qualifiedSubStatus === 'Requirements Gathering').length,
                meetingScheduled: stageOps.filter(o => o.qualifiedSubStatus === 'Meeting Scheduled').length,
                meetingCompleted: stageOps.filter(o => o.qualifiedSubStatus === 'Meeting Completed').length,
                waitingResponse: stageOps.filter(o => o.qualifiedSubStatus === 'Waiting Response').length,
              }

              return (
                <div
                  key={stage}
                  style={{
                    flex: `0 0 260px`,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div
                    style={{
                      borderTop: `3px solid ${config.color}`,
                      borderRadius: '12px 12px 0 0',
                      backgroundColor: 'white',
                      padding: '16px',
                      marginBottom: '12px',
                      border: `1px solid var(--border)`,
                      borderTopColor: config.color,
                      opacity: isLost ? 0.75 : 1,
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                        {config.label}
                      </p>
                      <div
                        style={{
                          backgroundColor: '#e5e7eb',
                          color: 'var(--text-secondary)',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                      >
                        {stageOps.length}
                      </div>
                    </div>
                    
                    {/* Sub-status breakdown for Inquiry only */}
                    {inquiryBreakdown && (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '8px' }}>
                        {inquiryBreakdown.new} new · {inquiryBreakdown.contacted} contacted · {inquiryBreakdown.inReview} in review
                      </p>
                    )}

                    {/* Sub-status breakdown for Qualified only */}
                    {qualifiedBreakdown && (
                      <div>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>
                          {qualifiedBreakdown.reqGathering} req gathering
                        </p>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '4px' }}>
                          {qualifiedBreakdown.meetingScheduled} meeting scheduled
                        </p>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '11px', marginBottom: '8px' }}>
                          {qualifiedBreakdown.meetingCompleted} meeting completed
                        </p>
                      </div>
                    )}

                    {stageTotalRent > 0 && (
                      <p style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>
                        EGP {(stageTotalRent / 1000).toFixed(0)}k/mo
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      backgroundColor: '#f9fafb',
                      borderRadius: '0 0 12px 12px',
                      border: `1px solid var(--border)`,
                      borderTop: 'none',
                      padding: '12px',
                      minHeight: '100px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      overflow: 'auto',
                      opacity: isLost ? 0.75 : 1,
                    }}
                  >
                    {stageOps.length === 0 ? (
                      <div
                        style={{
                          border: '2px dashed #d1d5db',
                          borderRadius: '8px',
                          padding: '32px 16px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = config.color
                          e.currentTarget.style.backgroundColor = config.bgColor
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#d1d5db'
                          e.currentTarget.style.backgroundColor = 'transparent'
                        }}
                      >
                        <Plus className="w-6 h-6 mb-2" style={{ color: '#9ca3af' }} />
                        <p style={{ color: '#6b7280', fontSize: '12px', fontWeight: 500 }}>
                          Add opportunity
                        </p>
                      </div>
                    ) : (
                      stageOps.map(opp => <OpportunityCard key={opp.id} opp={opp} />)
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="px-6 py-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
              Opportunities
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Pipeline negotiation board
            </p>
          </div>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors"
            style={{ backgroundColor: 'var(--accent)', color: 'white' }}
          >
            <Plus className="w-5 h-5" />
            New Opportunity
          </button>
        </div>

        {!isMobile && (
          <form action="/opportunities" method="get" className="flex items-center gap-3 mb-6">
            {activeStage && <input type="hidden" name="stage" value={activeStage} />}
            {activeAssignee && <input type="hidden" name="assignedTo" value={activeAssignee} />}
            <div className="flex-1 flex items-center gap-3 px-4 py-2 rounded-lg" style={{ backgroundColor: 'white', border: '1px solid var(--border)' }}>
              <Search className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              <input
                type="text"
                name="search"
                defaultValue={searchQuery}
                placeholder="Search opportunities..."
                className="flex-1 outline-none bg-transparent"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
            <details className="relative">
              <summary className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer list-none" style={{ backgroundColor: 'white', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                {activeAssignee ? assignees.find((a) => a.id === activeAssignee)?.fullName ?? "Assignee" : "All assignees"}
                <ChevronDown className="w-4 h-4" />
              </summary>
              <div className="absolute z-20 mt-2 min-w-[180px] rounded-lg border bg-white p-2 shadow-sm" style={{ borderColor: 'var(--border)' }}>
                <Link href={buildOpportunitiesUrl({ stage: activeStage, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">All assignees</Link>
                {assignees.map((assignee) => (
                  <Link key={assignee.id} href={buildOpportunitiesUrl({ stage: activeStage, assignedTo: assignee.id, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">{assignee.fullName}</Link>
                ))}
              </div>
            </details>
            <details className="relative">
              <summary className="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 cursor-pointer list-none" style={{ backgroundColor: 'white', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                {activeStage ? stageConfig[activeStage as OpportunityStage]?.label ?? "Stage" : "All stages"}
                <ChevronDown className="w-4 h-4" />
              </summary>
              <div className="absolute z-20 mt-2 min-w-[180px] rounded-lg border bg-white p-2 shadow-sm" style={{ borderColor: 'var(--border)' }}>
                <Link href={buildOpportunitiesUrl({ assignedTo: activeAssignee, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">All stages</Link>
                {stages.map((stage) => (
                  <Link key={stage} href={buildOpportunitiesUrl({ stage, assignedTo: activeAssignee, search: searchQuery })} className="block px-3 py-2 text-sm rounded hover:bg-gray-50">{stageConfig[stage].label}</Link>
                ))}
              </div>
            </details>
            <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              EGP {(totalPipeline / 1000000).toFixed(1)}M est.
            </span>
            <div className="flex gap-2 bg-white rounded-lg p-1" style={{ border: '1px solid var(--border)' }}>
              <button
                onClick={() => setViewMode('kanban')}
                className="p-2 rounded transition-colors"
                style={{ backgroundColor: viewMode === 'kanban' ? 'var(--surface)' : 'transparent' }}
              >
                <Kanban className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className="p-2 rounded transition-colors"
                style={{ backgroundColor: viewMode === 'list' ? 'var(--surface)' : 'transparent' }}
              >
                <List className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
              </button>
            </div>
          </form>
        )}

        {isMobile && (
          <div
            style={{
              backgroundColor: 'white',
              border: '1px solid var(--border)',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '16px',
              textAlign: 'center',
              fontSize: '13px',
              color: 'var(--text-secondary)',
            }}
          >
            <div>{totalOpps} opportunities · EGP {(totalPipeline / 1000000).toFixed(1)}M pipeline</div>
            {renewalsExpiringSoon > 0 && (
              <div style={{ fontSize: '12px', marginTop: '8px', color: '#dc2626' }}>
                ● {renewalsExpiringSoon} renewals expiring soon
              </div>
            )}
          </div>
        )}

        {isMobile ? (
          <div className="space-y-4">
            {stages.map(stage => {
              const stageOps = opportunities.filter(o => o.stage === stage)
              if (stageOps.length === 0) return null

              const config = stageConfig[stage]
              const isExpanded = expandedStages.has(stage)
              const isLost = stage === 'lost'

              return (
                <div key={stage}>
                  <button
                    onClick={() => toggleStage(stage)}
                    className="w-full flex items-center justify-between p-4 rounded-lg font-semibold transition-colors"
                    style={{
                      backgroundColor: config.bgColor,
                      color: config.color,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span>{config.label}</span>
                      <div
                        style={{
                          backgroundColor: config.color + '20',
                          color: config.color,
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}
                      >
                        {stageOps.length}
                      </div>
                    </div>
                    <ChevronDown
                      className="w-5 h-5"
                      style={{
                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s',
                      }}
                    />
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 mt-3 ml-2">
                      {stageOps.map(opp => (
                        <OpportunityCard key={opp.id} opp={opp} />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Tenant', 'Unit', 'Stage', 'Assigned', 'Est. Rent', 'Last Activity', 'Action'].map(header => (
                    <th
                      key={header}
                      className="text-left px-6 py-4 font-semibold text-sm"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {opportunities.map((opp, idx) => {
                  const config = stageConfig[opp.stage]
                  return (
                    <tr
                      key={opp.id}
                      style={{
                        backgroundColor: idx % 2 === 0 ? 'white' : 'var(--surface)',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <td className="px-6 py-4 text-sm" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                        {opp.tenantName}
                      </td>
                      <td className="px-6 py-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {opp.primaryUnitNumber ?? "—"} · {opp.primaryUnitArea ?? "—"} sqm
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div
                          style={{
                            backgroundColor: config.color + '20',
                            color: config.color,
                            padding: '4px 12px',
                            borderRadius: '12px',
                            display: 'inline-block',
                            fontWeight: 500,
                            fontSize: '12px',
                          }}
                        >
                          {config.label}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {opp.assigneeName ?? "Unassigned"}
                      </td>
                      <td className="px-6 py-4 text-sm" style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
                        {opp.proposedRent
                          ? `EGP ${(opp.proposedRent / 1000).toFixed(0)}k`
                          : "—"}
                      </td>
                      <td className="px-6 py-4 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {opp.lastActivity}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <Link href={`/opportunities/${opp.slug}`} style={{ color: 'var(--accent)', fontWeight: 500 }}>
                          View →
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
