import { config } from "dotenv";
config({ path: ".env.local" });

import { and, eq, gte, lte } from "drizzle-orm";
import { startOfDay, endOfDay } from "date-fns";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { events, tenants, units } from "./schema";
import { DEFAULT_USER_ID } from "@/lib/constants";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DIRECT_URL or DATABASE_URL must be set in .env.local");
}

const client = postgres(connectionString, { prepare: false });
const db = drizzle(client, { schema });

async function seedTodayEvents() {
  const today = new Date();
  const dayStart = startOfDay(today);
  const dayEnd = endOfDay(today);

  const [starbucksTenant] = await db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.name, "Starbucks"))
    .limit(1);

  const [zaraTenant] = await db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.name, "Zara"))
    .limit(1);

  const [nikeTenant] = await db
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.name, "Nike"))
    .limit(1);

  const [b204Unit] = await db
    .select({ id: units.id })
    .from(units)
    .where(eq(units.unitNumber, "B-204"))
    .limit(1);

  if (!starbucksTenant || !zaraTenant || !nikeTenant || !b204Unit) {
    throw new Error(
      "Required seed references missing (Starbucks/Zara/Nike/B-204). Run npm run db:seed first."
    );
  }

  await db
    .delete(events)
    .where(and(gte(events.startTime, dayStart), lte(events.startTime, dayEnd)));

  await db.insert(events).values([
    {
      title: "Site Visit — Starbucks renewal discussion",
      type: "site_visit",
      startTime: new Date(new Date(today).setHours(10, 0, 0, 0)),
      endTime: new Date(new Date(today).setHours(11, 0, 0, 0)),
      linkedTenantId: starbucksTenant.id,
      linkedUnitId: b204Unit.id,
      createdBy: DEFAULT_USER_ID,
      notes: "Renewal discussion and site walkthrough",
    },
    {
      title: "Call — Zara lease renewal",
      type: "call",
      startTime: new Date(new Date(today).setHours(12, 30, 0, 0)),
      endTime: new Date(new Date(today).setHours(13, 0, 0, 0)),
      linkedTenantId: zaraTenant.id,
      createdBy: DEFAULT_USER_ID,
      notes: "Lease renewal follow-up call",
    },
    {
      title: "Nike proposal review",
      type: "meeting",
      startTime: new Date(new Date(today).setHours(14, 0, 0, 0)),
      endTime: new Date(new Date(today).setHours(15, 0, 0, 0)),
      linkedTenantId: nikeTenant.id,
      createdBy: DEFAULT_USER_ID,
      notes: "Review Nike lease proposal terms",
    },
  ]);

  console.log("Seeded 3 events for today:", dayStart.toISOString().slice(0, 10));
  await client.end();
}

seedTodayEvents().catch((error) => {
  console.error(error);
  process.exit(1);
});
