export const dynamic = 'force-dynamic'

import { adminFetch } from '@/lib/adminApi'
import Link from 'next/link'

// ---- Types ----------------------------------------------------------------

type Order = {
  id: string
  customerName: string | null
  customerPhone: string | null
  status: string
  channel: string
  totalAmount: number | null
  deliveryFee: number | null
  createdAt: string
}

type Purchase = {
  id: string
  supplierName: string | null
  status: string
  totalAmount: number | null
  itemCount: number
  receiptDate: string | null
  createdAt: string
}

type SaleRecord = {
  id: string
  saleDate: string
  grossSales: number | null
  status: string
  notes: string | null
  createdAt: string
}

type PageResult<T> = { items: T[]; total: number; page: number; pageSize: number }
type OrgBasic = { name: string; plan: string }

// ---- Helpers ---------------------------------------------------------------

function fmt(cents: number | null): string {
  if (cents == null) return '—'
  return `RM ${(cents / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function fmtDate(d: string): string {
  return new Date(d).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })
}

const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING:    'bg-amber-100 text-amber-700',
  CONFIRMED:  'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-purple-100 text-purple-700',
  READY:      'bg-cyan-100 text-cyan-700',
  DELIVERED:  'bg-emerald-100 text-emerald-700',
  PAID:       'bg-green-100 text-green-700',
  CANCELLED:  'bg-red-100 text-red-600',
}

const RECORD_STATUS_COLORS: Record<string, string> = {
  DRAFT:     'bg-gray-100 text-gray-500',
  SUBMITTED: 'bg-emerald-100 text-emerald-700',
  OCR_DRAFT: 'bg-orange-100 text-orange-600',
}

function Badge({ status, map }: { status: string; map: Record<string, string> }) {
  return (
    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${map[status] ?? 'bg-gray-100 text-gray-600'}`}>
      {status}
    </span>
  )
}

function Pagination({ page, totalPages, base }: { page: number; totalPages: number; base: string }) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between text-xs text-gray-500 px-5 py-3 border-t border-gray-100">
      <span>Page {page} of {totalPages}</span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={`${base}&page=${page - 1}`} className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors font-medium">
            ← Prev
          </Link>
        )}
        {page < totalPages && (
          <Link href={`${base}&page=${page + 1}`} className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors font-medium">
            Next →
          </Link>
        )}
      </div>
    </div>
  )
}

// ---- Page ------------------------------------------------------------------

type Tab = 'orders' | 'purchases' | 'sales'

