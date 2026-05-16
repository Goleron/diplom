import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../lib/api'
import { validateProductForm } from '../lib/validation'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import EmptyState from '../components/EmptyState'
import { useConfirm } from '../contexts/ConfirmContext'
import { useSort } from '../hooks/useSort'
import '../styles/forms.css'
import './ProductsPage.css'

interface Product {
  id: number
  name: string
  barcode: string
  unit: string
  default_price: string
  requires_prescription?: boolean
}

const PAGE_SIZE = 20
const emptyForm = { name: '', barcode: '', unit: 'шт.', default_price: '', requires_prescription: false }

interface LayoutContext {
  user?: { roleSlug: string }
}

export default function ProductsPage() {
  const { user } = useOutletContext<LayoutContext>()
  const confirmDialog = useConfirm()
  const [products, setProducts] = useState<Product[]>([])
  const role = user?.roleSlug
  const canEditProducts = role === 'provisor' || role === 'senior_provisor' || role === 'admin' || role === 'manager' || role === 'rga'
  const canCreateOrDeleteProducts = role === 'senior_provisor' || role === 'admin' || role === 'manager' || role === 'rga'
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [filterPrescription, setFilterPrescription] = useState<'' | 'true' | 'false'>('')
  const { sorted, toggle, indicator } = useSort(products)

  const load = (isRefresh = false) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('limit', String(PAGE_SIZE))
    params.set('offset', String((page - 1) * PAGE_SIZE))
    const q = params.toString() ? `?${params}` : ''
    if (isRefresh) setRefreshing(true); else setLoading(true)
    setError('')
    api<{ data: Product[]; total?: number }>(`/products${q}`)
      .then((res) => {
        let items = Array.isArray(res?.data) ? res.data : []
        if (filterPrescription === 'true') items = items.filter((p) => p.requires_prescription)
        else if (filterPrescription === 'false') items = items.filter((p) => !p.requires_prescription)
        setProducts(items)
        if (res.total !== undefined) setTotal(res.total)
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки')
        setProducts([])
      })
      .finally(() => { setLoading(false); setRefreshing(false) })
  }

  useEffect(() => { load() }, [page])
  useEffect(() => {
    setPage(1)
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
  }, [search, filterPrescription])

  const openCreate = () => { setForm(emptyForm); setError(''); setModal('create') }
  const openEdit = (p: Product) => {
    setForm({ name: p.name, barcode: p.barcode, unit: p.unit, default_price: p.default_price, requires_prescription: p.requires_prescription ?? false })
    setEditing(p); setError(''); setModal('edit')
  }
  const closeModal = () => { setModal(null); setEditing(null) }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const validationError = validateProductForm({ ...form, default_price: form.default_price || '0' })
    if (validationError) { setError(validationError); return }
    try {
      const body = { ...form, default_price: form.default_price || '0', requires_prescription: form.requires_prescription ?? false }
      if (modal === 'create') await api('/products', { method: 'POST', body: JSON.stringify(body) })
      else if (editing) await api(`/products/${editing.id}`, { method: 'PATCH', body: JSON.stringify(body) })
      closeModal(); load(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Ошибка') }
  }

  const handleDelete = async (p: Product) => {
    const ok = await confirmDialog.confirm({ title: 'Удаление товара', message: `Удалить товар «${p.name}»?`, confirmLabel: 'Удалить', cancelLabel: 'Отмена', danger: true })
    if (!ok) return
    try { await api(`/products/${p.id}`, { method: 'DELETE' }); load(true); await confirmDialog.alert('Товар удалён.', 'Готово') }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка удаления', 'Ошибка') }
  }

  if (loading && products.length === 0) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Товары</h1>
        <div className="header-actions">
          <input type="search" placeholder="Поиск..." value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" />
          <select value={filterPrescription} onChange={(e) => setFilterPrescription(e.target.value as '' | 'true' | 'false')} className="search-input" style={{ maxWidth: 180 }}>
            <option value="">Все товары</option>
            <option value="true">Рецептурные</option>
            <option value="false">Безрецептурные</option>
          </select>
          {canCreateOrDeleteProducts && <button className="btn btn-primary" onClick={openCreate}>+ Добавить</button>}
        </div>
      </div>
      {error && <p className="form-error">{error}</p>}
      {refreshing && <div className="refresh-bar" />}
      <div className={`table-wrap${refreshing ? ' table-refreshing' : ''}`}>
        <table className="data-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggle('id')}>ID{indicator('id')}</th>
              <th className="sortable" onClick={() => toggle('name')}>Название{indicator('name')}</th>
              <th className="sortable" onClick={() => toggle('barcode')}>Штрихкод{indicator('barcode')}</th>
              <th>Ед.</th>
              <th className="sortable" onClick={() => toggle('default_price')}>Цена{indicator('default_price')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.name}{p.requires_prescription ? ' 💊' : ''}</td>
                <td>{p.barcode}</td>
                <td>{p.unit}</td>
                <td>{p.default_price} ₽</td>
                <td className="actions">
                  {canEditProducts && <button className="btn-sm" onClick={() => openEdit(p)}>Изменить</button>}
                  {canCreateOrDeleteProducts && <button className="btn-sm btn-danger" onClick={() => handleDelete(p)}>Удалить</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {products.length === 0 && !loading && <EmptyState message="Нет товаров" icon="📦" />}
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      {modal && (
        <Modal title={modal === 'create' ? 'Новый товар' : 'Редактировать товар'} onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Название *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Штрихкод *</label>
              <input value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Единица</label>
              <input value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} placeholder="шт." />
            </div>
            <div className="form-group">
              <label>Цена по умолчанию</label>
              <input type="number" step="0.01" value={form.default_price} onChange={(e) => setForm({ ...form, default_price: e.target.value })} />
            </div>
            {canCreateOrDeleteProducts && (
              <div className="form-group form-group-checkbox">
                <label>
                  <input type="checkbox" checked={form.requires_prescription ?? false} onChange={(e) => setForm({ ...form, requires_prescription: e.target.checked })} />
                  Рецептурный товар (отпуск только по рецепту)
                </label>
              </div>
            )}
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="btn" onClick={closeModal}>Отмена</button>
              <button type="submit" className="btn btn-primary">Сохранить</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
