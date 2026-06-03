import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { opportunities, tenants, units } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getOpportunitySlug } from "@/lib/opportunities/helpers";
import { tenantNameToSlug } from "@/lib/tenants/helpers";
import { unitNumberToSlug } from "@/lib/units/helpers";

export interface LinkedRecordIds {
  linkedOpportunityId?: string | null;
  linkedTenantId?: string | null;
  linkedUnitId?: string | null;
  linkedLeaseId?: string | null;
}

export async function revalidateLinkedRecordPaths(
  linked: LinkedRecordIds,
  options?: { includeTasks?: boolean; includeDashboard?: boolean }
): Promise<void> {
  const includeTasks = options?.includeTasks ?? false;
  const includeDashboard = options?.includeDashboard ?? true;

  if (includeDashboard) {
    revalidatePath("/");
    revalidatePath("/dashboard");
  }

  if (includeTasks) {
    revalidatePath("/tasks");
  }

  const lookups: Promise<void>[] = [];

  if (linked.linkedOpportunityId) {
    lookups.push(
      (async () => {
        const [row] = await db
          .select({ id: opportunities.id, title: opportunities.title })
          .from(opportunities)
          .where(eq(opportunities.id, linked.linkedOpportunityId!))
          .limit(1);

        if (row) {
          const slug = getOpportunitySlug(row.title, row.id);
          revalidatePath("/opportunities");
          revalidatePath(`/opportunities/${slug}`);
          revalidatePath(`/opportunities/${row.id}`);
        }
      })()
    );
  }

  if (linked.linkedTenantId) {
    lookups.push(
      (async () => {
        const [row] = await db
          .select({ id: tenants.id, name: tenants.name })
          .from(tenants)
          .where(eq(tenants.id, linked.linkedTenantId!))
          .limit(1);

        if (row) {
          const slug = tenantNameToSlug(row.name);
          revalidatePath("/tenants");
          revalidatePath(`/tenants/${slug}`);
          revalidatePath(`/tenants/${row.id}`);
        }
      })()
    );
  }

  if (linked.linkedUnitId) {
    lookups.push(
      (async () => {
        const [row] = await db
          .select({ id: units.id, unitNumber: units.unitNumber })
          .from(units)
          .where(eq(units.id, linked.linkedUnitId!))
          .limit(1);

        if (row) {
          const slug = unitNumberToSlug(row.unitNumber);
          revalidatePath("/units");
          revalidatePath(`/units/${slug}`);
          revalidatePath(`/units/${row.id}`);
        }
      })()
    );
  }

  await Promise.all(lookups);
}
