import { Clock, MapPin, User } from 'lucide-react'
import { eventTypeColor, eventTypeLabel } from '@/lib/events/helpers'
import type { CalendarEventView } from './types'

interface EventPopoverProps {
  event: CalendarEventView
  position: { x: number; y: number }
  onEdit: () => void
  onDelete: () => void
  onClose: () => void
}

export function EventPopover({ event, position, onEdit, onDelete, onClose }: EventPopoverProps) {
  const formatDateTime = (date: Date) =>
    date.toLocaleString('default', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })

  const formatTime = (date: Date) =>
    date.toLocaleString('default', { hour: '2-digit', minute: '2-digit', hour12: true })

  const color = eventTypeColor(event.type)
  const popoverTop = position.y - 220
  const popoverLeft = position.x - 120

  return (
    <div
      className="fixed z-50 bg-white rounded-xl shadow-lg border p-4 min-w-60"
      style={{
        borderColor: 'var(--border)',
        top: `${Math.max(20, popoverTop)}px`,
        left: `${Math.max(20, popoverLeft)}px`,
        maxWidth: '320px',
      }}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="px-2 py-1 rounded text-xs font-semibold text-white" style={{ backgroundColor: color }}>
          {eventTypeLabel(event.type)}
        </span>
        <button className="text-xs" onClick={onClose} style={{ color: 'var(--text-secondary)' }}>
          Close
        </button>
      </div>

      <h4 className="font-semibold text-sm mb-3" style={{ color: 'var(--text-primary)' }}>
        {event.title}
      </h4>

      <div className="space-y-2 mb-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <div className="flex items-center gap-2">
          <Clock size={14} />
          <span>
            {formatDateTime(event.startTime)}
            {event.endTime ? ` - ${formatTime(event.endTime)}` : ''}
          </span>
        </div>

        {(event.tenant || event.opportunity || event.unit) && (
          <div className="flex items-center gap-2">
            <MapPin size={14} />
            <span>
              {[event.tenant, event.opportunity, event.unit ? `Unit ${event.unit}` : null].filter(Boolean).join(' · ')}
            </span>
          </div>
        )}

        {event.assignedTo && (
          <div className="flex items-center gap-2">
            <User size={14} />
            <span>{event.assignedTo}</span>
          </div>
        )}
      </div>

      {event.notes && (
        <p className="text-xs mb-4 pb-4 border-t pt-2" style={{ color: 'var(--text-secondary)', borderColor: 'var(--border)' }}>
          {event.notes}
        </p>
      )}

      <div className="flex gap-3 text-xs">
        <button className="font-medium transition-colors" style={{ color: 'var(--accent)' }} onClick={onEdit}>
          Edit
        </button>
        <button className="font-medium transition-colors" style={{ color: '#dc2626' }} onClick={onDelete}>
          Delete
        </button>
      </div>
    </div>
  )
}
