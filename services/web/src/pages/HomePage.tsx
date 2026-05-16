import { useOutletContext } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { getRoleLabel } from '../config/roles'
import './HomePage.css'

interface LayoutContext {
  user?: { fullName: string; roleSlug: string }
}

export default function HomePage() {
  const { user } = useOutletContext<LayoutContext>()
  const roleTitle = user?.roleSlug ? getRoleLabel(user.roleSlug) : ''

  return (
    <div className="home animate-fade-in">
      <h1>Добро пожаловать{user?.fullName ? `, ${user.fullName}` : ''}</h1>
      {roleTitle && <p className="home-role">{roleTitle}</p>}
      <p className="home-desc">Система управления аптекой. Выберите раздел в меню.</p>
      {(user?.roleSlug === 'analyst' || user?.roleSlug === 'rga') && (
        <div className="home-quick">
          <Link to="/analytics" className="home-quick-link">Перейти к отчётам и аналитике →</Link>
        </div>
      )}
    </div>
  )
}
