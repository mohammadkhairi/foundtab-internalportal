'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

type BillingCycle = {
  id: string
  planId: string
  cycle: 'MONTHLY' | 'YEARLY'
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED' | 'VOID'
  periodStart: string
  periodEnd: string
}

type BillingInfo = {
  id: string
  billingEmail: string
  billingAddress: string
  billingPhone: string | null
  taxNumber: string | null
  currency: string
  paymentTermsDays: number
  cycles: BillingCycle[]
}

type Plan = { id: string; key: string; label: string }

type Props = {
  orgId: string
  initialBilling: BillingInfo | null
  plans: Plan[]
  orgAddress: string | null
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE:    'bg-emerald-100 text-emerald-700',
  COMPLETED: 'bg-blue-100 text-blue-700',
  CANCELLED: 'bg-gray-100 text-gray-500',
  VOID:      'bg-red-100 text-red-600',
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}

const EMPTY_BILLING = {
  billingEmail: '',
  billingAddress: '',
  billingPhone: '',
  taxNumber: '',
  currency: 'MYR',
  paymentTermsDays: 14,
}

const EMPTY_CYCLE: { planId: string; cycle: 'MONTHLY' | 'YEARLY'; periodStart: string } = { planId: '', cycle: 'MONTHLY', periodStart: '' }

