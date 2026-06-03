export const dynamic = "force-dynamic";

import {
  getRentRollData,
  getPipelineReport,
  getLeaseExpiryReport,
  getVacancyReport,
} from "@/lib/actions/reports";
import { ReportsPageClient } from "@/components/reports/reports-page-client";

export default async function ReportsPage() {
  const [rentRoll, pipeline, expiry, vacancy] = await Promise.all([
    getRentRollData(),
    getPipelineReport(),
    getLeaseExpiryReport(),
    getVacancyReport(),
  ]);

  return (
    <ReportsPageClient
      rentRoll={rentRoll}
      pipeline={pipeline}
      expiry={expiry}
      vacancy={vacancy}
    />
  );
}
