import {
  getLeases,
  getLeaseSummary,
  getLeaseZones,
} from "@/lib/actions/leases";
import type { LeaseStatusFilter } from "@/lib/leases/helpers";
import { LeasesPageClient } from "@/components/leases/leases-page-client";

interface LeasesPageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
    zoneId?: string;
  }>;
}

export default async function LeasesPage({ searchParams }: LeasesPageProps) {
  const params = await searchParams;
  const searchQuery = params.search ?? "";
  const zoneId = params.zoneId;
  const status = params.status as LeaseStatusFilter | undefined;

  const allLeases = await getLeases({
    search: searchQuery.trim() || undefined,
    zoneId,
  });

  const summary = await getLeaseSummary(allLeases);
  const zones = await getLeaseZones();

  let leases = allLeases;
  if (status === "expiring") {
    leases = allLeases.filter(
      (lease) =>
        lease.status === "active" &&
        lease.daysRemaining !== null &&
        lease.daysRemaining >= 0 &&
        lease.daysRemaining < 90
    );
  } else if (status) {
    leases = allLeases.filter((lease) => lease.uiStatus === status);
  }

  const expiringSoonLeases = allLeases.filter(
    (lease) =>
      lease.status === "active" &&
      lease.daysRemaining !== null &&
      lease.daysRemaining >= 0 &&
      lease.daysRemaining < 60
  );

  return (
    <LeasesPageClient
      leases={leases}
      summary={summary}
      zones={zones}
      expiringSoonLeases={expiringSoonLeases}
      activeStatus={params.status}
      activeZoneId={params.zoneId}
      searchQuery={searchQuery}
    />
  );
}
