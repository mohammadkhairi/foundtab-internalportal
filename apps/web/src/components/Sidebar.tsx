'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import { useState, useEffect } from 'react'

type NavItem = {
  href: string
  label: string
  icon: React.ReactNode
}

function IconDashboard() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="9" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="1" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="9" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function IconOrgs() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M2 13V5.5L8 2.5L14 5.5V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 13V9.5H10.5V13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconPlans() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="1.5" y="1.5" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 8h6M5 5.5h6M5 10.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function IconFlags() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3 2v12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M3 2.5h8.5l-2 3.5 2 3.5H3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconUsers() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="6" cy="5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M1 13.5c0-2.485 2.239-4.5 5-4.5s5 2.015 5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M11 7c1.105 0 2 .895 2 2M13 13.5c0-1.38-.672-2.613-1.7-3.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function IconSettings() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 1.5v1M8 13.5v1M1.5 8h1M13.5 8h1M3.4 3.4l.7.7M11.9 11.9l.7.7M11.9 3.4l-.7.7M4.1 11.9l-.7.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

const NAV: NavItem[] = [
  { href: '/dashboard',     label: 'Dashboard',     icon: <IconDashboard /> },
  { href: '/orgs',          label: 'Organisations', icon: <IconOrgs /> },
  { href: '/plans',         label: 'Plans',         icon: <IconPlans /> },
  { href: '/feature-flags', label: 'Module Flags',  icon: <IconFlags /> },
  { href: '/users',         label: 'Users',         icon: <IconUsers /> },
  { href: '/settings',      label: 'Settings',      icon: <IconSettings /> },
]

function userInitials(email: string | null | undefined): string {
  if (!email) return '?'
  const parts = email.split('@')[0].split(/[._-]/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return email.slice(0, 2).toUpperCase()
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <nav className="flex-1 p-3 space-y-0.5 mt-1">
      <p className="text-[9px] font-bold text-brand-600 uppercase tracking-[0.12em] px-3 py-1 mb-1">Navigation</p>
      {NAV.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + '/')
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
              active
                ? 'bg-brand-500/20 text-white border border-brand-500/30 shadow-sm'
                : 'text-brand-400 hover:bg-white/5 hover:text-brand-200 border border-transparent'
            }`}
          >
            <span className={`shrink-0 transition-colors ${active ? 'text-brand-300' : 'text-brand-500'}`}>
              {item.icon}
            </span>
            <span>{item.label}</span>
            {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-brand-400 shrink-0" />}
          </Link>
        )
      })}
    </nav>
  )
}

function UserFooter() {
  const { data: session } = useSession()
  const email = session?.user?.email ?? null
  const initials = userInitials(email)
  return (
    <div className="p-3 border-t border-white/5">
      <div className="flex items-center gap-2.5 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors group">
        <div className="w-7 h-7 rounded-full bg-brand-600/50 border border-brand-500/40 flex items-center justify-center shrink-0">
          <span className="text-[10px] font-bold text-brand-200">{initials}</span>
        </div>
        <div className="flex-1 min-w-0">
          {email && <p className="text-xs text-brand-400 truncate leading-tight">{email}</p>}
        </div>
        <button
          onClick={() => void signOut({ callbackUrl: `${window.location.origin}/login` })}
          title="Sign out"
          className="shrink-0 text-brand-600 hover:text-brand-300 transition-colors opacity-0 group-hover:opacity-100"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M5 2H3a1 1 0 00-1 1v8a1 1 0 001 1h2M9.5 9.5L12 7l-2.5-2.5M5 7h7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <button
        onClick={() => void signOut({ callbackUrl: `${window.location.origin}/login` })}
        className="w-full text-left text-[11px] text-brand-600 hover:text-brand-400 font-medium transition-colors px-2 mt-1"
      >
        Sign out
      </button>
    </div>
  )
}

function Logo() {
  return (
    <div className="px-5 py-5 border-b border-white/5">
      <div className="flex items-center gap-2.5">
        <Image
          src="/logo.png"
          alt="FoundTab"
          width={96}
          height={28}
          style={{ height: '1.75rem', width: 'auto' }}
          className="object-contain brightness-200"
          priority
        />
        <span className="text-[9px] font-bold text-brand-400 uppercase tracking-[0.15em] mt-0.5 bg-brand-900/60 px-1.5 py-0.5 rounded">
          Portal
        </span>
      </div>
    </div>
  )
}

export default function Sidebar() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  if (pathname === '/login') return null

  return (
    <>
      {/* Mobile top bar */}
      <div className="fixed top-0 left-0 right-0 h-14 bg-brand-950 border-b border-white/5 flex items-center px-4 md:hidden z-30">
        <button
          onClick={() => setMobileOpen(true)}
          className="text-brand-400 hover:text-white transition-colors p-1 -ml-1"
          aria-label="Open menu"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <div className="ml-3 flex items-center gap-2">
          <Image src="/logo.png" alt="FoundTab" width={72} height={20} style={{ height: '1.25rem', width: 'auto' }} className="object-contain brightness-200" />
          <span className="text-[9px] font-bold text-brand-400 uppercase tracking-[0.15em] bg-brand-900/60 px-1.5 py-0.5 rounded">Portal</span>
        </div>
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile drawer */}
      {mobileOpen && (
        <aside className="fixed inset-y-0 left-0 w-64 bg-brand-950 flex flex-col z-50 md:hidden shadow-xl">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/5">
            <div className="flex items-center gap-2">
              <Image src="/logo.png" alt="FoundTab" width={72} height={20} style={{ height: '1.25rem', width: 'auto' }} className="object-contain brightness-200" />
              <span className="text-[9px] font-bold text-brand-400 uppercase tracking-[0.15em] bg-brand-900/60 px-1.5 py-0.5 rounded">Portal</span>
            </div>
            <button onClick={() => setMobileOpen(false)} className="text-brand-400 hover:text-white transition-colors p-1">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          <NavLinks onNavigate={() => setMobileOpen(false)} />
          <UserFooter />
        </aside>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:flex-col w-60 bg-brand-950 border-r border-white/5 min-h-screen shrink-0">
        <Logo />
        <NavLinks />
        <UserFooter />
      </aside>
    </>
  )
}
