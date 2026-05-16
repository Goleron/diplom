import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateEncashmentForm } from '../lib/validation'
import { exportToCsv } from '../lib/export'
import { printHtml } from '../lib/print'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import '../styles/forms.css'
import './EncashmentsPage.css'

interface Encashment {
  id: number
  pharmacy_id: number
  user_id: number
  amount: string
  comment: string | null
  created_at: string
}

interface Pharmacy {
  id: number
  name: string
}

export default function EncashmentsPage() {
  const [encashments, setEncashments] = useState<Encashment[]>([])
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [pharmacyId, setPharmacyId] = useState<number | ''>('')
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<'create' | null>(null)
  const [form, setForm] = useState({ pharmacy_id: 0, amount: '', comment: '' })
  const [error, setError] = useState('')

  const loadPharmacies = () => {
    api<{ data: Pharmacy[] }>('/pharmacies').then((res) => setPharmacies(res.data ?? [])).catch(() => setPharmacies([]))
  }

  const loadEncashments = () => {
    if (!pharmacyId) {
      setLoading(false)
      setEncashments([])
      return
    }
    setLoading(true)
    api<{ data: Encashment[] }>(`/encashments/pharmacy/${pharmacyId}`)
      .then((res) => setEncashments(res.data ?? []))
      .catch(() => setEncashments([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadPharmacies() }, [])
  useEffect(() => { loadEncashments() }, [pharmacyId])

  const openCreate = () => {
    setForm({
      pharmacy_id: Number(pharmacyId) || pharmacies[0]?.id || 0,
      amount: '',
      comment: '',
    })
    setError('')
    setModal('create')
  }

  const closeModal = () => { setModal(null) }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const validationError = validateEncashmentForm(form)
    if (validationError) {
      setError(validationError)
      return
    }
    const amount = parseFloat(String(form.amount))
    try {
      await api('/encashments', {
        method: 'POST',
        body: JSON.stringify({
          pharmacy_id: form.pharmacy_id,
          amount: amount.toFixed(2),
          comment: form.comment || undefined,
        }),
      })
      closeModal()
      loadEncashments()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка')
    }
  }

  const formatDate = (s: string) => new Date(s).toLocaleString('ru-RU')

  if (loading && !pharmacyId) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Инкассация</h1>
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
          {pharmacyId && encashments.length > 0 && (
            <>
              <button className="btn" onClick={() => {
                const phName = pharmacies.find((p) => p.id === pharmacyId)?.name ?? ''
                exportToCsv(`encashments-${phName}.csv`,
                  ['ID', 'Сумма', 'Комментарий', 'Дата'],
                  encashments.map((e) => [String(e.id), e.amount, e.comment ?? '', formatDate(e.created_at)])
                )
              }}>Экспорт CSV</button>
              <button className="btn" onClick={() => {
                const phName = pharmacies.find((p) => p.id === pharmacyId)?.name ?? ''
                const totalSum = encashments.reduce((s, e) => s + parseFloat(e.amount), 0)
                const rows = encashments.map((e) =>
                  `<tr><td>${e.id}</td><td class="right">${e.amount} ₽</td><td>${e.comment ?? '—'}</td><td>${formatDate(e.created_at)}</td></tr>`
                ).join('')
                printHtml('Акт инкассации', `
                  <h1>Акт инкассации</h1>
                  <p class="meta">${phName}</p>
                  <table><thead><tr><th>№</th><th class="right">Сумма</th><th>Комментарий</th><th>Дата</th></tr></thead><tbody>${rows}</tbody></table>
                  <p class="total">Итого: ${totalSum.toFixed(2)} ₽</p>
                  <div class="signature"><div>Сдал</div><div>Принял</div></div>
                `)
              }}>Печать акта</button>
            </>
          )}
          <button
            className="btn btn-primary"
            onClick={openCreate}
            disabled={!pharmacyId}
          >
            + Добавить инкассацию
          </button>
        </div>
      </div>

      {pharmacyId ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Сумма</th>
                <th>Комментарий</th>
                <th>Дата</th>
              </tr>
            </thead>
            <tbody>
              {encashments.map((e) => (
                <tr key={e.id}>
                  <td>{e.id}</td>
                  <td>{e.amount} ₽</td>
                  <td>{e.comment ?? '—'}</td>
                  <td>{formatDate(e.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {encashments.length === 0 && !loading && <EmptyState message="Нет записей инкассации" icon="💰" />}
        </div>
      ) : (
        <p className="muted">Выберите аптеку</p>
      )}

      {modal === 'create' && (
        <Modal title="Новая инкассация" onClose={closeModal}>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Аптека</label>
              <select
                value={form.pharmacy_id}
                onChange={(e) => setForm({ ...form, pharmacy_id: Number(e.target.value) })}
                required
              >
                {pharmacies.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Сумма (₽) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div className="form-group">
              <label>Комментарий</label>
              <input
                value={form.comment}
                onChange={(e) => setForm({ ...form, comment: e.target.value })}
                placeholder="Необязательно"
              />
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
