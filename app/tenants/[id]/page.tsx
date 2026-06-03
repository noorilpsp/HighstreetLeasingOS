import { notFound } from "next/navigation";
import { getTenantById } from "@/lib/actions/tenants";
import { getDocuments } from "@/lib/actions/documents";
import { getUsers } from "@/lib/actions/users";
import { TenantProfileClient } from "@/components/tenants/tenant-profile-client";

interface TenantProfilePageProps {
  params: Promise<{ id: string }>;
}

export default async function TenantProfilePage({
  params,
}: TenantProfilePageProps) {
  const { id } = await params;
  const tenant = await getTenantById(id);

  if (!tenant) {
    notFound();
  }

  const [users, documents] = await Promise.all([
    getUsers(),
    getDocuments({ linkedTenantId: tenant.id }),
  ]);

  return (
    <TenantProfileClient tenant={tenant} users={users} documents={documents} />
  );
}
