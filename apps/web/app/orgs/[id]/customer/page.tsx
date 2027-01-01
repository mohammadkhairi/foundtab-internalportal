export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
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
  amountPaid: number | null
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

type DashboardData = {
  daily: { sales: number; purchases: number; grossProfit: number }
  monthly: {
    sales: number
    purchases: number
    grossProfit: number
    totalOrders: number
    pendingOrders: number
    grossMargin: number
  }
  orderBalance: {
    totalPaid: number
    totalOwed: number
  }
}

// ---- Helpers ---------------------------------------------------------------

function fmt(cents: number | null | undefined): string {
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

const PURCHASE_STATUS_COLORS: Record<string, string> = {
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

function Pagination({ page, totalPages, href }: { page: number; totalPages: number; href: (p: number) => string }) {
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-between text-xs text-gray-500 px-5 py-3 border-t border-gray-100">
      <span>Page {page} of {totalPages}</span>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors font-medium">
            ← Prev
          </Link>
        )}
        {page < totalPages && (
          <Link href={href(page + 1)} className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors font-medium">
            Next →
          </Link>
        )}
      </div>
    </div>
  )
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-xl font-bold text-gray-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

// ---- Page ------------------------------------------------------------------

type Tab = 'orders' | 'purchases' | 'sales'

const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'READY', 'DELIVERED', 'PAID', 'CANCELLED']
const PURCHASE_STATUSES = ['DRAFT', 'SUBMITTED', 'OCR_DRAFT']
const PAYMENT_STATUSES = ['unpaid', 'partial', 'paid']

