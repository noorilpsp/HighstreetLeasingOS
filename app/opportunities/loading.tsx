import { Skeleton } from "@/components/ui/skeleton";

export default function OpportunitiesLoading() {
  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: "var(--surface)" }}>
      <div className="px-6 py-6">
        <Skeleton className="h-9 w-48 mb-2" />
        <Skeleton className="h-4 w-64 mb-6" />
        <Skeleton className="h-11 w-full mb-6 rounded-lg" />
        <div className="flex gap-5 overflow-hidden">
          {Array.from({ length: 3 }).map((_, columnIndex) => (
            <div key={columnIndex} className="flex-shrink-0 w-[260px]">
              <Skeleton className="h-24 w-full mb-3 rounded-xl" />
              <div className="space-y-3 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
                <Skeleton className="h-36 w-full rounded-xl" />
                <Skeleton className="h-36 w-full rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
