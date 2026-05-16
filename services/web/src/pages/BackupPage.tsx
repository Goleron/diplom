import { useState, useEffect } from 'react'
import { api } from '../lib/api'
import '../styles/forms.css'
import './BackupPage.css'

interface ServerBackup {
  filename: string
  created: string
}

export default function BackupPage() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [serverBackups, setServerBackups] = useState<ServerBackup[]>([])
  const [restoreFile, setRestoreFile] = useState<File | null>(null)

  const loadList = () => {
    api<{ data: ServerBackup[] }>('/backup/list')
      .then((res) => setServerBackups(res.data ?? []))
      .catch(() => setServerBackups([]))
  }

  useEffect(() => {
    loadList()
  }, [])

  const handleExport = async () => {
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const data = await api<{ exported_at: string; version: number; data: unknown }>('/backup/export')
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `pharmacy-crm-backup-${data.exported_at?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setSuccess('Резервная копия скачана')
      setTimeout(() => setSuccess(''), 3000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка при создании резервной копии')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveToServer = async () => {
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      await api<{ saved: boolean; filename: string }>('/backup/save', { method: 'POST', body: JSON.stringify({}) })
      setSuccess('Резервная копия сохранена на сервер')
      loadList()
      setTimeout(() => setSuccess(''), 3000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка при сохранении на сервер')
    } finally {
      setLoading(false)
    }
  }

  const handleRestoreFromServer = async (filename: string) => {
    if (!confirm('Восстановить данные из этого бекапа? Текущие данные будут заменены. Пароли пользователей сбросятся.')) return
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const backup = await api<{ data?: unknown }>(`/backup/file/${encodeURIComponent(filename)}`)
      await api('/backup/restore', { method: 'POST', body: JSON.stringify(backup) })
      setSuccess('Данные восстановлены. Выйдите и войдите заново (пароли сброшены).')
      setTimeout(() => setSuccess(''), 5000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка восстановления')
    } finally {
      setLoading(false)
    }
  }

  const handleRestoreFromFile = async () => {
    if (!restoreFile || !confirm('Восстановить данные из выбранного файла? Текущие данные будут заменены.')) return
    setError('')
    setSuccess('')
    setLoading(true)
    try {
      const text = await restoreFile.text()
      const backup = JSON.parse(text) as { data?: unknown }
      if (!backup.data) throw new Error('Некорректный формат файла бекапа')
      await api('/backup/restore', { method: 'POST', body: JSON.stringify(backup) })
      setSuccess('Данные восстановлены. Пароли сброшены.')
      setRestoreFile(null)
      setTimeout(() => setSuccess(''), 5000)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка восстановления')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="backup-page animate-fade-in">
      <h1>Резервное копирование</h1>
      <p className="backup-desc">
        Скачайте резервную копию, сохраните на сервер (для ежедневных бекапов) или восстановите данные из своего файла или с сервера. Пароли в экспорт не включаются; при восстановлении пароли сбрасываются.
      </p>
      {error && <p className="form-error">{error}</p>}
      {success && <p className="form-success">{success}</p>}

      <section className="backup-section">
        <h2>Создание резервной копии</h2>
        <div className="backup-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExport}
            disabled={loading}
          >
            {loading ? '...' : 'Скачать на компьютер (JSON)'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleSaveToServer}
            disabled={loading}
          >
            {loading ? '...' : 'Сохранить на сервер'}
          </button>
        </div>
      </section>

      <section className="backup-section">
        <h2>Бекапы на сервере</h2>
        <p className="backup-hint">Сохраняйте бекап на сервер ежедневно (например, по расписанию). Список сохранённых файлов:</p>
        {serverBackups.length === 0 ? (
          <p className="muted">Нет сохранённых бекапов</p>
        ) : (
          <ul className="backup-list">
            {serverBackups.map((b) => (
              <li key={b.filename}>
                <span>{b.filename}</span>
                <span className="backup-date">{new Date(b.created).toLocaleString('ru-RU')}</span>
                <button
                  type="button"
                  className="btn-sm btn-danger"
                  onClick={() => handleRestoreFromServer(b.filename)}
                  disabled={loading}
                >
                  Восстановить
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="backup-section">
        <h2>Восстановление из своего файла</h2>
        <div className="backup-actions">
          <input
            type="file"
            accept=".json"
            onChange={(e) => setRestoreFile(e.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            className="btn btn-danger"
            onClick={handleRestoreFromFile}
            disabled={!restoreFile || loading}
          >
            Восстановить из файла
          </button>
        </div>
      </section>
    </div>
  )
}
