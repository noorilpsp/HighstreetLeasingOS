'use client'

import { useMemo, useState } from 'react'
import { addDays, addMonths, addWeeks, endOfWeek, startOfWeek } from 'date-fns'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { MiniCalendar } from '@/components/calendar/mini-calendar'
import { EventLegend } from '@/components/calendar/event-legend'
import { UpcomingList } from '@/components/calendar/upcoming-list'
import { WeekView } from '@/components/calendar/week-view'
import { DayView } from '@/components/calendar/day-view'
import { ListView } from '@/components/calendar/list-view'
import { EventPopover } from '@/components/calendar/event-popover'
import { EventDrawer } from '@/components/calendar/event-drawer'
import { MobileFab } from '@/components/calendar/mobile-fab'
import { deleteEvent } from '@/lib/actions/events'
import {
  normalizeViewParam,
  toDateParam,
  type CalendarViewMode,
  type CalendarEventItem,
  type CalendarMiniEvent,
} from '@/lib/events/helpers'
import type { CalendarEventView } from './types'

interface CalendarPageClientProps {
  selectedDate: Date
  view: CalendarViewMode
  weekEvents: CalendarEventItem[]
  dayEvents: CalendarEventItem[]
  listEvents: CalendarEventItem[]
  monthEvents: CalendarMiniEvent[]
  upcomingEvents: CalendarEventItem[]
  formOptions: {
    tenants: Array<{ id: string; name: string }>
    opportunities: Array<{ id: string; title: string }>
    units: Array<{ id: string; unitNumber: string }>
  }
}

function toViewEvent(event: CalendarEventItem): CalendarEventView {
  return {
    id: event.id,
    type: event.type,
    title: event.title,
    startTime: new Date(event.startTime),
    endTime: event.endTime ? new Date(event.endTime) : null,
    tenant: event.linkedTenantName ?? undefined,
    opportunity: event.linkedOpportunityTitle ?? undefined,
    unit: event.linkedUnitNumber ?? undefined,
    assignedTo: event.createdByName ?? undefined,
    notes: event.notes ?? undefined,
  }
}

