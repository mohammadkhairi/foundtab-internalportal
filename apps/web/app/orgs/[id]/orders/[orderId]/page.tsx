export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { adminFetch } from '@/lib/adminApi'
import Link from 'next/link'

type OrderItem = {
  id: string
  itemName: string
  quantity: string
  pricePerUnit: number
  totalPrice: number
}

type OrderPayment = {
  id: string
  amount: number
  paymentMethod: string | null
  notes: string | null
  paidAt: string
}

type Order = {
  id: string
  customerName: string | null
  customerPhone: string | null
  customerAddress: string | null
  status: string
  channel: string
  fulfillmentType: string
  notes: string | null
  totalAmount: number | null
  subAmount: number | null
  deliveryFee: number | null
  discount: number | null
  amountPaid: number | null
  paymentMethod: string | null
  covers: number | null
  fulfillmentDate: string | null
  createdAt: string
  items: OrderItem[]
  payments: OrderPayment[]
}

type OrgBasic = { name: string }

function fmt(cents: number | null | undefined): string {
  if (cents == null) return '—'
  return `RM ${(cents / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtDate(d: string): string {
  return new Date(d).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}

const STATUS_COLORS: Record<string, string> = {
  PENDING:    'bg-amber-100 text-amber-700',
  CONFIRMED:  'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-purple-100 text-purple-700',
  READY:      'bg-cyan-100 text-cyan-700',
  DELIVERED:  'bg-emerald-100 text-emerald-700',
  PAID:       'bg-green-100 text-green-700',
  CANCELLED:  'bg-red-100 text-red-600',
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: 'Cash',
  CARD: 'Card',
  ONLINE: 'Online',
  TRANSFER: 'Transfer',
}

function Row({ label, value }: { label: string; value: string | number | null }) {
  return (
    <div className="flex justify-between py-2 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-900 text-right max-w-[60%]">{value ?? '—'}</span>
    </div>
  )
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string; orderId: string }>
}) {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const { id, orderId } = await params

  const [order, orgData] = await Promise.all([
    adminFetch<Order>(`/api/admin/orgs/${id}/orders/${orderId}`),
    adminFetch<{ org: OrgBasic }>(`/api/admin/orgs/${id}`),
  ])

  const org = orgData.org

  const totalPaidCents = order.payments.length > 0
    ? order.payments.reduce((s, p) => s + p.amount, 0)
    : (order.amountPaid ?? 0)

  const balance = order.totalAmount != null ? order.totalAmount - totalPaidCents : null
  const isFullyPaid = balance !== null && balance <= 0

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div>
        <div className="flex items-center gap-1 text-xs font-medium text-gray-400 mb-1">
          <Link href="/orgs" className="hover:text-brand-600 transition-colors">Organisations</Link>
          <span>/</span>
          <Link href={`/orgs/${id}`} className="hover:text-brand-600 transition-colors">{org.name}</Link>
          <span>/</span>
          <Link href={`/orgs/${id}/customer`} className="hover:text-brand-600 transition-colors">Customer profile</Link>
          <span>/</span>
          <span className="text-gray-600">Order</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Order details</h1>
            <p className="text-sm text-gray-500 mt-0.5">{order.customerName ?? 'No name'}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'}`}>
              {order.status}
            </span>
            <Link href={`/orgs/${id}/customer`} className="shrink-0 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors">
              ← Back
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Customer + order info */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/60">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Customer</h2>
            </div>
            <div className="px-5 py-1">
              <Row label="Name" value={order.customerName} />
              <Row label="Phone" value={order.customerPhone} />
              <Row label="Address" value={order.customerAddress} />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/60">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Order info</h2>
            </div>
            <div className="px-5 py-1">
              <Row label="Received" value={fmtDate(order.createdAt)} />
              <Row label="Channel" value={order.channel} />
              <Row label="Fulfillment" value={order.fulfillmentType} />
              {order.fulfillmentDate && <Row label="Delivery date" value={fmtDate(order.fulfillmentDate)} />}
              {order.covers != null && <Row label="Covers" value={order.covers} />}
              {order.notes && <Row label="Notes" value={order.notes} />}
            </div>
          </div>
        </div>

        {/* Items + payment */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/60">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Order items</h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Item</th>
                  <th className="px-5 py-2.5 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Qty</th>
                  <th className="px-5 py-2.5 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {order.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-2.5 font-medium text-gray-900">{item.itemName}</td>
                    <td className="px-5 py-2.5 text-right text-gray-600 tabular-nums">{parseFloat(item.quantity)}</td>
                    <td className="px-5 py-2.5 text-right font-medium text-gray-900 tabular-nums">{fmt(item.totalPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-5 py-3 border-t border-gray-100 space-y-1.5 bg-gray-50/60">
              {order.subAmount != null && order.deliveryFee != null && (
                <>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Subtotal</span><span className="tabular-nums">{fmt(order.subAmount)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Delivery fee</span><span className="tabular-nums">+ {fmt(order.deliveryFee)}</span>
                  </div>
                </>
              )}
              {order.discount != null && order.discount > 0 && (
                <div className="flex justify-between text-sm text-gray-500">
                  <span>Discount</span><span className="tabular-nums text-emerald-600">− {fmt(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-semibold text-gray-900 pt-1 border-t border-gray-200">
                <span>Total</span><span className="tabular-nums">{fmt(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Payment history */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/60">
              <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Payment history</h2>
            </div>
            <div className="px-5 py-3 space-y-2">
              {order.payments.length > 0 ? (
                <div className="space-y-2">
                  {order.payments.map((p) => (
                    <div key={p.id} className="flex items-start justify-between text-sm gap-2">
                      <div>
                        <p className="font-medium text-gray-900 tabular-nums">{fmt(p.amount)}</p>
                        <p className="text-xs text-gray-400">
                          {fmtDate(p.paidAt)}
                          {p.paymentMethod ? ` · ${PAYMENT_METHOD_LABELS[p.paymentMethod] ?? p.paymentMethod}` : ''}
                          {p.notes ? ` · ${p.notes}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : order.amountPaid != null && order.amountPaid > 0 ? (
                <div className="text-sm">
                  <p className="font-medium text-gray-900 tabular-nums">{fmt(order.amountPaid)}</p>
                  {order.paymentMethod && (
                    <p className="text-xs text-gray-400">{PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-gray-400 italic">No payments recorded yet.</p>
              )}

              {balance !== null && (
                <div className={`flex justify-between text-sm font-semibold pt-2 border-t border-gray-100 ${isFullyPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
                  <span>{isFullyPaid ? 'Paid in full' : 'Balance'}</span>
                  <span className="tabular-nums">{isFullyPaid ? '✓' : fmt(balance)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
