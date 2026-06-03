import { useRef } from 'react'
import type { CalendarEventView } from './types'
import { eventTypeColor, eventTypeLabel } from '@/lib/events/helpers'

interface DayViewProps {
  selectedDate: Date
  events: CalendarEventView[]
  selectedEventId: string | null
  onSelectEvent: (id: string | null, position: { x: number; y: number } | null) => void
  onQuickAdd: (slot: { date: Date; time: number }) => void
}

export function DayView({
  selectedDate,
  events,
  selectedEventId,
  onSelectEvent,
  onQuickAdd,
}: DayViewProps) {
  const hours = Array.from({ length: 12 }, (_, i) => i + 8)
  const eventRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const getEventsForHour = (hour: number) => events.filter((e) => e.startTime.getHours() === hour)

  const formatDayName = (date: Date) => {
    return date.toLocaleString('default', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  }

  const formatTime = (date: Date) => {
    return date.toLocaleString('default', { hour: '2-digit', minute: '2-digit', hour12: true })
  }

  const getEventPosition = (eventId: string) => {
    const ref = eventRefs.current[eventId]
    if (!ref) return null
    const rect = ref.getBoundingClientRect()
    return { x: rect.left, y: rect.top }
  }

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm" style={{ border: '1px solid var(--border)' }}>
      <div className="p-6 border-b" style={{ borderColor: 'var(--border)' }}>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          {formatDayName(selectedDate)}
        </h2>
      </div>

      <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
        {hours.map((hour) => {
          const slotEvents = getEventsForHour(hour)
          const hourLabel = hour === 12 ? '12 PM' : hour < 12 ? `${hour} AM` : `${hour - 12} PM`

          return (
            <div key={hour} onClick={() => onQuickAdd({ date: selectedDate, time: hour })} className="flex hover:bg-gray-50 cursor-pointer">
              <div
                className="w-20 shrink-0 px-4 py-4 border-r text-sm font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                {hourLabel}
              </div>

              <div className="flex-1 px-4 py-4 min-h-24 relative">
                {slotEvents.length === 0 ? (
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    No events
                  </div>
                ) : (
                  slotEvents.map((event) => {
                    const color = eventTypeColor(event.type)
                    return (
                      <div
                        key={event.id}
                        ref={(el) => {
                          if (el) eventRefs.current[event.id] = el
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectEvent(event.id, getEventPosition(event.id))
                        }}
                        className="mb-2 p-3 rounded-lg border-l-4 transition-all cursor-pointer"
                        style={{
                          backgroundColor: `${color}15`,
                          borderColor: color,
                          opacity: selectedEventId === event.id ? 1 : 0.8,
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className="px-2 py-1 rounded text-xs font-semibold text-white"
                            style={{ backgroundColor: color }}
                          >
                            {eventTypeLabel(event.type)}
                          </div>
                        </div>
                        <h4 className="font-semibold mt-2 text-sm" style={{ color: 'var(--text-primary)' }}>
                          {event.title}
                        </h4>
                        {(event.tenant || event.unit) && (
                          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                            {[event.tenant, event.unit ? `Unit ${event.unit}` : null].filter(Boolean).join(' - ')}
                          </p>
                        )}
                        {event.assignedTo && (
                          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                            Assigned: {event.assignedTo}
                          </p>
                        )}
                        <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
                          {formatTime(event.startTime)}
                          {event.endTime ? ` - ${formatTime(event.endTime)}` : ''}
                        </p>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
