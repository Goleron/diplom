import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../lib/api'
import '../styles/forms.css'
import './PharmacyDashboardPage.css'

interface Dashboard {
  pharmacy_id: number
  revenue: string
  encashments_total: string
  balance: string
  orders_count: number
  orders_pending_count?: number
  deliveries_count: number
  deliveries_expected_count?: number
}

interface Pharmacy {
  id: number
  name: string
}

export default function PharmacyDashboardPage() {
  const { id } = useParams<{ id: string }>()
  const [pharmacy, setPharmacy] = useState<Pharmacy | null>(null)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const pharmacyId = id ? parseInt(id, 10) : NaN

  useEffect(() => {
    if (!Number.isInteger(pharmacyId) || pharmacyId < 1) {
      setError('Некорректный id аптеки')
      setLoading(false)
      return
    }
    Promise.all([
      api<Pharmacy>(`/pharmacies/${pharmacyId}`),
      api<Dashboard>(`/pharmacies/${pharmacyId}/dashboard`),
    ])
      .then(([p, d]) => {
        setPharmacy(p)
        setDashboard(d)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Ошибка'))
      .finally(() => setLoading(false))
  }, [pharmacyId])

  const formatMoney = (s: string) => {
    const n = parseFloat(s)
    return Number.isNaN(n) ? '0' : n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  if (loading) return <div className="page-loading">Загрузка дашборда...</div>
  if (error) return <div className="page-error">{error}</div>
  if (!pharmacy || !dashboard) return <div className="page-error">Нет данных</div>

  return (
    <div className="pharmacy-dashboard animate-fade-in">
      <nav className="dashboard-breadcrumb">
        <Link to="/pharmacy-indicators">Показатели аптек</Link>
        <span> / </span>
        <span>{pharmacy.name}</span>
      </nav>
      <h1>Аптека: {pharmacy.name}</h1>
      <div className="dashboard-cards">
        <div className="dashboard-card">
          <span className="card-label">Выручка</span>
          <span className="card-value">{formatMoney(dashboard.revenue)} ₽</span>
        </div>
        <div className="dashboard-card">
          <span className="card-label">Инкассация</span>
          <span className="card-value">{formatMoney(dashboard.encashments_total)} ₽</span>
        </div>
        <div className="dashboard-card balance">
          <span className="card-label">Баланс</span>
          <span className="card-value">{formatMoney(dashboard.balance)} ₽</span>
        </div>
        <div className="dashboard-card">
          <span className="card-label">Заказов</span>
          <span className="card-value">{dashboard.orders_count}</span>
        </div>
        <div className="dashboard-card">
          <span className="card-label">Поставок</span>
          <span className="card-value">{dashboard.deliveries_count}</span>
        </div>
      </div>
      <div className="dashboard-links">
        <Link to={`/orders?pharmacy=${pharmacyId}`} className="dashboard-link">Заказы</Link>
        <Link to={`/deliveries?pharmacy=${pharmacyId}`} className="dashboard-link">Поставки</Link>
        <Link to={`/shifts?pharmacy=${pharmacyId}`} className="dashboard-link">Смены</Link>
        <Link to={`/encashments?pharmacy=${pharmacyId}`} className="dashboard-link">Инкассация</Link>
      </div>
    </div>
  )
}
