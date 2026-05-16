import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateInventorySnapshotForm, validateInventoryItemForm } from '../lib/validation'
import Modal from '../components/Modal'
import { useConfirm } from '../contexts/ConfirmContext'
import '../styles/forms.css'
import './InventoryPage.css'

interface InventorySnapshot {
  id: number
  pharmacy_id: number
  created_at: string
  created_by: number | null
}

interface InventoryItem {
  id: number
  snapshot_id: number
  product_id: number
  system_qty: number
  fact_qty: number
  product_name?: string
  product_barcode?: string
}

interface SnapshotDetail extends InventorySnapshot {
  items: InventoryItem[]
}

interface Pharmacy {
  id: number
  name: string
}

export default function InventoryPage() {
  const confirmDialog = useConfirm()
  const [snapshots, setSnapshots] = useState<InventorySnapshot[]>([])
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [pharmacyId, setPharmacyId] = useState<number | ''>('')
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'detail' | null>(null)
  const [detail, setDetail] = useState<SnapshotDetail | null>(null)
  const [localItems, setLocalItems] = useState<InventoryItem[]>([])
  const [applying, setApplying] = useState(false)

  const loadPharmacies = () => {
    api<{ data: Pharmacy[] }>('/pharmacies').then((res) => setPharmacies(res.data))
  }

  const loadSnapshots = () => {
    if (!pharmacyId) {
      setLoading(false)
      setSnapshots([])
      return
    }
    setLoading(true)
    api<{ data: InventorySnapshot[] }>(`/inventory/pharmacy/${pharmacyId}`)
      .then((res) => setSnapshots(res.data))
      .catch(() => setSnapshots([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadPharmacies() }, [])
  useEffect(() => { loadSnapshots() }, [pharmacyId])

  const openDetail = async (snap: InventorySnapshot) => {
    const res = await api<SnapshotDetail>(`/inventory/${snap.id}`)
    setDetail(res)
    setLocalItems(res.items.map((i) => ({ ...i })))
    setModal('detail')
  }

  const closeModal = () => { setModal(null); setDetail(null) }

  const handleCreateSnapshot = async () => {
    const validationError = validateInventorySnapshotForm({ pharmacy_id: Number(pharmacyId) })
    if (validationError) {
      await confirmDialog.alert(validationError, 'Ошибка')
      return
    }
    try {
      await api('/inventory', {
        method: 'POST',
        body: JSON.stringify({ pharmacy_id: Number(pharmacyId) }),
      })
      loadSnapshots()
    } catch (err) {
      await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка')
    }
  }

  const updateFactQty = (productId: number, factQty: number) => {
    setLocalItems((prev) =>
      prev.map((i) => (i.product_id === productId ? { ...i, fact_qty: factQty } : i))
    )
  }

  const saveItemFactQty = async (productId: number, factQty: number) => {
    if (!detail) return
    const validationError = validateInventoryItemForm({ product_id: productId, fact_qty: factQty })
    if (validationError) {
      await confirmDialog.alert(validationError, 'Ошибка')
      return
    }
    try {
      await api(`/inventory/${detail.id}/items`, {
        method: 'PATCH',
        body: JSON.stringify({ product_id: productId, fact_qty: factQty }),
      })
    } catch (err) {
      await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка обновления', 'Ошибка')
    }
  }

  const handleApply = async () => {
    if (!detail) return
    const ok = await confirmDialog.confirm({
      title: 'Применить инвентаризацию',
      message: 'Остатки в аптеке будут обновлены по фактическим значениям. Продолжить?',
      confirmLabel: 'Применить',
      cancelLabel: 'Отмена',
    })
    if (!ok) return
    setApplying(true)
    try {
      for (const item of localItems) {
        await api(`/inventory/${detail.id}/items`, {
          method: 'PATCH',
          body: JSON.stringify({ product_id: item.product_id, fact_qty: item.fact_qty }),
        })
      }
      await api(`/inventory/${detail.id}/apply`, { method: 'POST' })
      closeModal()
      loadSnapshots()
      await confirmDialog.alert('Инвентаризация применена.', 'Готово')
    } catch (err) {
      await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка')
    } finally {
      setApplying(false)
    }
  }

  const formatDate = (s: string) => new Date(s).toLocaleString('ru-RU')

  if (loading && !pharmacyId) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Инвентаризация</h1>
        <div className="header-actions">
          <select
            value={pharmacyId}
            onChange={(e) => setPharmacyId(e.target.value ? Number(e.target.value) : '')}
            className="search-input"
          >
            <option value="">— Выбрать аптеку —</option>
            {pharmacies.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            onClick={handleCreateSnapshot}
            disabled={!pharmacyId}
          >
            + Создать снимок
          </button>
        </div>
      </div>

      {pharmacyId ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Дата создания</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {snapshots.map((s) => (
                <tr key={s.id}>
                  <td>{s.id}</td>
                  <td>{formatDate(s.created_at)}</td>
                  <td className="actions">
                    <button className="btn-sm" onClick={() => openDetail(s)}>Открыть</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {snapshots.length === 0 && !loading && (
            <p className="muted">Нет снимков. Создайте снимок для фиксации текущих остатков.</p>
          )}
        </div>
      ) : (
        <p className="muted">Выберите аптеку</p>
      )}

      {modal === 'detail' && detail && (
        <Modal title={`Снимок инвентаризации #${detail.id}`} onClose={closeModal}>
          <p className="detail-meta">Создан: {formatDate(detail.created_at)}</p>
          <div className="inventory-items-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Товар</th>
                  <th>Штрихкод</th>
                  <th>Система</th>
                  <th>Факт</th>
                </tr>
              </thead>
              <tbody>
                {localItems.map((item) => (
                  <tr key={item.product_id}>
                    <td>{item.product_name ?? `#${item.product_id}`}</td>
                    <td>{item.product_barcode ?? '—'}</td>
                    <td>{item.system_qty}</td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        value={item.fact_qty}
                        onChange={(e) => updateFactQty(item.product_id, Math.max(0, Math.floor(parseFloat(e.target.value) || 0)))}
                        onBlur={() => saveItemFactQty(item.product_id, item.fact_qty)}
                        className="fact-qty-input"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {localItems.length === 0 && <p className="muted">Нет позиций (в аптеке нет остатков)</p>}
          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleApply}
              disabled={applying || localItems.length === 0}
            >
              {applying ? 'Применяем...' : 'Применить корректировки'}
            </button>
            <button type="button" className="btn" onClick={closeModal}>Закрыть</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
