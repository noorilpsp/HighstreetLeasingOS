'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  ChevronLeft,
  Edit,
  AlertTriangle,
  FileText,
  Phone,
  MessageSquare,
  MapPin,
  Plus,
  Circle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { AppCard } from '@/components/leasing-os/app-card';
import { StatusBadge, type StatusVariant } from '@/components/leasing-os/status-badge';
import { MoveToLoiButton } from '@/components/opportunities/move-to-loi-button';
import type { OpportunityDetail } from '@/lib/actions/opportunities';
import type { UserOption } from '@/lib/actions/users';
import type { DocumentRecord } from '@/lib/documents/helpers';
import { DocumentUpload } from '@/components/documents/document-upload';
import { DocumentList } from '@/components/documents/document-list';
import {
  AddActivityDrawer,
  AddTaskDrawer,
  MoveToLoiDrawer,
  NewCommercialTermsDrawer,
} from '@/components/opportunities/form-drawers';

const stageSequence = [
  'inquiry',
  'qualified',
  'site_visit',
  'proposal',
  'negotiation',
  'loi',
  'legal',
  'signed',
];

const stageLabels: Record<string, string> = {
  inquiry: 'Inquiry',
  qualified: 'Qualified',
  site_visit: 'Site Visit',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  loi: 'LOI',
  legal: 'Legal',
  signed: 'Signed',
};

function stageBadgeVariant(stage: string): StatusVariant {
  if (stage === 'negotiation') return 'negotiation';
  if (stage === 'loi' || stage === 'legal') return 'under-fitout';
  if (stage === 'signed') return 'signed';
  if (stage === 'lost') return 'lost';
  if (stage === 'proposal') return 'pending-approval';
  return 'active';
}

import type { UnitUiStatus } from '@/lib/units/helpers';

function linkedUnitStatusVariant(status: string): UnitUiStatus {
  if (status === 'under_negotiation') return 'under-negotiation';
  if (status === 'under_fitout') return 'under-fitout';
  if (
    status === 'vacant' ||
    status === 'occupied' ||
    status === 'active' ||
    status === 'expired' ||
    status === 'lost' ||
    status === 'signed'
  ) {
    return status;
  }
  return 'active';
}

interface OpportunityDetailClientProps {
  opportunity: OpportunityDetail;
  users: UserOption[];
  documents: DocumentRecord[];
}

