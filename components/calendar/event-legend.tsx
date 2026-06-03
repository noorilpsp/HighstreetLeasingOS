const eventTypes = [
  { type: 'meeting', label: 'Meeting', color: '#3b82f6' },
  { type: 'site-visit', label: 'Site Visit', color: '#16a34a' },
  { type: 'call', label: 'Call', color: '#f59e0b' },
  { type: 'follow-up', label: 'Follow-up', color: '#f97316' },
  { type: 'internal-review', label: 'Internal Review', color: '#a855f7' },
  { type: 'lease-expiry', label: 'Lease Expiry', color: '#dc2626' },
]

export function EventLegend() {
  return (
    <div
      className="bg-white rounded-xl p-4 shadow-sm"
      style={{ border: '1px solid var(--border)' }}
    >
      <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
        Event Types
      </h3>
      <div className="space-y-2">
        {eventTypes.map((item) => (
          <div key={item.type} className="flex items-center gap-3">
            <div
              className="w-3 h-3 rounded-full flex-shrink-0"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
