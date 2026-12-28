'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { PLANS, PLAN_LABELS, PLAN_COLORS, type Plan } from '@/config/constants'

type PlanMeta = { key: string; dataMode: 'NAME_ONLY' | 'PRODUCT_RECORDS' | null }

export default function PlanControl({
  orgId,
  currentPlan,
  currentMode,
  currentTrialEndsAt,
}: {
  orgId: string
  currentPlan: string
  currentMode: string
  currentTrialEndsAt?: string | null
}) {
  const router = useRouter()
  const [selected, setSelected] = useState<Plan>(currentPlan as Plan)
  const [mode, setMode] = useState<'TRIAL' | 'PAID'>(currentMode === 'TRIAL' ? 'TRIAL' : 'PAID')
  const [trialDays, setTrialDays] = useState(14)

  // Sync local state when server refreshes the page with updated values
  useEffect(() => {
    setSelected(currentPlan as Plan)
  }, [currentPlan])

  useEffect(() => {
    setMode(currentMode === 'TRIAL' ? 'TRIAL' : 'PAID')
  }, [currentMode])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [planMetas, setPlanMetas] = useState<PlanMeta[]>([])

  useEffect(() => {
    void fetch('/api/admin/plans')
      .then((r) => r.json())
      .then((data: unknown) => {
        if (!Array.isArray(data)) return
        setPlanMetas((data as PlanMeta[]).map((p) => ({ key: p.key, dataMode: p.dataMode ?? 'NAME_ONLY' })))
      })
      .catch(() => {})
  }, [])

  const selectedMethodology = planMetas.find((p) => p.key === selected)?.dataMode ?? null
  const currentMethodology = planMetas.find((p) => p.key === currentPlan)?.dataMode ?? null
  const upgradingToProductRecords = selectedMethodology === 'PRODUCT_RECORDS' && currentMethodology !== 'PRODUCT_RECORDS'

  const hasChanged =
    selected !== currentPlan ||
    mode !== (currentMode === 'TRIAL' ? 'TRIAL' : 'PAID') ||
    mode === 'TRIAL'

  const trialExpiryPreview = mode === 'TRIAL'
    ? new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
    : null

  async function handleSave() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const body: Record<string, unknown> = { plan: selected, mode }
      if (mode === 'TRIAL') body.trialDays = trialDays
      const res = await fetch(`/api/admin/orgs/${orgId}/plan`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setSaved(true)
      router.refresh()
    } catch {
      setError('Failed to update plan.')
    } finally {
      setSaving(false)
    }
  }

  // Plan buttons: show all from API (includes legacy TRIAL for existing orgs), exclude TRIAL for new selections
  const planKeys = planMetas.length > 0
    ? planMetas.map((p) => p.key).filter((k) => k !== 'TRIAL' || currentPlan === 'TRIAL')
    : [...PLANS].filter((k) => k !== 'TRIAL' || currentPlan === 'TRIAL')

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4">
      <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Subscription plan</h2>
      <div className="flex flex-wrap gap-2 mb-4">
        {planKeys.map((plan) => (
          <button
            key={plan}
            onClick={() => { setSelected(plan as Plan); setSaved(false) }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
              selected === plan
                ? `${PLAN_COLORS[plan] ?? 'bg-gray-100 text-gray-700'} border-transparent ring-2 ring-offset-1 ring-current`
                : 'bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100'
            }`}
          >
            {PLAN_LABELS[plan as Plan] ?? plan}
          </button>
        ))}
      </div>

      {/* Mode toggle */}
      <div className="flex items-center gap-3 mb-4">
        <input
          id={`mode-${orgId}`}
          type="checkbox"
          checked={mode === 'TRIAL'}
          onChange={(e) => { setMode(e.target.checked ? 'TRIAL' : 'PAID'); setSaved(false) }}
          className="w-4 h-4 rounded border-gray-300 text-brand-500 focus:ring-brand-400"
        />
        <label htmlFor={`mode-${orgId}`} className="text-sm text-gray-700 cursor-pointer select-none">
          Trial access
        </label>
        {mode === 'TRIAL' && (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={365}
              value={trialDays}
              onChange={(e) => setTrialDays(Math.max(1, Math.min(365, Number(e.target.value))))}
              className="w-16 border border-gray-300 rounded-lg px-2 py-1 text-sm text-center focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-500">days</span>
            {trialExpiryPreview && (
              <span className="text-xs text-gray-400">expires {trialExpiryPreview}</span>
            )}
          </div>
        )}
      </div>

      {currentMode === 'TRIAL' && currentTrialEndsAt && mode === 'PAID' && (
        <p className="text-xs text-gray-400 mb-3">
          Current trial expires {new Date(currentTrialEndsAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}
        </p>
      )}

      {upgradingToProductRecords && (
        <div className="mb-4 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 text-xs text-amber-800 space-y-1">
          <p className="font-semibold">This plan uses Product Records mode.</p>
          <p>Once saved, the org will see a setup checklist in the app:</p>
          <ol className="list-decimal list-inside space-y-0.5 text-amber-700">
            <li>Create products (SKUs)</li>
            <li>Add recipes to products</li>
            <li>Set up catalogue items</li>
          </ol>
          <p className="text-amber-600">The org can continue using Name Only mode until they complete setup.</p>
        </div>
      )}

      {selectedMethodology && (
        <p className="text-xs text-gray-400 mb-3">
          Mode: <span className="font-medium">{selectedMethodology === 'PRODUCT_RECORDS' ? 'Product Records' : 'Name Only'}</span>
        </p>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={() => void handleSave()}
          disabled={saving || !hasChanged}
          className="bg-brand-500 text-white font-semibold px-4 py-2 rounded-lg text-sm hover:bg-brand-600 transition-colors disabled:opacity-40"
        >
          {saving ? 'Saving...' : 'Save plan'}
        </button>
        {saved && <p className="text-sm text-emerald-600 font-medium">Plan updated.</p>}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  )
}
