import { useRef } from 'react'
import type { CalendarEventView } from './types'
import { eventTypeColor } from '@/lib/events/helpers'

interface WeekViewProps {
  weekStartDate: Date
  events: CalendarEventView[]
  selectedEventId: string | null
  onSelectEvent: (id: string | null, position: { x: number; y: number } | null) => void
  onQuickAdd: (slot: { date: Date; time: number }) => void
}

export function WeekView({
  weekStartDate,
  events,
  selectedEventId,
  onSelectEvent,
  onQuickAdd,
}: WeekViewProps) {
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(weekStartDate)
    date.setDate(weekStartDate.getDate() + i)
    return date
  })

  const hours = Array.from({ length: 12 }, (_, i) => i + 8)
  const eventRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const getEventsForTimeSlot = (date: Date, hour: number) => {
    return events.filter((e) => {
      const eventDate = e.startTime.toDateString() === date.toDateString()
      const eventHour = e.startTime.getHours()
      return eventDate && eventHour === hour
    })
  }

  const getEventPosition = (eventId: string) => {
    const ref = eventRefs.current[eventId]
    if (ref) {
      const rect = ref.getBoundingClientRect()
      return { x: rect.left, y: rect.top }
    }
    return null
  }

  const handleSlotClick = (date: Date, hour: number) => {
    onQuickAdd({ date, time: hour })
  }

  const formatDayName = (date: Date) => {
    return date.toLocaleString('default', { weekday: 'short' })
  }

  const isToday = (date: Date) => {
    const today = new Date()
    return date.toDateString() === today.toDateString()
  }

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm" style={{ border: '1px solid var(--border)' }}>
      <div className="grid grid-cols-7 border-b" style={{ borderColor: 'var(--border)' }}>
        {weekDays.map((date) => (
          <div
            key={date.toDateString()}
            className="p-4 text-center border-r last:border-r-0"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: isToday(date) ? 'rgba(59, 130, 246, 0.05)' : 'transparent',
            }}
          >
            <div className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              {formatDayName(date)}
            </div>
            <div
              className="text-lg font-semibold mt-1"
              style={{ color: isToday(date) ? 'var(--accent)' : 'var(--text-primary)' }}
            >
              {date.getDate()}
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <div className="grid grid-cols-7 gap-0 min-w-min" style={{ gridAutoRows: '80px' }}>
          {hours.map((hour) => (
            <div key={`hour-${hour}`} className="col-span-7 grid grid-cols-7 gap-0">
              {weekDays.map((date) => {
                const slotEvents = getEventsForTimeSlot(date, hour)
                const hourLabel = hour === 12 ? '12 PM' : hour < 12 ? `${hour} AM` : `${hour - 12} PM`

                return (
                  <div
                    key={`${date.toDateString()}-${hour}`}
                    onClick={() => handleSlotClick(date, hour)}
                    className="border-r border-b p-2 min-h-20 hover:bg-gray-50 cursor-pointer relative"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: isToday(date) ? 'rgba(59, 130, 246, 0.02)' : 'transparent',
                    }}
                  >
                    {slotEvents.length === 0 && (
                      <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {hour === 8 ? hourLabel : ''}
                      </span>
                    )}
                    {slotEvents.map((event, idx) => {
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
                          className="absolute inset-2 rounded p-1.5 text-xs cursor-pointer transition-all"
                          style={{
                            backgroundColor: `${color}15`,
                            borderLeft: `3px solid ${color}`,
                            opacity: selectedEventId === event.id ? 1 : 0.8,
                            zIndex: selectedEventId === event.id ? 10 : 1,
                            width: slotEvents.length > 1 ? `calc(50% - 6px)` : 'calc(100% - 12px)',
                            left: slotEvents.length > 1 && idx > 0 ? '50%' : '8px',
                          }}
                        >
                          <div className="font-medium" style={{ color }}>
                            {event.title}
                          </div>
                          {(event.tenant || event.unit) && (
                            <div className="text-xs opacity-70" style={{ color }}>
                              {[event.tenant, event.unit ? `Unit ${event.unit}` : null].filter(Boolean).join(' - ')}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
