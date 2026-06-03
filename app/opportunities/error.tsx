"use client";

import { AppCard } from "@/components/leasing-os/app-card";

export default function OpportunitiesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <AppCard>
          <div className="py-12 text-center">
            <h2
              className="text-lg font-semibold mb-2"
              style={{ color: "var(--text-primary)" }}
            >
              Unable to load opportunities
            </h2>
            <p
              className="text-sm mb-6"
              style={{ color: "var(--text-secondary)" }}
            >
              {error.message || "Something went wrong while fetching pipeline data."}
            </p>
            <button
              type="button"
              onClick={reset}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{ backgroundColor: "var(--accent)", color: "white" }}
            >
              Try again
            </button>
          </div>
        </AppCard>
      </div>
    </div>
  );
}
