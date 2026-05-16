import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'
import { api } from '../lib/api'
import { exportToCsv } from '../lib/export'
import './AnalyticsPage.css'

interface Pharmacy {
  id: number
  name: string
}

interface Order {
  id: number
  pharmacy_id: number
  total: string
  status: string
  created_at: string
}

interface PurchaseOrder {
  id: number
  supplier_id: number
  total: string
  status: string
  order_date: string
}

interface Delivery {
  id: number
  purchase_order_id: number
  pharmacy_id: number | null
  status: string
}

interface Supplier {
  id: number
  name: string
}

interface Encashment {
  id: number
  pharmacy_id: number
  amount: string
  created_at: string
}

const COLORS = ['#0f3460', '#16213e', '#1a1a2e', '#e94560', '#533483']

const PERIOD_DAYS = { all: 0, '7': 7, '30': 30, '90': 90 } as const
type PeriodKey = keyof typeof PERIOD_DAYS

function filterByPeriod<T extends { created_at: string }>(items: T[], periodDays: number): T[] {
  if (periodDays === 0) return items
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - periodDays)
  return items.filter((x) => new Date(x.created_at) >= cutoff)
}

function filterByPrevPeriod<T extends { created_at: string }>(items: T[], periodDays: number): T[] {
  if (periodDays === 0) return []
  const now = new Date()
  const start = new Date(now)
  start.setDate(start.getDate() - periodDays * 2)
  const end = new Date(now)
  end.setDate(end.getDate() - periodDays)
  return items.filter((x) => {
    const d = new Date(x.created_at)
    return d >= start && d < end
  })
}

