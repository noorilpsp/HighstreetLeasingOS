'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Zap,
  Home,
  FileText,
  Users,
  Calendar,
  CheckSquare,
  ClipboardList,
  BarChart3,
  LogOut,
} from 'lucide-react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useCurrentUser } from '@/components/auth/user-provider'
import { userInitials } from '@/lib/auth/helpers'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/opportunities', label: 'Opportunities', icon: Zap },
  { href: '/units', label: 'Units', icon: Home },
  { href: '/leases', label: 'Leases', icon: FileText },
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/tenants', label: 'Tenants', icon: Users },
  { href: '/audit', label: 'Audit Log', icon: ClipboardList },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const user = useCurrentUser()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside
      className="w-60 flex flex-col h-screen fixed left-0 top-0"
      style={{ backgroundColor: 'var(--sidebar-bg)', color: 'var(--sidebar-text)' }}
    >
      <div className="px-6 py-6" style={{ borderBottom: '1px solid #1f2937' }}>
        <h1 className="text-xl font-semibold" style={{ color: 'white' }}>
          LeasingOS
        </h1>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-6">
        <ul className="space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive =
              pathname === item.href ||
              (item.href === '/dashboard' && pathname === '/') ||
              (item.href !== '/dashboard' &&
                pathname.startsWith(`${item.href}/`))
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors"
                  style={{
                    backgroundColor: isActive
                      ? 'var(--sidebar-active-bg)'
                      : 'transparent',
                    color: isActive
                      ? 'var(--sidebar-active-text)'
                      : 'var(--sidebar-text)',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = '#1f2937'
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.backgroundColor = 'transparent'
                    }
                  }}
                >
                  <Icon className="w-5 h-5 flex-shrink-0" />
                  <span className="text-sm font-medium">{item.label}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="px-3 py-4" style={{ borderTop: '1px solid #1f2937' }}>
        <div className="flex items-center gap-3 px-3 py-2">
          <Avatar
            className="h-8 w-8 flex items-center justify-center"
            style={{ backgroundColor: 'var(--accent)', color: 'white' }}
          >
            <AvatarFallback
              className="text-xs font-semibold"
              style={{ backgroundColor: 'var(--accent)', color: 'white' }}
            >
              {user ? userInitials(user.fullName) : 'LM'}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p
              className="text-sm font-medium truncate"
              style={{ color: 'white' }}
            >
              {user?.fullName ?? 'Leasing Mgr'}
            </p>
            <p
              className="text-xs truncate"
              style={{ color: 'var(--sidebar-text)' }}
            >
              {user?.email ?? 'user@company.com'}
            </p>
          </div>
          <button
            type="button"
            className="p-1.5 rounded-lg transition-colors"
            style={{ color: 'var(--sidebar-text)' }}
            aria-label="Sign out"
            onClick={handleLogout}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#1f2937'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent'
            }}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
