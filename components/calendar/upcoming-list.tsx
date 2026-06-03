import { Clock, MapPin } from 'lucide-react'
import { eventTypeColor, eventTypeLabel } from '@/lib/events/helpers'
import type { CalendarEventView } from './types'

interface UpcomingListProps {
  events: CalendarEventView[]
}

export function UpcomingList({ events }: UpcomingListProps) {
  const upcomingEvents = [...events].sort((a, b) => a.startTime.getTime() - b.startTime.getTime()).slice(0, 5)

  const formatTime = (date: Date) => {
    return date.toLocaleString('default', { hour: '2-digit', minute: '2-digit', hour12: true })
  }

  return (
    <div
      className="bg-white rounded-xl p-4 shadow-sm"
      style={{ border: '1px solid var(--border)' }}
    >
      <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
        Upcoming Events
      </h3>
      <div className="space-y-3">
        {upcomingEvents.map((event) => (
          <div
            key={event.id}
            className="flex gap-3 pb-3 border-b last:border-b-0 last:pb-0"
            style={{ borderColor: 'var(--border)' }}
          >
            <div
              className="w-1 rounded-full shrink-0 mt-1"
              style={{ backgroundColor: eventTypeColor(event.type) }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {event.title}
                </p>
                <span
                  className="text-[10px] px-1.5 py-0.5 rounded"
                  style={{
                    color: eventTypeColor(event.type),
                    backgroundColor: `${eventTypeColor(event.type)}20`,
                  }}
                >
                  {eventTypeLabel(event.type)}
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                <Clock size={12} />
                <span>{formatTime(event.startTime)}</span>
              </div>
              {(event.tenant || event.unit) && (
                <div className="flex items-center gap-1 mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <MapPin size={12} />
                  <span className="truncate">
                    {[event.tenant, event.unit ? `Unit ${event.unit}` : null].filter(Boolean).join(' · ')}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
        {upcomingEvents.length === 0 && (
          <p className="text-xs text-center py-6" style={{ color: 'var(--text-secondary)' }}>
            No upcoming events
          </p>
        )}
      </div>
    </div>
  )
}
