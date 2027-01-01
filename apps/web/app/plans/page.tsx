export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { adminFetch } from '@/lib/adminApi'
import { PLAN_BADGE_COLORS } from '@/config/constants'
import type { Plan } from '@/types'
import { centsToRm } from '@/lib/money'
import Link from 'next/link'
import AddPlanForm from './AddPlanForm'

export default async function PlansPage() {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const plans = await adminFetch<Plan[]>('/api/admin/plans')
  const sorted = [...plans].sort((a, b) => a.tierOrder - b.tierOrder)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Subscription Plans</h1>
          <p className="text-sm text-gray-500 mt-0.5">Manage plans and their module access</p>
        </div>
        <AddPlanForm />
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((plan) => {
          const enabledCount = plan.modules.filter((m) => m.enabled).length
          const totalCount = plan.modules.length
          const colorClass = PLAN_BADGE_COLORS[plan.key] ?? 'bg-gray-50 text-gray-700 border-gray-200'

          return (
            <div
              key={plan.id}
              className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow flex flex-col"
            >
              {/* Card top */}
              <div className="px-5 pt-5 pb-4 flex flex-col gap-2.5 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${colorClass}`}>
                      {plan.key}
                    </span>
                    {!plan.isActive && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200">
                        Inactive
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-gray-400 shrink-0">Tier {plan.tierOrder}</span>
                </div>

                <div>
                  <p className="text-base font-semibold text-gray-900">{plan.label}</p>
                  {plan.description && (
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">{plan.description}</p>
                  )}
                </div>

                {(plan.monthlyPrice || plan.yearlyPrice) && (
                  <div className="flex gap-4 text-sm">
                    {plan.monthlyPrice && (
                      <span className="font-semibold text-gray-800">
                        RM {centsToRm(plan.monthlyPrice)}
                        <span className="text-xs font-normal text-gray-400">/mo</span>
                      </span>
                    )}
                    {plan.yearlyPrice && (
                      <span className="font-semibold text-gray-800">
                        RM {centsToRm(plan.yearlyPrice)}
                        <span className="text-xs font-normal text-gray-400">/yr</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Card footer */}
              <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between rounded-b-xl">
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {Array.from({ length: Math.min(totalCount, 8) }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-1.5 h-3 rounded-sm ${i < enabledCount ? 'bg-brand-400' : 'bg-gray-200'}`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-gray-500">{enabledCount}/{totalCount} modules</span>
                </div>
                <Link
                  href={`/plans/${plan.id}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800 transition-colors"
                >
                  Manage
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5h6M5.5 2.5L8 5l-2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              </div>
            </div>
          )
        })}

        {sorted.length === 0 && (
          <div className="col-span-3 bg-white rounded-xl border border-gray-200 shadow-sm py-16 text-center">
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="text-gray-400">
                <rect x="3" y="3" width="18" height="18" rx="3" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 12h8M8 8h8M8 16h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">No plans yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
