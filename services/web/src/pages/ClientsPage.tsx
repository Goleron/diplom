import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateClientForm } from '../lib/validation'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import EmptyState from '../components/EmptyState'
import { useConfirm } from '../contexts/ConfirmContext'
import { useSort } from '../hooks/useSort'
import '../styles/forms.css'
import './ClientsPage.css'

interface Client {
  id: number
  full_name: string
  phone: string | null
  email: string | null
}

interface ClientOrder {
  id: number
  pharmacy_id: number
  total: string
  status: string
  created_at: string
}

const PAGE_SIZE = 20
const emptyForm = { full_name: '', phone: '', email: '' }

export default function ClientsPage() {
  const confirmDialog = useConfirm()
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Client | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [historyClient, setHistoryClient] = useState<Client | null>(null)
  const [clientOrders, setClientOrders] = useState<ClientOrder[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const { sorted, toggle, indicator } = useSort(clients)

  const load = (isRefresh = false) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    params.set('limit', String(PAGE_SIZE))
    params.set('offset', String((page - 1) * PAGE_SIZE))
    if (isRefresh) setRefreshing(true); else setLoading(true)
    api<{ data: Client[]; total?: number }>(`/clients?${params}`)
      .then((res) => { setClients(res.data); if (res.total !== undefined) setTotal(res.total) })
      .finally(() => { setLoading(false); setRefreshing(false) })
  }

  useEffect(() => { load() }, [page])
  useEffect(() => {
    setPage(1)
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
  }, [search])

  const openCreate = () => { setForm(emptyForm); setError(''); setModal('create') }
  const openEdit = (c: Client) => {
    setForm({ full_name: c.full_name, phone: c.phone ?? '', email: c.email ?? '' })
    setEditing(c); setError(''); setModal('edit')
  }
  const closeModal = () => { setModal(null); setEditing(null) }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const validationError = validateClientForm(form)
    if (validationError) { setError(validationError); return }
    try {
      const body = { ...form, phone: form.phone || undefined, email: form.email || undefined }
      if (modal === 'create') await api('/clients', { method: 'POST', body: JSON.stringify(body) })
      else if (editing) await api(`/clients/${editing.id}`, { method: 'PATCH', body: JSON.stringify(body) })
      closeModal(); load(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Ошибка') }
  }

  const openHistory = async (c: Client) => {
    setHistoryClient(c); setHistoryLoading(true)
    try {
      const res = await api<{ data: ClientOrder[] }>(`/clients/${c.id}/orders`)
      setClientOrders(res.data ?? [])
    } catch { setClientOrders([]) }
    finally { setHistoryLoading(false) }
  }

  const handleDelete = async (c: Client) => {
    const ok = await confirmDialog.confirm({ title: 'Удаление клиента', message: `Удалить клиента «${c.full_name}»? Это действие нельзя отменить.`, confirmLabel: 'Удалить', cancelLabel: 'Отмена', danger: true })
    if (!ok) return
    try { await api(`/clients/${c.id}`, { method: 'DELETE' }); load(true); await confirmDialog.alert('Клиент удалён.', 'Готово') }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка удаления', 'Ошибка') }
  }

  if (loading && clients.length === 0) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Клиенты</h1>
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
              <th className="sortable" onClick={() => toggle('full_name')}>ФИО{indicator('full_name')}</th>
              <th>Телефон</th>
              <th>Email</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.full_name}</td>
                <td>{c.phone ?? '—'}</td>
                <td>{c.email ?? '—'}</td>
                <td className="actions">
                  <button className="btn-sm" onClick={() => openHistory(c)}>История</button>
                  <button className="btn-sm" onClick={() => openEdit(c)}>Изменить</button>
                  <button className="btn-sm btn-danger" onClick={() => handleDelete(c)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {clients.length === 0 && !loading && <EmptyState message="Нет клиентов" icon="👥" />}
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      {historyClient && (
        <Modal title={`История покупок: ${historyClient.full_name}`} onClose={() => setHistoryClient(null)}>
          {historyLoading ? <p>Загрузка...</p> : clientOrders.length === 0 ? (
            <EmptyState message="У клиента нет заказов" icon="🛒" />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>№</th><th>Сумма</th><th>Статус</th><th>Дата</th></tr></thead>
                <tbody>
                  {clientOrders.map((o) => (
                    <tr key={o.id}>
                      <td>{o.id}</td>
                      <td>{o.total} ₽</td>
                      <td><span className={`status status-${o.status}`}>{o.status}</span></td>
                      <td>{new Date(o.created_at).toLocaleString('ru')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p style={{ marginTop: 8, fontWeight: 600 }}>
                Всего заказов: {clientOrders.length}, на сумму: {clientOrders.filter(o => o.status === 'completed').reduce((s, o) => s + parseFloat(o.total), 0).toFixed(2)} ₽
              </p>
            </div>
          )}
        </Modal>
      )}

      {modal && (
        <Modal title={modal === 'create' ? 'Новый клиент' : 'Редактировать клиента'} onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>ФИО *</label>
              <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Телефон</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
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
