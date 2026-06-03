import { addDays, endOfDay, endOfWeek, startOfDay, startOfWeek } from 'date-fns'
import {
  getEventFormOptions,
  getEvents,
  getEventsForDay,
  getEventsForMonth,
  getUpcomingEvents,
} from '@/lib/actions/events'
import {
  normalizeDateParam,
  normalizeViewParam,
  type CalendarViewMode,
} from '@/lib/events/helpers'
import { CalendarPageClient } from '@/components/calendar/calendar-page-client'

interface CalendarPageProps {
  searchParams: Promise<{
    date?: string
    view?: string
  }>
}

export default async function CalendarPage({ searchParams }: CalendarPageProps) {
  const params = await searchParams
  const selectedDate = normalizeDateParam(params.date)
  const view = normalizeViewParam(params.view) as CalendarViewMode

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 0 })
  const weekEnd = endOfWeek(selectedDate, { weekStartsOn: 0 })
  const today = startOfDay(new Date())

  const [weekEvents, dayEvents, listEvents, monthEvents, upcomingEvents, formOptions] = await Promise.all([
    getEvents({ startDate: weekStart, endDate: endOfDay(weekEnd) }),
    getEventsForDay(selectedDate),
    getEvents({ startDate: today, endDate: endOfDay(addDays(today, 30)) }),
    getEventsForMonth(selectedDate.getFullYear(), selectedDate.getMonth() + 1),
    getUpcomingEvents(5),
    getEventFormOptions(),
  ])

  return (
    <CalendarPageClient
      selectedDate={selectedDate}
      view={view}
      weekEvents={weekEvents}
      dayEvents={dayEvents}
      listEvents={listEvents}
      monthEvents={monthEvents}
      upcomingEvents={upcomingEvents}
      formOptions={formOptions}
    />
  )
}
