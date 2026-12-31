import type { Metadata, Viewport } from 'next'
import './globals.css'
import Providers from './providers'
import Sidebar from '../src/components/Sidebar'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#0f1729',
}

export const metadata: Metadata = {
  title: 'FoundTab Portal',
  description: 'FoundTab internal portal for managing organisations',
  manifest: '/manifest.json',
  icons: { icon: '/favicon.png', apple: '/favicon.png' },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'FT Portal',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-gray-50/80">
        <Providers>
          <div className="flex min-h-screen">
            <Sidebar />
            {/* pt-16 clears the fixed mobile top bar; md:p-7 restores desktop padding */}
            <main className="flex-1 min-w-0 px-4 py-4 pt-16 md:p-7 overflow-x-hidden">
              <div className="max-w-5xl">{children}</div>
            </main>
          </div>
        </Providers>
      </body>
    </html>
  )
}
