import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, clearToken } from '../lib/api'
import './DashboardPage.css'

interface User {
  id: number
  email: string
  fullName: string
  roleId: number
  roleSlug: string
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api<{ user: User }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        clearToken()
        navigate('/login')
      })
      .finally(() => setLoading(false))
  }, [navigate])

  const handleLogout = () => {
    clearToken()
    navigate('/login')
  }

  if (loading) return <div className="dashboard-loading">Загрузка...</div>

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>CRM Аптека</h1>
        <div className="user-info">
          <span>{user?.fullName} ({user?.roleSlug})</span>
          <button onClick={handleLogout}>Выйти</button>
        </div>
      </header>
      <main className="dashboard-main">
        <section className="welcome">
          <h2>Добро пожаловать</h2>
          <p>Система управления аптекой. Выберите раздел в меню.</p>
        </section>
      </main>
    </div>
  )
}
