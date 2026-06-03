'use client'

import { useIsMobile } from '@/hooks/use-mobile'
import { Sidebar } from './sidebar'
import { MobileNav } from './mobile-nav'

export function AppShell({ children }: { children: React.ReactNode }) {
  const isMobile = useIsMobile()

  return (
    <div
      className="flex h-screen"
      style={{ backgroundColor: 'var(--background)' }}
    >
      {!isMobile && <Sidebar />}

      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-auto">{children}</main>

        {isMobile && <MobileNav />}
      </div>
    </div>
  )
}
