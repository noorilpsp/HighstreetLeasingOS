'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Zap,
  Home,
  FileText,
  Users,
  MoreHorizontal,
} from 'lucide-react'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

const mainTabs = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/opportunities', label: 'Opportunities', icon: Zap },
  { href: '/units', label: 'Units', icon: Home },
  { href: '/tenants', label: 'Tenants', icon: Users },
]

const moreItems = [
  { href: '/leases', label: 'Leases', icon: FileText },
  { href: '/calendar', label: 'Calendar', icon: 'calendar' },
  { href: '/tasks', label: 'Tasks', icon: 'tasks' },
  { href: '/audit', label: 'Audit Log', icon: 'audit' },
  { href: '/reports', label: 'Reports', icon: 'reports' },
]

export function MobileNav() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  return (
    <>
      <nav
        className="h-16 flex items-center justify-between px-2"
        style={{
          backgroundColor: 'var(--background)',
          borderTop: '1px solid var(--border)',
        }}
      >
        {mainTabs.map((tab) => {
          const Icon = tab.icon
          const isActive =
            pathname === tab.href ||
            (tab.href === '/dashboard' && pathname === '/')
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className="flex flex-col items-center justify-center gap-0.5 px-3 py-2 text-xs font-medium transition-colors flex-1"
              style={{
                color: isActive ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px]">{tab.label}</span>
            </Link>
          )
        })}

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 px-3 py-2 text-xs font-medium transition-colors flex-1"
          style={{ color: 'var(--text-secondary)' }}
        >
          <MoreHorizontal className="w-5 h-5" />
          <span className="text-[10px]">More</span>
        </button>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[60vh]">
          <SheetHeader>
            <SheetTitle style={{ color: 'var(--text-primary)' }}>
              More Options
            </SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-1 gap-2 mt-6">
            {moreItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg transition-colors"
                style={{
                  borderWidth: '1px',
                  borderColor:
                    pathname === item.href ? 'var(--accent)' : 'var(--border)',
                  backgroundColor:
                    pathname === item.href
                      ? 'rgba(59, 110, 240, 0.1)'
                      : 'transparent',
                  color:
                    pathname === item.href
                      ? 'var(--accent)'
                      : 'var(--text-primary)',
                }}
              >
                <span className="font-medium">{item.label}</span>
              </Link>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