export default async function OrgCustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string; page?: string }>
}) {
  const { id } = await params
  const { tab: tabParam, page: pageParam } = await searchParams
  const tab: Tab = (tabParam === 'purchases' || tabParam === 'sales') ? tabParam : 'orders'
  const page = pageParam ? Math.max(1, Number(pageParam)) : 1

  const orgData = await adminFetch<{ org: OrgBasic }>(`/api/admin/orgs/${id}`)
  const org = orgData.org

  const [orders, purchases, sales] = await Promise.all([
    adminFetch<PageResult<Order>>(`/api/admin/orgs/${id}/orders?page=${tab === 'orders' ? page : 1}&pageSize=25`),
    adminFetch<PageResult<Purchase>>(`/api/admin/orgs/${id}/purchases?page=${tab === 'purchases' ? page : 1}&pageSize=25`),
    adminFetch<PageResult<SaleRecord>>(`/api/admin/orgs/${id}/sales?page=${tab === 'sales' ? page : 1}&pageSize=25`),
  ])

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: 'orders',    label: 'Orders',    count: orders.total },
    { key: 'purchases', label: 'Purchases', count: purchases.total },
    { key: 'sales',     label: 'Sales',     count: sales.total },
  ]

  function tabHref(key: Tab) {
    return `/orgs/${id}/customer?tab=${key}`
  }

  function paginationBase() {
    return `/orgs/${id}/customer?tab=${tab}`
  }

  return (
    <div className="space-y-5">
      {/* Breadcrumb + header */}
      <div>
        <div className="flex items-center gap-1 text-xs font-medium text-gray-400 mb-1">
          <Link href="/orgs" className="hover:text-brand-600 transition-colors">Organisations</Link>
          <span>/</span>
          <Link href={`/orgs/${id}`} className="hover:text-brand-600 transition-colors">{org.name}</Link>
          <span>/</span>
          <span className="text-gray-600">Customer profile</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Customer profile</h1>
            <p className="text-sm text-gray-500 mt-0.5">{org.name}</p>
          </div>
          <Link href={`/orgs/${id}`} className="shrink-0 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors">
            ← Back to org
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={tabHref(t.key)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t.key
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
            }`}
          >
            {t.label}
            <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${tab === t.key ? 'bg-brand-100 text-brand-700' : 'bg-gray-100 text-gray-500'}`}>
              {t.count}
            </span>
          </Link>
        ))}
      </div>

      {/* Orders tab */}
      {tab === 'orders' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {orders.items.length === 0 ? (
            <div className="py-16 text-center"><p className="text-sm text-gray-400">No orders yet.</p></div>
          ) : (
            <>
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
                  {orders.items.map((o) => (
                    <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-medium text-gray-900">{o.customerName ?? '—'}</p>
                        {o.customerPhone && <p className="text-xs text-gray-400">{o.customerPhone}</p>}
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-500 uppercase">{o.channel}</td>
                      <td className="px-5 py-3"><Badge status={o.status} map={ORDER_STATUS_COLORS} /></td>
                      <td className="px-5 py-3 text-right font-medium text-gray-900 tabular-nums">{fmt(o.totalAmount)}</td>
                      <td className="px-5 py-3 text-right text-xs text-gray-500 whitespace-nowrap">{fmtDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={page} totalPages={Math.ceil(orders.total / orders.pageSize)} base={paginationBase()} />
            </>
          )}
        </div>
      )}

      {/* Purchases tab */}
      {tab === 'purchases' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {purchases.items.length === 0 ? (
            <div className="py-16 text-center"><p className="text-sm text-gray-400">No purchases yet.</p></div>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/60">
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Supplier</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Status</th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Items</th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Total</th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {purchases.items.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-3 font-medium text-gray-900">{p.supplierName ?? '—'}</td>
                      <td className="px-5 py-3"><Badge status={p.status} map={RECORD_STATUS_COLORS} /></td>
                      <td className="px-5 py-3 text-right text-gray-600 tabular-nums">{p.itemCount}</td>
                      <td className="px-5 py-3 text-right font-medium text-gray-900 tabular-nums">{fmt(p.totalAmount)}</td>
                      <td className="px-5 py-3 text-right text-xs text-gray-500 whitespace-nowrap">
                        {fmtDate(p.receiptDate ?? p.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={page} totalPages={Math.ceil(purchases.total / purchases.pageSize)} base={paginationBase()} />
            </>
          )}
        </div>
      )}

      {/* Sales tab */}
      {tab === 'sales' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {sales.items.length === 0 ? (
            <div className="py-16 text-center"><p className="text-sm text-gray-400">No sales records yet.</p></div>
          ) : (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/60">
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Date</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Status</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Notes</th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Gross sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {sales.items.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-3 font-medium text-gray-900 whitespace-nowrap">{fmtDate(s.saleDate)}</td>
                      <td className="px-5 py-3"><Badge status={s.status} map={RECORD_STATUS_COLORS} /></td>
                      <td className="px-5 py-3 text-xs text-gray-500 max-w-xs truncate">{s.notes ?? '—'}</td>
                      <td className="px-5 py-3 text-right font-medium text-gray-900 tabular-nums">{fmt(s.grossSales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={page} totalPages={Math.ceil(sales.total / sales.pageSize)} base={paginationBase()} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