export default function BillingSection({ orgId, initialBilling, plans, orgAddress }: Props) {
  const router = useRouter()
  const [billing, setBilling] = useState<BillingInfo | null>(initialBilling)
  const [billingForm, setBillingForm] = useState(
    initialBilling
      ? {
          billingEmail: initialBilling.billingEmail,
          billingAddress: initialBilling.billingAddress,
          billingPhone: initialBilling.billingPhone ?? '',
          taxNumber: initialBilling.taxNumber ?? '',
          currency: initialBilling.currency,
          paymentTermsDays: initialBilling.paymentTermsDays,
        }
      : EMPTY_BILLING,
  )
  const [billingEditing, setBillingEditing] = useState(!initialBilling)
  const [billingSaving, setBillingSaving] = useState(false)
  const [billingError, setBillingError] = useState<string | null>(null)

  const [cycleForm, setCycleForm] = useState(EMPTY_CYCLE)
  const [cycleCreating, setCycleCreating] = useState(false)
  const [cycleError, setCycleError] = useState<string | null>(null)
  const [showCycleForm, setShowCycleForm] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  async function saveBilling(e: React.FormEvent) {
    e.preventDefault()
    setBillingSaving(true)
    setBillingError(null)
    try {
      const res = await fetch(`/api/admin/orgs/${orgId}/billing`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...billingForm,
          paymentTermsDays: Number(billingForm.paymentTermsDays),
        }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string }
        throw new Error(body.message ?? 'Failed to save')
      }
      const updated = (await res.json()) as BillingInfo
      setBilling({ ...updated, cycles: billing?.cycles ?? [] })
      setBillingEditing(false)
      router.refresh()
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : 'Failed')
    } finally {
      setBillingSaving(false)
    }
  }

  async function createCycle(e: React.FormEvent) {
    e.preventDefault()
    setCycleCreating(true)
    setCycleError(null)
    try {
      const res = await fetch(`/api/admin/orgs/${orgId}/billing/cycles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...cycleForm,
          periodStart: new Date(cycleForm.periodStart).toISOString(),
        }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string }
        throw new Error(body.message ?? 'Failed to create cycle')
      }
      const created = (await res.json()) as BillingCycle
      setBilling((prev) => prev ? { ...prev, cycles: [created, ...prev.cycles] } : prev)
      setCycleForm(EMPTY_CYCLE)
      setShowCycleForm(false)
      router.refresh()
    } catch (err) {
      setCycleError(err instanceof Error ? err.message : 'Failed')
    } finally {
      setCycleCreating(false)
    }
  }

  async function updateCycleStatus(cycleId: string, status: BillingCycle['status']) {
    setUpdatingId(cycleId)
    try {
      const res = await fetch(`/api/admin/orgs/${orgId}/billing/cycles/${cycleId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) throw new Error('Failed')
      const updated = (await res.json()) as BillingCycle
      setBilling((prev) =>
        prev ? { ...prev, cycles: prev.cycles.map((c) => (c.id === cycleId ? updated : c)) } : prev,
      )
    } catch {
      // silent — the row stays as-is
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Billing info */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Billing info</h2>
          {!billingEditing && (
            <button
              onClick={() => setBillingEditing(true)}
              className="text-xs font-medium text-brand-600 hover:text-brand-800 transition-colors"
            >
              Edit
            </button>
          )}
        </div>

        {billingEditing ? (
          <form onSubmit={(e) => void saveBilling(e)} className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Billing email *</label>
                <input
                  type="email"
                  required
                  value={billingForm.billingEmail}
                  onChange={(e) => setBillingForm((p) => ({ ...p, billingEmail: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
                <input
                  value={billingForm.billingPhone}
                  onChange={(e) => setBillingForm((p) => ({ ...p, billingPhone: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-gray-600">Billing address *</label>
                {orgAddress && (
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={billingForm.billingAddress === orgAddress}
                      onChange={(e) => {
                        if (e.target.checked) setBillingForm((p) => ({ ...p, billingAddress: orgAddress }))
                      }}
                      className="w-3.5 h-3.5 rounded border-gray-300 text-brand-500 focus:ring-brand-400"
                    />
                    <span className="text-[11px] text-gray-500">Same as org address</span>
                  </label>
                )}
              </div>
              <textarea
                required
                rows={2}
                value={billingForm.billingAddress}
                onChange={(e) => setBillingForm((p) => ({ ...p, billingAddress: e.target.value }))}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400 resize-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Tax number</label>
                <input
                  value={billingForm.taxNumber}
                  onChange={(e) => setBillingForm((p) => ({ ...p, taxNumber: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Currency</label>
                <input
                  value={billingForm.currency}
                  onChange={(e) => setBillingForm((p) => ({ ...p, currency: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Payment terms (days)</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={billingForm.paymentTermsDays}
                  onChange={(e) => setBillingForm((p) => ({ ...p, paymentTermsDays: Number(e.target.value) }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
            </div>
            {billingError && <p className="text-xs text-red-600">{billingError}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={billingSaving}
                className="bg-brand-500 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-brand-600 transition-colors disabled:opacity-40"
              >
                {billingSaving ? 'Saving…' : 'Save'}
              </button>
              {billing && (
                <button
                  type="button"
                  onClick={() => setBillingEditing(false)}
                  className="text-sm text-gray-500 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        ) : billing ? (
          <div className="px-5 py-1">
            {[
              { label: 'Billing email',    value: billing.billingEmail },
              { label: 'Billing address',  value: billing.billingAddress },
              { label: 'Phone',            value: billing.billingPhone },
              { label: 'Tax number',       value: billing.taxNumber },
              { label: 'Currency',         value: billing.currency },
              { label: 'Payment terms',    value: `${billing.paymentTermsDays} days` },
            ].map(({ label, value }) => (
              <div key={label} className="flex justify-between py-2.5 border-b border-gray-100 last:border-0">
                <span className="text-sm text-gray-500">{label}</span>
                <span className="text-sm font-medium text-gray-900">{value ?? '—'}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Billing cycles */}
      {billing && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">
              Billing cycles
            </h2>
            <button
              onClick={() => setShowCycleForm((v) => !v)}
              className="text-xs font-medium text-brand-600 hover:text-brand-800 transition-colors"
            >
              {showCycleForm ? 'Cancel' : '+ New cycle'}
            </button>
          </div>

          {showCycleForm && (
            <form onSubmit={(e) => void createCycle(e)} className="p-4 border-b border-gray-100 bg-gray-50 space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Plan *</label>
                  <select
                    required
                    value={cycleForm.planId}
                    onChange={(e) => setCycleForm((p) => ({ ...p, planId: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-400"
                  >
                    <option value="">— Select plan —</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Billing cycle *</label>
                  <select
                    value={cycleForm.cycle}
                    onChange={(e) => setCycleForm((p) => ({ ...p, cycle: e.target.value as 'MONTHLY' | 'YEARLY' }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-400"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="YEARLY">Yearly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Start date *</label>
                  <input
                    type="date"
                    required
                    value={cycleForm.periodStart}
                    onChange={(e) => setCycleForm((p) => ({ ...p, periodStart: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
                  />
                </div>
              </div>
              {cycleError && <p className="text-xs text-red-600">{cycleError}</p>}
              <button
                type="submit"
                disabled={cycleCreating}
                className="bg-brand-500 text-white text-sm font-semibold px-4 py-1.5 rounded-lg hover:bg-brand-600 transition-colors disabled:opacity-40"
              >
                {cycleCreating ? 'Creating…' : 'Create cycle'}
              </button>
            </form>
          )}

          {billing.cycles.length === 0 ? (
            <p className="text-sm text-gray-400 px-5 py-6 text-center">No billing cycles yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Period</th>
                  <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Cycle</th>
                  <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Status</th>
                  <th className="px-5 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {billing.cycles.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-5 py-3 text-sm text-gray-900">
                      {fmt(c.periodStart)} – {fmt(c.periodEnd)}
                    </td>
                    <td className="px-5 py-3 text-sm text-gray-600">{c.cycle === 'MONTHLY' ? 'Monthly' : 'Yearly'}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[c.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {c.status === 'ACTIVE' && (
                        <div className="flex gap-1.5">
                          <button
                            disabled={updatingId === c.id}
                            onClick={() => void updateCycleStatus(c.id, 'CANCELLED')}
                            className="text-xs font-medium text-gray-600 border border-gray-200 rounded-lg px-2 py-0.5 hover:bg-gray-50 transition-colors disabled:opacity-40"
                          >
                            Cancel
                          </button>
                          <button
                            disabled={updatingId === c.id}
                            onClick={() => void updateCycleStatus(c.id, 'VOID')}
                            className="text-xs font-medium text-red-600 border border-red-200 rounded-lg px-2 py-0.5 hover:bg-red-50 transition-colors disabled:opacity-40"
                          >
                            Void
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
