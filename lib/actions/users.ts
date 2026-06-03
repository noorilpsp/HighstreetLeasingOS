"use server";

import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { asc } from "drizzle-orm";

export interface UserOption {
  id: string;
  fullName: string;
}

export async function getUsers(): Promise<UserOption[]> {
  const rows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
    })
    .from(users)
    .orderBy(asc(users.fullName));

  return rows;
}
