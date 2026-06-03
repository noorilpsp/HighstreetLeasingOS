import { AppCard } from "@/components/leasing-os/app-card";
import { Skeleton } from "@/components/ui/skeleton";

export default function UnitsLoading() {
  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <div className="mb-8">
          <Skeleton className="h-9 w-32 mb-2" />
          <Skeleton className="h-4 w-72" />
        </div>

        <div className="flex gap-2 flex-wrap mb-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-28 rounded-full" />
          ))}
        </div>

        <Skeleton className="h-11 w-full mb-6 rounded-lg" />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 9 }).map((_, i) => (
            <AppCard key={i}>
              <Skeleton className="h-6 w-24 mb-3" />
              <Skeleton className="h-4 w-40 mb-4" />
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-4 w-32" />
            </AppCard>
          ))}
        </div>
      </div>
    </div>
  );
}
