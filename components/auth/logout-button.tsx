"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="p-1.5 rounded-lg transition-colors"
      style={{ color: 'var(--sidebar-text)' }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = '#1f2937'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = 'transparent'
      }}
      aria-label="Sign out"
    >
      <LogOut className="w-4 h-4" />
    </button>
  );
}
