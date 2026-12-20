'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const ROLES = ['OWNER', 'ADMIN', 'MEMBER'] as const
type Role = typeof ROLES[number]

type Props = {
  orgId: string
  userId: string
  currentRole: string
}

export default function OrgUserActions({ orgId, userId, currentRole }: Props) {
  const router = useRouter()
  const [role, setRole] = useState<Role>(currentRole as Role)
  const [saving, setSaving] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPwModal, setShowPwModal] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwSuccess, setPwSuccess] = useState(false)

  async function handleRoleChange(newRole: Role) {
    if (newRole === role) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/orgs/${orgId}/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      })
      if (!res.ok) throw new Error('Failed')
      setRole(newRole)
      router.refresh()
    } catch {
      setError('Failed to update role')
    } finally {
      setSaving(false)
    }
  }

  async function handleChangePassword() {
    if (newPassword.length < 8) { setPwError('Minimum 8 characters'); return }
    setPwSaving(true)
    setPwError(null)
    setPwSuccess(false)
    try {
      const res = await fetch(`/api/admin/orgs/${orgId}/users/${userId}/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      })
      if (!res.ok) throw new Error('Failed')
      setPwSuccess(true)
      setNewPassword('')
      setTimeout(() => { setShowPwModal(false); setPwSuccess(false) }, 1500)
    } catch {
      setPwError('Failed to change password')
    } finally {
      setPwSaving(false)
    }
  }

  async function handleRemove() {

    setRemoving(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/orgs/${orgId}/users/${userId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed')
      router.refresh()
    } catch {
      setError('Failed to remove user')
      setRemoving(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      {error && <span className="text-xs text-red-600">{error}</span>}
      <select
        value={role}
        disabled={saving}
        onChange={(e) => void handleRoleChange(e.target.value as Role)}
        className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white focus:outline-none focus:ring-2 focus:ring-brand-400 disabled:opacity-40"
      >
        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <button
        onClick={() => { setShowPwModal(true); setPwError(null); setPwSuccess(false); setNewPassword('') }}
        className="text-xs font-medium text-blue-600 border border-blue-200 rounded-lg px-2 py-1 hover:bg-blue-50 transition-colors"
      >
        Password
      </button>
      <button
        onClick={() => void handleRemove()}
        disabled={removing}
        className="text-xs font-medium text-red-600 border border-red-200 rounded-lg px-2 py-1 hover:bg-red-50 transition-colors disabled:opacity-40"
      >
        {removing ? '...' : 'Remove'}
      </button>

      {showPwModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={() => setShowPwModal(false)}>
          <div className="bg-white rounded-xl shadow-xl p-6 w-80" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Change Password</h3>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            {pwError && <p className="text-xs text-red-600 mb-2">{pwError}</p>}
            {pwSuccess && <p className="text-xs text-green-600 mb-2">Password changed!</p>}
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowPwModal(false)} className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={() => void handleChangePassword()} disabled={pwSaving} className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40">
                {pwSaving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
