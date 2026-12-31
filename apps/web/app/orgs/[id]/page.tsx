export const dynamic = 'force-dynamic'

import { adminFetch } from '@/lib/adminApi'
import { PLAN_COLORS, STATUS_COLORS } from '@/config/constants'
import type { Org } from '@/types'
import Link from 'next/link'
import PlanControl from './PlanControl'
import StatusControl from './StatusControl'
import EditInfoSection from './EditInfoSection'
import OrgUserActions from './OrgUserActions'
import AddMemberButton from './AddMemberButton'
import InvoiceSection from './InvoiceSection'
import BillingSection from './BillingSection'


type OrgUser = {
  id: string
  orgId: string | null
  email: string
  firstName: string | null
  lastName: string | null
  role: string
  createdAt: string
}

type AuditEntry = {
  id: string
  orgId: string
  userId: string
  action: string
  entityType: string
  entityId: string | null
  before: unknown
  after: unknown
  ipAddress: string | null
  createdAt: string
}

type Invoice = {
  id: string
  invoiceNumber: string
  amount: number
  currency: string
  status: 'PENDING' | 'PAID' | 'VOID'
  description: string | null
  dueDate: string | null
  paidAt: string | null
  createdAt: string
}

type PageData = {
  org: Org
  orgUsers: OrgUser[]
  auditLog: AuditEntry[]
}

function InfoRow({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="flex justify-between py-2.5 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right max-w-[60%] truncate">{value ?? '—'}</span>
    </div>
  )
}

const ROLE_COLORS: Record<string, string> = {
  OWNER:  'bg-violet-100 text-violet-700',
  ADMIN:  'bg-brand-100 text-brand-700',
  MEMBER: 'bg-gray-100 text-gray-600',
}

function memberInitials({ firstName, lastName, email }: { firstName: string | null; lastName: string | null; email: string }): string {
  if (firstName || lastName) {
    const f = firstName?.[0] ?? ''
    const l = lastName?.[0] ?? ''
    return (f + l).toUpperCase() || email.slice(0, 2).toUpperCase()
  }
  return email.slice(0, 2).toUpperCase()
}

