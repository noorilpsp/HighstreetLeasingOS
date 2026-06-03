import { Clock, MapPin, User } from 'lucide-react'
import { eventTypeColor, eventTypeLabel } from '@/lib/events/helpers'
import type { CalendarEventView } from './types'

interface ListViewProps {
  events: CalendarEventView[]
  selectedEventId: string | null
  onSelectEvent: (id: string | null, position: { x: number; y: number } | null) => void
}

export function ListView({ events, selectedEventId, onSelectEvent }: ListViewProps) {
  const groupedEvents: Record<string, CalendarEventView[]> = {}
  const sortedEvents = [...events].sort((a, b) => a.startTime.getTime() - b.startTime.getTime())

  sortedEvents.forEach((event) => {
    const dateStr = event.startTime.toDateString()
    if (!groupedEvents[dateStr]) groupedEvents[dateStr] = []
    groupedEvents[dateStr].push(event)
  })

  const formatTime = (date: Date) => {
    return date.toLocaleString('default', { hour: '2-digit', minute: '2-digit', hour12: true })
  }

  const formatDateLabel = (date: Date) => {
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (date.toDateString() === today.toDateString()) return 'TODAY'
    if (date.toDateString() === tomorrow.toDateString()) return 'TOMORROW'
    return date.toLocaleString('default', { month: 'short', day: 'numeric' }).toUpperCase()
  }

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()

  return (
    <div className="bg-white rounded-xl overflow-hidden shadow-sm" style={{ border: '1px solid var(--border)' }}>
      {Object.keys(groupedEvents).length === 0 ? (
        <div className="p-12 text-center" style={{ color: 'var(--text-secondary)' }}>
          <p className="text-sm">No events scheduled</p>
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
          {Object.entries(groupedEvents).map(([dateStr, dayEvents]) => {
            const date = new Date(dateStr)
            const dateLabel = formatDateLabel(date)

            return (
              <div key={dateStr}>
                <div
                  className="px-6 py-3"
                  style={{
                    backgroundColor: 'rgba(59, 130, 246, 0.05)',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <p className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                    {dateLabel}
                  </p>
                </div>

                <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                  {dayEvents.map((event) => {
                    const color = eventTypeColor(event.type)
                    return (
                      <div
                        key={event.id}
                        onClick={(e) => {
                          const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect()
                          onSelectEvent(event.id, { x: rect.left + 20, y: rect.top + 10 })
                        }}
                        className="p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                        style={{ backgroundColor: selectedEventId === event.id ? 'rgba(59, 130, 246, 0.03)' : 'transparent' }}
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-3 h-3 rounded-full shrink-0 mt-1.5" style={{ backgroundColor: color }} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                                {event.title}
                              </h4>
                              <span
                                className="px-2 py-0.5 rounded text-xs font-medium"
                                style={{ backgroundColor: `${color}20`, color }}
                              >
                                {eventTypeLabel(event.type)}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                              <Clock size={14} />
                              <span>{formatTime(event.startTime)}{event.endTime ? ` - ${formatTime(event.endTime)}` : ''}</span>
                            </div>

                            {(event.tenant || event.unit || event.opportunity) && (
                              <div className="flex items-center gap-2 mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                                <MapPin size={14} />
                                <span>
                                  {[event.tenant, event.opportunity, event.unit ? `Unit ${event.unit}` : null].filter(Boolean).join(' · ')}
                                </span>
                              </div>
                            )}

                            {event.assignedTo && (
                              <div className="flex items-center gap-2 mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                                <User size={14} />
                                <span>{event.assignedTo}</span>
                              </div>
                            )}
                          </div>

                          {event.assignedTo && (
                            <div
                              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-medium text-white"
                              style={{ backgroundColor: color }}
                            >
                              {getInitials(event.assignedTo)}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
