export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { adminFetch } from '@/lib/adminApi'
import { centsToRm } from '@/lib/money'

type PlatformStats = {
  totalOrgs: number
  activeOrgs: number
  trialOrgs: number
  byPlan: Record<string, number>
  mrrEstimate: number
}

type OverdueInvoice = {
  id: string
  orgId: string
  orgName: string
  invoiceNumber: string
  amount: number
  currency: string
  dueDate: string | null
  createdAt: string
}

type PendingSuspensionOrg = {
  orgId: string
  orgName: string
  invoiceNumber: string
  amount: number
  currency: string
  createdAt: string
}

function fmtDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}

function daysOverdue(dueDate: string | null) {
  if (!dueDate) return null
  const days = Math.floor((Date.now() - new Date(dueDate).getTime()) / (1000 * 60 * 60 * 24))
  return days > 0 ? days : null
}

function StatCard({
  label,
  value,
  icon,
  accent,
  sub,
}: {
  label: string
  value: string | number
  icon: React.ReactNode
  accent: string
  sub?: string
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent}`}>
          {icon}
        </div>
      </div>
      <div>
        <p className="text-3xl font-bold text-gray-900 leading-none">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-1.5">{sub}</p>}
      </div>
    </div>
  )
}

function IconBuilding() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-brand-600">
      <path d="M2 14V5.5L8 2.5L14 5.5V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5.5 14V10H10.5V14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconCheck() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-emerald-600">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 8l2 2 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconClock() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-amber-600">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 5v3.5l2 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconCurrency() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-violet-600">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 5v1M8 10v1M6 7.5c0-.83.9-1.5 2-1.5s2 .67 2 1.5S9.1 9 8 9s-2 .67-2 1.5S6.9 12 8 12s2-.67 2-1.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  )
}

export default async function DashboardPage() {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const [stats, overdue, pendingSuspension] = await Promise.all([
    adminFetch<PlatformStats>('/api/admin/stats'),
    adminFetch<OverdueInvoice[]>('/api/admin/invoices/overdue').catch(() => [] as OverdueInvoice[]),
    adminFetch<PendingSuspensionOrg[]>('/api/admin/orgs/pending-suspension').catch(() => [] as PendingSuspensionOrg[]),
  ])

  return (
    <div className="space-y-7">
      {/* Page header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Platform health at a glance</p>
      </div>

      {/* Overdue invoices alert */}
      {overdue.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center shrink-0">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-red-600">
                <path d="M6 1L11 10H1L6 1z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M6 5v2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="6" cy="8.5" r="0.5" fill="currentColor" />
              </svg>
            </div>
            <h2 className="text-sm font-semibold text-red-800">
              {overdue.length} overdue invoice{overdue.length > 1 ? 's' : ''} — action required
            </h2>
          </div>
          <div className="space-y-2">
            {overdue.map((inv) => {
              const days = daysOverdue(inv.dueDate)
              return (
                <div key={inv.id} className="flex items-center justify-between bg-white rounded-lg border border-red-100 px-4 py-2.5 gap-4">
                  <div className="min-w-0">
                    <Link href={`/orgs/${inv.orgId}`} className="text-sm font-semibold text-gray-900 hover:text-brand-600 truncate block">
                      {inv.orgName}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {inv.invoiceNumber} · {inv.currency} {centsToRm(inv.amount)} · due {fmtDate(inv.dueDate)}
                      {days !== null && <span className="text-red-600 font-medium"> ({days}d overdue)</span>}
                    </p>
                  </div>
                  <Link
                    href={`/orgs/${inv.orgId}`}
                    className="shrink-0 text-xs font-semibold text-red-600 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors"
                  >
                    View org →
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div>
        <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">Overview</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            label="Total orgs"
            value={stats.totalOrgs}
            icon={<IconBuilding />}
            accent="bg-brand-50"
          />
          <StatCard
            label="Active"
            value={stats.activeOrgs}
            icon={<IconCheck />}
            accent="bg-emerald-50"
            sub={stats.totalOrgs > 0 ? `${Math.round((stats.activeOrgs / stats.totalOrgs) * 100)}% of total` : undefined}
          />
          <StatCard
            label="On trial"
            value={stats.trialOrgs}
            icon={<IconClock />}
            accent="bg-amber-50"
          />
          <StatCard
            label="MRR estimate"
            value={`RM ${centsToRm(stats.mrrEstimate)}`}
            icon={<IconCurrency />}
            accent="bg-violet-50"
            sub="Monthly recurring"
          />
        </div>
      </div>

      {/* Plan breakdown */}
      {Object.keys(stats.byPlan).length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Plan breakdown</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {Object.entries(stats.byPlan).map(([plan, count]) => {
              const pct = stats.totalOrgs > 0 ? Math.round((count / stats.totalOrgs) * 100) : 0
              return (
                <div key={plan} className="flex items-center gap-4 px-5 py-3">
                  <span className="text-sm text-gray-700 capitalize w-24">{plan.toLowerCase()}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="h-full bg-brand-400 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-gray-900 w-16 text-right">
                    {count} <span className="font-normal text-gray-400 text-xs">{count === 1 ? 'org' : 'orgs'}</span>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Needs suspension */}
      {pendingSuspension.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-6 h-6 bg-orange-100 rounded-full flex items-center justify-center shrink-0">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-orange-600">
                <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.5" />
                <path d="M6 4v2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <circle cx="6" cy="8" r="0.5" fill="currentColor" />
              </svg>
            </div>
            <h2 className="text-sm font-semibold text-orange-800">
              {pendingSuspension.length} org{pendingSuspension.length > 1 ? 's' : ''} pending suspension — invoice unpaid 31+ days
            </h2>
          </div>
          <div className="space-y-2">
            {pendingSuspension.map((org) => {
              const daysOld = Math.floor((Date.now() - new Date(org.createdAt).getTime()) / (1000 * 60 * 60 * 24))
              return (
                <div key={`${org.orgId}-${org.invoiceNumber}`} className="flex items-center justify-between bg-white rounded-lg border border-orange-100 px-4 py-2.5 gap-4">
                  <div className="min-w-0">
                    <Link href={`/orgs/${org.orgId}`} className="text-sm font-semibold text-gray-900 hover:text-brand-600 truncate block">
                      {org.orgName}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {org.invoiceNumber} · {org.currency} {centsToRm(org.amount)} · <span className="text-orange-600 font-medium">{daysOld}d unpaid</span>
                    </p>
                  </div>
                  <Link
                    href={`/orgs/${org.orgId}`}
                    className="shrink-0 text-xs font-semibold text-orange-600 border border-orange-200 rounded-lg px-3 py-1.5 hover:bg-orange-50 transition-colors"
                  >
                    Suspend →
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Maintenance jobs */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Maintenance jobs</h2>
          <p className="text-xs text-gray-400 mt-0.5">Run these manually when needed</p>
        </div>
        <div className="divide-y divide-gray-100">
          <RunJobButton jobId="cleanup-drafts" label="Clean up abandoned drafts" description="Remove draft orders older than 24 hours." />
          <RunJobButton jobId="send-stock-alerts" label="Send stock alerts" description="Trigger stock alert check and push notifications." />
          <RunJobButton jobId="payment-reminders" label="Send payment reminders" description="Send day-7 and day-14 reminder emails for unpaid invoices." />
        </div>
      </div>
    </div>
  )
}

function RunJobButton({ jobId, label, description }: { jobId: string; label: string; description: string }) {
  return (
    <form
      action={async () => {
        'use server'
        await adminFetch(`/api/admin/jobs/${jobId}`, { method: 'POST' })
      }}
      className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-gray-50 transition-colors"
    >
      <div>
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      <button
        type="submit"
        className="shrink-0 text-xs font-semibold bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors border border-gray-200"
      >
        Run
      </button>
    </form>
  )
}
