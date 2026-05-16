import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../lib/api'
import Modal from '../components/Modal'
import { useConfirm } from '../contexts/ConfirmContext'
import { getRoleLabel } from '../config/roles'
import '../styles/forms.css'
import './UsersAdminPage.css'

interface LayoutContext {
  user?: { roleSlug: string }
}

interface UserRow {
  id: number
  email: string
  full_name: string
  role_id: number
  role_slug: string
  is_active: boolean
}

interface Role {
  id: number
  slug: string
  name: string
}

const emptyCreate = { email: '', password: '', full_name: '', role_id: 0 }
const emptyEdit = { full_name: '', role_id: 0, password: '' }

export default function UsersAdminPage() {
  const { user } = useOutletContext<LayoutContext>()
  const [users, setUsers] = useState<UserRow[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<UserRow | null>(null)
  const [createForm, setCreateForm] = useState(emptyCreate)
  const [editForm, setEditForm] = useState(emptyEdit)
  const [error, setError] = useState('')
  const confirmDialog = useConfirm()

  const load = () => {
    setLoading(true)
    api<{ data: UserRow[] }>('/users')
      .then((res) => setUsers(res.data ?? []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
    api<{ data: Role[] }>('/roles')
      .then((res) => setRoles(res.data ?? []))
      .catch(() => setRoles([]))
  }, [])

  const openCreate = () => {
    setCreateForm({ ...emptyCreate, role_id: roles[0]?.id ?? 0 })
    setError('')
    setModal('create')
  }

  const openEdit = (u: UserRow) => {
    setEditing(u)
    setEditForm({ full_name: u.full_name, role_id: u.role_id, password: '' })
    setError('')
    setModal('edit')
  }

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!createForm.email?.trim() || !createForm.full_name?.trim() || !createForm.password || createForm.password.length < 6) {
      setError('Заполните все поля. Пароль не менее 6 символов.')
      return
    }
    if (!createForm.role_id) {
      setError('Выберите роль')
      return
    }
    try {
      await api('/users', {
        method: 'POST',
        body: JSON.stringify(createForm),
      })
      setModal(null)
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка создания')
    }
  }

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setError('')
    if (!editForm.full_name?.trim()) {
      setError('Укажите ФИО')
      return
    }
    try {
      const body: { full_name: string; role_id: number; password?: string } = {
        full_name: editForm.full_name.trim(),
        role_id: editForm.role_id,
      }
      if (editForm.password?.trim() && editForm.password.length >= 6) {
        body.password = editForm.password
      }
      await api(`/users/${editing.id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      setModal(null)
      setEditing(null)
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка сохранения')
    }
  }

  const handleDelete = async (u: UserRow) => {
    const ok = await confirmDialog.confirm({
      title: 'Удаление учётной записи',
      message: `Удалить пользователя ${u.email}?`,
      confirmLabel: 'Удалить',
      cancelLabel: 'Отмена',
      danger: true,
    })
    if (!ok) return
    try {
      await api(`/users/${u.id}`, { method: 'DELETE' })
      load()
      await confirmDialog.alert('Пользователь удалён.', 'Готово')
    } catch (e) {
      await confirmDialog.alert(e instanceof Error ? e.message : 'Ошибка удаления', 'Ошибка')
    }
  }

  if (user?.roleSlug !== 'admin') {
    return <div className="page-error">Доступ только для администратора</div>
  }

  if (loading) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page users-admin-page">
      <div className="page-header">
        <h1>Учётные записи</h1>
        <button type="button" className="btn btn-primary" onClick={openCreate}>+ Добавить пользователя</button>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Email</th>
              <th>ФИО</th>
              <th>Роль</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.email}</td>
                <td>{u.full_name}</td>
                <td>{getRoleLabel(u.role_slug)}</td>
                <td><span className={u.is_active ? 'status status-active' : 'status status-inactive'}>{u.is_active ? 'Активен' : 'Неактивен'}</span></td>
                <td className="actions">
                  <button type="button" className="btn-sm" onClick={() => openEdit(u)}>Изменить</button>
                  <button type="button" className="btn-sm btn-danger" onClick={() => handleDelete(u)}>Удалить</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal === 'create' && (
        <Modal title="Новый пользователь" onClose={() => setModal(null)}>
          <form onSubmit={submitCreate}>
            <div className="form-group">
              <label>Email *</label>
              <input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Пароль * (не менее 6 символов)</label>
              <input type="password" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} minLength={6} required />
            </div>
            <div className="form-group">
              <label>ФИО *</label>
              <input value={createForm.full_name} onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Роль *</label>
              <select value={createForm.role_id} onChange={(e) => setCreateForm({ ...createForm, role_id: Number(e.target.value) })}>
                <option value={0}>— Выберите —</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="btn" onClick={() => setModal(null)}>Отмена</button>
              <button type="submit" className="btn btn-primary">Создать</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'edit' && editing && (
        <Modal title={`Редактировать: ${editing.email}`} onClose={() => { setModal(null); setEditing(null) }}>
          <form onSubmit={submitEdit}>
            <div className="form-group">
              <label>ФИО *</label>
              <input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Роль *</label>
              <select value={editForm.role_id} onChange={(e) => setEditForm({ ...editForm, role_id: Number(e.target.value) })}>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Новый пароль (оставьте пустым, чтобы не менять)</label>
              <input type="password" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} minLength={6} placeholder="Не менее 6 символов" />
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="btn" onClick={() => { setModal(null); setEditing(null) }}>Отмена</button>
              <button type="submit" className="btn btn-primary">Сохранить</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