export default async function OrgDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [data, invoices, billing, plans] = await Promise.all([
    adminFetch<PageData>(`/api/admin/orgs/${id}`),
    adminFetch<Invoice[]>(`/api/admin/orgs/${id}/invoices`).catch(() => [] as Invoice[]),
    adminFetch<{ id: string; billingEmail: string; billingAddress: string; billingPhone: string | null; taxNumber: string | null; currency: string; paymentTermsDays: number; cycles: { id: string; planId: string; cycle: 'MONTHLY' | 'YEARLY'; status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'VOID'; periodStart: string; periodEnd: string }[] } | null>(`/api/admin/orgs/${id}/billing`).catch(() => null),
    adminFetch<{ id: string; key: string; label: string }[]>('/api/admin/plans').catch(() => []),
  ])
  const { org, orgUsers, auditLog } = data

  return (
    <div className="space-y-5">
      {/* Breadcrumb + header */}
      <div>
        <Link href="/orgs" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-800 transition-colors mb-2">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M7.5 2L3.5 6l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Organisations
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{org.name}</h1>
            <div className="flex gap-2 mt-1.5">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${PLAN_COLORS[org.plan] ?? 'bg-gray-100 text-gray-600'}`}>
                {org.plan}
              </span>
              <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[org.status] ?? 'bg-gray-100 text-gray-500'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${org.status === 'ACTIVE' ? (org.mode === 'TRIAL' ? 'bg-amber-500' : 'bg-emerald-500') : 'bg-gray-400'}`} />
                {org.status}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/orgs/${org.id}/overview`}
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <rect x="1" y="1" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.25" />
                <rect x="7" y="1" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.25" />
                <rect x="1" y="7" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.25" />
                <rect x="7" y="7" width="4" height="4" rx="1" stroke="currentColor" strokeWidth="1.25" />
              </svg>
              Overview
            </Link>
            <Link
              href={`/orgs/${org.id}/orders`}
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Orders
            </Link>
            <Link
              href={`/orgs/${org.id}/purchases`}
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Purchases
            </Link>
            <Link
              href={`/orgs/${org.id}/sales`}
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Sales
            </Link>
            <Link
              href={`/orgs/${org.id}/customer`}
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              Customer profile
            </Link>
            <Link
              href={`/orgs/${org.id}/feature-overrides`}
              className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 border border-brand-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <circle cx="6" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.25" />
                <path d="M6 1v1.5M6 9.5V11M1 6h1.5M9.5 6H11M2.5 2.5l1 1M8.5 8.5l1 1M9.5 2.5l-1 1M3.5 8.5l-1 1" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
              </svg>
              Feature overrides
            </Link>
          </div>
        </div>
      </div>

      {/* Plan & Status controls */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <PlanControl orgId={org.id} currentPlan={org.plan} currentMode={org.mode} currentTrialEndsAt={org.trialEndsAt} />
        <StatusControl orgId={org.id} currentStatus={org.status} />
      </div>

      {/* Org info */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Organisation info</h2>
        </div>
        <div className="px-5 py-1">
          <InfoRow label="ID" value={org.id} />
          <InfoRow label="Slug" value={org.slug} />
          <InfoRow label="Billing cycle" value={org.billingCycle} />
          <InfoRow label="Industry" value={org.industry} />
          <InfoRow label="Sub-industry" value={org.subIndustry} />
          <InfoRow label="Reg. number" value={org.registrationNumber} />
          <InfoRow label="Address" value={org.address} />
          <InfoRow label="Contact number" value={org.contactNumber} />
          <InfoRow label="Contact email" value={org.contactEmail} />
          <InfoRow label="Website" value={org.website} />
          <InfoRow label="Created" value={new Date(org.createdAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })} />
          {org.trialEndsAt && (
            <InfoRow label="Trial ends" value={new Date(org.trialEndsAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })} />
          )}
          {org.deletedAt && (
            <InfoRow label="Deleted at" value={new Date(org.deletedAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' })} />
          )}
        </div>
      </div>

      {/* Edit contact info */}
      <EditInfoSection
        orgId={org.id}
        org={{
          name: org.name,
          billingCycle: org.billingCycle,
          address: org.address,
          contactNumber: org.contactNumber,
          contactEmail: org.contactEmail,
          website: org.website,
          registrationNumber: org.registrationNumber,
          industry: org.industry,
        }}
      />

      {/* Members */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Members</h2>
            <p className="text-xs text-gray-400 mt-0.5">{orgUsers.length} {orgUsers.length === 1 ? 'member' : 'members'}</p>
          </div>
          <AddMemberButton orgId={org.id} />
        </div>
        {orgUsers.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-gray-400">No members yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Member</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Role</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Joined</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orgUsers.map((u) => {
                const name = u.firstName || u.lastName ? `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() : null
                return (
                  <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-600 shrink-0">
                          {memberInitials({ firstName: u.firstName, lastName: u.lastName, email: u.email })}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{name ?? '—'}</p>
                          <p className="text-xs text-gray-400 truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-500">
                      {new Date(u.createdAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-5 py-3">
                      <OrgUserActions orgId={org.id} userId={u.id} currentRole={u.role} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Billing info & cycles */}
      <BillingSection orgId={org.id} initialBilling={billing} plans={plans} orgAddress={org.address} />

      {/* Invoices */}
      <InvoiceSection orgId={org.id} initialInvoices={invoices} />

      {/* Audit log */}
      {auditLog.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Recent activity</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {auditLog.map((entry) => (
              <div key={entry.id} className="px-5 py-3 flex items-start justify-between gap-4 hover:bg-gray-50/60 transition-colors">
                <div>
                  <p className="text-sm font-medium text-gray-900">{entry.action}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {entry.entityType}{entry.entityId ? ` · ${entry.entityId}` : ''}
                    {entry.userId ? ` · by ${entry.userId}` : ''}
                  </p>
                </div>
                <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                  {new Date(entry.createdAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
