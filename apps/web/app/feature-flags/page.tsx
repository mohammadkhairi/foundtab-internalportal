'use client'

import { useEffect, useState } from 'react'

type ModuleKey =
  | 'purchases' | 'rawMaterials' | 'products' | 'recipes' | 'orders' | 'productions' | 'dashboard'
  | 'fixedCosts' | 'assetPurchases' | 'staffPayroll' | 'miscExpenses'
  | 'customerDatabase' | 'wastageReport' | 'productPerformance'
  | 'humanResource' | 'menuEngineering' | 'documentation'
  | 'accounting' | 'cashFlow' | 'morningReport'

type FeatureFlags = Record<ModuleKey, boolean>

const MODULES: { key: ModuleKey; label: string }[] = [
  { key: 'dashboard',          label: 'Summary Dashboard' },
  { key: 'purchases',          label: 'Purchases' },
  { key: 'rawMaterials',       label: 'Raw Materials' },
  { key: 'products',           label: 'Products / SKU' },
  { key: 'recipes',            label: 'Recipes / Costing' },
  { key: 'orders',             label: 'Orders / Sales' },
  { key: 'productions',        label: 'Productions' },
  { key: 'fixedCosts',         label: 'Fixed Costs' },
  { key: 'assetPurchases',     label: 'Asset Purchases' },
  { key: 'staffPayroll',       label: 'Staff & Payroll' },
  { key: 'miscExpenses',       label: 'Misc Expenses' },
  { key: 'customerDatabase',   label: 'Customer Database' },
  { key: 'wastageReport',      label: 'Wastage Report' },
  { key: 'productPerformance', label: 'Product Performance' },
  { key: 'humanResource',      label: 'Human Resource' },
  { key: 'menuEngineering',    label: 'Menu Engineering' },
  { key: 'documentation',      label: 'Documentation' },
  { key: 'accounting',         label: 'Accounting' },
  { key: 'cashFlow',           label: 'Cash Flow Management' },
  { key: 'morningReport',      label: 'Morning Report' },
]

const DEFAULTS: FeatureFlags = Object.fromEntries(MODULES.map((m) => [m.key, false])) as FeatureFlags

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<FeatureFlags>(DEFAULTS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [confirmDisableAll, setConfirmDisableAll] = useState(false)

  useEffect(() => {
    fetch('/api/admin/feature-flags')
      .then((r) => r.json() as Promise<FeatureFlags>)
      .then((f) => setFlags(f))
      .catch(() => setError('Failed to load flags.'))
      .finally(() => setLoading(false))
  }, [])

  function toggle(key: ModuleKey) {
    setFlags((prev) => ({ ...prev, [key]: !prev[key] }))
    setSaved(false)
  }

  function setAll(value: boolean) {
    setFlags(Object.fromEntries(MODULES.map((m) => [m.key, value])) as FeatureFlags)
    setSaved(false)
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const res = await fetch('/api/admin/feature-flags', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(flags),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setSaved(true)
    } catch {
      setError('Save failed.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div>
          <div className="h-6 w-48 bg-gray-200 rounded-lg animate-pulse" />
          <div className="h-4 w-72 bg-gray-100 rounded mt-2 animate-pulse" />
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm h-64 animate-pulse" />
      </div>
    )
  }

  const enabledCount = MODULES.filter((m) => flags[m.key]).length

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Module Kill-Switches</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Global on/off for each module — overrides all subscription plans.
        </p>
      </div>

      {/* Warning banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-start gap-3">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="text-amber-600 shrink-0 mt-0.5">
          <path d="M8 1.5L14.5 13H1.5L8 1.5z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M8 6v3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8" cy="10.5" r="0.75" fill="currentColor" />
        </svg>
        <p className="text-xs text-amber-800">
          Disabling a module here affects <strong>all organisations</strong> regardless of their plan. Use for maintenance or staged rollouts only.
        </p>
      </div>

      {/* Flags table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Module</span>
            <span className="text-xs font-semibold text-gray-900 bg-gray-200 px-2 py-0.5 rounded-full">{enabledCount}/{MODULES.length}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setAll(true)}
              className="text-xs font-semibold text-brand-600 hover:text-brand-800 transition-colors"
            >
              Enable all
            </button>
            {confirmDisableAll ? (
              <span className="flex items-center gap-2">
                <span className="text-xs text-red-600 font-medium">Disable all?</span>
                <button
                  onClick={() => { setAll(false); setConfirmDisableAll(false) }}
                  className="text-xs font-bold text-red-600 hover:text-red-800 transition-colors"
                >Yes</button>
                <button
                  onClick={() => setConfirmDisableAll(false)}
                  className="text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors"
                >Cancel</button>
              </span>
            ) : (
              <button
                onClick={() => setConfirmDisableAll(true)}
                className="text-xs font-semibold text-red-500 hover:text-red-700 transition-colors"
              >
                Disable all
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {MODULES.map((mod) => (
            <div key={mod.key} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50/60 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-1.5 h-1.5 rounded-full ${flags[mod.key] ? 'bg-emerald-500' : 'bg-gray-300'}`} />
                <span className="text-sm font-medium text-gray-900">{mod.label}</span>
              </div>
              <button
                role="switch"
                aria-checked={flags[mod.key]}
                onClick={() => toggle(mod.key)}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-400 focus:ring-offset-1 ${
                  flags[mod.key] ? 'bg-brand-500' : 'bg-gray-200'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transform transition-transform ${
                    flags[mod.key] ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Save bar */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => void handleSave()}
          disabled={saving}
          className="bg-brand-500 text-white font-semibold px-5 py-2 rounded-lg text-sm hover:bg-brand-600 transition-colors disabled:opacity-60 shadow-sm"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {saved && (
          <span className="flex items-center gap-1.5 text-sm text-emerald-600 font-medium">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M4.5 7l2 2 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Saved
          </span>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </div>
  )
}
