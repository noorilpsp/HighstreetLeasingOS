import { notFound } from "next/navigation";
import { getOpportunityById } from "@/lib/actions/opportunities";
import { getDocuments } from "@/lib/actions/documents";
import { getUsers } from "@/lib/actions/users";
import { OpportunityDetailClient } from "@/components/opportunities/opportunity-detail-client";

interface OpportunityDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function OpportunityDetailPage({
  params,
}: OpportunityDetailPageProps) {
  const { id } = await params;
  const opportunity = await getOpportunityById(id);

  if (!opportunity) {
    notFound();
  }

  const [users, documents] = await Promise.all([
    getUsers(),
    getDocuments({ linkedOpportunityId: opportunity.id }),
  ]);

  return (
    <OpportunityDetailClient
      opportunity={opportunity}
      users={users}
      documents={documents}
    />
  );
}
