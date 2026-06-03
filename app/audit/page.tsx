import { getAuditLog } from "@/lib/actions/audit";
import { getUsers } from "@/lib/actions/users";
import { AUDIT_PAGE_SIZE } from "@/lib/audit/helpers";
import { AuditLogPageClient } from "@/components/audit/audit-log-page-client";

interface AuditPageProps {
  searchParams: Promise<{
    page?: string;
    entityType?: string;
    entityId?: string;
    userId?: string;
    action?: string;
    search?: string;
    from?: string;
    to?: string;
  }>;
}

export default async function AuditPage({ searchParams }: AuditPageProps) {
  const params = await searchParams;
  const currentPage = Math.max(1, Number(params.page) || 1);
  const offset = (currentPage - 1) * AUDIT_PAGE_SIZE;

  const [data, users] = await Promise.all([
    getAuditLog({
      entityType: params.entityType,
      entityId: params.entityId,
      userId: params.userId,
      action: params.action,
      search: params.search,
      dateFrom: params.from,
      dateTo: params.to,
      limit: AUDIT_PAGE_SIZE,
      offset,
    }),
    getUsers(),
  ]);

  return (
    <AuditLogPageClient
      initialData={data}
      users={users}
      currentPage={currentPage}
    />
  );
}
