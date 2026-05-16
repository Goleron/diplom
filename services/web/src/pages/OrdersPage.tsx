import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateOrderForm } from '../lib/validation'
import { exportToCsv } from '../lib/export'
import { printHtml } from '../lib/print'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import EmptyState from '../components/EmptyState'
import { useConfirm } from '../contexts/ConfirmContext'
import { useSort } from '../hooks/useSort'
import '../styles/forms.css'
import './OrdersPage.css'

interface Order {
  id: number
  pharmacy_id: number
  client_id: number | null
  total: string
  status: string
  created_at: string
}

interface OrderDetail extends Order {
  items: {
    product_id: number
    quantity: number
    price: string
    product_name?: string
    prescription_doctor?: string | null
    prescription_date?: string | null
    prescription_number?: string | null
  }[]
}

interface Pharmacy { id: number; name: string }
interface Product { id: number; name: string; barcode: string; default_price: string }
interface Client { id: number; full_name: string }

const PAGE_SIZE = 20

export default function OrdersPage() {
  const confirmDialog = useConfirm()
  const [orders, setOrders] = useState<Order[]>([])
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [pharmacyId, setPharmacyId] = useState<number | ''>('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [detailOrder, setDetailOrder] = useState<OrderDetail | null>(null)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')
  const [createForm, setCreateForm] = useState({
    pharmacy_id: 0,
    client_id: '' as number | '',
    items: [] as { product_id: number; product_name: string; quantity: number; price: string }[],
  })
  const [products, setProducts] = useState<Product[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [addProductId, setAddProductId] = useState('')
  const [addQty, setAddQty] = useState(1)
  const [error, setError] = useState('')
  const { sorted, toggle, indicator } = useSort(orders)

  const loadPharmacies = () => {
    api<{ data: Pharmacy[] }>('/pharmacies').then((res) => setPharmacies(res.data ?? [])).catch(() => setPharmacies([]))
  }

  const loadOrders = (forPharmacyId?: number, isRefresh = false) => {
    const id = forPharmacyId ?? pharmacyId
    if (!id) return
    if (isRefresh) setRefreshing(true); else setLoading(true)
    const params = new URLSearchParams()
    if (filterStatus) params.set('status', filterStatus)
    params.set('limit', String(PAGE_SIZE))
    params.set('offset', String((page - 1) * PAGE_SIZE))
    api<{ data: Order[]; total?: number }>(`/orders/pharmacy/${id}?${params}`)
      .then((res) => {
        let data = res.data ?? []
        if (filterDateFrom) data = data.filter((o) => o.created_at >= filterDateFrom)
        if (filterDateTo) data = data.filter((o) => o.created_at <= filterDateTo + 'T23:59:59')
        setOrders(data)
        if (res.total !== undefined) setTotal(res.total)
      })
      .catch(() => setOrders([]))
      .finally(() => { setLoading(false); setRefreshing(false) })
  }

  useEffect(() => { loadPharmacies() }, [])
  useEffect(() => { if (pharmacyId) loadOrders() }, [pharmacyId, page, filterStatus])
  useEffect(() => { setPage(1) }, [pharmacyId, filterStatus])

  const openCreate = () => {
    api<{ data: Product[] }>('/products').then((res) => setProducts(res.data ?? [])).catch(() => setProducts([]))
    api<{ data: Client[] }>('/clients').then((res) => setClients(res.data ?? [])).catch(() => setClients([]))
    setCreateForm({ pharmacy_id: pharmacyId || pharmacies[0]?.id || 0, client_id: '', items: [] })
    setError(''); setShowCreate(true)
  }

  const addItem = () => {
    const pid = Number(addProductId)
    const p = products.find((x) => x.id === pid)
    if (!p || pid <= 0 || createForm.items.some((i) => i.product_id === pid)) return
    setCreateForm({ ...createForm, items: [...createForm.items, { product_id: pid, product_name: p.name, quantity: addQty, price: p.default_price }] })
    setAddProductId(''); setAddQty(1)
  }

  const removeItem = (productId: number) => setCreateForm({ ...createForm, items: createForm.items.filter((i) => i.product_id !== productId) })
  const updateItem = (productId: number, field: 'quantity' | 'price', value: string) => {
    const v = field === 'quantity' ? parseInt(value, 10) || 0 : value
    setCreateForm({ ...createForm, items: createForm.items.map((i) => i.product_id === productId ? { ...i, [field]: v } : i) })
  }

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const validationError = validateOrderForm(createForm)
    if (validationError) { setError(validationError); return }
    try {
      const body = { pharmacy_id: createForm.pharmacy_id, client_id: createForm.client_id || undefined, items: createForm.items.map((i) => ({ product_id: i.product_id, quantity: i.quantity, price: i.price })) }
      const created = await api<Order & { items: unknown[] }>('/orders', { method: 'POST', body: JSON.stringify(body) })
      setShowCreate(false); setPharmacyId(created.pharmacy_id); loadOrders(created.pharmacy_id, true)
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Ошибка'
      if (/Недостаточно товара/i.test(msg)) {
        msg += ' Проверьте остатки по аптеке или оформите поставку и подтвердите её получение.'
      }
      setError(msg)
    }
  }

  const openDetail = async (id: number) => {
    try { setDetailOrder(await api<OrderDetail>(`/orders/${id}`)) }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Не удалось загрузить детали заказа', 'Ошибка') }
  }

  const changeStatus = async (id: number, status: string) => {
    try {
      await api(`/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      loadOrders(undefined, true)
      if (detailOrder?.id === id) setDetailOrder({ ...detailOrder, status })
    } catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка') }
  }

  const totalSum = createForm.items.reduce((s, i) => s + parseFloat(i.price || '0') * (i.quantity || 0), 0)

  return (
    <div className="page">
      <div className="page-header">
        <h1>Заказы</h1>
        <div className="header-actions">
          <select value={pharmacyId} onChange={(e) => setPharmacyId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">— Выберите аптеку —</option>
            {pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {pharmacyId && (
            <>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="search-input" style={{ maxWidth: 160 }}>
                <option value="">Все статусы</option>
                <option value="completed">Завершён</option>
                <option value="cancelled">Возврат</option>
              </select>
              <input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} className="search-input" style={{ maxWidth: 150 }} title="Дата от" />
              <input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} className="search-input" style={{ maxWidth: 150 }} title="Дата до" />
            </>
          )}
          {pharmacyId && orders.length > 0 && (
            <button className="btn" onClick={() => {
              const phName = pharmacies.find((p) => p.id === pharmacyId)?.name ?? ''
              exportToCsv(`orders-${phName}.csv`,
                ['ID', 'Аптека', 'Сумма', 'Статус', 'Дата'],
                orders.map((o) => [String(o.id), pharmacies.find((p) => p.id === o.pharmacy_id)?.name ?? String(o.pharmacy_id), o.total, o.status, new Date(o.created_at).toLocaleString('ru')])
              )
            }}>Экспорт CSV</button>
          )}
          {pharmacyId && <button className="btn btn-primary" onClick={openCreate}>+ Новый заказ</button>}
        </div>
      </div>

      {pharmacyId && (
        <p className="muted orders-flow-hint">
          Остатки по выбранной аптеке появляются после цепочки: заявка на закупку → поставка с указанием этой аптеки →
          «Подтвердить получение». Если заказ не создаётся с сообщением о нехватке товара — проверьте остатки
          (раздел «Аптеки» → карточка аптеки / склад) или оформите приход поставки.
        </p>
      )}

      {refreshing && <div className="refresh-bar" />}
      {loading && orders.length === 0 ? (
        <div className="page-loading">Загрузка...</div>
      ) : (
        <div className={`table-wrap${refreshing ? ' table-refreshing' : ''}`}>
          <table className="data-table">
            <thead>
              <tr>
                <th className="sortable" onClick={() => toggle('id')}>ID{indicator('id')}</th>
                <th>Аптека</th>
                <th className="sortable" onClick={() => toggle('total')}>Сумма{indicator('total')}</th>
                <th className="sortable" onClick={() => toggle('status')}>Статус{indicator('status')}</th>
                <th className="sortable" onClick={() => toggle('created_at')}>Дата{indicator('created_at')}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{pharmacies.find((p) => p.id === o.pharmacy_id)?.name ?? o.pharmacy_id}</td>
                  <td>{o.total} ₽</td>
                  <td><span className={`status status-${o.status}`}>{o.status === 'cancelled' ? 'Возврат' : o.status}</span></td>
                  <td>{new Date(o.created_at).toLocaleString('ru')}</td>
                  <td><button className="btn-sm" onClick={() => openDetail(o.id)}>Детали</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 && !loading && pharmacyId && <EmptyState message="Нет заказов" icon="📋" />}
          {!pharmacyId && <EmptyState message="Выберите аптеку" icon="🏥" />}
        </div>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      {showCreate && (
        <Modal title="Новый заказ" onClose={() => setShowCreate(false)}>
          <form onSubmit={submitCreate}>
            <div className="form-group">
              <label>Аптека *</label>
              <select value={createForm.pharmacy_id} onChange={(e) => setCreateForm({ ...createForm, pharmacy_id: Number(e.target.value) })}>
                {pharmacies.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Клиент</label>
              <select value={createForm.client_id} onChange={(e) => setCreateForm({ ...createForm, client_id: e.target.value ? Number(e.target.value) : '' })}>
                <option value="">— Не указан —</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Добавить товар</label>
              <div className="add-item-row">
                <select value={addProductId} onChange={(e) => setAddProductId(e.target.value)}>
                  <option value="">— Выбрать —</option>
                  {products.filter((p) => !createForm.items.some((i) => i.product_id === p.id)).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.default_price} ₽)</option>)}
                </select>
                <input type="number" min={1} value={addQty} onChange={(e) => setAddQty(parseInt(e.target.value, 10) || 1)} style={{ width: 60 }} />
                <button type="button" className="btn" onClick={addItem}>Добавить</button>
              </div>
            </div>
            {createForm.items.length > 0 && (
              <div className="order-items">
                <strong>Позиции:</strong>
                {createForm.items.map((i) => (
                  <div key={i.product_id} className="order-item-row">
                    <span>{i.product_name}</span>
                    <input type="number" min={1} value={i.quantity} onChange={(e) => updateItem(i.product_id, 'quantity', e.target.value)} style={{ width: 60 }} />
                    <input type="number" step="0.01" value={i.price} onChange={(e) => updateItem(i.product_id, 'price', e.target.value)} style={{ width: 80 }} />
                    <span>{parseFloat(i.price) * i.quantity} ₽</span>
                    <button type="button" className="btn-sm btn-danger" onClick={() => removeItem(i.product_id)}>×</button>
                  </div>
                ))}
                <p className="order-total">Итого: {totalSum.toFixed(2)} ₽</p>
              </div>
            )}
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="btn" onClick={() => setShowCreate(false)}>Отмена</button>
              <button type="submit" className="btn btn-primary">Создать заказ</button>
            </div>
          </form>
        </Modal>
      )}

      {detailOrder && (
        <Modal title={`Заказ #${detailOrder.id}`} onClose={() => setDetailOrder(null)}>
          <p><strong>Аптека:</strong> {pharmacies.find((p) => p.id === detailOrder.pharmacy_id)?.name}</p>
          <p><strong>Сумма:</strong> {detailOrder.total} ₽</p>
          <p><strong>Статус:</strong> {detailOrder.status}</p>
          {detailOrder.items?.length > 0 && (
            <div className="order-detail-items">
              <strong>Позиции (история продаж):</strong>
              {detailOrder.items.map((i, idx) => (
                <div key={idx} className="order-detail-item">
                  <span>{i.product_name ?? `Товар ${i.product_id}`}</span> — {i.quantity} × {i.price} ₽
                  {(i.prescription_doctor || i.prescription_number) && (
                    <div className="order-item-prescription">Рецепт: {i.prescription_doctor ?? '—'}, дата: {i.prescription_date ?? '—'}, № {i.prescription_number ?? '—'}</div>
                  )}
                </div>
              ))}
            </div>
          )}
          <button className="btn" style={{ marginTop: 10, marginRight: 8 }} onClick={() => {
            const phName = pharmacies.find((p) => p.id === detailOrder.pharmacy_id)?.name ?? ''
            const rows = detailOrder.items.map((i) =>
              `<tr><td>${i.product_name ?? `Товар #${i.product_id}`}</td><td class="right">${i.quantity}</td><td class="right">${i.price} ₽</td><td class="right">${(parseFloat(i.price) * i.quantity).toFixed(2)} ₽</td></tr>`
            ).join('')
            printHtml(`Накладная #${detailOrder.id}`, `
              <h1>Товарная накладная №${detailOrder.id}</h1>
              <p class="meta">${phName} | ${new Date(detailOrder.created_at).toLocaleString('ru')}</p>
              <table><thead><tr><th>Товар</th><th class="right">Кол.</th><th class="right">Цена</th><th class="right">Сумма</th></tr></thead><tbody>${rows}</tbody></table>
              <p class="total">Итого: ${detailOrder.total} ₽</p>
              <div class="signature"><div>Отпустил</div><div>Получил</div></div>
            `)
          }}>Печать накладной</button>
          {detailOrder.status === 'completed' && (
            <button className="btn btn-danger" style={{ marginTop: 10 }} onClick={async () => {
              const ok = await confirmDialog.confirm({ title: 'Возврат средств', message: `Оформить возврат по заказу #${detailOrder.id} на сумму ${detailOrder.total} ₽? Остатки товаров будут восстановлены.`, confirmLabel: 'Оформить возврат', cancelLabel: 'Отмена', danger: true })
              if (ok) {
                try { await changeStatus(detailOrder.id, 'cancelled'); setDetailOrder(null); loadOrders(undefined, true); await confirmDialog.alert('Возврат оформлен. Остатки восстановлены.', 'Готово') }
                catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка возврата', 'Ошибка') }
              }
            }}>Возврат средств</button>
          )}
        </Modal>
      )}
    </div>
  )
}
