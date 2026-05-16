import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateDeliveryForm } from '../lib/validation'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import EmptyState from '../components/EmptyState'
import { useConfirm } from '../contexts/ConfirmContext'
import { useSort } from '../hooks/useSort'
import '../styles/forms.css'
import './DeliveriesPage.css'

interface Delivery {
  id: number
  purchase_order_id: number
  pharmacy_id: number | null
  received_at: string | null
  status: string
  created_at: string
}

interface PurchaseOrder { id: number; supplier_id: number; order_date?: string; status: string }
interface Pharmacy { id: number; name: string }

const PAGE_SIZE = 20
const STATUS_LABELS: Record<string, string> = { expected: 'Ожидается', received: 'Получена', cancelled: 'Отменена' }

export default function DeliveriesPage() {
  const confirmDialog = useConfirm()
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modal, setModal] = useState<'create' | null>(null)
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([])
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [createForm, setCreateForm] = useState({ purchase_order_id: 0, pharmacy_id: 0 })
  const [error, setError] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [filterPharmacy, setFilterPharmacy] = useState<number | ''>('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const { sorted, toggle, indicator } = useSort(deliveries)

  useEffect(() => {
    api<{ data: Pharmacy[] }>('/pharmacies').then((res) => setPharmacies(res.data ?? [])).catch(() => setPharmacies([]))
  }, [])

  const load = (isRefresh = false) => {
    const params = new URLSearchParams()
    if (filterStatus) params.set('status', filterStatus)
    if (filterPharmacy) params.set('pharmacy_id', String(filterPharmacy))
    params.set('limit', String(PAGE_SIZE))
    params.set('offset', String((page - 1) * PAGE_SIZE))
    if (isRefresh) setRefreshing(true); else setLoading(true)
    api<{ data: Delivery[]; total?: number }>(`/deliveries?${params}`)
      .then((res) => { setDeliveries(res.data ?? []); if (res.total !== undefined) setTotal(res.total) })
      .catch(() => setDeliveries([]))
      .finally(() => { setLoading(false); setRefreshing(false) })
  }

  useEffect(() => { load() }, [page])
  useEffect(() => { setPage(1); load() }, [filterStatus, filterPharmacy])

  const openCreate = async () => {
    const [poRes, phRes] = await Promise.all([
      api<{ data: PurchaseOrder[] }>('/purchase-orders'),
      api<{ data: Pharmacy[] }>('/pharmacies'),
    ])
    const poList = poRes.data ?? []
    const phList = phRes.data ?? []
    const pending = poList.filter((po) => po.status === 'confirmed' || po.status === 'pending')
    setPurchaseOrders(pending); setPharmacies(phList)
    setCreateForm({ purchase_order_id: pending[0]?.id ?? 0, pharmacy_id: phList[0]?.id ?? 0 })
    setError(''); setModal('create')
  }

  const closeModal = () => { setModal(null) }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const validationError = validateDeliveryForm(createForm)
    if (validationError) { setError(validationError); return }
    try {
      await api('/deliveries', { method: 'POST', body: JSON.stringify(createForm) })
      closeModal(); load(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Ошибка') }
  }

  const markReceived = async (id: number) => {
    const ok = await confirmDialog.confirm({ title: 'Подтверждение получения', message: 'Подтвердить получение поставки? Остатки в аптеке будут обновлены.', confirmLabel: 'Подтвердить', cancelLabel: 'Отмена' })
    if (!ok) return
    try { await api(`/deliveries/${id}/received`, { method: 'PATCH', body: JSON.stringify({}) }); load(true); await confirmDialog.alert('Поставка зафиксирована.', 'Готово') }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка') }
  }

  const cancelDelivery = async (id: number) => {
    const ok = await confirmDialog.confirm({ title: 'Отмена поставки', message: 'Отменить поставку?', confirmLabel: 'Отменить', cancelLabel: 'Нет', danger: true })
    if (!ok) return
    try { await api(`/deliveries/${id}/cancel`, { method: 'PATCH', body: JSON.stringify({}) }); load(true); await confirmDialog.alert('Поставка отменена.', 'Готово') }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка') }
  }

  const getPharmacyName = (id: number | null) => {
    if (!id) return '—'
    return pharmacies.find((x) => x.id === id)?.name ?? `#${id}`
  }

  if (loading && deliveries.length === 0) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Поставки</h1>
        <div className="header-actions">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="search-input">
            <option value="">Все статусы</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select value={filterPharmacy} onChange={(e) => setFilterPharmacy(e.target.value ? Number(e.target.value) : '')} className="search-input" style={{ maxWidth: 200 }}>
            <option value="">Все аптеки</option>
            {pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button className="btn btn-primary" onClick={openCreate}>+ Создать поставку</button>
        </div>
      </div>
      {refreshing && <div className="refresh-bar" />}
      <div className={`table-wrap${refreshing ? ' table-refreshing' : ''}`}>
        <table className="data-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggle('id')}>ID{indicator('id')}</th>
              <th>Заявка</th>
              <th>Аптека</th>
              <th className="sortable" onClick={() => toggle('status')}>Статус{indicator('status')}</th>
              <th className="sortable" onClick={() => toggle('received_at')}>Дата получения{indicator('received_at')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((d) => (
              <tr key={d.id}>
                <td>{d.id}</td>
                <td>#{d.purchase_order_id}</td>
                <td>{d.pharmacy_id ? getPharmacyName(d.pharmacy_id) : '—'}</td>
                <td>{STATUS_LABELS[d.status] ?? d.status}</td>
                <td>{d.received_at ? new Date(d.received_at).toLocaleString() : '—'}</td>
                <td className="actions">
                  {d.status === 'expected' && (
                    <>
                      <button className="btn-sm" onClick={() => markReceived(d.id)}>Получено</button>
                      <button className="btn-sm btn-danger" onClick={() => cancelDelivery(d.id)}>Отменить</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {deliveries.length === 0 && !loading && <EmptyState message="Нет поставок" icon="📦" />}
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      {modal === 'create' && (
        <Modal title="Новая поставка" onClose={closeModal}>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Заявка на закупку *</label>
              <select value={createForm.purchase_order_id} onChange={(e) => setCreateForm({ ...createForm, purchase_order_id: Number(e.target.value) })} required>
                <option value={0}>— выбрать —</option>
                {purchaseOrders.map((po) => <option key={po.id} value={po.id}>#{po.id} от {po.order_date}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Аптека прихода *</label>
              <select
                value={createForm.pharmacy_id || ''}
                onChange={(e) => setCreateForm({ ...createForm, pharmacy_id: Number(e.target.value) })}
                required
              >
                {pharmacies.length === 0 ? (
                  <option value="" disabled>Сначала добавьте аптеки (раздел «Аптеки»)</option>
                ) : (
                  pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)
                )}
              </select>
              <p className="form-hint muted">Без аптеки приход нельзя подтвердить: остатки не обновятся.</p>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="btn" onClick={closeModal}>Отмена</button>
              <button type="submit" className="btn btn-primary">Создать</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
