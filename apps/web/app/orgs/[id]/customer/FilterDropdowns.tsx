'use client'

import { useRouter } from 'next/navigation'

type Props = {
  orgId: string
  tab: string
  statusParam: string | undefined
  paymentParam: string | undefined
  orderStatuses: string[]
  paymentStatuses: string[]
  total: number
}

export function OrderFilterDropdowns({ orgId, tab, statusParam, paymentParam, orderStatuses, paymentStatuses, total }: Props) {
  const router = useRouter()

  function navigate(updates: { status?: string; paymentStatus?: string }) {
    const sp = new URLSearchParams({ tab })
    const status = updates.status !== undefined ? updates.status : (statusParam ?? '')
    const payment = updates.paymentStatus !== undefined ? updates.paymentStatus : (paymentParam ?? '')
    if (status) sp.set('status', status)
    if (payment) sp.set('paymentStatus', payment)
    router.push(`/orgs/${orgId}/customer?${sp.toString()}`)
  }

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <div className="flex items-center gap-2">
        <label className="text-xs text-gray-500 font-medium">Status</label>
        <select
          value={statusParam ?? ''}
          onChange={(e) => navigate({ status: e.target.value })}
          className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All</option>
          {orderStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <label className="text-xs text-gray-500 font-medium">Payment</label>
        <select
          value={paymentParam ?? ''}
          onChange={(e) => navigate({ paymentStatus: e.target.value })}
          className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500 capitalize"
        >
          <option value="">All</option>
          {paymentStatuses.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>
      <span className="text-xs text-gray-400 ml-auto">{total} orders</span>
    </div>
  )
}

type PurchaseFilterProps = {
  orgId: string
  tab: string
  statusParam: string | undefined
  purchaseStatuses: string[]
  total: number
}

export function PurchaseFilterDropdowns({ orgId, tab, statusParam, purchaseStatuses, total }: PurchaseFilterProps) {
  const router = useRouter()

  function navigate(status: string) {
    const sp = new URLSearchParams({ tab })
    if (status) sp.set('status', status)
    router.push(`/orgs/${orgId}/customer?${sp.toString()}`)
  }

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <div className="flex items-center gap-2">
        <label className="text-xs text-gray-500 font-medium">Status</label>
        <select
          value={statusParam ?? ''}
          onChange={(e) => navigate(e.target.value)}
          className="text-xs border border-gray-200 rounded-lg px-2.5 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          <option value="">All</option>
          {purchaseStatuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <span className="text-xs text-gray-400 ml-auto">{total} purchases</span>
    </div>
  )
}
