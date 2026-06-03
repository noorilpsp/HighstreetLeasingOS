import { getUser } from "./get-user";
import type { AppUser } from "./types";

export async function getActionUser(): Promise<AppUser> {
  const user = await getUser();
  if (!user) {
    throw new Error("Unauthorized");
  }
  return user;
}
