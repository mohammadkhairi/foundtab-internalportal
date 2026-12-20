export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { adminFetch } from '@/lib/adminApi'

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
  amount: string
  currency: string
  dueDate: string | null
  createdAt: string
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  )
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

export default async function SettingsPage() {
  const [stats, overdue] = await Promise.all([
    adminFetch<PlatformStats>('/api/admin/stats'),
    adminFetch<OverdueInvoice[]>('/api/admin/invoices/overdue').catch(() => [] as OverdueInvoice[]),
  ])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>

      {overdue.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-red-600 text-lg">⚠️</span>
            <h2 className="text-sm font-semibold text-red-800">
              {overdue.length} overdue invoice{overdue.length > 1 ? 's' : ''} — action required
            </h2>
          </div>
          <div className="space-y-2">
            {overdue.map((inv) => {
              const days = daysOverdue(inv.dueDate)
              return (
                <div key={inv.id} className="flex items-center justify-between bg-white rounded-xl border border-red-100 px-4 py-2.5 gap-4">
                  <div className="min-w-0">
                    <Link href={`/orgs/${inv.orgId}`} className="text-sm font-semibold text-gray-900 hover:text-brand-600 truncate block">
                      {inv.orgName}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {inv.invoiceNumber} · {inv.currency} {parseFloat(inv.amount).toFixed(2)} · due {fmtDate(inv.dueDate)}
                      {days !== null && <span className="text-red-600 font-medium"> ({days}d overdue)</span>}
                    </p>
                  </div>
                  <Link
                    href={`/orgs/${inv.orgId}`}
                    className="flex-shrink-0 text-xs font-semibold text-red-600 border border-red-200 rounded-lg px-3 py-1.5 hover:bg-red-50 transition-colors"
                  >
                    View org →
                  </Link>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatCard label="Total orgs" value={stats.totalOrgs} />
        <StatCard label="Active" value={stats.activeOrgs} />
        <StatCard label="On trial" value={stats.trialOrgs} />
        <StatCard label="MRR estimate" value={`RM ${stats.mrrEstimate}`} />
      </div>

      {Object.keys(stats.byPlan).length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Plan breakdown</h2>
          <div className="space-y-2">
            {Object.entries(stats.byPlan).map(([plan, count]) => (
              <div key={plan} className="flex justify-between items-center py-1">
                <span className="text-sm text-gray-700 capitalize">{plan}</span>
                <span className="text-sm font-semibold text-gray-900">{count} {count === 1 ? 'org' : 'orgs'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Maintenance jobs</h2>
        <RunJobButton jobId="cleanup-drafts" label="Clean up abandoned drafts" description="Remove draft orders older than 24 hours." />
        <RunJobButton jobId="send-stock-alerts" label="Send stock alerts" description="Trigger stock alert check and push notifications." />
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
      className="flex items-start justify-between gap-4 py-2"
    >
      <div>
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <button
        type="submit"
        className="flex-shrink-0 text-xs font-medium bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-200 transition-colors"
      >
        Run
      </button>
    </form>
  )
}
