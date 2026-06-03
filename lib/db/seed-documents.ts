import { config } from "dotenv";
config({ path: ".env.local" });

import { and, eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { documents } from "./schema";
import { DEFAULT_USER_ID } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DOCUMENTS_BUCKET,
  type DocumentType,
} from "@/lib/documents/helpers";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DIRECT_URL or DATABASE_URL must be set in .env.local");
}

const client = postgres(connectionString, { prepare: false });
const db = drizzle(client, { schema });

const MINIMAL_PDF = Buffer.from(
  `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/MediaBox[0 0 612 792]>>endobj
xref
0 4
0000000000 65535 f 
trailer<</Size 4/Root 1 0 R>>
startxref
168
%%EOF`,
  "utf-8"
);

/** Matches lib/db/seed.ts — run `npm run db:seed` first if IDs are missing. */
const SEED_IDS = {
  oppStarbucksRenewal: "55555555-5555-4555-8555-555555555509",
  tenantStarbucks: "44444444-4444-4444-8444-444444444404",
  unitB204: "33333333-3333-4333-8333-333333333304",
} as const;

function seedStoragePath(
  folder: "opportunities" | "units",
  entityId: string,
  seedFileName: string
): string {
  return `${folder}/${entityId}/seed-${seedFileName}`;
}

async function uploadSeedFile(
  storagePath: string,
  links: {
    linkedOpportunityId?: string;
    linkedTenantId?: string;
    linkedUnitId?: string;
  },
  displayName: string,
  type: DocumentType
) {
  const whereConditions = [eq(documents.name, displayName)];
  if (links.linkedOpportunityId) {
    whereConditions.push(
      eq(documents.linkedOpportunityId, links.linkedOpportunityId)
    );
  } else {
    whereConditions.push(isNull(documents.linkedOpportunityId));
  }
  if (links.linkedTenantId) {
    whereConditions.push(eq(documents.linkedTenantId, links.linkedTenantId));
  } else {
    whereConditions.push(isNull(documents.linkedTenantId));
  }
  if (links.linkedUnitId) {
    whereConditions.push(eq(documents.linkedUnitId, links.linkedUnitId));
  } else {
    whereConditions.push(isNull(documents.linkedUnitId));
  }

  const existing = await db
    .select({ id: documents.id })
    .from(documents)
    .where(and(...whereConditions))
    .limit(1);

  if (existing.length > 0) {
    console.log(`Skip (exists): ${displayName}`);
    return;
  }

  const supabase = createAdminClient();
  const { error: uploadError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(storagePath, MINIMAL_PDF, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadError) {
    throw new Error(
      `Storage upload failed for ${displayName}: ${uploadError.message}`
    );
  }

  await db.insert(documents).values({
    name: displayName,
    type,
    fileUrl: storagePath,
    version: 1,
    linkedOpportunityId: links.linkedOpportunityId ?? null,
    linkedTenantId: links.linkedTenantId ?? null,
    linkedUnitId: links.linkedUnitId ?? null,
    uploadedBy: DEFAULT_USER_ID,
  });

  console.log(`Seeded: ${displayName}`);
}

async function seedDocuments() {
  const oppLinks = {
    linkedOpportunityId: SEED_IDS.oppStarbucksRenewal,
    linkedTenantId: SEED_IDS.tenantStarbucks,
    linkedUnitId: SEED_IDS.unitB204,
  };

  await uploadSeedFile(
    seedStoragePath(
      "opportunities",
      SEED_IDS.oppStarbucksRenewal,
      "renewal-proposal-2026.pdf"
    ),
    oppLinks,
    "Renewal Proposal 2026",
    "proposal"
  );

  await uploadSeedFile(
    seedStoragePath(
      "opportunities",
      SEED_IDS.oppStarbucksRenewal,
      "signed-loi.pdf"
    ),
    oppLinks,
    "Signed LOI",
    "loi"
  );

  await uploadSeedFile(
    seedStoragePath("units", SEED_IDS.unitB204, "floor-plan-b204.pdf"),
    { linkedUnitId: SEED_IDS.unitB204 },
    "Floor Plan — B-204",
    "floor_plan"
  );

  console.log("Document seed complete.");
  await client.end();
}

seedDocuments().catch((err) => {
  console.error(err);
  process.exit(1);
});
