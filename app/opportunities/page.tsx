import {
  getAssignees,
  getOpportunities,
  getPipelineSummary,
} from "@/lib/actions/opportunities";
import type { OpportunityStage } from "@/lib/opportunities/helpers";
import { OpportunitiesPageClient } from "@/components/opportunities/opportunities-page-client";

interface OpportunitiesPageProps {
  searchParams: Promise<{
    stage?: string;
    assignedTo?: string;
    search?: string;
  }>;
}

export default async function OpportunitiesPage({
  searchParams,
}: OpportunitiesPageProps) {
  const params = await searchParams;
  const stage = params.stage as OpportunityStage | undefined;
  const assignedTo = params.assignedTo;
  const searchQuery = params.search ?? "";

  const opportunities = await getOpportunities({
    stage,
    assignedTo,
    search: searchQuery.trim() || undefined,
  });
  const pipeline = await getPipelineSummary(opportunities);
  const assignees = await getAssignees();

  return (
    <OpportunitiesPageClient
      opportunities={opportunities}
      pipeline={pipeline}
      assignees={assignees}
      activeStage={params.stage}
      activeAssignee={params.assignedTo}
      searchQuery={searchQuery}
    />
  );
}