export function OpportunityDetailClient({
  opportunity,
  users,
  documents,
}: OpportunityDetailClientProps) {
  const [expandedTerms, setExpandedTerms] = useState(
    opportunity.termsVersions.find((v) => v.status === 'current')?.id ??
      opportunity.termsVersions[opportunity.termsVersions.length - 1]?.id ??
      ''
  );
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [showTaskDrawer, setShowTaskDrawer] = useState(false);
  const [showLoiDrawer, setShowLoiDrawer] = useState(false);
  const [showTermsDrawer, setShowTermsDrawer] = useState(false);

  const currentStageIndex = stageSequence.indexOf(opportunity.stage);
  const latestTerm = opportunity.termsVersions.find((v) => v.status === 'current');
  const showRenewalAlert =
    opportunity.type === 'RENEWAL' &&
    opportunity.leaseExpiryDays !== null &&
    opportunity.leaseExpiryDays < 60;

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="px-6 py-6 md:py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            href="/opportunities"
            className="flex items-center gap-1 text-secondary text-sm mb-4 hover:text-foreground transition-colors"
          >
            <ChevronLeft size={16} />
            Opportunities
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-4 mb-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                {opportunity.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <StatusBadge
                  variant={stageBadgeVariant(opportunity.stage)}
                  label={opportunity.stageLabel}
                />
                <StatusBadge variant="pending-approval" label={opportunity.typeLabel} />
              </div>
              <p className="text-sm text-secondary">
                Opened {opportunity.opened} · {opportunity.daysInPipeline} days
                in pipeline
              </p>
            </div>

            <div className="flex flex-col items-start lg:items-end gap-3">
              {opportunity.daysInStage > 30 && (
                <div
                  className="px-3 py-1 rounded-full text-sm font-medium"
                  style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    color: 'rgb(220, 38, 38)',
                  }}
                >
                  {opportunity.daysInStage} days in stage
                </div>
              )}
              <div className="flex items-center gap-2">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {opportunity.assigneeInitials}
                </div>
                <span className="text-sm font-medium text-foreground">
                  {opportunity.assigneeName ?? 'Unassigned'}
                </span>
              </div>
              <div className="flex gap-2 flex-wrap justify-start lg:justify-end">
                <button
                  onClick={() => setShowActivityDrawer(true)}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-foreground/5 text-foreground hover:bg-foreground/10 transition-colors"
                >
                  Log Activity
                </button>
                <button
                  onClick={() => setShowTaskDrawer(true)}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg bg-foreground/5 text-foreground hover:bg-foreground/10 transition-colors"
                >
                  Add Task
                </button>
                <MoveToLoiButton
                  opportunityId={opportunity.id}
                  disabled={opportunity.stage === 'loi' || opportunity.stage === 'legal' || opportunity.stage === 'signed'}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stage Progress Bar */}
        <div className="mb-6 overflow-x-auto pb-2">
          <div className="flex gap-2 min-w-full lg:min-w-0">
            {stageSequence.map((stageKey, index) => {
              const isCompleted = index < currentStageIndex;
              const isCurrent = index === currentStageIndex;

              return (
                <div key={stageKey} className="flex items-center gap-2">
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all"
                      style={
                        isCompleted
                          ? {
                              backgroundColor: 'var(--border)',
                              color: 'var(--text-primary)',
                            }
                          : isCurrent
                            ? {
                                backgroundColor: 'var(--accent)',
                                color: 'white',
                              }
                            : {
                                backgroundColor: 'var(--border)',
                                color: 'var(--text-secondary)',
                                borderWidth: '2px',
                                borderColor: 'var(--border)',
                              }
                      }
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <span>{index + 1}</span>
                      )}
                    </div>
                    <span className="text-xs font-medium text-secondary whitespace-nowrap">
                      {stageLabels[stageKey]}
                    </span>
                  </div>
                  {index < stageSequence.length - 1 && (
                    <div
                      className="h-0.5 w-8 mb-6"
                      style={{
                        backgroundColor: isCompleted
                          ? 'var(--accent)'
                          : 'var(--border)',
                      }}
                    ></div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Renewal Alert Banner */}
        {showRenewalAlert && (
          <div
            className="mb-6 p-4 rounded-lg border-l-4 flex items-start justify-between gap-4"
            style={{
              backgroundColor: 'rgba(251, 146, 60, 0.05)',
              borderLeftColor: 'rgb(251, 146, 60)',
            }}
          >
            <div className="flex gap-3 items-start">
              <AlertTriangle
                size={20}
                className="mt-0.5 flex-shrink-0"
                style={{ color: 'rgb(251, 146, 60)' }}
              />
              <div>
                <p className="font-medium text-foreground">
                  Lease expiring in {opportunity.leaseExpiryDays} days — current
                  lease ends {opportunity.leaseEndDate}
                </p>
              </div>
            </div>
            <Link
              href="/leases"
              className="text-sm font-medium whitespace-nowrap"
              style={{ color: 'rgb(251, 146, 60)' }}
            >
              View current lease →
            </Link>
          </div>
        )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-6">
          {/* Left Column */}
          <div className="space-y-6">
            {/* Commercial Terms */}
            <AppCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-foreground">
                  Commercial Terms
                </h2>
                <button
                  onClick={() => setShowTermsDrawer(true)}
                  className="flex items-center gap-1 text-accent hover:underline text-sm font-medium"
                >
                  <Plus size={16} />
                  New Version
                </button>
              </div>

              <div className="space-y-3">
                {opportunity.termsVersions.map((version) => (
                  <div key={version.id} className="border rounded-lg overflow-hidden">
                    <button
                      onClick={() =>
                        setExpandedTerms(
                          expandedTerms === version.id ? '' : version.id
                        )
                      }
                      className="w-full p-4 flex items-center justify-between hover:bg-background/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <Circle
                          size={16}
                          className={
                            expandedTerms === version.id
                              ? 'fill-current'
                              : 'fill-border'
                          }
                          style={{
                            color:
                              expandedTerms === version.id
                                ? 'var(--accent)'
                                : 'var(--border)',
                          }}
                        />
                        <div className="text-left">
                          <p className="font-medium text-foreground">
                            V{version.version} — {version.date}
                          </p>
                          <p className="text-sm text-secondary">
                            Proposed Rent:{' '}
                            <span className="font-medium">
                              {version.proposedRent ?? '—'}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          variant={version.status === 'current' ? 'active' : 'superseded'}
                          label={version.status === 'current' ? 'Current' : 'Superseded'}
                        />
                      </div>
                    </button>

                    {expandedTerms === version.id && (
                      <div className="border-t p-4 bg-background/50 space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-secondary">
                            Created by {version.creator}
                          </span>
                          <span className="text-sm text-secondary">
                            {version.date}
                          </span>
                        </div>

                        {version.askingRent && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <p className="text-xs uppercase font-bold text-secondary mb-1">
                                Asking Rent
                              </p>
                              <p className="text-lg font-semibold text-foreground">
                                {version.askingRent}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs uppercase font-bold text-secondary mb-1">
                                Proposed Rent
                              </p>
                              <p className="text-lg font-semibold text-foreground">
                                {version.proposedRent}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs uppercase font-bold text-secondary mb-1">
                                Lease Term
                              </p>
                              <p className="text-lg font-semibold text-foreground">
                                {version.leaseTerm}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs uppercase font-bold text-secondary mb-1">
                                Rent-Free Period
                              </p>
                              <p className="text-lg font-semibold text-foreground">
                                {version.rentFreePeriod}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs uppercase font-bold text-secondary mb-1">
                                Fit-Out Contribution
                              </p>
                              <p className="text-lg font-semibold text-foreground">
                                {version.fitOutContribution}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs uppercase font-bold text-secondary mb-1">
                                Service Charge
                              </p>
                              <p className="text-lg font-semibold text-foreground">
                                {version.serviceCharge}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs uppercase font-bold text-secondary mb-1">
                                Annual Escalation
                              </p>
                              <p className="text-lg font-semibold text-foreground">
                                {version.annualEscalation}
                              </p>
                            </div>
                          </div>
                        )}

                        {version.totalContractValue && (
                          <div
                            className="p-3 rounded-lg"
                            style={{
                              backgroundColor: 'rgba(var(--accent-rgb), 0.05)',
                            }}
                          >
                            <p className="text-xs uppercase font-bold text-secondary mb-1">
                              Total Contract Value
                            </p>
                            <p
                              className="text-2xl font-bold"
                              style={{ color: 'var(--accent)' }}
                            >
                              {version.totalContractValue}
                            </p>
                          </div>
                        )}

                        {version.notes && (
                          <div>
                            <p className="text-xs uppercase font-bold text-secondary mb-2">
                              Notes
                            </p>
                            <p className="text-sm text-foreground leading-relaxed">
                              {version.notes}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </AppCard>

            {/* Linked Units */}
            <AppCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-foreground">
                  Linked Units
                </h2>
                <button className="flex items-center gap-1 text-accent hover:underline text-sm font-medium">
                  <Plus size={16} />
                  Add unit
                </button>
              </div>

              <div className="space-y-3">
                {opportunity.linkedUnits.map((unit) => (
                  <div
                    key={unit.id}
                    className="p-4 border rounded-lg hover:border-accent/50 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <p className="font-medium text-foreground">
                          Unit {unit.unitNumber} | {unit.zoneName}
                          {unit.floor ? ` · ${unit.floor}` : ''}
                        </p>
                        <p className="text-sm text-secondary">
                          {unit.areaSqm ?? '—'} sqm
                        </p>
                      </div>
                      {unit.isPrimary && (
                        <span
                          className="px-2 py-1 rounded-full text-xs font-medium text-white"
                          style={{ backgroundColor: 'var(--accent)' }}
                        >
                          Primary unit
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <StatusBadge
                        variant={linkedUnitStatusVariant(unit.unitStatus)}
                        label={unit.unitStatus.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      />
                      <Link href={`/units/${unit.slug}`} className="text-accent text-sm font-medium hover:underline">
                        View unit →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </AppCard>

            {/* Activity Timeline */}
            <AppCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-foreground">
                  Activity Timeline
                </h2>
                <button
                  type="button"
                  onClick={() => setShowActivityDrawer(true)}
                  className="flex items-center gap-1 text-accent hover:underline text-sm font-medium"
                >
                  <Plus size={16} />
                  Log activity
                </button>
              </div>

              <div className="space-y-4">
                {opportunity.activities.map((activity, index) => {
                  const iconColor =
                    activity.color === 'amber'
                      ? 'rgb(251, 146, 60)'
                      : activity.color === 'blue'
                        ? 'rgb(59, 130, 246)'
                        : activity.color === 'green'
                          ? 'rgb(34, 197, 94)'
                          : 'rgb(107, 114, 128)';

                  return (
                    <div key={activity.id} className="flex gap-4">
                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0"
                        style={{
                          backgroundColor: `${iconColor}22`,
                          color: iconColor,
                        }}
                      >
                        {activity.type === 'call' && <Phone size={18} />}
                        {(activity.type === 'email' || activity.type === 'document') && (
                          <FileText size={18} />
                        )}
                        {activity.type === 'site_visit' && <MapPin size={18} />}
                        {(activity.type === 'note' || activity.type === 'meeting') && (
                          <MessageSquare size={18} />
                        )}
                        {activity.type === 'status_change' && (
                          <CheckCircle2 size={18} />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-foreground">
                          {activity.title}
                        </p>
                        <p className="text-sm text-secondary">
                          {activity.description}
                        </p>
                        <p className="text-xs text-secondary mt-1">
                          {activity.timestamp}
                        </p>
                      </div>
                      {index < opportunity.activities.length - 1 && (
                        <div
                          className="absolute left-5 top-full h-4 w-0.5 -translate-x-1/2"
                          style={{ backgroundColor: 'var(--border)' }}
                        ></div>
                      )}
                    </div>
                  );
                })}
              </div>
            </AppCard>

            {/* Open Tasks */}
            <AppCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-foreground">
                  Open Tasks
                </h2>
                <button
                  type="button"
                  onClick={() => setShowTaskDrawer(true)}
                  className="flex items-center gap-1 text-accent hover:underline text-sm font-medium"
                >
                  <Plus size={16} />
                  Add task
                </button>
              </div>

              <div className="space-y-3">
                {opportunity.openTasks.length === 0 ? (
                  <p className="text-sm text-secondary">No open tasks</p>
                ) : (
                  opportunity.openTasks.map((task) => (
                  <div key={task.id} className="flex items-start gap-3 p-3 border rounded-lg hover:bg-background/50 transition-colors">
                    <input
                      type="checkbox"
                      className="w-5 h-5 mt-0.5 rounded border-gray-300 text-accent focus:ring-accent"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground break-words">
                        {task.title}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <span
                          className="px-2 py-0.5 rounded text-xs font-medium text-white"
                          style={{
                            backgroundColor:
                              task.priority === 'High'
                                ? 'rgb(239, 68, 68)'
                                : 'rgb(168, 85, 247)',
                          }}
                        >
                          {task.priority}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            task.overdue
                              ? 'text-red-600'
                              : 'text-secondary'
                          }`}
                        >
                          Due {task.dueDate}
                        </span>
                      </div>
                    </div>
                  </div>
                  ))
                )}
              </div>
            </AppCard>
          </div>

          {/* Right Column */}
          <div className="space-y-6">
            {/* Opportunity Details */}
            <AppCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-foreground">
                  Opportunity Details
                </h2>
                <button className="p-1 hover:bg-foreground/5 rounded transition-colors">
                  <Edit size={18} className="text-secondary" />
                </button>
              </div>

              <div className="space-y-3">
                {[
                  { label: 'Stage', value: opportunity.stageLabel },
                  { label: 'Type', value: opportunity.typeLabel },
                  { label: 'Priority', value: opportunity.priority },
                  { label: 'Lead Source', value: opportunity.leadSource },
                  { label: 'Assigned To', value: opportunity.assigneeName ?? 'Unassigned' },
                  { label: 'Opened', value: opportunity.opened },
                  { label: 'Last Activity', value: opportunity.lastActivity },
                  { label: 'Expected Close', value: opportunity.expectedClose ?? '—' },
                  {
                    label: 'Days in Stage',
                    value: opportunity.daysInStage.toString(),
                    highlight: opportunity.daysInStage > 30,
                  },
                  { label: 'Sub-status', value: opportunity.subStatusLabel ?? '—' },
                ].map((item, index) => (
                  <div key={index} className="flex justify-between items-start">
                    <span className="text-sm text-secondary">{item.label}</span>
                    <span
                      className={`text-sm font-medium ${
                        item.highlight ? 'text-red-600' : 'text-foreground'
                      } text-right`}
                    >
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </AppCard>

            {/* Tenant Card */}
            <AppCard>
              <h2 className="text-lg font-bold text-foreground mb-4">Tenant</h2>

              <div className="flex gap-3 mb-4">
                <div
                  className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {opportunity.tenant.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    {opportunity.tenant.name}
                  </p>
                  <p className="text-sm text-secondary">
                    {opportunity.tenant.category ?? '—'}
                    {opportunity.tenant.tradeName
                      ? ` · ${opportunity.tenant.tradeName}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="p-3 border rounded-lg mb-4">
                <p className="text-xs uppercase font-bold text-secondary mb-1">
                  Primary Contact
                </p>
                <p className="font-medium text-foreground text-sm">
                  {opportunity.tenant.primaryContact ?? '—'}
                </p>
                <p className="text-xs text-secondary">
                  {opportunity.tenant.contactRole ?? '—'}
                </p>
                <div className="flex gap-2 mt-2">
                  <button className="p-1 hover:bg-foreground/5 rounded transition-colors">
                    <Phone size={16} className="text-secondary" />
                  </button>
                  <button className="p-1 hover:bg-foreground/5 rounded transition-colors">
                    <MessageSquare size={16} className="text-secondary" />
                  </button>
                </div>
              </div>

              {opportunity.tenant.slug ? (
                <Link
                  href={`/tenants/${opportunity.tenant.slug}`}
                  className="text-accent text-sm font-medium hover:underline"
                >
                  View tenant profile →
                </Link>
              ) : (
                <span className="text-sm text-secondary">Tenant profile unavailable</span>
              )}
            </AppCard>

            {/* Approval Status */}
            <AppCard>
              <h2 className="text-lg font-bold text-foreground mb-4">
                Approval Status
              </h2>

              {latestTerm?.fitOutContribution && (
                <div
                  className="p-3 rounded-lg border-l-4 mb-4 flex gap-2"
                  style={{
                    backgroundColor: 'rgba(251, 146, 60, 0.05)',
                    borderLeftColor: 'rgb(251, 146, 60)',
                  }}
                >
                  <AlertCircle
                    size={16}
                    className="flex-shrink-0 mt-0.5"
                    style={{ color: 'rgb(251, 146, 60)' }}
                  />
                  <p className="text-sm text-foreground">
                    Fit-out contribution of {latestTerm.fitOutContribution} requires
                    management approval
                  </p>
                </div>
              )}

              <div className="space-y-3 mb-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={20}
                    className="text-green-600 flex-shrink-0 mt-0.5"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-foreground text-sm">
                      Leasing Manager review
                    </p>
                    <p className="text-xs text-secondary">
                      {opportunity.assigneeName ?? 'Pending'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Circle
                    size={20}
                    className="text-gray-400 flex-shrink-0 mt-0.5"
                    style={{
                      fill: 'rgb(229, 231, 235)',
                    }}
                  />
                  <div className="flex-1">
                    <p className="font-medium text-foreground text-sm">
                      Leasing Director approval
                    </p>
                    <p className="text-xs text-secondary">Not started</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Circle
                    size={20}
                    className="text-gray-300 flex-shrink-0 mt-0.5"
                  />
                  <div className="flex-1">
                    <p className="font-medium text-foreground text-sm">
                      Asset Manager sign-off
                    </p>
                    <p className="text-xs text-secondary">Not started</p>
                  </div>
                </div>
              </div>

              <button
                className="w-full py-2 px-3 rounded-lg text-white text-sm font-medium transition-opacity hover:opacity-90"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                Request approval
              </button>
            </AppCard>

            {/* Documents */}
            <AppCard>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-foreground">Documents</h2>
                <DocumentUpload
                  linkedOpportunityId={opportunity.id}
                  linkedTenantId={opportunity.tenant.id ?? undefined}
                />
              </div>

              <DocumentList
                documents={documents}
                variant="compact"
                emptyMessage="No documents attached to this opportunity."
              />
            </AppCard>
          </div>
        </div>

        {/* Form Drawers */}
        <AddActivityDrawer
          isOpen={showActivityDrawer}
          onOpenChange={setShowActivityDrawer}
          prefill={{
            linkedOpportunityId: opportunity.id,
            linkedTenantId: opportunity.tenant.id ?? undefined,
          }}
        />
        <AddTaskDrawer
          isOpen={showTaskDrawer}
          onOpenChange={setShowTaskDrawer}
          users={users}
          prefill={{ linkedOpportunityId: opportunity.id }}
        />
        <MoveToLoiDrawer
          isOpen={showLoiDrawer}
          onOpenChange={setShowLoiDrawer}
        />
        <NewCommercialTermsDrawer
          isOpen={showTermsDrawer}
          onOpenChange={setShowTermsDrawer}
        />
      </div>
    </div>
  );
}
