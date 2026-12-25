'use client'

import { useState } from 'react'

export default function SettingsPage() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (form.newPassword !== form.confirmPassword) {
      setErrorMsg('New passwords do not match')
      setStatus('error')
      return
    }
    if (form.newPassword.length < 8) {
      setErrorMsg('New password must be at least 8 characters')
      setStatus('error')
      return
    }
    setStatus('saving')
    setErrorMsg('')
    try {
      const res = await fetch('/api/settings/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: form.currentPassword, newPassword: form.newPassword }),
      })
      if (!res.ok) {
        const body = await res.json() as { message?: string }
        setErrorMsg(body.message ?? 'Failed to change password')
        setStatus('error')
        return
      }
      setStatus('done')
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch {
      setErrorMsg('Something went wrong. Please try again.')
      setStatus('error')
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage your portal account preferences</p>
      </div>

      {/* Security section */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Security</h2>
          <p className="text-xs text-gray-400 mt-0.5">Update your login credentials</p>
        </div>

        <div className="p-5">
          <div className="max-w-sm">
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Current password</label>
                <input
                  type="password"
                  required
                  value={form.currentPassword}
                  onChange={(e) => setForm((f) => ({ ...f, currentPassword: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent shadow-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">New password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.newPassword}
                  onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent shadow-sm"
                />
                <p className="text-xs text-gray-400 mt-1.5">At least 8 characters</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm new password</label>
                <input
                  type="password"
                  required
                  value={form.confirmPassword}
                  onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent shadow-sm"
                />
              </div>

              {status === 'error' && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                  <p className="text-sm text-red-700">{errorMsg}</p>
                </div>
              )}
              {status === 'done' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5">
                  <p className="text-sm text-emerald-700 font-medium">Password changed successfully.</p>
                </div>
              )}

              <button
                type="submit"
                disabled={status === 'saving'}
                className="bg-brand-500 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-brand-600 disabled:opacity-40 transition-colors shadow-sm"
              >
                {status === 'saving' ? 'Saving…' : 'Change password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
