import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validatePurchaseOrderForm } from '../lib/validation'
import { useConfirm } from '../contexts/ConfirmContext'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import EmptyState from '../components/EmptyState'
import { useSort } from '../hooks/useSort'
import '../styles/forms.css'
import './PurchaseOrdersPage.css'

interface PurchaseOrder { id: number; supplier_id: number; order_date?: string; total: string; status: string }
interface PurchaseOrderDetail extends PurchaseOrder { items: { product_id: number; quantity: number; price: string; product_name?: string }[] }
interface Supplier { id: number; name: string }
interface Product { id: number; name: string; default_price: string }

const PAGE_SIZE = 20
const STATUS_LABELS: Record<string, string> = { pending: 'Ожидает', confirmed: 'Подтверждена', delivered: 'Доставлена', cancelled: 'Отменена' }

export default function PurchaseOrdersPage() {
  const confirmDialog = useConfirm()
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modal, setModal] = useState<'create' | 'detail' | null>(null)
  const [detailOrder, setDetailOrder] = useState<PurchaseOrderDetail | null>(null)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [createForm, setCreateForm] = useState({
    supplier_id: 0, order_date: new Date().toISOString().slice(0, 10),
    items: [] as { product_id: number; product_name: string; quantity: number; price: string }[],
  })
  const [addProductId, setAddProductId] = useState('')
  const [addQty, setAddQty] = useState(1)
  const [addPrice, setAddPrice] = useState('')
  const [error, setError] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const { sorted, toggle, indicator } = useSort(orders)

  const load = (isRefresh = false) => {
    const params = new URLSearchParams()
    if (filterStatus) params.set('status', filterStatus)
    params.set('limit', String(PAGE_SIZE))
    params.set('offset', String((page - 1) * PAGE_SIZE))
    if (isRefresh) setRefreshing(true); else setLoading(true)
    api<{ data: PurchaseOrder[]; total?: number }>(`/purchase-orders?${params}`)
      .then((res) => { setOrders(res.data ?? []); if (res.total !== undefined) setTotal(res.total) })
      .catch(() => setOrders([]))
      .finally(() => { setLoading(false); setRefreshing(false) })
  }

  useEffect(() => {
    api<{ data: Supplier[] }>('/suppliers').then((res) => setSuppliers(res.data ?? [])).catch(() => setSuppliers([]))
  }, [])

  useEffect(() => { load() }, [page])
  useEffect(() => { setPage(1); load() }, [filterStatus])

  const openCreate = async () => {
    const [sRes, pRes] = await Promise.all([
      api<{ data: Supplier[] }>('/suppliers'),
      api<{ data: Product[] }>('/products'),
    ])
    setSuppliers(sRes.data ?? []); setProducts(pRes.data ?? [])
    setCreateForm({ supplier_id: (sRes.data ?? [])[0]?.id ?? 0, order_date: new Date().toISOString().slice(0, 10), items: [] })
    setAddProductId(''); setAddQty(1); setAddPrice(''); setError(''); setModal('create')
  }

  const openDetail = async (id: number) => {
    try {
      const [res, productsRes] = await Promise.all([api<PurchaseOrderDetail>(`/purchase-orders/${id}`), api<{ data: Product[] }>('/products')])
      const prodMap = Object.fromEntries((productsRes.data ?? []).map((p) => [p.id, p.name]))
      setDetailOrder({ ...res, items: res.items?.map((it) => ({ ...it, product_name: prodMap[it.product_id] })) ?? [] })
      setModal('detail')
    } catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Не удалось загрузить детали заявки', 'Ошибка') }
  }

  const closeModal = () => { setModal(null); setDetailOrder(null) }

  const addItem = () => {
    if (!addProductId) return
    const p = products.find((x) => x.id === Number(addProductId))
    if (!p) return
    const price = addPrice || p.default_price
    setCreateForm((f) => ({ ...f, items: [...f.items, { product_id: p.id, product_name: p.name, quantity: addQty, price }] }))
    setAddProductId(''); setAddQty(1); setAddPrice('')
  }

  const removeItem = (idx: number) => setCreateForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const supplierId = createForm.supplier_id || suppliers[0]?.id
    const payload = { supplier_id: supplierId, order_date: createForm.order_date, items: createForm.items.map((it) => ({ product_id: it.product_id, quantity: it.quantity, price: it.price })) }
    const validationError = validatePurchaseOrderForm(payload)
    if (validationError) { setError(validationError); return }
    try {
      await api('/purchase-orders', { method: 'POST', body: JSON.stringify(payload) })
      closeModal(); load(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Ошибка') }
  }

  const changeStatus = async (id: number, status: string) => {
    try {
      await api(`/purchase-orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) })
      load(true)
      if (detailOrder?.id === id) setDetailOrder((d) => (d ? { ...d, status } : null))
    } catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка') }
  }

  if (loading && orders.length === 0) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Заявки на закупку</h1>
        <div className="header-actions">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="search-input">
            <option value="">Все статусы</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button className="btn btn-primary" onClick={openCreate}>+ Создать заявку</button>
        </div>
      </div>
      {refreshing && <div className="refresh-bar" />}
      <div className={`table-wrap${refreshing ? ' table-refreshing' : ''}`}>
        <table className="data-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggle('id')}>ID{indicator('id')}</th>
              <th>Поставщик</th>
              <th className="sortable" onClick={() => toggle('order_date')}>Дата{indicator('order_date')}</th>
              <th className="sortable" onClick={() => toggle('total')}>Сумма{indicator('total')}</th>
              <th className="sortable" onClick={() => toggle('status')}>Статус{indicator('status')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>{suppliers.find((s) => s.id === o.supplier_id)?.name ?? `#${o.supplier_id}`}</td>
                <td>{o.order_date}</td>
                <td>{o.total} ₽</td>
                <td>{STATUS_LABELS[o.status] ?? o.status}</td>
                <td className="actions">
                  <button className="btn-sm" onClick={() => openDetail(o.id)}>Подробнее</button>
                  {o.status === 'pending' && (
                    <>
                      <button className="btn-sm" onClick={() => changeStatus(o.id, 'confirmed')}>Подтвердить</button>
                      <button className="btn-sm btn-danger" onClick={() => changeStatus(o.id, 'cancelled')}>Отменить</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && !loading && <EmptyState message="Нет заявок на закупку" icon="📝" />}
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      {modal === 'create' && (
        <Modal title="Новая заявка на закупку" onClose={closeModal}>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Поставщик *</label>
              <select value={createForm.supplier_id} onChange={(e) => setCreateForm({ ...createForm, supplier_id: Number(e.target.value) })} required>
                <option value={0}>— выбрать —</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Дата заказа</label>
              <input type="date" value={createForm.order_date} onChange={(e) => setCreateForm({ ...createForm, order_date: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Добавить позицию</label>
              <div className="add-item-row">
                <select value={addProductId} onChange={(e) => {
                  setAddProductId(e.target.value)
                  const p = products.find((x) => x.id === Number(e.target.value))
                  if (p) setAddPrice(p.default_price)
                }}>
                  <option value="">— товар —</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input type="number" min={1} value={addQty} onChange={(e) => setAddQty(Number(e.target.value) || 1)} />
                <input type="text" placeholder="Цена" value={addPrice} onChange={(e) => setAddPrice(e.target.value)} />
                <button type="button" className="btn" onClick={addItem}>Добавить</button>
              </div>
            </div>
            {createForm.items.length > 0 && (
              <div className="items-list">
                <strong>Позиции:</strong>
                <ul>
                  {createForm.items.map((it, idx) => (
                    <li key={idx}>
                      {it.product_name} × {it.quantity} × {it.price} ₽
                      <button type="button" className="btn-sm btn-danger" onClick={() => removeItem(idx)}>×</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="btn" onClick={closeModal}>Отмена</button>
              <button type="submit" className="btn btn-primary">Создать</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'detail' && detailOrder && (
        <Modal title={`Заявка #${detailOrder.id}`} onClose={closeModal}>
          <div className="detail-block">
            <p><strong>Поставщик:</strong> #{detailOrder.supplier_id}</p>
            <p><strong>Дата:</strong> {detailOrder.order_date}</p>
            <p><strong>Сумма:</strong> {detailOrder.total} ₽</p>
            <p><strong>Статус:</strong> {STATUS_LABELS[detailOrder.status] ?? detailOrder.status}</p>
          </div>
          <div className="items-list">
            <strong>Позиции:</strong>
            <table className="data-table">
              <thead><tr><th>Товар</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr></thead>
              <tbody>
                {detailOrder.items?.map((it, idx) => (
                  <tr key={idx}>
                    <td>{it.product_name ?? `#${it.product_id}`}</td>
                    <td>{it.quantity}</td>
                    <td>{it.price} ₽</td>
                    <td>{(Number(it.price) * it.quantity).toFixed(2)} ₽</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {detailOrder.status === 'pending' && (
            <div className="form-actions" style={{ marginTop: '1rem' }}>
              <button className="btn" onClick={() => changeStatus(detailOrder.id, 'confirmed')}>Подтвердить</button>
              <button className="btn btn-danger" onClick={() => changeStatus(detailOrder.id, 'cancelled')}>Отменить</button>
            </div>
          )}
          <div className="form-actions" style={{ marginTop: '0.5rem' }}>
            <button className="btn" onClick={closeModal}>Закрыть</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
