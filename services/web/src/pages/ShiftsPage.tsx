import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { validateShiftForm } from '../lib/validation'
import Modal from '../components/Modal'
import { useConfirm } from '../contexts/ConfirmContext'
import '../styles/forms.css'
import './ShiftsPage.css'

interface Shift {
  id: number
  pharmacy_id: number
  started_at: string
  ended_at: string | null
  created_at: string
}

interface Pharmacy {
  id: number
  name: string
}

interface Employee {
  id: number
  full_name: string
}

type ViewMode = 'list' | 'calendar'

export default function ShiftsPage() {
  const confirmDialog = useConfirm()
  const [shifts, setShifts] = useState<Shift[]>([])
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [pharmacyId, setPharmacyId] = useState<number | ''>('')
  const [loading, setLoading] = useState(true)
  const [activeOnly, setActiveOnly] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [calMonth, setCalMonth] = useState(() => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), 1) })
  const [modal, setModal] = useState<'create' | 'detail' | null>(null)
  const [detailShift, setDetailShift] = useState<Shift | null>(null)
  const [detailEmployees, setDetailEmployees] = useState<Employee[]>([])
  const [employeeIds, setEmployeeIds] = useState<number[]>([])
  const [addEmployeeId, setAddEmployeeId] = useState('')
  const [createPharmacyId, setCreatePharmacyId] = useState(0)

  const loadPharmacies = () => {
    api<{ data: Pharmacy[] }>('/pharmacies').then((res) => setPharmacies(res.data ?? [])).catch(() => setPharmacies([]))
  }

  const loadShifts = () => {
    if (!pharmacyId) {
      setLoading(false)
      setShifts([])
      return
    }
    setLoading(true)
    const onlyActive = viewMode === 'calendar' ? false : activeOnly
    api<{ data: Shift[] }>(`/shifts/pharmacy/${pharmacyId}?active_only=${onlyActive}&limit=200`)
      .then((res) => setShifts(res.data ?? []))
      .catch(() => setShifts([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadPharmacies() }, [])

  useEffect(() => {
    loadShifts()
  }, [pharmacyId, activeOnly, viewMode])

  const openCreate = () => {
    setCreatePharmacyId(Number(pharmacyId) || pharmacies[0]?.id || 0)
    setModal('create')
  }

  const openDetail = async (shift: Shift) => {
    setDetailShift(shift)
    const [empIdsRes, empListRes] = await Promise.all([
      api<{ employee_ids: number[] }>(`/shifts/${shift.id}/employees`),
      api<{ data: Employee[] }>(`/employees?pharmacy_id=${shift.pharmacy_id}`),
    ])
    setEmployeeIds(empIdsRes.employee_ids)
    setDetailEmployees(empListRes.data)
    setAddEmployeeId('')
    setModal('detail')
  }

  const closeModal = () => { setModal(null); setDetailShift(null) }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validateShiftForm({ pharmacy_id: createPharmacyId })
    if (validationError) {
      await confirmDialog.alert(validationError, 'Ошибка')
      return
    }
    try {
      await api('/shifts', {
        method: 'POST',
        body: JSON.stringify({ pharmacy_id: createPharmacyId }),
      })
      closeModal()
      loadShifts()
    } catch (err) {
      await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка')
    }
  }

  const handleEndShift = async (id: number) => {
    const ok = await confirmDialog.confirm({
      title: 'Завершить смену',
      message: 'Завершить смену?',
      confirmLabel: 'Завершить',
      cancelLabel: 'Отмена',
    })
    if (!ok) return
    try {
      await api(`/shifts/${id}/end`, { method: 'PATCH', body: JSON.stringify({}) })
      closeModal()
      loadShifts()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка'
      await confirmDialog.alert(
        msg.includes('уже завершена') ? 'Смена уже завершена или не найдена.' : msg,
        'Ошибка завершения смены'
      )
    }
  }

  const handleAddEmployee = async () => {
    if (!detailShift || !addEmployeeId) return
    try {
      await api(`/shifts/${detailShift.id}/employees`, {
        method: 'POST',
        body: JSON.stringify({ employee_id: Number(addEmployeeId) }),
      })
      setEmployeeIds((prev) => [...prev, Number(addEmployeeId)])
      setAddEmployeeId('')
    } catch (err) {
      await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка')
    }
  }

  const handleRemoveEmployee = async (employeeId: number) => {
    if (!detailShift) return
    const ok = await confirmDialog.confirm({
      title: 'Убрать из смены',
      message: 'Убрать сотрудника из смены?',
      confirmLabel: 'Убрать',
      cancelLabel: 'Отмена',
    })
    if (!ok) return
    try {
      await api(`/shifts/${detailShift.id}/employees/${employeeId}`, { method: 'DELETE' })
      setEmployeeIds((prev) => prev.filter((id) => id !== employeeId))
    } catch (err) {
      await confirmDialog.alert(err instanceof Error ? err.message : 'Ошибка', 'Ошибка')
    }
  }

  const formatDateTime = (s: string) => new Date(s).toLocaleString('ru-RU')

  const buildCalendar = () => {
    const year = calMonth.getFullYear()
    const month = calMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDow = (firstDay.getDay() + 6) % 7
    const daysInMonth = lastDay.getDate()

    const cells: { day: number; shifts: Shift[] }[] = []
    for (let i = 0; i < startDow; i++) cells.push({ day: 0, shifts: [] })
    for (let d = 1; d <= daysInMonth; d++) {
      const dayStart = new Date(year, month, d)
      const dayEnd = new Date(year, month, d + 1)
      const dayShifts = shifts.filter((s) => {
        const start = new Date(s.started_at)
        const end = s.ended_at ? new Date(s.ended_at) : new Date()
        return start < dayEnd && end >= dayStart
      })
      cells.push({ day: d, shifts: dayShifts })
    }
    while (cells.length % 7 !== 0) cells.push({ day: 0, shifts: [] })
    return cells
  }

  const calCells = viewMode === 'calendar' ? buildCalendar() : []
  const monthNames = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
  const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

  if (loading && !pharmacyId) return <div className="page-loading">Загрузка...</div>

  return (
    <div className="page">
      <div className="page-header">
        <h1>Смены</h1>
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
          <div style={{ display: 'flex', gap: 2 }}>
            <button className={`btn-sm ${viewMode === 'list' ? 'btn-primary' : ''}`} onClick={() => setViewMode('list')}>Список</button>
            <button className={`btn-sm ${viewMode === 'calendar' ? 'btn-primary' : ''}`} onClick={() => setViewMode('calendar')}>Календарь</button>
          </div>
          {viewMode === 'list' && (
            <label className="checkbox-label">
              <input type="checkbox" checked={activeOnly} onChange={(e) => setActiveOnly(e.target.checked)} />
              Только активные
            </label>
          )}
          <button
            className="btn btn-primary"
            onClick={openCreate}
            disabled={!pharmacyId}
          >
            + Новая смена
          </button>
        </div>
      </div>

      {pharmacyId ? (
        viewMode === 'list' ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Начало</th>
                  <th>Окончание</th>
                  <th>Статус</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((s) => (
                  <tr key={s.id}>
                    <td>{s.id}</td>
                    <td>{formatDateTime(s.started_at)}</td>
                    <td>{s.ended_at ? formatDateTime(s.ended_at) : '—'}</td>
                    <td>{s.ended_at ? 'Завершена' : 'Активна'}</td>
                    <td className="actions">
                      <button className="btn-sm" onClick={() => openDetail(s)}>Подробнее</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {shifts.length === 0 && !loading && (
              <p className="muted">Нет смен</p>
            )}
          </div>
        ) : (
          <div className="shift-calendar">
            <div className="cal-nav">
              <button className="btn-sm" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}>&larr;</button>
              <span className="cal-title">{monthNames[calMonth.getMonth()]} {calMonth.getFullYear()}</span>
              <button className="btn-sm" onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}>&rarr;</button>
            </div>
            <div className="cal-grid">
              {dayNames.map((d) => <div key={d} className="cal-header">{d}</div>)}
              {calCells.map((cell, i) => (
                <div key={i} className={`cal-cell${cell.day === 0 ? ' cal-empty' : ''}${cell.shifts.some((s) => !s.ended_at) ? ' cal-active' : ''}`}>
                  {cell.day > 0 && (
                    <>
                      <span className="cal-day">{cell.day}</span>
                      {cell.shifts.map((s) => (
                        <div
                          key={s.id}
                          className={`cal-shift ${s.ended_at ? 'cal-shift-done' : 'cal-shift-active'}`}
                          onClick={() => openDetail(s)}
                          title={`Смена #${s.id}: ${new Date(s.started_at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}${s.ended_at ? ' – ' + new Date(s.ended_at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }) : ' (активна)'}`}
                        >
                          #{s.id} {new Date(s.started_at).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      ) : (
        <p className="muted">Выберите аптеку</p>
      )}

      {modal === 'create' && (
        <Modal title="Новая смена" onClose={closeModal}>
          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label>Аптека</label>
              <select
                value={createPharmacyId}
                onChange={(e) => setCreatePharmacyId(Number(e.target.value))}
                required
              >
                {pharmacies.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="form-actions">
              <button type="button" className="btn" onClick={closeModal}>Отмена</button>
              <button type="submit" className="btn btn-primary">Создать</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === 'detail' && detailShift && (
        <Modal title={`Смена #${detailShift.id}`} onClose={closeModal}>
          <div className="detail-block">
            <p><strong>Аптека:</strong> {pharmacies.find((p) => p.id === detailShift.pharmacy_id)?.name ?? `#${detailShift.pharmacy_id}`}</p>
            <p><strong>Начало:</strong> {formatDateTime(detailShift.started_at)}</p>
            <p><strong>Окончание:</strong> {detailShift.ended_at ? formatDateTime(detailShift.ended_at) : '—'}</p>
          </div>
          {!detailShift.ended_at && (
            <>
              <div className="form-group">
                <label>Добавить сотрудника</label>
                <div className="assign-row">
                  <select value={addEmployeeId} onChange={(e) => setAddEmployeeId(e.target.value)}>
                    <option value="">— выбрать —</option>
                    {detailEmployees
                      .filter((e) => !employeeIds.includes(e.id))
                      .map((e) => (
                        <option key={e.id} value={e.id}>{e.full_name}</option>
                      ))}
                  </select>
                  <button type="button" className="btn btn-primary" onClick={handleAddEmployee}>Добавить</button>
                </div>
              </div>
              <div className="pharmacies-list">
                <strong>Участники смены:</strong>
                <ul>
                  {employeeIds.map((eid) => {
                    const emp = detailEmployees.find((e) => e.id === eid)
                    return (
                      <li key={eid}>
                        {emp?.full_name ?? `#${eid}`}
                        <button type="button" className="btn-sm btn-danger" onClick={() => handleRemoveEmployee(eid)}>Убрать</button>
                      </li>
                    )
                  })}
                  {employeeIds.length === 0 && <li className="muted">Нет участников</li>}
                </ul>
              </div>
              <div className="form-actions" style={{ marginTop: '1rem' }}>
                <button type="button" className="btn btn-danger" onClick={() => handleEndShift(detailShift.id)}>Завершить смену</button>
              </div>
            </>
          )}
          <div className="form-actions" style={{ marginTop: '0.5rem' }}>
            <button type="button" className="btn" onClick={closeModal}>Закрыть</button>
          </div>
        </Modal>
      )}
    </div>
  )
}
