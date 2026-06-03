"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "./app-shell";

export function ShellWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/login") {
    return <>{children}</>;
  }

  return <AppShell>{children}</AppShell>;
}
