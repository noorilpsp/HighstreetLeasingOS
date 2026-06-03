import { Skeleton } from '@/components/ui/skeleton'

export default function CalendarLoading() {
  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="px-6 py-6 md:py-8">
        <Skeleton className="h-8 w-40 mb-2" />
        <Skeleton className="h-4 w-72 mb-8" />

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="w-full lg:w-[35%] flex flex-col gap-6">
            <Skeleton className="h-[320px] w-full rounded-xl" />
            <Skeleton className="h-[170px] w-full rounded-xl" />
            <Skeleton className="h-[260px] w-full rounded-xl" />
          </div>

          <div className="w-full lg:w-[65%] flex flex-col gap-6">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-[760px] w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  )
}
