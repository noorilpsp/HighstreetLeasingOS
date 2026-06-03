"use client";

import type { ReactNode } from "react";
import { AppCard } from "@/components/leasing-os/app-card";
import { CsvExportButton } from "@/components/reports/csv-export-button";
import { exportRentRoll } from "@/lib/actions/leases";
import {
  exportPipelineCSV,
  exportExpiryCSV,
  type LeaseExpiryReport,
  type PipelineReport,
  type RentRollReportSummary,
  type VacancyReport,
} from "@/lib/actions/reports";
import {
  formatReportCurrency,
  renewalStatusColor,
  renewalStatusLabel,
  urgencyHeaderColor,
  urgencySectionTitle,
  type ExpiryUrgency,
  type RenewalStatusKey,
} from "@/lib/reports/helpers";
import { format } from "date-fns";

interface ReportsPageClientProps {
  rentRoll: RentRollReportSummary;
  pipeline: PipelineReport;
  expiry: LeaseExpiryReport;
  vacancy: VacancyReport;
}

function ReportTable({
  headers,
  rows,
  footerRow,
}: {
  headers: string[];
  rows: ReactNode[][];
  footerRow?: ReactNode[];
}) {
  return (
    <div className="overflow-x-auto -mx-5 px-5">
      <table className="w-full text-sm min-w-[640px]">
        <thead>
          <tr
            className="text-left text-xs uppercase tracking-wide"
            style={{ color: "var(--text-secondary)" }}
          >
            {headers.map((header) => (
              <th key={header} className="py-2 pr-4 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={idx}
              className="border-t"
              style={{ borderColor: "var(--border)" }}
            >
              {row.map((cell, cellIdx) => (
                <td
                  key={cellIdx}
                  className="py-2.5 pr-4"
                  style={{ color: "var(--text-primary)" }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
          {footerRow && (
            <tr
              className="border-t font-semibold"
              style={{
                borderColor: "var(--border)",
                backgroundColor: "var(--surface)",
              }}
            >
              {footerRow.map((cell, cellIdx) => (
                <td
                  key={cellIdx}
                  className="py-2.5 pr-4"
                  style={{ color: "var(--text-primary)" }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function RenewalBadge({ status }: { status: RenewalStatusKey }) {
  return (
    <span
      className="text-xs font-medium"
      style={{ color: renewalStatusColor(status) }}
    >
      {renewalStatusLabel(status)}
    </span>
  );
}

function ExpirySection({
  urgency,
  rows,
}: {
  urgency: ExpiryUrgency;
  rows: LeaseExpiryReport["critical"];
}) {
  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="mb-6 last:mb-0">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3
          className="text-sm font-semibold"
          style={{ color: urgencyHeaderColor(urgency) }}
        >
          {urgencySectionTitle(urgency)}
        </h3>
        <CsvExportButton
          filename={`lease-expiry-${urgency}-${today}.csv`}
          onExport={() => exportExpiryCSV(urgency)}
        />
      </div>
      {rows.length === 0 ? (
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          No leases in this range.
        </p>
      ) : (
        <ReportTable
          headers={[
            "Unit",
            "Tenant",
            "Expiry Date",
            "Days Remaining",
            "Monthly Rent",
            "Renewal Status",
          ]}
          rows={rows.map((row) => [
            row.unitNumber,
            row.tenantName,
            row.expiryDateLabel,
            row.daysRemaining,
            row.monthlyRentLabel,
            <RenewalBadge key={row.leaseId} status={row.renewalStatus} />,
          ])}
        />
      )}
    </div>
  );
}

export function ReportsPageClient({
  rentRoll,
  pipeline,
  expiry,
  vacancy,
}: ReportsPageClientProps) {
  const today = format(new Date(), "yyyy-MM-dd");

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8 max-w-6xl">
        <div className="mb-8">
          <h1
            className="text-2xl font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            Reports
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Leasing performance and portfolio overview
          </p>
        </div>

        <div className="space-y-8">
          <AppCard>
            <div className="flex items-start justify-between gap-4 mb-4 -mt-1">
              <div>
                <h2
                  className="text-lg font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Rent Roll
                </h2>
                <p
                  className="text-sm mt-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Active leases — monthly and annual rent by unit.
                </p>
              </div>
              <CsvExportButton
                filename={`rent-roll-${today}.csv`}
                onExport={exportRentRoll}
              />
            </div>
            <ReportTable
              headers={[
                "Unit",
                "Zone",
                "Tenant",
                "Monthly Rent",
                "Annual Rent",
                "Lease End",
                "Status",
              ]}
              rows={rentRoll.rows.map((row) => [
                row.unitNumber,
                row.zoneName,
                row.tenantName,
                row.monthlyRent !== null
                  ? formatReportCurrency(row.monthlyRent)
                  : "—",
                row.annualRent !== null
                  ? formatReportCurrency(row.annualRent)
                  : "—",
                row.leaseEndLabel,
                row.statusLabel,
              ])}
              footerRow={[
                "Total",
                "—",
                "—",
                formatReportCurrency(rentRoll.totalMonthlyRent),
                formatReportCurrency(rentRoll.totalAnnualRent),
                "—",
                "—",
              ]}
            />
          </AppCard>

          <AppCard>
            <div className="flex items-start justify-between gap-4 mb-4 -mt-1">
              <div>
                <h2
                  className="text-lg font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Pipeline Report
                </h2>
                <p
                  className="text-sm mt-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Active opportunities with proposed rent and total contract
                  value.
                </p>
              </div>
              <CsvExportButton
                filename={`pipeline-report-${today}.csv`}
                onExport={exportPipelineCSV}
              />
            </div>

            <h3
              className="text-sm font-semibold mb-3"
              style={{ color: "var(--text-primary)" }}
            >
              Pipeline by stage
            </h3>
            <ReportTable
              headers={[
                "Stage",
                "Count",
                "Total Proposed Rent/mo",
                "Avg Proposed Rent",
                "Avg Days in Stage",
              ]}
              rows={pipeline.byStage.map((row) => [
                row.stageLabel,
                row.count,
                formatReportCurrency(row.totalProposedRent),
                formatReportCurrency(row.avgProposedRent),
                row.avgDaysInStage,
              ])}
            />

            <h3
              className="text-sm font-semibold mb-3 mt-8"
              style={{ color: "var(--text-primary)" }}
            >
              Pipeline detail
            </h3>
            {pipeline.detail.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                No active opportunities.
              </p>
            ) : (
              <ReportTable
                headers={[
                  "Tenant",
                  "Unit",
                  "Stage",
                  "Type",
                  "Proposed Rent",
                  "Lease Term",
                  "Total Value",
                  "Assigned To",
                  "Expected Close",
                ]}
                rows={pipeline.detail.map((row) => [
                  row.tenantName,
                  row.unitNumber ?? "—",
                  row.stageLabel,
                  row.typeLabel,
                  row.proposedRentLabel,
                  row.leaseTermLabel,
                  row.totalContractValueLabel,
                  row.assigneeName ?? "—",
                  row.expectedClose ?? "—",
                ])}
              />
            )}
          </AppCard>

          <AppCard>
            <div className="mb-4 -mt-1">
              <h2
                className="text-lg font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Lease Expiry Report
              </h2>
              <p
                className="text-sm mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Leases grouped by renewal urgency with renewal status.
              </p>
            </div>
            <ExpirySection urgency="critical" rows={expiry.critical} />
            <ExpirySection urgency="warning" rows={expiry.warning} />
            <ExpirySection urgency="upcoming" rows={expiry.upcoming} />
          </AppCard>

          <AppCard>
            <div className="mb-4 -mt-1">
              <h2
                className="text-lg font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Vacancy Report
              </h2>
              <p
                className="text-sm mt-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Vacant units and units becoming vacant within 90 days.
              </p>
            </div>

            <h3
              className="text-sm font-semibold mb-3"
              style={{ color: "var(--text-primary)" }}
            >
              Currently vacant
            </h3>
            {vacancy.vacant.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                No vacant units.
              </p>
            ) : (
              <ReportTable
                headers={[
                  "Unit",
                  "Zone",
                  "Floor",
                  "Area (sqm)",
                  "Days Vacant",
                  "Active Inquiries",
                ]}
                rows={vacancy.vacant.map((row) => [
                  row.unitNumber,
                  row.zoneName,
                  row.floor ?? "—",
                  row.areaSqm ?? "—",
                  row.daysVacant,
                  row.activeInquiries,
                ])}
              />
            )}

            <h3
              className="text-sm font-semibold mb-3 mt-8"
              style={{ color: "var(--text-primary)" }}
            >
              Expiring within 90 days
            </h3>
            {vacancy.expiringWithin90.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                No leases expiring in the next 90 days.
              </p>
            ) : (
              <ReportTable
                headers={[
                  "Unit",
                  "Zone",
                  "Tenant",
                  "Expiry Date",
                  "Days Remaining",
                  "Renewal Status",
                ]}
                rows={vacancy.expiringWithin90.map((row, idx) => [
                  row.unitNumber,
                  row.zoneName,
                  row.tenantName,
                  row.expiryDateLabel,
                  row.daysRemaining,
                  <RenewalBadge
                    key={`${row.unitNumber}-${idx}`}
                    status={row.renewalStatus}
                  />,
                ])}
              />
            )}
          </AppCard>
        </div>
      </div>
    </div>
  );
}