export default async function OrgCustomerPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ tab?: string; page?: string; status?: string; paymentStatus?: string }>
}) {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const { id } = await params
  const { tab: tabParam, page: pageParam, status: statusParam, paymentStatus: paymentParam } = await searchParams
  const tab: Tab = (tabParam === 'purchases' || tabParam === 'sales') ? tabParam : 'orders'
  const page = pageParam ? Math.max(1, Number(pageParam)) : 1

  // Fetch org info and dashboard in parallel — always needed
  const [orgData, dashboard] = await Promise.all([
    adminFetch<{ org: OrgBasic }>(`/api/admin/orgs/${id}`),
    adminFetch<DashboardData>(`/api/admin/orgs/${id}/dashboard`).catch(() => null),
  ])
  const org = orgData.org

  // Only fetch the active tab's data
  function buildUrl(endpoint: string, extra: Record<string, string> = {}) {
    const p = new URLSearchParams({ page: String(page), pageSize: '20', ...extra })
    return `/api/admin/orgs/${id}/${endpoint}?${p.toString()}`
  }

  const ordersData = tab === 'orders'
    ? await adminFetch<PageResult<Order>>(buildUrl('orders', {
        ...(statusParam && ORDER_STATUSES.includes(statusParam) ? { status: statusParam } : {}),
        ...(paymentParam && PAYMENT_STATUSES.includes(paymentParam) ? { paymentStatus: paymentParam } : {}),
      }))
    : null

  const purchasesData = tab === 'purchases'
    ? await adminFetch<PageResult<Purchase>>(buildUrl('purchases', {
        ...(statusParam && PURCHASE_STATUSES.includes(statusParam) ? { status: statusParam } : {}),
      }))
    : null

  const salesData = tab === 'sales'
    ? await adminFetch<PageResult<SaleRecord>>(buildUrl('sales'))
    : null

  const activeData = ordersData ?? purchasesData ?? salesData
  const totalPages = activeData ? Math.ceil(activeData.total / activeData.pageSize) : 1

  function tabUrl(key: Tab) {
    return `/orgs/${id}/customer?tab=${key}`
  }

  function pageUrl(p: number) {
    const sp = new URLSearchParams({ tab, page: String(p) })
    if (statusParam) sp.set('status', statusParam)
    if (paymentParam) sp.set('paymentStatus', paymentParam)
    return `/orgs/${id}/customer?${sp.toString()}`
  }

  function filterUrl(updates: Record<string, string | undefined>) {
    const sp = new URLSearchParams({ tab })
    if (updates.status !== undefined) { if (updates.status) sp.set('status', updates.status) }
    else if (statusParam) sp.set('status', statusParam)
    if (updates.paymentStatus !== undefined) { if (updates.paymentStatus) sp.set('paymentStatus', updates.paymentStatus) }
    else if (paymentParam) sp.set('paymentStatus', paymentParam)
    return `/orgs/${id}/customer?${sp.toString()}`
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

      {/* Dashboard stats */}
      {dashboard && (
        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Today</p>
            <div className="grid grid-cols-3 gap-3">
              <StatCard label="Sales Today" value={fmt(dashboard.daily.sales)} />
              <StatCard label="Purchases Today" value={fmt(dashboard.daily.purchases)} />
              <StatCard label="Gross Profit Today" value={fmt(dashboard.daily.grossProfit)} />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2">This Month</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Orders" value={String(dashboard.monthly.totalOrders)} sub={dashboard.monthly.pendingOrders > 0 ? `${dashboard.monthly.pendingOrders} pending` : undefined} />
              <StatCard label="Monthly sales" value={fmt(dashboard.monthly.sales)} />
              <StatCard label="Gross profit" value={fmt(dashboard.monthly.grossProfit)} sub={`Margin ${dashboard.monthly.grossMargin.toFixed(1)}%`} />
              <StatCard label="Purchases" value={fmt(dashboard.monthly.purchases)} />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Lifetime Balance</p>
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="Total paid" value={fmt(dashboard.orderBalance.totalPaid)} />
              <StatCard label="Outstanding" value={fmt(dashboard.orderBalance.totalOwed)} sub={dashboard.orderBalance.totalOwed > 0 ? 'unpaid / partial' : undefined} />
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200">
        {(['orders', 'purchases', 'sales'] as Tab[]).map((key) => (
          <Link
            key={key}
            href={tabUrl(key)}
            className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px capitalize ${
              tab === key
                ? 'border-brand-600 text-brand-700'
                : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
            }`}
          >
            {key}
          </Link>
        ))}
      </div>

      {/* Orders tab */}
      {tab === 'orders' && ordersData && (
        <div className="space-y-3">
          {/* Filters */}
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-gray-500 font-medium">Status:</span>
            <Link href={filterUrl({ status: '' })} className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${!statusParam ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>All</Link>
            {ORDER_STATUSES.map((s) => (
              <Link key={s} href={filterUrl({ status: s })} className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${statusParam === s ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s}</Link>
            ))}
            <span className="text-xs text-gray-300">|</span>
            <span className="text-xs text-gray-500 font-medium">Payment:</span>
            <Link href={filterUrl({ paymentStatus: '' })} className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${!paymentParam ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>All</Link>
            {PAYMENT_STATUSES.map((s) => (
              <Link key={s} href={filterUrl({ paymentStatus: s })} className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors capitalize ${paymentParam === s ? 'bg-amber-500 text-white border-amber-500' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s}</Link>
            ))}
            <span className="text-xs text-gray-400 ml-auto">{ordersData.total} orders</span>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {ordersData.items.length === 0 ? (
              <div className="py-16 text-center"><p className="text-sm text-gray-400">No orders found.</p></div>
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
                    {ordersData.items.map((o) => (
                      <tr key={o.id} className="hover:bg-gray-50/60 transition-colors cursor-pointer">
                        <td className="px-5 py-3">
                          <Link href={`/orgs/${id}/orders/${o.id}`} className="block">
                            <p className="font-medium text-gray-900">{o.customerName ?? '—'}</p>
                            {o.customerPhone && <p className="text-xs text-gray-400">{o.customerPhone}</p>}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-xs text-gray-500 uppercase">
                          <Link href={`/orgs/${id}/orders/${o.id}`} className="block">{o.channel}</Link>
                        </td>
                        <td className="px-5 py-3">
                          <Link href={`/orgs/${id}/orders/${o.id}`} className="block"><Badge status={o.status} map={ORDER_STATUS_COLORS} /></Link>
                        </td>
                        <td className="px-5 py-3 text-right font-medium text-gray-900 tabular-nums">
                          <Link href={`/orgs/${id}/orders/${o.id}`} className="block">{fmt(o.totalAmount)}</Link>
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-gray-500 whitespace-nowrap">
                          <Link href={`/orgs/${id}/orders/${o.id}`} className="block">{fmtDate(o.createdAt)}</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination page={page} totalPages={totalPages} href={pageUrl} />
              </>
            )}
          </div>
        </div>
      )}

      {/* Purchases tab */}
      {tab === 'purchases' && purchasesData && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-gray-500 font-medium">Status:</span>
            <Link href={filterUrl({ status: '' })} className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${!statusParam ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>All</Link>
            {PURCHASE_STATUSES.map((s) => (
              <Link key={s} href={filterUrl({ status: s })} className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition-colors ${statusParam === s ? 'bg-gray-800 text-white border-gray-800' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}>{s}</Link>
            ))}
            <span className="text-xs text-gray-400 ml-auto">{purchasesData.total} purchases</span>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            {purchasesData.items.length === 0 ? (
              <div className="py-16 text-center"><p className="text-sm text-gray-400">No purchases found.</p></div>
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
                    {purchasesData.items.map((p) => (
                      <tr key={p.id} className="hover:bg-gray-50/60 transition-colors">
                        <td className="px-5 py-3 font-medium text-gray-900">{p.supplierName ?? '—'}</td>
                        <td className="px-5 py-3"><Badge status={p.status} map={PURCHASE_STATUS_COLORS} /></td>
                        <td className="px-5 py-3 text-right text-gray-600 tabular-nums">{p.itemCount}</td>
                        <td className="px-5 py-3 text-right font-medium text-gray-900 tabular-nums">{fmt(p.totalAmount)}</td>
                        <td className="px-5 py-3 text-right text-xs text-gray-500 whitespace-nowrap">
                          {fmtDate(p.receiptDate ?? p.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination page={page} totalPages={totalPages} href={pageUrl} />
              </>
            )}
          </div>
        </div>
      )}

      {/* Sales tab */}
      {tab === 'sales' && salesData && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          {salesData.items.length === 0 ? (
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
                  {salesData.items.map((s) => (
                    <tr key={s.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-3 font-medium text-gray-900 whitespace-nowrap">{fmtDate(s.saleDate)}</td>
                      <td className="px-5 py-3"><Badge status={s.status} map={PURCHASE_STATUS_COLORS} /></td>
                      <td className="px-5 py-3 text-xs text-gray-500 max-w-xs truncate">{s.notes ?? '—'}</td>
                      <td className="px-5 py-3 text-right font-medium text-gray-900 tabular-nums">{fmt(s.grossSales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination page={page} totalPages={totalPages} href={pageUrl} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
