export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { adminFetch } from '@/lib/adminApi'
import type { PortalUser } from '@/types'
import { InviteUserModal } from './InviteUserModal'
import { UserRowActions } from './UserRowActions'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}

function userInitials(name: string | null, email: string): string {
  if (name) {
    const words = name.trim().split(/\s+/)
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }
  const parts = email.split('@')[0].split(/[._-]/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return email.slice(0, 2).toUpperCase()
}

function avatarBg(email: string): string {
  const palette = [
    'bg-brand-100 text-brand-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-violet-100 text-violet-700',
    'bg-sky-100 text-sky-700',
    'bg-rose-100 text-rose-700',
  ]
  let hash = 0
  for (let i = 0; i < email.length; i++) hash = (hash * 31 + email.charCodeAt(i)) & 0xffff
  return palette[hash % palette.length]
}

export default async function UsersPage() {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const allUsers = await adminFetch<PortalUser[]>('/api/admin/portal-users')
  const currentUserRole = (session?.user as { role?: 'ADMIN' | 'SUPERADMIN' } | undefined)?.role ?? 'ADMIN'
  const users = currentUserRole === 'SUPERADMIN' ? allUsers : allUsers.filter(u => u.role !== 'SUPERADMIN')

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Portal Users</h1>
          <p className="text-sm text-gray-500 mt-0.5">{users.length} {users.length === 1 ? 'user' : 'users'}</p>
        </div>
        <InviteUserModal currentUserRole={currentUserRole} />
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/80">
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">User</th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Role</th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Status</th>
              <th className="px-4 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Created</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {users.map((user) => {
              const isSelf = user.email === session?.user?.email
              return (
                <tr key={user.id} className="hover:bg-gray-50/70 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${avatarBg(user.email)}`}>
                        {userInitials(user.name, user.email)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-900 truncate">{user.name || '—'}</p>
                          {isSelf && (
                            <span className="text-[10px] font-bold text-brand-600 bg-brand-50 border border-brand-200 px-1.5 py-0.5 rounded-full leading-none">you</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 truncate">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded-full ${
                      user.role === 'SUPERADMIN' ? 'bg-violet-100 text-violet-700' : 'bg-brand-100 text-brand-700'
                    }`}>
                      {user.role === 'SUPERADMIN' ? 'Superadmin' : 'Admin'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full ${
                      user.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${user.isActive ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3 text-right">
                    <UserRowActions
                      id={user.id}
                      isActive={user.isActive}
                      role={user.role}
                      isSelf={isSelf}
                      currentUserRole={currentUserRole}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {users.length === 0 && (
          <div className="py-16 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-gray-400">
                <circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="1.5" />
                <path d="M2 20c0-3.728 3.134-6.75 7-6.75s7 3.022 7 6.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M16 11c1.657 0 3 1.343 3 3M19 20c0-2.07-1.009-3.919-2.552-5.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">No portal users yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
