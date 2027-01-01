export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { adminFetch } from '@/lib/adminApi'
import Link from 'next/link'

type Order = {
  id: string
  customerName: string | null
  customerPhone: string | null
  status: string
  channel: string
  totalAmount: number | null
  deliveryFee: number | null
  fulfillmentDate: string | null
  createdAt: string
}

type PageResult = {
  items: Order[]
  total: number
  page: number
  pageSize: number
}

type OrgBasic = { name: string }

function fmt(cents: number | null): string {
  if (cents == null) return '—'
  return `RM ${(cents / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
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

export default async function OrgOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ page?: string }>
}) {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const { id } = await params
  const { page: pageParam } = await searchParams
  const page = pageParam ? Number(pageParam) : 1

  const [result, orgData] = await Promise.all([
    adminFetch<PageResult>(`/api/admin/orgs/${id}/orders?page=${page}&pageSize=25`),
    adminFetch<{ org: OrgBasic }>(`/api/admin/orgs/${id}`),
  ])

  const org = orgData.org
  const totalPages = Math.ceil(result.total / result.pageSize)

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div>
        <div className="flex items-center gap-1 text-xs font-medium text-gray-400 mb-1">
          <Link href="/orgs" className="hover:text-brand-600 transition-colors">Organisations</Link>
          <span>/</span>
          <Link href={`/orgs/${id}`} className="hover:text-brand-600 transition-colors">{org.name}</Link>
          <span>/</span>
          <span className="text-gray-600">Orders</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Orders</h1>
            <p className="text-sm text-gray-500 mt-0.5">{org.name} · {result.total} total</p>
          </div>
          <Link href={`/orgs/${id}`} className="shrink-0 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors">
            ← Back to org
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {result.items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-gray-400">No orders yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/60">
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Customer</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Channel</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Status</th>
                <th className="px-5 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Total</th>
                <th className="px-5 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {result.items.map((o) => {
                const total = o.totalAmount
                return (
                  <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-5 py-3">
                      <p className="font-medium text-gray-900">{o.customerName ?? '—'}</p>
                      {o.customerPhone && <p className="text-xs text-gray-400">{o.customerPhone}</p>}
                    </td>
                    <td className="px-5 py-3 text-xs text-gray-500 uppercase">{o.channel}</td>
                    <td className="px-5 py-3">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_COLORS[o.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {o.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-gray-900 tabular-nums">{fmt(total)}</td>
                    <td className="px-5 py-3 text-right text-xs text-gray-500 whitespace-nowrap">
                      {new Date(o.createdAt).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>Page {page} of {totalPages} · {result.total} orders</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`/orgs/${id}/orders?page=${page - 1}`} className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors font-medium">
                ← Prev
              </Link>
            )}
            {page < totalPages && (
              <Link href={`/orgs/${id}/orders?page=${page + 1}`} className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors font-medium">
                Next →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
