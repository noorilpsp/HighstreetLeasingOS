import { cn } from '@/lib/utils'

export type StatusVariant =
  | 'vacant'
  | 'occupied'
  | 'under-negotiation'
  | 'under-fitout'
  | 'active'
  | 'expired'
  | 'lost'
  | 'signed'
  | 'reserved'
  | 'superseded'
  | 'negotiation'
  | 'pending-approval'

interface StatusBadgeProps {
  variant: StatusVariant
  label?: string
  className?: string
}

const statusConfig: Record<
  StatusVariant,
  { bgColor: string; textColor: string; label: string }
> = {
  vacant: {
    bgColor: '#fef3c7',
    textColor: '#b45309',
    label: 'Vacant',
  },
  occupied: {
    bgColor: '#dcfce7',
    textColor: '#15803d',
    label: 'Occupied',
  },
  'under-negotiation': {
    bgColor: '#dbeafe',
    textColor: '#1e40af',
    label: 'Under Negotiation',
  },
  'under-fitout': {
    bgColor: '#e9d5ff',
    textColor: '#6b21a8',
    label: 'Under Fitout',
  },
  active: {
    bgColor: '#f0fdf4',
    textColor: '#16a34a',
    label: 'Active',
  },
  expired: {
    bgColor: '#fee2e2',
    textColor: '#dc2626',
    label: 'Expired',
  },
  lost: {
    bgColor: '#f3f4f6',
    textColor: '#374151',
    label: 'Lost',
  },
  signed: {
    bgColor: '#dcfce7',
    textColor: '#15803d',
    label: 'Signed',
  },
  reserved: {
    bgColor: '#dbeafe',
    textColor: '#1e40af',
    label: 'Reserved',
  },
  superseded: {
    bgColor: '#f3f4f6',
    textColor: '#6b7280',
    label: 'Superseded',
  },
  negotiation: {
    bgColor: '#ffedd5',
    textColor: '#c2410c',
    label: 'Negotiation',
  },
  'pending-approval': {
    bgColor: '#fef3c7',
    textColor: '#b45309',
    label: 'Pending Approval',
  },
}

export function StatusBadge({
  variant,
  label,
  className,
}: StatusBadgeProps) {
  const config = statusConfig[variant]

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium',
        className
      )}
      style={{
        backgroundColor: config.bgColor,
        color: config.textColor,
      }}
    >
      {label || config.label}
    </span>
  )
}
