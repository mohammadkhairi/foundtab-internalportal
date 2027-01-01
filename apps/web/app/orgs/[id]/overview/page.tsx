export const dynamic = 'force-dynamic'

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { adminFetch } from '@/lib/adminApi'
import Link from 'next/link'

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
  values: { readyStockValue: number | null; rawMaterialValue: number | null }
  avgCheck: { perOrder: number | null; monthlyOrderCount: number } | null
  targets: {
    salesDaily: number | null
    salesMonthly: number | null
    purchasesMonthly: number | null
    avgCheck: number | null
  }
  orderBalance: { totalPaid: number; totalOwed: number } | null
  stock: Array<{ id: string; name: string; quantityOnHand: number; baseUnit: string; isLow: boolean }>
  finishedGoods: Array<{ id: string; name: string; finishedGoodsOnHand: number; finishedGoodsUnit: string | null }>
}

type OrgBasic = { name: string; plan: string }

function fmt(cents: number): string {
  return `RM ${(cents / 100).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function pct(n: number): string {
  return `${n.toFixed(1)}%`
}

function StatCard({
  label,
  value,
  sub,
  color = 'gray',
}: {
  label: string
  value: string
  sub?: string
  color?: 'gray' | 'green' | 'amber' | 'blue' | 'red'
}) {
  const valueColor = {
    gray: 'text-gray-900',
    green: 'text-emerald-600',
    amber: 'text-amber-600',
    blue: 'text-brand-600',
    red: 'text-red-500',
  }[color]

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
      <p className="text-xs text-gray-500 font-medium mb-1">{label}</p>
      <p className={`text-xl sm:text-2xl font-bold ${valueColor}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  )
}

