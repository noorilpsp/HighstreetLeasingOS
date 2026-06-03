import { getUnits, uiStatusToDbStatus } from "@/lib/actions/units";
import { UnitsPageClient } from "@/components/units/units-page-client";

interface UnitsPageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
  }>;
}

export default async function UnitsPage({ searchParams }: UnitsPageProps) {
  const params = await searchParams;
  const activeFilter = params.status ?? "all";
  const searchQuery = params.search ?? "";
  const dbStatus = uiStatusToDbStatus(activeFilter);

  const allUnits = await getUnits({
    search: searchQuery.trim() || undefined,
  });

  const units =
    dbStatus !== undefined
      ? allUnits.filter((unit) => unit.status === dbStatus)
      : allUnits;

  return (
    <UnitsPageClient
      units={units}
      allUnits={allUnits}
      activeFilter={activeFilter}
      searchQuery={searchQuery}
    />
  );
}
