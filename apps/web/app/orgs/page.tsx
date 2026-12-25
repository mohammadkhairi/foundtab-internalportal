export const dynamic = 'force-dynamic'

import { adminFetch } from '@/lib/adminApi'
import { PLAN_COLORS, STATUS_COLORS } from '@/config/constants'
import type { Org } from '@/types'
import Link from 'next/link'
import CreateOrgModal from './CreateOrgModal'

type ListResponse = {
  items: Org[]
  total: number
  page: number
  pageSize: number
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}

type PageProps = {
  searchParams: Promise<{ page?: string; search?: string }>
}

/** Returns 2-character uppercase initials for an org name */
function orgInitials(name: string): string {
  const words = name.trim().split(/\s+/)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

/** Deterministic background color class for an org avatar — cycles through 6 options */
function avatarBg(name: string): string {
  const palette = [
    'bg-brand-100 text-brand-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-violet-100 text-violet-700',
    'bg-sky-100 text-sky-700',
    'bg-rose-100 text-rose-700',
  ]
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) & 0xffff
  return palette[hash % palette.length]
}

export default async function OrgsPage({ searchParams }: PageProps) {
  const { page: pageParam, search: searchParam } = await searchParams
  const page = Math.max(1, Number(pageParam ?? 1))
  const search = searchParam ?? ''

  const params = new URLSearchParams({ page: String(page) })
  if (search) params.set('search', search)

  const data = await adminFetch<ListResponse>(`/api/admin/orgs?${params.toString()}`)
  const totalPages = Math.ceil(data.total / data.pageSize)
  const start = (data.page - 1) * data.pageSize + 1
  const end = Math.min(data.page * data.pageSize, data.total)

  function pageUrl(p: number) {
    const sp = new URLSearchParams({ page: String(p) })
    if (search) sp.set('search', search)
    return `/orgs?${sp.toString()}`
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Organisations</h1>
          <p className="text-sm text-gray-500 mt-0.5">{data.total} total</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <form method="GET" action="/orgs" className="flex gap-2">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" width="13" height="13" viewBox="0 0 13 13" fill="none">
                <circle cx="5.5" cy="5.5" r="4" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8.5 8.5L11 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <input
                name="search"
                defaultValue={search}
                placeholder="Search organisations…"
                className="border border-gray-200 rounded-lg pl-8 pr-3 py-1.5 text-sm w-56 bg-white focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent shadow-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-brand-500 text-white text-sm font-semibold px-3 py-1.5 rounded-lg hover:bg-brand-600 transition-colors shadow-sm"
            >
              Search
            </button>
            {search && (
              <Link href="/orgs" className="text-sm text-gray-500 px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200">
                Clear
              </Link>
            )}
          </form>
          <CreateOrgModal />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/80">
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Organisation</th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Plan</th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Status</th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Members</th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Created</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.items.map((org) => (
              <tr key={org.id} className="hover:bg-gray-50/70 transition-colors group">
                {/* Name with avatar initials */}
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${avatarBg(org.name)}`}>
                      {orgInitials(org.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 truncate">{org.name}</p>
                      {org.slug && <p className="text-xs text-gray-400 truncate">{org.slug}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${PLAN_COLORS[org.plan] ?? 'bg-gray-100 text-gray-600'}`}>
                    {org.plan}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[org.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${org.status === 'ACTIVE' ? 'bg-emerald-500' : org.status === 'TRIAL' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                    {org.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">{org.memberCount}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{formatDate(org.createdAt)}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/orgs/${org.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 px-2.5 py-1.5 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                  >
                    View
                    <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                      <path d="M2 5h6M5.5 2.5L8 5l-2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {data.items.length === 0 && (
          <div className="py-16 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-gray-400">
                <path d="M3 21V8L12 3L21 8V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 21V15H16V21" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">
              {search ? `No organisations matching "${search}"` : 'No organisations yet'}
            </p>
            {search && (
              <Link href="/orgs" className="text-xs text-brand-600 hover:text-brand-800 mt-1 inline-block">
                Clear search
              </Link>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1">
          <p className="text-xs text-gray-400">
            Showing {start}–{end} of {data.total} organisations
          </p>
          <div className="flex items-center gap-1">
            <Link
              href={pageUrl(page - 1)}
              aria-disabled={page <= 1}
              className={`w-8 h-8 flex items-center justify-center rounded-lg border text-sm font-medium transition-colors ${
                page <= 1
                  ? 'pointer-events-none opacity-40 text-gray-400 border-gray-200'
                  : 'text-gray-600 border-gray-200 hover:bg-gray-100'
              }`}
            >
              ‹
            </Link>
            <span className="text-xs text-gray-500 px-3 py-1 bg-white rounded-lg border border-gray-200 font-medium">
              {page} / {totalPages}
            </span>
            <Link
              href={pageUrl(page + 1)}
              aria-disabled={page >= totalPages}
              className={`w-8 h-8 flex items-center justify-center rounded-lg border text-sm font-medium transition-colors ${
                page >= totalPages
                  ? 'pointer-events-none opacity-40 text-gray-400 border-gray-200'
                  : 'text-gray-600 border-gray-200 hover:bg-gray-100'
              }`}
            >
              ›
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
