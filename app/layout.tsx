import type { Metadata } from 'next'
import { DM_Sans } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { ShellWrapper } from '@/components/layout/shell-wrapper'
import { UserProvider } from '@/components/auth/user-provider'
import { getUser } from '@/lib/auth/get-user'
import './globals.css'

export const dynamic = 'force-dynamic'

const dmSans = DM_Sans({ 
  subsets: ["latin"],
  variable: '--font-dm-sans',
})

export const metadata: Metadata = {
  title: 'LeasingOS',
  description: 'Modern CRM for leasing managers',
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const user = await getUser()

  return (
    <html lang="en" className={dmSans.variable}>
      <body className="font-sans antialiased" style={{ backgroundColor: 'var(--background)', color: 'var(--text-primary)' }}>
        <UserProvider user={user}>
          <ShellWrapper>{children}</ShellWrapper>
        </UserProvider>
        <Toaster position="top-right" richColors />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