function pctChange(current: number, previous: number): string {
  if (previous === 0) return current > 0 ? '+100%' : '—'
  const pct = ((current - previous) / previous) * 100
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`
}

export default function AnalyticsPage() {
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [allOrdersByPharmacy, setAllOrdersByPharmacy] = useState<{ pharmacyId: number; name: string; orders: Order[] }[]>([])
  const [encashmentsByPharmacy, setEncashmentsByPharmacy] = useState<Record<number, Encashment[]>>({})
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<number | ''>('')
  const [period, setPeriod] = useState<PeriodKey>('30')

  useEffect(() => {
    const load = async () => {
      try {
        const [pharmaciesRes, purchaseRes, deliveriesRes, suppliersRes] = await Promise.all([
          api<{ data: Pharmacy[] }>('/users/me/pharmacies').catch(() => api<{ data: Pharmacy[] }>('/pharmacies')),
          api<{ data: PurchaseOrder[] }>('/purchase-orders?limit=500'),
          api<{ data: Delivery[] }>('/deliveries?limit=500'),
          api<{ data: Supplier[] }>('/suppliers'),
        ])
        const list = pharmaciesRes.data || []
        setPharmacies(list)
        setPurchaseOrders(purchaseRes.data || [])
        setDeliveries(deliveriesRes.data || [])
        setSuppliers(suppliersRes.data || [])

        const ordersData = await Promise.all(
          list.map(async (p) => {
            try {
              const res = await api<{ data: Order[] }>(`/orders/pharmacy/${p.id}?limit=500`)
              return { pharmacyId: p.id, name: p.name, orders: res.data || [] }
            } catch {
              return { pharmacyId: p.id, name: p.name, orders: [] }
            }
          })
        )
        setAllOrdersByPharmacy(ordersData)

        const enc: Record<number, Encashment[]> = {}
        await Promise.all(
          list.map(async (p) => {
            try {
              const res = await api<{ data: Encashment[] }>(`/encashments/pharmacy/${p.id}?limit=500`)
              enc[p.id] = res.data || []
            } catch {
              enc[p.id] = []
            }
          })
        )
        setEncashmentsByPharmacy(enc)
      } catch {
        setAllOrdersByPharmacy([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const periodDays = PERIOD_DAYS[period]
  const pharmacyStatsRaw = allOrdersByPharmacy.map(({ pharmacyId, name, orders }) => {
    const filtered = filterByPeriod(orders, periodDays)
    const completed = filtered.filter((o) => o.status === 'completed')
    const cancelled = filtered.filter((o) => o.status === 'cancelled')
    const revenue = completed.reduce((s, o) => s + parseFloat(o.total), 0)
    const encList = encashmentsByPharmacy[pharmacyId] || []
    const encFiltered = filterByPeriod(encList, periodDays)
    const encashmentsTotal = encFiltered.reduce((s, e) => s + parseFloat(e.amount), 0)
    const balance = Math.round((revenue - encashmentsTotal) * 100) / 100
    return {
      pharmacyId,
      name,
      count: completed.length,
      total: Math.round(revenue * 100) / 100,
      returnsCount: cancelled.length,
      encashmentsTotal: Math.round(encashmentsTotal * 100) / 100,
      balance,
    }
  })

  const filteredByPharmacy = selectedPharmacyId
    ? pharmacyStatsRaw.filter((x) => x.pharmacyId === selectedPharmacyId)
    : pharmacyStatsRaw
  const ordersByPharmacy = filteredByPharmacy
  const pharmacyStats = filteredByPharmacy

  const totalOrders = ordersByPharmacy.reduce((s, x) => s + x.count, 0)
  const totalRevenue = ordersByPharmacy.reduce((s, x) => s + x.total, 0)
  const totalReturns = ordersByPharmacy.reduce((s, x) => s + x.returnsCount, 0)
  const totalEncashments = ordersByPharmacy.reduce((s, x) => s + x.encashmentsTotal, 0)
  const avgCheck = totalOrders > 0 ? Math.round((totalRevenue / totalOrders) * 100) / 100 : 0
  const pieData = ordersByPharmacy.map((x) => ({ name: x.name, value: x.total }))

  const prevPharmacyStats = allOrdersByPharmacy.map(({ pharmacyId, orders }) => {
    const filtered = filterByPrevPeriod(orders, periodDays)
    const completed = filtered.filter((o) => o.status === 'completed')
    const revenue = completed.reduce((s, o) => s + parseFloat(o.total), 0)
    const encList = encashmentsByPharmacy[pharmacyId] || []
    const encFiltered = filterByPrevPeriod(encList, periodDays)
    const encTotal = encFiltered.reduce((s, e) => s + parseFloat(e.amount), 0)
    return { pharmacyId, count: completed.length, total: revenue, encTotal }
  })
  const prevFiltered = selectedPharmacyId
    ? prevPharmacyStats.filter((x) => x.pharmacyId === selectedPharmacyId)
    : prevPharmacyStats
  const prevTotalOrders = prevFiltered.reduce((s, x) => s + x.count, 0)
  const prevTotalRevenue = prevFiltered.reduce((s, x) => s + x.total, 0)
  const prevTotalEncashments = prevFiltered.reduce((s, x) => s + x.encTotal, 0)
  const prevAvgCheck = prevTotalOrders > 0 ? prevTotalRevenue / prevTotalOrders : 0
  const hasPrev = periodDays > 0

  if (loading) {
    return (
      <div className="analytics-page">
        <div className="page-loading">Загрузка отчётов...</div>
      </div>
    )
  }

  const supplierNames: Record<number, string> = {}
  suppliers.forEach((s) => { supplierNames[s.id] = s.name })
  const purchaseBySupplier: Record<number, { count: number; total: number }> = {}
  purchaseOrders.forEach((po) => {
    if (!purchaseBySupplier[po.supplier_id]) purchaseBySupplier[po.supplier_id] = { count: 0, total: 0 }
    purchaseBySupplier[po.supplier_id].count += 1
    purchaseBySupplier[po.supplier_id].total += parseFloat(po.total)
  })
  const purchaseStats = Object.entries(purchaseBySupplier).map(([sid, v]) => ({
    name: supplierNames[Number(sid)] ?? `Поставщик #${sid}`,
    count: v.count,
    total: Math.round(v.total * 100) / 100,
  }))
  const totalPurchaseOrders = purchaseOrders.length
  const totalPurchaseSum = purchaseOrders.reduce((s, po) => s + parseFloat(po.total), 0)
  const deliveriesReceived = deliveries.filter((d) => d.status === 'received').length
  const deliveriesExpected = deliveries.filter((d) => d.status === 'expected').length

  return (
    <div className="analytics-page animate-fade-in">
      <h1 className="analytics-title">Аналитика</h1>
      <p className="analytics-subtitle">Отчёты и показатели по аптекам</p>

      <div className="analytics-filters">
        <label className="analytics-filter-label">
          Период
          <select
            className="analytics-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value as PeriodKey)}
          >
            <option value="all">Всё время</option>
            <option value="7">7 дней</option>
            <option value="30">30 дней</option>
            <option value="90">90 дней</option>
          </select>
        </label>
        <label className="analytics-filter-label">
          Аптека
          <select
            className="analytics-select"
            value={selectedPharmacyId === '' ? '' : String(selectedPharmacyId)}
            onChange={(e) => setSelectedPharmacyId(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">Все аптеки</option>
            {pharmacies.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="analytics-cards">
        <div className="stat-card">
          <span className="stat-label">Аптек в отчёте</span>
          <span className="stat-value">{pharmacyStats.length}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Завершённых заказов</span>
          <span className="stat-value">{totalOrders}</span>
          {hasPrev && <span className="stat-delta" style={{ color: totalOrders >= prevTotalOrders ? '#16a34a' : '#dc2626' }}>{pctChange(totalOrders, prevTotalOrders)}</span>}
        </div>
        <div className="stat-card">
          <span className="stat-label">Выручка</span>
          <span className="stat-value">{totalRevenue.toFixed(2)} ₽</span>
          {hasPrev && <span className="stat-delta" style={{ color: totalRevenue >= prevTotalRevenue ? '#16a34a' : '#dc2626' }}>{pctChange(totalRevenue, prevTotalRevenue)}</span>}
        </div>
        <div className="stat-card">
          <span className="stat-label">Средний чек</span>
          <span className="stat-value">{avgCheck.toFixed(2)} ₽</span>
          {hasPrev && <span className="stat-delta" style={{ color: avgCheck >= prevAvgCheck ? '#16a34a' : '#dc2626' }}>{pctChange(avgCheck, prevAvgCheck)}</span>}
        </div>
        <div className="stat-card">
          <span className="stat-label">Возвратов</span>
          <span className="stat-value">{totalReturns}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Инкассация</span>
          <span className="stat-value">{totalEncashments.toFixed(2)} ₽</span>
          {hasPrev && <span className="stat-delta" style={{ color: totalEncashments >= prevTotalEncashments ? '#16a34a' : '#dc2626' }}>{pctChange(totalEncashments, prevTotalEncashments)}</span>}
        </div>
      </div>
      {hasPrev && (
        <p style={{ fontSize: 12, color: '#888', marginTop: -8, marginBottom: 8 }}>
          Сравнение с предыдущим периодом ({periodDays} дн.)
        </p>
      )}

      {pharmacyStats.length > 0 && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 16 }}>
            <h2 className="analytics-section-title" style={{ margin: 0 }}>Детализация по аптекам</h2>
            <button className="btn" style={{ fontSize: 13 }} onClick={() => {
              exportToCsv('analytics.csv',
                ['Аптека', 'Заказов', 'Выручка', 'Возвратов', 'Инкассация', 'Баланс'],
                pharmacyStats.map((r) => [r.name, String(r.count), r.total.toFixed(2), String(r.returnsCount), r.encashmentsTotal.toFixed(2), r.balance.toFixed(2)])
              )
            }}>Экспорт CSV</button>
          </div>
          <div className="analytics-table-wrap">
            <table className="analytics-table">
              <thead>
                <tr>
                  <th>Аптека</th>
                  <th>Заказов</th>
                  <th>Выручка, ₽</th>
                  <th>Возвратов</th>
                  <th>Инкассация, ₽</th>
                  <th>Баланс, ₽</th>
                </tr>
              </thead>
              <tbody>
                {pharmacyStats.map((row) => (
                  <tr key={row.pharmacyId}>
                    <td>{row.name}</td>
                    <td>{row.count}</td>
                    <td>{row.total.toFixed(2)}</td>
                    <td>{row.returnsCount}</td>
                    <td>{row.encashmentsTotal.toFixed(2)}</td>
                    <td>{row.balance.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="analytics-charts">
        <div className="chart-card">
          <h3>Количество заказов по аптекам</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={ordersByPharmacy} margin={{ top: 16, right: 16, left: 16, bottom: 60 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-25} textAnchor="end" height={60} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(value: number | undefined) => [value ?? 0, 'Заказов']} />
              <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} name="Заказов" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Выручка по аптекам</h3>
          {pieData.some((d) => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number | undefined) => [`${(value ?? 0).toFixed(2)} ₽`, 'Выручка']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="chart-empty">Нет данных о выручке</p>
          )}
        </div>
      </div>

      <h2 className="analytics-section-title">Опт (закупки и поставки)</h2>
      <div className="analytics-cards">
        <div className="stat-card">
          <span className="stat-label">Заявок на закупку</span>
          <span className="stat-value">{totalPurchaseOrders}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Сумма закупок</span>
          <span className="stat-value">{totalPurchaseSum.toFixed(2)} ₽</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Поставок получено</span>
          <span className="stat-value">{deliveriesReceived}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Поставок ожидается</span>
          <span className="stat-value">{deliveriesExpected}</span>
        </div>
      </div>

      {purchaseStats.length > 0 && (
        <div className="analytics-charts">
          <div className="chart-card">
            <h3>Закупки по поставщикам (сумма)</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={purchaseStats} margin={{ top: 16, right: 16, left: 16, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value: number | undefined) => [value != null ? `${value.toFixed(2)} ₽` : '0', 'Сумма']} />
                <Bar dataKey="total" fill="#533483" radius={[4, 4, 0, 0]} name="Сумма (₽)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-card">
            <h3>Закупки по поставщикам (количество заявок)</h3>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={purchaseStats} margin={{ top: 16, right: 16, left: 16, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} angle={-25} textAnchor="end" height={60} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value: number | undefined) => [value ?? 0, 'Заявок']} />
                <Bar dataKey="count" fill="#e94560" radius={[4, 4, 0, 0]} name="Заявок" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  )
}
