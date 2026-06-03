import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL!;

// For migrations and seeding use DIRECT_URL
// For queries use DATABASE_URL (pooled)
const client = postgres(connectionString, { prepare: false });
export const db = drizzle(client, { schema });
