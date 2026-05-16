import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateEmployeeForm } from '../lib/validation'
import { ROLE_LABELS } from '../config/roles'
import Modal from '../components/Modal'
import Pagination from '../components/Pagination'
import EmptyState from '../components/EmptyState'
import { useConfirm } from '../contexts/ConfirmContext'
import { useSort } from '../hooks/useSort'
import '../styles/forms.css'
import './EmployeesPage.css'

interface Employee {
  id: number
  full_name: string
  role_slug: string
  phone: string | null
  is_active: boolean
}

interface Pharmacy {
  id: number
  name: string
}

const EMPLOYEE_ROLE_OPTIONS = [
  'pharmacist', 'provisor', 'senior_provisor', 'cashier', 'rga',
] as const

const ROLE_OPTIONS = EMPLOYEE_ROLE_OPTIONS.map((value) => ({
  value, label: ROLE_LABELS[value] ?? value,
}))

const PAGE_SIZE = 20
const emptyForm = { full_name: '', role_slug: 'pharmacist', phone: '', is_active: true }

export default function EmployeesPage() {
  const confirmDialog = useConfirm()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [modal, setModal] = useState<'create' | 'edit' | 'pharmacies' | null>(null)
  const [editing, setEditing] = useState<Employee | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [filterRole, setFilterRole] = useState('')
  const [filterActive, setFilterActive] = useState<'' | 'true' | 'false'>('')
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [employeePharmacies, setEmployeePharmacies] = useState<number[]>([])
  const [assignPharmacyId, setAssignPharmacyId] = useState('')
  const { sorted, toggle, indicator } = useSort(employees)

  const load = (isRefresh = false) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (filterRole) params.set('role_slug', filterRole)
    if (filterActive) params.set('is_active', filterActive)
    params.set('limit', String(PAGE_SIZE))
    params.set('offset', String((page - 1) * PAGE_SIZE))
    if (isRefresh) setRefreshing(true); else setLoading(true)
    api<{ data: Employee[]; total?: number }>(`/employees?${params}`)
      .then((res) => { setEmployees(res.data); if (res.total !== undefined) setTotal(res.total) })
      .finally(() => { setLoading(false); setRefreshing(false) })
  }

  useEffect(() => { load() }, [page])
  useEffect(() => {
    setPage(1)
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
  }, [search, filterRole, filterActive])

  const openCreate = () => { setForm(emptyForm); setError(''); setModal('create') }
  const openEdit = (e: Employee) => {
    setForm({ full_name: e.full_name, role_slug: e.role_slug, phone: e.phone ?? '', is_active: e.is_active })
    setEditing(e); setError(''); setModal('edit')
  }

  const openPharmacies = async (emp: Employee) => {
    setEditing(emp); setAssignPharmacyId('')
    api<{ data: Pharmacy[] }>('/pharmacies').then((res) => setPharmacies(res.data))
    api<{ pharmacy_ids: number[] }>(`/employees/${emp.id}/pharmacies`).then((res) => setEmployeePharmacies(res.pharmacy_ids))
    setModal('pharmacies')
  }

  const closeModal = () => { setModal(null); setEditing(null) }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('')
    const validationError = validateEmployeeForm(form)
    if (validationError) { setError(validationError); return }
    try {
      const body = { full_name: form.full_name, role_slug: form.role_slug, phone: form.phone || undefined, is_active: form.is_active }
      if (modal === 'create') await api('/employees', { method: 'POST', body: JSON.stringify(body) })
      else if (editing) await api(`/employees/${editing.id}`, { method: 'PATCH', body: JSON.stringify(body) })
      closeModal(); load(true)
    } catch (err) { setError(err instanceof Error ? err.message : 'Ошибка') }
  }

  const handleAssign = async () => {
    if (!editing || !assignPharmacyId) return
    try {
      await api(`/employees/${editing.id}/assign`, { method: 'POST', body: JSON.stringify({ pharmacy_id: Number(assignPharmacyId) }) })
      setEmployeePharmacies((prev) => prev.includes(Number(assignPharmacyId)) ? prev : [...prev, Number(assignPharmacyId)])
      setAssignPharmacyId('')
    } catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка привязки', 'Ошибка') }
  }

  const handleUnassign = async (pharmacyId: number) => {
    if (!editing) return
    const ok = await confirmDialog.confirm({ title: 'Отвязать от аптеки', message: 'Убрать сотрудника из этой аптеки?', confirmLabel: 'Отвязать', cancelLabel: 'Отмена' })
    if (!ok) return
    try { await api(`/employees/${editing.id}/pharmacies/${pharmacyId}`, { method: 'DELETE' }); setEmployeePharmacies((prev) => prev.filter((id) => id !== pharmacyId)) }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка') }
  }

  const handleDelete = async (emp: Employee) => {
    const ok = await confirmDialog.confirm({ title: 'Удаление сотрудника', message: `Удалить сотрудника «${emp.full_name}»?`, confirmLabel: 'Удалить', cancelLabel: 'Отмена', danger: true })
    if (!ok) return
    try { await api(`/employees/${emp.id}`, { method: 'DELETE' }); load(true); await confirmDialog.alert('Сотрудник удалён.', 'Готово') }
    catch (err) { await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка удаления', 'Ошибка') }
  }

  if (loading && employees.length === 0) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Сотрудники</h1>
        <div className="header-actions">
          <input type="search" placeholder="Поиск..." value={search} onChange={(e) => setSearch(e.target.value)} className="search-input" />
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="search-input" style={{ maxWidth: 180 }}>
            <option value="">Все роли</option>
            {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
          <select value={filterActive} onChange={(e) => setFilterActive(e.target.value as '' | 'true' | 'false')} className="search-input" style={{ maxWidth: 150 }}>
            <option value="">Все</option>
            <option value="true">Активные</option>
            <option value="false">Неактивные</option>
          </select>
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
              <th className="sortable" onClick={() => toggle('role_slug')}>Роль{indicator('role_slug')}</th>
              <th>Телефон</th>
              <th>Активен</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((emp) => (
              <tr key={emp.id}>
                <td>{emp.id}</td>
                <td>{emp.full_name}</td>
                <td>{ROLE_LABELS[emp.role_slug] ?? emp.role_slug}</td>
                <td>{emp.phone ?? '—'}</td>
                <td>{emp.is_active ? 'Да' : 'Нет'}</td>
                <td className="actions">
                  <button className="btn-sm" onClick={() => openEdit(emp)}>Изменить</button>
                  <button className="btn-sm" onClick={() => openPharmacies(emp)}>Аптеки</button>
                  <button className="btn-sm btn-danger" onClick={() => handleDelete(emp)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {employees.length === 0 && !loading && <EmptyState message="Нет сотрудников" icon="👤" />}
      </div>
      <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />

      {(modal === 'create' || modal === 'edit') && (
        <Modal title={modal === 'create' ? 'Новый сотрудник' : 'Редактировать сотрудника'} onClose={closeModal}>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>ФИО *</label>
              <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Роль</label>
              <select value={form.role_slug} onChange={(e) => setForm({ ...form, role_slug: e.target.value })}>
                {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Телефон</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            {modal === 'edit' && (
              <div className="form-group form-checkbox">
                <label>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                  Активен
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

      {modal === 'pharmacies' && editing && (
        <Modal title={`Аптеки: ${editing.full_name}`} onClose={closeModal}>
          <div className="pharmacies-assign">
            <div className="form-group">
              <label>Добавить аптеку</label>
              <div className="assign-row">
                <select value={assignPharmacyId} onChange={(e) => setAssignPharmacyId(e.target.value)}>
                  <option value="">— выбрать —</option>
                  {pharmacies.filter((p) => !employeePharmacies.includes(p.id)).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <button type="button" className="btn btn-primary" onClick={handleAssign}>Добавить</button>
              </div>
            </div>
            <div className="pharmacies-list">
              <strong>Привязанные аптеки:</strong>
              <ul>
                {employeePharmacies.map((pid) => {
                  const p = pharmacies.find((x) => x.id === pid)
                  return (
                    <li key={pid}>
                      {p?.name ?? `#${pid}`}
                      <button type="button" className="btn-sm btn-danger" onClick={() => handleUnassign(pid)}>Отвязать</button>
                    </li>
                  )
                })}
                {employeePharmacies.length === 0 && <li className="muted">Нет привязанных аптек</li>}
              </ul>
            </div>
          </div>
          <div className="form-actions">
            <button type="button" className="btn" onClick={closeModal}>Закрыть</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
