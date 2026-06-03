import {
  getTenantCategories,
  getTenants,
  getTenantStats,
} from "@/lib/actions/tenants";
import type { TenantStatus } from "@/lib/tenants/helpers";
import { TenantsPageClient } from "@/components/tenants/tenants-page-client";

interface TenantsPageProps {
  searchParams: Promise<{
    status?: string;
    category?: string;
    search?: string;
  }>;
}

export default async function TenantsPage({ searchParams }: TenantsPageProps) {
  const params = await searchParams;
  const status = params.status as TenantStatus | undefined;
  const category = params.category;
  const searchQuery = params.search ?? "";

  const allTenants = await getTenants({
    category,
    search: searchQuery.trim() || undefined,
  });
  const stats = await getTenantStats(allTenants);
  const categories = await getTenantCategories();

  const tenants = status
    ? allTenants.filter((tenant) => tenant.status === status)
    : allTenants;

  return (
    <TenantsPageClient
      tenants={tenants}
      stats={stats}
      categories={categories}
      activeStatus={params.status}
      activeCategory={params.category}
      searchQuery={searchQuery}
    />
  );
}
