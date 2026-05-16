import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../lib/api'
import Modal from '../components/Modal'
import { useConfirm } from '../contexts/ConfirmContext'
import '../styles/forms.css'
import './WarehouseLayoutPage.css'

interface LayoutContext {
  user?: { fullName: string; roleSlug: string }
}

interface Pharmacy {
  id: number
  name: string
}

interface WarehouseSlot {
  id: number
  pharmacy_id: number
  code: string
  zone: string | null
  pick_priority: number
  product_id: number | null
  note: string | null
  product_name?: string | null
  product_barcode?: string | null
  stock_quantity?: number | null
}

interface BalanceRow {
  pharmacy_id: number
  product_id: number
  quantity: number
  shelf: string | null
  product_name?: string
  product_barcode?: string
}

interface ProductSalesStat {
  product_id: number
  product_name: string
  units_sold: number
}

const WRITE_ROLES = new Set(['admin', 'manager', 'provisor', 'senior_provisor', 'rga'])

export default function WarehouseLayoutPage() {
  const { user } = useOutletContext<LayoutContext>()
  const confirmDialog = useConfirm()
  const canWrite = user?.roleSlug != null && WRITE_ROLES.has(user.roleSlug)

  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [pharmacyId, setPharmacyId] = useState<number | ''>('')
  const [slots, setSlots] = useState<WarehouseSlot[]>([])
  const [stats, setStats] = useState<ProductSalesStat[]>([])
  const [statsDays, setStatsDays] = useState(30)
  const [loading, setLoading] = useState(false)
  const [autoDays, setAutoDays] = useState(30)
  const [autoWorking, setAutoWorking] = useState(false)

  const [modal, setModal] = useState<'edit' | 'create' | null>(null)
  const [editSlot, setEditSlot] = useState<WarehouseSlot | null>(null)
  const [balances, setBalances] = useState<BalanceRow[]>([])
  const [formCode, setFormCode] = useState('')
  const [formZone, setFormZone] = useState('')
  const [formPriority, setFormPriority] = useState(100)
  const [formProductId, setFormProductId] = useState<number | '' | null>(null)
  const [formNote, setFormNote] = useState('')

  const loadPharmacies = () => {
    api<{ data: Pharmacy[] }>('/pharmacies').then((res) => setPharmacies(res.data))
  }

  const loadSlots = () => {
    if (!pharmacyId) {
      setSlots([])
      return
    }
    setLoading(true)
    api<{ data: WarehouseSlot[] }>(`/pharmacies/${pharmacyId}/warehouse-slots`)
      .then((res) => setSlots(Array.isArray(res.data) ? res.data : []))
      .catch(async (e) => {
        setSlots([])
        await confirmDialog.alert(e instanceof Error ? e.message : 'Не удалось загрузить слоты', 'Ошибка')
      })
      .finally(() => setLoading(false))
  }

  const loadStats = () => {
    if (!pharmacyId) {
      setStats([])
      return
    }
    api<{ data: ProductSalesStat[] }>(`/pharmacies/${pharmacyId}/warehouse-sales-stats?days=${statsDays}`)
      .then((res) => setStats(Array.isArray(res.data) ? res.data : []))
      .catch(() => setStats([]))
  }

  const loadBalances = () => {
    if (!pharmacyId) {
      setBalances([])
      return
    }
    api<{ data: BalanceRow[] }>(`/pharmacies/${pharmacyId}/balance`)
      .then((res) => setBalances(Array.isArray(res.data) ? res.data : []))
      .catch(() => setBalances([]))
  }

  useEffect(() => {
    loadPharmacies()
  }, [])

  useEffect(() => {
    loadSlots()
    loadStats()
    loadBalances()
  }, [pharmacyId, statsDays])

  const openEdit = (s: WarehouseSlot) => {
    setEditSlot(s)
    setFormCode(s.code)
    setFormZone(s.zone ?? '')
    setFormPriority(s.pick_priority)
    setFormProductId(s.product_id ?? '')
    setFormNote(s.note ?? '')
    setModal('edit')
  }

  const openCreate = () => {
    setEditSlot(null)
    setFormCode('')
    setFormZone('')
    setFormPriority(100)
    setFormProductId('')
    setFormNote('')
    setModal('create')
  }

  const closeModal = () => {
    setModal(null)
    setEditSlot(null)
  }

  const handleSaveEdit = async () => {
    if (!pharmacyId || !editSlot) return
    const body: Record<string, unknown> = {
      code: formCode.trim(),
      zone: formZone.trim() || null,
      pick_priority: formPriority,
      note: formNote.trim() || null,
    }
    if (formProductId === '' || formProductId === null) {
      body.product_id = null
    } else {
      body.product_id = Number(formProductId)
    }
    try {
      await api(`/pharmacies/${pharmacyId}/warehouse-slots/${editSlot.id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      closeModal()
      loadSlots()
      loadBalances()
    } catch (e) {
      await confirmDialog.alert(e instanceof Error ? e.message : 'Ошибка сохранения', 'Ошибка')
    }
  }

  const handleCreate = async () => {
    if (!pharmacyId) return
    if (!formCode.trim()) {
      await confirmDialog.alert('Укажите код слота', 'Проверка')
      return
    }
    try {
      await api(`/pharmacies/${pharmacyId}/warehouse-slots`, {
        method: 'POST',
        body: JSON.stringify({
          code: formCode.trim(),
          zone: formZone.trim() || null,
          pick_priority: formPriority,
          note: formNote.trim() || null,
        }),
      })
      closeModal()
      loadSlots()
    } catch (e) {
      await confirmDialog.alert(e instanceof Error ? e.message : 'Ошибка создания', 'Ошибка')
    }
  }

  const handleAutoAssign = async () => {
    if (!pharmacyId || !canWrite) return
    const ok = await confirmDialog.confirm({
      title: 'Автораскладка',
      message:
        'Свободные слоты будут заполнены товарами с наибольшими продажами за выбранный период (с остатком > 0). Уже занятые слоты не меняются. Продолжить?',
      confirmLabel: 'Заполнить',
      cancelLabel: 'Отмена',
    })
    if (!ok) return
    setAutoWorking(true)
    try {
      const res = await api<{ assigned: number }>(`/pharmacies/${pharmacyId}/warehouse-slots/auto-assign`, {
        method: 'POST',
        body: JSON.stringify({ days: autoDays }),
      })
      await confirmDialog.alert(`Назначено позиций: ${res.assigned ?? 0}`, 'Готово')
      loadSlots()
      loadBalances()
    } catch (e) {
      await confirmDialog.alert(e instanceof Error ? e.message : 'Ошибка', 'Ошибка')
    } finally {
      setAutoWorking(false)
    }
  }

  const productOptions = balances
    .filter((b) => b.quantity > 0)
    .sort((a, b) => (a.product_name ?? '').localeCompare(b.product_name ?? '', 'ru'))

  return (
    <div className="page warehouse-layout-page">
      <div className="page-header">
        <h1>Склад: раскладка по слотам</h1>
        <div className="header-actions warehouse-layout-header">
          <select
            value={pharmacyId}
            onChange={(e) => setPharmacyId(e.target.value ? Number(e.target.value) : '')}
            className="search-input"
          >
            <option value="">— Аптека —</option>
            {pharmacies.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          {canWrite && pharmacyId ? (
            <>
              <button type="button" className="btn btn-primary" onClick={openCreate}>
                + Слот
              </button>
              <label className="warehouse-auto-label">
                <span className="muted">Период (дней)</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  className="search-input warehouse-days-input"
                  value={autoDays}
                  onChange={(e) => setAutoDays(Math.max(1, Math.min(365, Math.floor(Number(e.target.value) || 1))))}
                />
              </label>
              <button
                type="button"
                className="btn"
                onClick={handleAutoAssign}
                disabled={autoWorking}
              >
                {autoWorking ? '…' : 'Авто по продажам'}
              </button>
            </>
          ) : null}
        </div>
      </div>

      <p className="muted warehouse-layout-desc">
        Слот — ячейка хранения (код вроде A1). Приоритет отбора: меньше число — ближе к «горячей» зоне.
        Поле «Полка» в остатках синхронизируется с кодом слота при назначении товара.
      </p>

      {pharmacyId ? (
        <>
          <section className="warehouse-stats-section">
            <div className="warehouse-stats-head">
              <h2>Продажи по SKU (для раскладки)</h2>
              <label className="warehouse-auto-label">
                <span className="muted">Дней</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  className="search-input warehouse-days-input"
                  value={statsDays}
                  onChange={(e) => setStatsDays(Math.max(1, Math.min(365, Math.floor(Number(e.target.value) || 1))))}
                />
              </label>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Товар</th>
                    <th>Шт.</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.slice(0, 15).map((s) => (
                    <tr key={s.product_id}>
                      <td>{s.product_name}</td>
                      <td>{s.units_sold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {stats.length === 0 && <p className="muted">Нет завершённых заказов за период — автопривязка ориентируется на остатки.</p>}
            </div>
          </section>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Код</th>
                  <th>Зона</th>
                  <th>Приоритет</th>
                  <th>Товар</th>
                  <th>Остаток</th>
                  <th>Штрихкод</th>
                  {canWrite ? <th></th> : null}
                </tr>
              </thead>
              <tbody>
                {slots.map((s) => (
                  <tr key={s.id}>
                    <td><strong>{s.code}</strong></td>
                    <td>{s.zone ?? '—'}</td>
                    <td>{s.pick_priority}</td>
                    <td>{s.product_name ?? (s.product_id ? `#${s.product_id}` : '—')}</td>
                    <td>{s.stock_quantity ?? '—'}</td>
                    <td className="mono">{s.product_barcode ?? '—'}</td>
                    {canWrite ? (
                      <td className="actions">
                        <button type="button" className="btn-sm" onClick={() => openEdit(s)}>Изменить</button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
            {slots.length === 0 && !loading && (
              <p className="muted">Нет слотов. Добавьте слот или выполните миграцию БД 006.</p>
            )}
            {loading && <p className="muted">Загрузка…</p>}
          </div>
        </>
      ) : (
        <p className="muted">Выберите аптеку</p>
      )}

      {modal === 'edit' && editSlot && (
        <Modal title={`Слот ${editSlot.code}`} onClose={closeModal}>
          <div className="form-grid">
            <label>
              Код
              <input className="search-input" value={formCode} onChange={(e) => setFormCode(e.target.value)} />
            </label>
            <label>
              Зона
              <input className="search-input" value={formZone} onChange={(e) => setFormZone(e.target.value)} />
            </label>
            <label>
              Приоритет отбора
              <input
                type="number"
                className="search-input"
                value={formPriority}
                onChange={(e) => setFormPriority(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
              />
            </label>
            <label className="full-width">
              Товар в слоте
              <select
                className="search-input"
                value={formProductId === '' || formProductId === null ? '' : String(formProductId)}
                onChange={(e) => {
                  const v = e.target.value
                  setFormProductId(v ? Number(v) : '')
                }}
              >
                <option value="">— Пусто —</option>
                {productOptions.map((b) => (
                  <option key={b.product_id} value={b.product_id}>
                    {(b.product_name ?? `#${b.product_id}`)} ({b.quantity} шт.)
                  </option>
                ))}
              </select>
            </label>
            <label className="full-width">
              Примечание
              <input className="search-input" value={formNote} onChange={(e) => setFormNote(e.target.value)} />
            </label>
          </div>
          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={handleSaveEdit}>Сохранить</button>
            <button type="button" className="btn" onClick={closeModal}>Отмена</button>
          </div>
        </Modal>
      )}

      {modal === 'create' && (
        <Modal title="Новый слот" onClose={closeModal}>
          <div className="form-grid">
            <label>
              Код *
              <input className="search-input" value={formCode} onChange={(e) => setFormCode(e.target.value)} placeholder="A12" />
            </label>
            <label>
              Зона
              <input className="search-input" value={formZone} onChange={(e) => setFormZone(e.target.value)} />
            </label>
            <label>
              Приоритет
              <input
                type="number"
                className="search-input"
                value={formPriority}
                onChange={(e) => setFormPriority(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
              />
            </label>
            <label className="full-width">
              Примечание
              <input className="search-input" value={formNote} onChange={(e) => setFormNote(e.target.value)} />
            </label>
          </div>
          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={handleCreate}>Создать</button>
            <button type="button" className="btn" onClick={closeModal}>Отмена</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
