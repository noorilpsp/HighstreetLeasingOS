import { useState, useRef, useEffect } from 'react'
import { Clock, X } from 'lucide-react'

interface QuickAddFormProps {
  date: Date
  time: number
  onClose: () => void
}

export function QuickAddForm({ date, time, onClose }: QuickAddFormProps) {
  const [title, setTitle] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const formatTime = (hour: number) => {
    const hourStr = hour === 12 ? '12' : hour < 12 ? hour : hour - 12
    const ampm = hour < 12 ? 'AM' : 'PM'
    return `${hourStr}:00 ${ampm}`
  }

  const formatDate = (date: Date) => {
    return date.toLocaleString('default', { weekday: 'short', month: 'short', day: 'numeric' })
  }

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleAdd = () => {
    if (title.trim()) {
      console.log('Quick add event:', { title, date, time })
      onClose()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleAdd()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 bg-black bg-opacity-50 flex items-center justify-center"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl shadow-lg p-6 w-96 max-w-[calc(100%-40px)]"
        style={{ border: '1px solid var(--border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg" style={{ color: 'var(--text-primary)' }}>
            Add Event
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
          >
            <X size={20} style={{ color: 'var(--text-secondary)' }} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Title input */}
          <div>
            <label htmlFor="title" className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
              Title
            </label>
            <input
              ref={inputRef}
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Event name"
              className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--background)',
                color: 'var(--text-primary)',
                '--tw-ring-color': 'var(--accent)',
              } as React.CSSProperties}
            />
          </div>

          {/* Date and time display */}
          <div className="flex gap-4">
            <div>
              <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Date
              </label>
              <div
                className="px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                {formatDate(date)}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Time
              </label>
              <div
                className="flex items-center gap-2 px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <Clock size={16} style={{ color: 'var(--text-secondary)' }} />
                {formatTime(time)}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={!title.trim()}
              className="flex-1 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: title.trim() ? 'var(--accent)' : 'var(--border)',
              }}
            >
              Add Event
            </button>
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--background)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
