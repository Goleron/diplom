import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { validatePharmacyPlanForm } from '../lib/validation'
import Modal from '../components/Modal'
import '../styles/forms.css'
import './PharmacyIndicatorsPage.css'

interface LayoutContext {
  user?: { roleSlug: string }
}

interface IndicatorRow {
  pharmacy_id: number
  pharmacy_name: string
  revenue: string
  encashments_total: string
  balance: string
  orders_count: number
  deliveries_count: number
  plan_amount: string | null
  plan_year: number | null
  plan_month: number | null
}

export default function PharmacyIndicatorsPage() {
  const { user } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<IndicatorRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [planModal, setPlanModal] = useState<{ pharmacyId: number; name: string } | null>(null)
  const [planYear, setPlanYear] = useState(new Date().getFullYear())
  const [planMonth, setPlanMonth] = useState(new Date().getMonth() + 1)
  const [planAmount, setPlanAmount] = useState('')
  const [planSaving, setPlanSaving] = useState(false)
  const isAdmin = user?.roleSlug === 'admin'

  useEffect(() => {
    api<{ data: IndicatorRow[] }>('/pharmacies/indicators')
      .then((res) => setData(res.data || []))
      .catch((e) => setError(e instanceof Error ? e.message : 'Ошибка'))
      .finally(() => setLoading(false))
  }, [])

  const formatMoney = (s: string) => {
    const n = parseFloat(s)
    return Number.isNaN(n) ? '0' : n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const planPercent = (row: IndicatorRow) => {
    if (row.plan_amount == null || Number(row.plan_amount) <= 0) return null
    const rev = parseFloat(row.revenue)
    const plan = parseFloat(row.plan_amount)
    return Math.round((rev / plan) * 100)
  }

  const openPlanModal = (row: IndicatorRow) => {
    setPlanModal({ pharmacyId: row.pharmacy_id, name: row.pharmacy_name })
    setPlanYear(new Date().getFullYear())
    setPlanMonth(new Date().getMonth() + 1)
    setPlanAmount(row.plan_amount ?? '')
  }

  const savePlan = async () => {
    if (!planModal) return
    const amount = parseFloat(planAmount)
    const validationError = validatePharmacyPlanForm({ year: planYear, month: planMonth, plan_amount: planAmount })
    if (validationError) {
      setError(validationError)
      return
    }
    if (Number.isNaN(amount) || amount < 0) return
    setPlanSaving(true)
    try {
      await api(`/pharmacies/${planModal.pharmacyId}/plans`, {
        method: 'POST',
        body: JSON.stringify({ year: planYear, month: planMonth, plan_amount: amount.toFixed(2) }),
      })
      setPlanModal(null)
      const res = await api<{ data: IndicatorRow[] }>('/pharmacies/indicators')
      setData(res.data || [])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка сохранения плана')
    } finally {
      setPlanSaving(false)
    }
  }

  if (loading) return <div className="page-loading">Загрузка показателей...</div>
  if (error) return <div className="page-error">{error}</div>

  return (
    <div className="pharmacy-indicators animate-fade-in">
      <h1>Показатели аптек</h1>
      <p className="indicators-desc">
        {user?.roleSlug === 'rga' ? 'Ваши аптеки: выручка, баланс и план на текущий месяц.' : 'Выручка, инкассации и планы по аптекам.'}
      </p>
      <div className="table-wrap">
        <table className="indicators-table">
          <thead>
            <tr>
              <th>Аптека</th>
              <th>Выручка</th>
              <th>Инкассация</th>
              <th>Баланс</th>
              <th>Заказов</th>
              <th>Поставок</th>
              <th>План (мес.)</th>
              <th>% плана</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td colSpan={9}>Нет данных</td>
              </tr>
            ) : (
              data.map((row) => (
                <tr key={row.pharmacy_id}>
                  <td>{row.pharmacy_name}</td>
                  <td>{formatMoney(row.revenue)} ₽</td>
                  <td>{formatMoney(row.encashments_total)} ₽</td>
                  <td>{formatMoney(row.balance)} ₽</td>
                  <td>{row.orders_count}</td>
                  <td>{row.deliveries_count}</td>
                  <td>{row.plan_amount != null ? `${formatMoney(row.plan_amount)} ₽` : '—'}</td>
                  <td>{planPercent(row) != null ? `${planPercent(row)}%` : '—'}</td>
                  <td>
                    <Link to={`/pharmacies/${row.pharmacy_id}/dashboard`} className="btn-link">Дашборд</Link>
                    {isAdmin && (
                      <>
                        {' '}
                        <button type="button" className="btn-link btn-plan" onClick={() => openPlanModal(row)}>План</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {planModal && (
        <Modal title={`План: ${planModal.name}`} onClose={() => setPlanModal(null)}>
          <div className="plan-form">
            <label>Год <input type="number" min="2000" max="2100" value={planYear} onChange={(e) => setPlanYear(parseInt(e.target.value, 10) || planYear)} /></label>
            <label>Месяц <input type="number" min="1" max="12" value={planMonth} onChange={(e) => setPlanMonth(parseInt(e.target.value, 10) || planMonth)} /></label>
            <label>План (₽) <input type="number" min="0" step="0.01" value={planAmount} onChange={(e) => setPlanAmount(e.target.value)} /></label>
            <div className="plan-form-actions">
              <button type="button" onClick={savePlan} disabled={planSaving}>{planSaving ? 'Сохранение...' : 'Сохранить'}</button>
              <button type="button" onClick={() => setPlanModal(null)}>Отмена</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
