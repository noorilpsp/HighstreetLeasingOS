import { Skeleton } from "@/components/ui/skeleton";

export default function LeasesLoading() {
  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6 md:py-8">
        <Skeleton className="h-9 w-48 mb-2" />
        <Skeleton className="h-4 w-72 mb-8" />
        <Skeleton className="h-20 w-full mb-6 rounded-xl" />
        <Skeleton className="h-14 w-full mb-6 rounded-xl" />
        <div className="flex gap-2 mb-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-32 rounded-full" />
          ))}
        </div>
        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--border)" }}>
          <Skeleton className="h-12 w-full rounded-none" />
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-none" />
          ))}
        </div>
      </div>
    </div>
  );
}
