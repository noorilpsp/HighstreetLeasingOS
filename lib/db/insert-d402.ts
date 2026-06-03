import { config } from "dotenv";
config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

const ZONE_D_ID = "22222222-2222-4222-8222-222222222204";
const UNIT_D402_ID = "33333333-3333-4333-8333-333333333314";
const TENANT_PENDING_ID = "44444444-4444-4444-8444-444444444414";

async function insertD402() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DIRECT_URL or DATABASE_URL must be set");
  }

  const client = postgres(connectionString, { prepare: false });
  const db = drizzle(client, { schema });

  const existingUnit = await db
    .select({ id: schema.units.id })
    .from(schema.units)
    .where(eq(schema.units.unitNumber, "D-402"))
    .limit(1);

  if (existingUnit.length === 0) {
    await db.insert(schema.units).values({
      id: UNIT_D402_ID,
      unitNumber: "D-402",
      zoneId: ZONE_D_ID,
      areaSqm: "150",
      floor: "Third Floor",
      status: "vacant",
    });
    console.log("Inserted unit D-402");
  } else {
    console.log("Unit D-402 already exists");
  }

  const existingTenant = await db
    .select({ id: schema.tenants.id })
    .from(schema.tenants)
    .where(eq(schema.tenants.name, "Pending Tenant"))
    .limit(1);

  let tenantId = existingTenant[0]?.id;
  if (!tenantId) {
    await db.insert(schema.tenants).values({
      id: TENANT_PENDING_ID,
      name: "Pending Tenant",
      category: "Sports",
    });
    tenantId = TENANT_PENDING_ID;
    console.log("Inserted tenant Pending Tenant");
  } else {
    console.log("Tenant Pending Tenant already exists");
  }

  const unitId = existingUnit[0]?.id ?? UNIT_D402_ID;

  const existingLease = await db
    .select({ id: schema.leases.id })
    .from(schema.leases)
    .where(eq(schema.leases.unitId, unitId))
    .limit(1);

  if (existingLease.length === 0) {
    const [lease] = await db
      .insert(schema.leases)
      .values({
        unitId,
        tenantId,
        startDate: "2026-07-01",
        endDate: "2029-06-30",
        status: "pending_commencement",
      })
      .returning({ id: schema.leases.id });

    await db.insert(schema.leaseTerms).values({
      leaseId: lease!.id,
      monthlyRent: "48000",
      periodLabel: "Full term",
    });
    console.log("Inserted lease for D-402");
  } else {
    console.log("Lease for D-402 already exists");
  }

  await client.end();
}

insertD402().catch((err) => {
  console.error(err);
  process.exit(1);
});
