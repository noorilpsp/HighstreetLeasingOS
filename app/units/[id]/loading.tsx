import { AppCard } from "@/components/leasing-os/app-card";
import { Skeleton } from "@/components/ui/skeleton";

export default function UnitDetailLoading() {
  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <Skeleton className="h-4 w-20 mb-6" />
        <div className="flex items-start justify-between mb-8">
          <div>
            <Skeleton className="h-9 w-40 mb-2" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-9 w-28" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <AppCard key={i}>
                <Skeleton className="h-5 w-36 mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3" />
              </AppCard>
            ))}
          </div>
          <div className="space-y-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <AppCard key={i}>
                <Skeleton className="h-5 w-32 mb-4" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-3/4" />
              </AppCard>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
