import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { api } from '../lib/api'
import { validatePharmacyForm } from '../lib/validation'
import Modal from '../components/Modal'
import { useConfirm } from '../contexts/ConfirmContext'
import '../styles/forms.css'
import './PharmaciesPage.css'

interface Pharmacy {
  id: number
  name: string
  address: string | null
  city: string | null
  phone: string | null
  working_hours: string | null
  status: string
}

interface BalanceItem {
  pharmacy_id: number
  product_id: number
  quantity: number
  shelf: string | null
  product_name?: string
  product_barcode?: string
}

interface LowStockItem {
  product_id: number
  quantity: number
  product_name: string
  product_barcode: string | null
}

const emptyForm = {
  name: '',
  address: '',
  city: '',
  phone: '',
  working_hours: '',
  status: 'active',
}

interface LayoutContext {
  user?: { roleSlug: string }
}

export default function PharmaciesPage() {
  const { user } = useOutletContext<LayoutContext>()
  const confirmDialog = useConfirm()
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [editing, setEditing] = useState<Pharmacy | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [balancePharmacy, setBalancePharmacy] = useState<Pharmacy | null>(null)
  const [balanceData, setBalanceData] = useState<BalanceItem[]>([])
  const [lowStockData, setLowStockData] = useState<LowStockItem[]>([])

  const [search, setSearch] = useState('')
  const isRga = user?.roleSlug === 'rga'

  const load = () => {
    setLoading(true)
    if (isRga) {
      api<{ data: Pharmacy[] }>('/users/me/pharmacies')
        .then((res) => setPharmacies(Array.isArray(res?.data) ? res.data : []))
        .catch(() => setPharmacies([]))
        .finally(() => setLoading(false))
    } else {
      const q = search ? `?search=${encodeURIComponent(search)}` : ''
      api<{ data: Pharmacy[] }>(`/pharmacies${q}`)
        .then((res) => setPharmacies(res.data))
        .finally(() => setLoading(false))
    }
  }

  useEffect(() => {
    load()
  }, [isRga])

  useEffect(() => {
    if (isRga) return
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [search, isRga])

  const openCreate = () => {
    setForm(emptyForm)
    setError('')
    setModal('create')
  }

  const openEdit = (p: Pharmacy) => {
    setForm({
      name: p.name,
      address: p.address ?? '',
      city: p.city ?? '',
      phone: p.phone ?? '',
      working_hours: p.working_hours ?? '',
      status: p.status,
    })
    setEditing(p)
    setError('')
    setModal('edit')
  }

  const closeModal = () => {
    setModal(null)
    setEditing(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const validationError = validatePharmacyForm(form)
    if (validationError) {
      setError(validationError)
      return
    }
    try {
      if (modal === 'create') {
        await api('/pharmacies', {
          method: 'POST',
          body: JSON.stringify(form),
        })
      } else if (editing) {
        await api(`/pharmacies/${editing.id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        })
      }
      closeModal()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка')
    }
  }

  const openBalance = async (p: Pharmacy) => {
    setBalancePharmacy(p)
    const [balRes, lowRes] = await Promise.all([
      api<{ data: BalanceItem[] }>(`/pharmacies/${p.id}/balance`),
      api<{ data: LowStockItem[] }>(`/pharmacies/${p.id}/low-stock?threshold=5`).catch(() => ({ data: [] as LowStockItem[] })),
    ])
    setBalanceData(balRes.data)
    setLowStockData(lowRes.data)
  }

  const handleDelete = async (p: Pharmacy) => {
    const ok = await confirmDialog.confirm({
      title: 'Удаление аптеки',
      message: `Удалить аптеку «${p.name}»? Это действие нельзя отменить.`,
      confirmLabel: 'Удалить',
      cancelLabel: 'Отмена',
      danger: true,
    })
    if (!ok) return
    try {
      await api(`/pharmacies/${p.id}`, { method: 'DELETE' })
      load()
      await confirmDialog.alert('Аптека удалена.', 'Готово')
    } catch (err) {
      await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка удаления', 'Ошибка')
    }
  }

  if (loading) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>{isRga ? 'Мои аптеки' : 'Аптеки'}</h1>
        <div className="header-actions">
          {!isRga && (
            <>
              <input
                type="search"
                placeholder="Поиск..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="search-input"
              />
              <button className="btn btn-primary" onClick={openCreate}>+ Добавить</button>
            </>
          )}
        </div>
      </div>
      {isRga && pharmacies.length === 0 && !loading && (
        <p className="form-hint">
          Ваши аптеки появятся здесь после того, как администратор применит миграцию 003 (столбец user_id в таблице employees), создаст сотрудника с ролью РГА и привяжет вашу учётную запись к нему (и назначит аптеки через pharmacy_employees).
        </p>
      )}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Название</th>
              <th>Адрес</th>
              <th>Город</th>
              <th>Телефон</th>
              <th>Статус</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {pharmacies.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.name}</td>
                <td>{p.address ?? '—'}</td>
                <td>{p.city ?? '—'}</td>
                <td>{p.phone ?? '—'}</td>
                <td><span className={`status status-${p.status}`}>{p.status}</span></td>
                <td className="actions">
                  <Link to={`/pharmacies/${p.id}/dashboard`} className="btn-sm btn-link">Дашборд</Link>
                  <button className="btn-sm" onClick={() => openBalance(p)}>Остатки</button>
                  {!isRga && (
                    <>
                      <button className="btn-sm" onClick={() => openEdit(p)}>Изменить</button>
                      <button className="btn-sm btn-danger" onClick={() => handleDelete(p)}>Удалить</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modal && (
        <Modal
          title={modal === 'create' ? 'Новая аптека' : 'Редактировать аптеку'}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Название *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Адрес</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Город</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Телефон</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Режим работы</label>
              <input
                value={form.working_hours}
                onChange={(e) => setForm({ ...form, working_hours: e.target.value })}
                placeholder="8:00–22:00"
              />
            </div>
            <div className="form-group">
              <label>Статус</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="form-actions">
              <button type="button" className="btn" onClick={closeModal}>Отмена</button>
              <button type="submit" className="btn btn-primary">Сохранить</button>
            </div>
          </form>
        </Modal>
      )}

      {balancePharmacy && (
        <Modal title={`Остатки: ${balancePharmacy.name}`} onClose={() => { setBalancePharmacy(null); setLowStockData([]) }}>
          {lowStockData.length > 0 && (
            <div style={{ background: '#fef3cd', border: '1px solid #ffc107', borderRadius: 6, padding: '10px 14px', marginBottom: 14 }}>
              <strong style={{ color: '#856404' }}>Низкий остаток ({lowStockData.length} поз.):</strong>
              <ul style={{ margin: '6px 0 0', paddingLeft: 20, color: '#856404', fontSize: 13 }}>
                {lowStockData.slice(0, 10).map((item) => (
                  <li key={item.product_id}>
                    {item.product_name} — <strong>{item.quantity} шт.</strong>
                  </li>
                ))}
                {lowStockData.length > 10 && <li>...и ещё {lowStockData.length - 10}</li>}
              </ul>
            </div>
          )}
          <div className="balance-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Штрихкод</th>
                  <th>Количество</th>
                  <th>Полка</th>
                </tr>
              </thead>
              <tbody>
                {balanceData.map((b) => (
                  <tr key={b.product_id} style={b.quantity <= 5 ? { background: '#fff3cd' } : undefined}>
                    <td>{b.product_name ?? b.product_id}</td>
                    <td>{b.product_barcode ?? '—'}</td>
                    <td>{b.quantity}</td>
                    <td>{b.shelf ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  )
}
