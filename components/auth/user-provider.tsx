"use client";

import { createContext, useContext } from "react";
import type { AppUser } from "@/lib/auth/types";

const UserContext = createContext<AppUser | null>(null);

export function UserProvider({
  user,
  children,
}: {
  user: AppUser | null;
  children: React.ReactNode;
}) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>;
}

export function useCurrentUser(): AppUser | null {
  return useContext(UserContext);
}
