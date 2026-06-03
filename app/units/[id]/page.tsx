import { notFound } from "next/navigation";
import { getUnitById } from "@/lib/actions/units";
import { getDocuments } from "@/lib/actions/documents";
import { getUsers } from "@/lib/actions/users";
import { UnitDetailView } from "@/components/units/unit-detail-view";

interface UnitDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function UnitDetailPage({ params }: UnitDetailPageProps) {
  const { id } = await params;
  const unit = await getUnitById(id);

  if (!unit) {
    notFound();
  }

  const [users, documents] = await Promise.all([
    getUsers(),
    getDocuments({ linkedUnitId: unit.id }),
  ]);

  return <UnitDetailView unit={unit} users={users} documents={documents} />;
}
