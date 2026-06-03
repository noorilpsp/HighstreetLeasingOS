import { config } from "dotenv";
config({ path: ".env.local" });

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { users } from "./schema";
import { createAdminClient } from "@/lib/supabase/admin";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DIRECT_URL or DATABASE_URL must be set in .env.local");
}

const SEED_PASSWORD = "LeasingOS2026!";

const client = postgres(connectionString, { prepare: false });
const db = drizzle(client, { schema });

async function seedAuthUsers() {
  const rows = await db
    .select({
      email: users.email,
      fullName: users.fullName,
    })
    .from(users);

  if (rows.length === 0) {
    throw new Error("No users in database — run npm run db:seed first");
  }

  const supabase = createAdminClient();
  const { data: existingList, error: listError } =
    await supabase.auth.admin.listUsers({ perPage: 100 });

  if (listError) {
    throw new Error(`Failed to list auth users: ${listError.message}`);
  }

  const existingEmails = new Set(
    existingList.users
      .map((u) => u.email?.toLowerCase())
      .filter(Boolean) as string[]
  );

  for (const row of rows) {
    const alreadyExists = existingEmails.has(row.email.toLowerCase());

    if (alreadyExists) {
      console.log(`Skip (exists): ${row.email}`);
      continue;
    }

    const { data, error } = await supabase.auth.admin.createUser({
      email: row.email,
      password: SEED_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: row.fullName },
    });

    if (error) {
      console.error(`Failed ${row.email}:`, error.message);
      continue;
    }

    console.log(`Created auth user: ${row.email} (${data.user.id})`);
  }

  console.log("\nAuth seed complete. Test login:");
  console.log("  noor@leasingos.com / LeasingOS2026!");
  console.log("  sara@leasingos.com / LeasingOS2026!");
  console.log("  ahmed@leasingos.com / LeasingOS2026!");
  console.log("\nChange passwords before production use.");

  await client.end();
}

seedAuthUsers().catch((err) => {
  console.error(err);
  process.exit(1);
});
