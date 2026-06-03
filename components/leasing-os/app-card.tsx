import { cn } from '@/lib/utils'

interface AppCardProps {
  children: React.ReactNode
  header?: {
    title: string
    action?: React.ReactNode
  }
  className?: string
}

export function AppCard({
  children,
  header,
  className,
}: AppCardProps) {
  return (
    <div
      className={cn(
        'bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow',
        className
      )}
      style={{ border: '1px solid var(--border)' }}
    >
      {header && (
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <h3
            className="text-sm font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            {header.title}
          </h3>
          {header.action && <div>{header.action}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  )
}