export function CalendarPageClient({
  selectedDate,
  view,
  weekEvents,
  dayEvents,
  listEvents,
  monthEvents,
  upcomingEvents,
  formOptions,
}: CalendarPageClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [popoverPosition, setPopoverPosition] = useState<{ x: number; y: number } | null>(null)
  const [quickAddSlot, setQuickAddSlot] = useState<{ date: Date; time: number } | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [editingEventId, setEditingEventId] = useState<string | null>(null)

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 0 })
  const weekLabelEnd = endOfWeek(selectedDate, { weekStartsOn: 0 })

  const weekViewEvents = useMemo(() => weekEvents.map(toViewEvent), [weekEvents])
  const dayViewEvents = useMemo(() => dayEvents.map(toViewEvent), [dayEvents])
  const listViewEvents = useMemo(() => listEvents.map(toViewEvent), [listEvents])
  const upcomingViewEvents = useMemo(() => upcomingEvents.map(toViewEvent), [upcomingEvents])

  const allEvents = useMemo(
    () => [...weekViewEvents, ...dayViewEvents, ...listViewEvents],
    [weekViewEvents, dayViewEvents, listViewEvents]
  )

  const selectedEvent = allEvents.find((event) => event.id === selectedEventId) ?? null
  const editingEvent = allEvents.find((event) => event.id === editingEventId) ?? null

  const updateParams = (next: { date?: Date; view?: CalendarViewMode }) => {
    const params = new URLSearchParams(searchParams.toString())
    const nextDate = next.date ?? selectedDate
    const nextView = next.view ?? view
    params.set('date', toDateParam(nextDate))
    params.set('view', nextView)
    router.push(`/calendar?${params.toString()}`)
  }

  const handleSelectDate = (date: Date) => updateParams({ date })

  const handleMonthChange = (monthDate: Date) => {
    const nextDate = new Date(monthDate.getFullYear(), monthDate.getMonth(), 1)
    updateParams({ date: nextDate })
  }

  const handlePrev = () => {
    if (view === 'week') updateParams({ date: addWeeks(selectedDate, -1) })
    else if (view === 'day') updateParams({ date: addDays(selectedDate, -1) })
    else updateParams({ date: addMonths(selectedDate, -1) })
  }

  const handleNext = () => {
    if (view === 'week') updateParams({ date: addWeeks(selectedDate, 1) })
    else if (view === 'day') updateParams({ date: addDays(selectedDate, 1) })
    else updateParams({ date: addMonths(selectedDate, 1) })
  }

  const handleDelete = async () => {
    if (!selectedEventId) return
    if (!confirm('Delete this event?')) return

    try {
      await deleteEvent(selectedEventId)
      setSelectedEventId(null)
      setPopoverPosition(null)
      toast.success('Event deleted')
      router.refresh()
    } catch {
      toast.error('Something went wrong. Please try again.')
    }
  }

  const handleQuickAdd = (slot: { date: Date; time: number }) => {
    setQuickAddSlot(slot)
    setEditingEventId(null)
    setIsDrawerOpen(true)
  }

  const formSelectOptions = {
    tenants: formOptions.tenants.map((t) => ({ id: t.id, label: t.name })),
    opportunities: formOptions.opportunities.map((o) => ({ id: o.id, label: o.title })),
    units: formOptions.units.map((u) => ({ id: u.id, label: u.unitNumber })),
  }

  return (
    <div className="md:ml-60 min-h-screen" style={{ backgroundColor: 'var(--surface)' }}>
      <div className="px-6 py-6 md:py-8">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
              Calendar
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Manage your leasing activities and events
            </p>
          </div>
          <Button onClick={() => { setEditingEventId(null); setQuickAddSlot(null); setIsDrawerOpen(true) }}>
            + New Event
          </Button>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          <div className="w-full lg:w-[35%] flex flex-col gap-6">
            <MiniCalendar
              selectedDate={selectedDate}
              displayMonth={new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)}
              onSelectDate={handleSelectDate}
              onChangeMonth={handleMonthChange}
              monthEvents={monthEvents}
            />
            <EventLegend />
            <UpcomingList events={upcomingViewEvents} />
          </div>

          <div className="w-full lg:w-[65%] flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <div className="flex gap-2 border-b" style={{ borderColor: 'var(--border)' }}>
                {(['week', 'day', 'list'] as const).map((viewKey) => (
                  <button
                    key={viewKey}
                    onClick={() => updateParams({ view: normalizeViewParam(viewKey) })}
                    className="px-4 py-3 text-sm font-medium transition-colors"
                    style={{
                      color: view === viewKey ? 'var(--accent)' : 'var(--text-secondary)',
                      borderBottom: view === viewKey ? `2px solid var(--accent)` : 'transparent',
                    }}
                  >
                    {viewKey.charAt(0).toUpperCase() + viewKey.slice(1)}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={handlePrev}>Prev</Button>
                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {view === 'week'
                    ? `${weekStart.toLocaleDateString()} - ${weekLabelEnd.toLocaleDateString()}`
                    : selectedDate.toDateString()}
                </span>
                <Button variant="outline" size="sm" onClick={handleNext}>Next</Button>
              </div>
            </div>

            <div className="relative">
              {view === 'week' && (
                <WeekView
                  weekStartDate={weekStart}
                  events={weekViewEvents}
                  selectedEventId={selectedEventId}
                  onSelectEvent={(id, position) => {
                    setSelectedEventId(id)
                    setPopoverPosition(position)
                  }}
                  onQuickAdd={handleQuickAdd}
                />
              )}
              {view === 'day' && (
                <DayView
                  selectedDate={selectedDate}
                  events={dayViewEvents}
                  selectedEventId={selectedEventId}
                  onSelectEvent={(id, position) => {
                    setSelectedEventId(id)
                    setPopoverPosition(position)
                  }}
                  onQuickAdd={handleQuickAdd}
                />
              )}
              {view === 'list' && (
                <ListView
                  events={listViewEvents}
                  selectedEventId={selectedEventId}
                  onSelectEvent={(id, position) => {
                    setSelectedEventId(id)
                    setPopoverPosition(position)
                  }}
                />
              )}

              {selectedEvent && popoverPosition && (
                <EventPopover
                  event={selectedEvent}
                  position={popoverPosition}
                  onEdit={() => {
                    setEditingEventId(selectedEvent.id)
                    setIsDrawerOpen(true)
                  }}
                  onDelete={handleDelete}
                  onClose={() => {
                    setSelectedEventId(null)
                    setPopoverPosition(null)
                  }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <EventDrawer
        open={isDrawerOpen}
        onOpenChange={(open) => {
          setIsDrawerOpen(open)
          if (!open) {
            setEditingEventId(null)
            setQuickAddSlot(null)
            router.refresh()
          }
        }}
        initialDateTime={quickAddSlot}
        editingEvent={editingEvent}
        options={formSelectOptions}
      />

      <div className="lg:hidden">
        <MobileFab onClick={() => { setEditingEventId(null); setQuickAddSlot(null); setIsDrawerOpen(true) }} />
      </div>
    </div>
  )
}