export default async function OrgOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession()
  if (!session) redirect('/login')

  const { id } = await params

  const [data, orgData] = await Promise.all([
    adminFetch<DashboardData>(`/api/admin/orgs/${id}/dashboard`),
    adminFetch<{ org: OrgBasic }>(`/api/admin/orgs/${id}`),
  ])

  const org = orgData.org
  const lowStock = data.stock.filter((s) => s.isLow)

  const now = new Date()
  const monthLabel = now.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' })

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div>
        <div className="flex items-center gap-1 text-xs font-medium text-gray-400 mb-1">
          <Link href="/orgs" className="hover:text-brand-600 transition-colors">Organisations</Link>
          <span>/</span>
          <Link href={`/orgs/${id}`} className="hover:text-brand-600 transition-colors">{org.name}</Link>
          <span>/</span>
          <span className="text-gray-600">Overview</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Dashboard Overview</h1>
            <p className="text-sm text-gray-500 mt-0.5">{org.name} · {monthLabel}</p>
          </div>
          <Link
            href={`/orgs/${id}`}
            className="shrink-0 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors"
          >
            ← Back to org
          </Link>
        </div>
      </div>

      {/* Today */}
      <div>
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2.5">Today</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard label="Sales Today" value={fmt(data.daily.sales)} color="amber" />
          <StatCard label="Purchases Today" value={fmt(data.daily.purchases)} color="blue" />
          <StatCard
            label="Gross Profit Today"
            value={fmt(data.daily.grossProfit)}
            color={data.daily.grossProfit >= 0 ? 'green' : 'red'}
          />
        </div>
      </div>

      {/* This Month */}
      <div>
        <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2.5">This Month · {monthLabel}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <StatCard label="Sales" value={fmt(data.monthly.sales)} color="amber" />
          <StatCard label="Purchases" value={fmt(data.monthly.purchases)} color="blue" />
          <StatCard
            label="Gross Profit"
            value={fmt(data.monthly.grossProfit)}
            color={data.monthly.grossProfit >= 0 ? 'green' : 'red'}
            sub={`Margin ${pct(data.monthly.grossMargin)}`}
          />
          <StatCard label="Total Orders" value={String(data.monthly.totalOrders)} />
          <StatCard
            label="Pending Orders"
            value={String(data.monthly.pendingOrders)}
            color={data.monthly.pendingOrders > 0 ? 'amber' : 'gray'}
          />
          {data.avgCheck && (
            <StatCard
              label="Avg Order Value"
              value={data.avgCheck.perOrder !== null ? fmt(data.avgCheck.perOrder) : '—'}
              sub={`${data.avgCheck.monthlyOrderCount} delivered orders`}
            />
          )}
        </div>
      </div>

      {/* Lifetime order balance */}
      {data.orderBalance && (data.orderBalance.totalPaid > 0 || data.orderBalance.totalOwed > 0) && (
        <div>
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2.5">Lifetime Order Balance</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <StatCard label="Total Paid" value={fmt(data.orderBalance.totalPaid)} color="green" />
            <StatCard label="Total Unpaid" value={fmt(data.orderBalance.totalOwed)} color={data.orderBalance.totalOwed > 0 ? 'amber' : 'gray'} />
          </div>
        </div>
      )}

      {/* Stock values — GROWTH+ only */}
      {(data.values.readyStockValue !== null || data.values.rawMaterialValue !== null) && (
        <div>
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-widest mb-2.5">Stock Values</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.values.readyStockValue !== null && (
              <StatCard label="Finished Goods Value" value={fmt(data.values.readyStockValue)} />
            )}
            {data.values.rawMaterialValue !== null && (
              <StatCard label="Raw Material Value" value={fmt(data.values.rawMaterialValue)} />
            )}
          </div>
        </div>
      )}

      {/* Targets */}
      {(data.targets.salesMonthly || data.targets.salesDaily) && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/60">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Targets</h2>
          </div>
          <div className="px-5 py-3 divide-y divide-gray-100">
            {data.targets.salesDaily !== null && (
              <div className="py-2.5 flex justify-between items-center">
                <span className="text-sm text-gray-600">Daily sales target</span>
                <span className="text-sm font-semibold text-gray-900">{fmt(data.targets.salesDaily)}</span>
              </div>
            )}
            {data.targets.salesMonthly !== null && (
              <div className="py-2.5 flex justify-between items-center">
                <span className="text-sm text-gray-600">Monthly sales target</span>
                <div className="text-right">
                  <span className="text-sm font-semibold text-gray-900">{fmt(data.targets.salesMonthly)}</span>
                  {data.targets.salesMonthly > 0 && (
                    <p className="text-xs text-gray-400">{pct((data.monthly.sales / data.targets.salesMonthly) * 100)} achieved</p>
                  )}
                </div>
              </div>
            )}
            {data.targets.purchasesMonthly !== null && (
              <div className="py-2.5 flex justify-between items-center">
                <span className="text-sm text-gray-600">Monthly purchases target</span>
                <span className="text-sm font-semibold text-gray-900">{fmt(data.targets.purchasesMonthly)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Low stock alert */}
      {lowStock.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-amber-200">
            <h2 className="text-xs font-semibold text-amber-700 uppercase tracking-widest">
              Low Stock · {lowStock.length} item{lowStock.length !== 1 ? 's' : ''}
            </h2>
          </div>
          <div className="px-5 py-2 divide-y divide-amber-100">
            {lowStock.map((s) => (
              <div key={s.id} className="py-2.5 flex justify-between items-center">
                <span className="text-sm text-amber-900 font-medium">{s.name}</span>
                <span className="text-xs text-amber-600 font-semibold">
                  {s.quantityOnHand.toFixed(2)} {s.baseUnit}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Finished goods table — GROWTH+ */}
      {data.finishedGoods.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50/60">
            <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-widest">Finished Goods</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-500 uppercase tracking-widest">Product</th>
                <th className="px-5 py-2.5 text-right text-[11px] font-semibold text-gray-500 uppercase tracking-widest">On Hand</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.finishedGoods.map((g) => (
                <tr key={g.id} className="hover:bg-gray-50/60 transition-colors">
                  <td className="px-5 py-3 font-medium text-gray-900">{g.name}</td>
                  <td className="px-5 py-3 text-right text-gray-600">
                    {g.finishedGoodsOnHand} {g.finishedGoodsUnit ?? ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
