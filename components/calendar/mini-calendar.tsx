import { ChevronLeft, ChevronRight } from 'lucide-react'
import { eventTypeColor, toDateParam } from '@/lib/events/helpers'
import type { CalendarMiniEvent } from '@/lib/events/helpers'

interface MiniCalendarProps {
  selectedDate: Date
  displayMonth: Date
  onSelectDate: (date: Date) => void
  onChangeMonth: (monthDate: Date) => void
  monthEvents: CalendarMiniEvent[]
}

export function MiniCalendar({
  selectedDate,
  displayMonth,
  onSelectDate,
  onChangeMonth,
  monthEvents,
}: MiniCalendarProps) {
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }

  const daysInMonth = getDaysInMonth(displayMonth)
  const firstDay = getFirstDayOfMonth(displayMonth)
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const emptyDays = Array.from({ length: firstDay }, (_, i) => i)

  const monthName = displayMonth.toLocaleString('default', { month: 'long', year: 'numeric' })
  const isCurrentMonth = new Date().getMonth() === displayMonth.getMonth() && new Date().getFullYear() === displayMonth.getFullYear()
  const today = new Date()
  const todayDate = isCurrentMonth ? today.getDate() : null

  const handlePrevMonth = () => {
    onChangeMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth() - 1, 1))
  }

  const handleNextMonth = () => {
    onChangeMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth() + 1, 1))
  }

  const handleSelectDay = (day: number) => {
    onSelectDate(new Date(displayMonth.getFullYear(), displayMonth.getMonth(), day))
  }

  const isSelected = (day: number) =>
    selectedDate.getDate() === day &&
    selectedDate.getMonth() === displayMonth.getMonth() &&
    selectedDate.getFullYear() === displayMonth.getFullYear()

  const eventsByDate = new Map<string, CalendarMiniEvent[]>()
  for (const event of monthEvents) {
    const key = toDateParam(event.startTime)
    const existing = eventsByDate.get(key) ?? []
    existing.push(event)
    eventsByDate.set(key, existing)
  }

  return (
    <div
      className="bg-white rounded-xl p-4 shadow-sm"
      style={{ border: '1px solid var(--border)' }}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {monthName}
        </h3>
        <div className="flex gap-1">
          <button
            onClick={handlePrevMonth}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            title="Previous month"
          >
            <ChevronLeft size={16} style={{ color: 'var(--text-secondary)' }} />
          </button>
          <button
            onClick={handleNextMonth}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            title="Next month"
          >
            <ChevronRight size={16} style={{ color: 'var(--text-secondary)' }} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div
            key={day}
            className="text-center text-xs font-medium h-8 flex items-center justify-center"
            style={{ color: 'var(--text-secondary)' }}
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {emptyDays.map((_, i) => (
          <div key={`empty-${i}`} className="h-10" />
        ))}
        {days.map((day) => {
          const key = toDateParam(new Date(displayMonth.getFullYear(), displayMonth.getMonth(), day))
          const dateEvents = eventsByDate.get(key) ?? []
          const selected = isSelected(day)
          const isToday = todayDate === day

          return (
            <button
              key={day}
              onClick={() => handleSelectDay(day)}
              className="relative h-10 rounded-lg text-xs font-medium transition-colors flex items-center justify-center"
              style={{
                backgroundColor: selected ? 'var(--accent)' : isToday ? 'rgba(59, 130, 246, 0.1)' : 'transparent',
                color: selected ? 'var(--accent-foreground)' : isToday ? 'var(--accent)' : 'var(--text-primary)',
                border: isToday ? `1px solid var(--accent)` : 'transparent',
              }}
            >
              <div className="flex flex-col items-center justify-center w-full">
                <span>{day}</span>
                {dateEvents.length > 0 && (
                  <div className="flex gap-0.5 mt-1 justify-center flex-wrap">
                    {dateEvents.slice(0, 3).map((event) => (
                      <div
                        key={event.id}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: eventTypeColor(event.type) }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
