import { Plus } from 'lucide-react'

interface MobileFabProps {
  onClick: () => void
}

export function MobileFab({ onClick }: MobileFabProps) {
  return (
    <button
      onClick={onClick}
      className="fixed bottom-24 right-6 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-110 text-white"
      style={{ backgroundColor: 'var(--accent)' }}
      title="Add new event"
    >
      <Plus size={24} />
    </button>
  )
}
