export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { adminFetch } from '@/lib/adminApi'
import { PLAN_COLORS } from '@/config/constants'
import type { Plan } from '@/types'
import Link from 'next/link'
import PlanEditor from './PlanEditor'

export default async function PlanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const { id } = await params
  const plan = await adminFetch<Plan>(`/api/admin/plans/${id}`)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <Link href="/plans" className="text-sm text-brand-600 hover:text-brand-800">&larr; Plans</Link>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{plan.label}</h1>
          <div className="flex items-center gap-2 mt-1">
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${PLAN_COLORS[plan.key] ?? 'bg-gray-100 text-gray-600'}`}>
              {plan.key}
            </span>
            <span className="text-xs text-gray-400">Tier {plan.tierOrder}</span>
            {plan.isActive ? (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-green-100 text-green-700">Active</span>
            ) : (
              <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-600">Inactive</span>
            )}
          </div>
        </div>
      </div>

      <PlanEditor plan={plan} />
    </div>
  )
}
