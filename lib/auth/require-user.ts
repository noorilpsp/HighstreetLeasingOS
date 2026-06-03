import { redirect } from "next/navigation";
import { getUser } from "./get-user";
import type { AppUser } from "./types";

export async function requireUser(): Promise<AppUser> {
  const user = await getUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}
