import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateSupplierForm } from '../lib/validation'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import EmptyState from '../components/EmptyState'
import { useConfirm } from '../contexts/ConfirmContext'
import { useSort } from '../hooks/useSort'
import '../styles/forms.css'
import './SuppliersPage.css'

interface Supplier {
  id: number
  name: string
  inn: string | null
  phone: string | null
  contact_name: string | null
}

const PAGE_SIZE = 20
const emptyForm = { name: '', inn: '', phone: '', contact_name: '' }

export default function SuppliersPage() {
  const confirmDialog = useConfirm()
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Supplier | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const { sorted, toggle, indicator } = useSort(suppliers)

  const load = (isRefresh = false) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('limit', String(PAGE_SIZE))
    params.set('offset', String((page - 1) * PAGE_SIZE))
    if (isRefresh) setRefreshing(true); else setLoading(true)
    api<{ data: Supplier[]; total?: number }>(`/suppliers?${params}`)
      .then((res) => { setSuppliers(res.data); if (res.total !== undefined) setTotal(res.total) })
      .finally(() => { setLoading(false); setRefreshing(false) })
  }

  useEffect(() => { load() }, [page])
  useEffect(() => {
    setPage(1)
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
  }, [search])

  const openCreate = () => { setForm(emptyForm); setError(''); setModal('create') }
  const openEdit = (s: Supplier) => {
    setForm({ name: s.name, inn: s.inn ?? '', phone: s.phone ?? '', contact_name: s.contact_name ?? '' })
    setEditing(s); setError(''); setModal('edit')
  }
  const closeModal = () => { setModal(null); setEditing(null) }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const validationError = validateSupplierForm(form)
    if (validationError) { setError(validationError); return }
    try {
      const body = { name: form.name, inn: form.inn || undefined, phone: form.phone || undefined, contact_name: form.contact_name || undefined }
      if (modal === 'create') await api('/suppliers', { method: 'POST', body: JSON.stringify(body) })
      else if (editing) await api(`/suppliers/${editing.id}`, { method: 'PATCH', body: JSON.stringify(body) })
      closeModal(); load(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Ошибка') }
  }

  const handleDelete = async (s: Supplier) => {
    const ok = await confirmDialog.confirm({ title: 'Удаление поставщика', message: `Удалить поставщика «${s.name}»?`, confirmLabel: 'Удалить', cancelLabel: 'Отмена', danger: true })
    if (!ok) return
    try { await api(`/suppliers/${s.id}`, { method: 'DELETE' }); load(true); await confirmDialog.alert('Поставщик удалён.', 'Готово') }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка удаления', 'Ошибка') }
  }

  if (loading && suppliers.length === 0) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Поставщики</h1>
        <div className="header-actions">
          <input type="search" placeholder="Поиск..." value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" />
          <button className="btn btn-primary" onClick={openCreate}>+ Добавить</button>
        </div>
      </div>
      {refreshing && <div className="refresh-bar" />}
      <div className={`table-wrap${refreshing ? ' table-refreshing' : ''}`}>
        <table className="data-table">
          <thead>
            <tr>
              <th className="sortable" onClick={() => toggle('id')}>ID{indicator('id')}</th>
              <th className="sortable" onClick={() => toggle('name')}>Название{indicator('name')}</th>
              <th>ИНН</th>
              <th>Телефон</th>
              <th>Контакт</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{s.name}</td>
                <td>{s.inn ?? '—'}</td>
                <td>{s.phone ?? '—'}</td>
                <td>{s.contact_name ?? '—'}</td>
                <td className="actions">
                  <button className="btn-sm" onClick={() => openEdit(s)}>Изменить</button>
                  <button className="btn-sm btn-danger" onClick={() => handleDelete(s)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {suppliers.length === 0 && !loading && <EmptyState message="Нет поставщиков" icon="🏭" />}
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      {modal && (
        <Modal title={modal === 'create' ? 'Новый поставщик' : 'Редактировать поставщика'} onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Название *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>ИНН</label>
              <input value={form.inn} onChange={(e) => setForm({ ...form, inn: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Телефон</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Контактное лицо</label>
              <input value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
            </div>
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
