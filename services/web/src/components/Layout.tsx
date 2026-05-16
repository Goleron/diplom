import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { api, clearToken } from '../lib/api'
import { getNavItemsForRole, getRoleLabel, ALL_NAV_ITEMS } from '../config/roles'
import './Layout.css'

export interface User {
  id: number
  email: string
  fullName: string
  roleId: number
  roleSlug: string
}

interface PharmacyNav {
  id: number
  name: string
}

export default function Layout() {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [rgaPharmacies, setRgaPharmacies] = useState<PharmacyNav[]>([])

  useEffect(() => {
    api<{ user: User }>('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        clearToken()
        navigate('/login')
      })
      .finally(() => setLoading(false))
  }, [navigate])

  useEffect(() => {
    if (user?.roleSlug !== 'rga') return
    api<{ data: PharmacyNav[] }>('/users/me/pharmacies')
      .then((res) => setRgaPharmacies(Array.isArray(res?.data) ? res.data : []))
      .catch(() => setRgaPharmacies([]))
  }, [user?.roleSlug])

  useEffect(() => {
    if (user?.roleSlug === 'analyst' && location.pathname === '/') {
      navigate('/analytics', { replace: true })
    }
  }, [user?.roleSlug, location.pathname, navigate])

  const handleLogout = () => {
    clearToken()
    navigate('/login')
  }

  const closeSidebar = () => setSidebarOpen(false)

  if (loading) return <div className="layout-loading">Загрузка...</div>

  return (
    <div className="layout">
      <button
        type="button"
        className="layout-menu-toggle"
        onClick={() => setSidebarOpen((v) => !v)}
        aria-label={sidebarOpen ? 'Закрыть меню' : 'Открыть меню'}
        aria-expanded={sidebarOpen}
      >
        <span className="menu-toggle-bar" />
        <span className="menu-toggle-bar" />
        <span className="menu-toggle-bar" />
      </button>
      <div
        className={`layout-sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
        aria-hidden="true"
      />
      <aside className={`layout-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <h1 className="sidebar-title">CRM <span>Аптека</span></h1>
        <nav className="sidebar-nav">
          {user?.roleSlug === 'rga' && rgaPharmacies.length > 0
            ? [
                { to: '/', label: 'Главная', icon: '◉', key: 'home' },
                ...rgaPharmacies.map((p) => ({ to: `/pharmacies/${p.id}/dashboard`, label: p.name, icon: '◇' as const, key: `pharmacy-${p.id}` })),
              ].map((item) => (
                <NavLink
                  key={item.key}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                  onClick={closeSidebar}
                >
                  <span className="nav-icon" aria-hidden>{item.icon}</span>
                  {item.label}
                </NavLink>
              ))
            : (user ? getNavItemsForRole(user.roleSlug) : ALL_NAV_ITEMS).map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                  onClick={closeSidebar}
                >
                  <span className="nav-icon" aria-hidden>{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
        </nav>
        <div className="sidebar-footer">
          <span className="user-name">{user?.fullName}</span>
          <span className="user-role">{user ? getRoleLabel(user.roleSlug) : ''}</span>
          <button onClick={handleLogout} className="btn-logout">Выйти</button>
        </div>
      </aside>
      <main className="layout-main">
        <Outlet context={{ user }} />
      </main>
    </div>
  )
}
