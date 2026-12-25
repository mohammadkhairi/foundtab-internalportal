import type { Metadata } from 'next'
import './globals.css'
import Providers from './providers'
import Sidebar from '../src/components/Sidebar'

export const metadata: Metadata = {
  title: 'FoundTab Portal',
  description: 'FoundTab Portal',
  icons: { icon: '/favicon.png' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-gray-50/80">
        <Providers>
          <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 min-w-0 p-7 overflow-x-hidden">
              <div className="max-w-5xl">{children}</div>
            </main>
          </div>
        </Providers>
      </body>
    </html>
  )
}
