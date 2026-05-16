import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ConfirmProvider } from './contexts/ConfirmContext'
import { api, clearToken } from './lib/api'
import LoginPage from './pages/LoginPage'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import PharmaciesPage from './pages/PharmaciesPage'
import ProductsPage from './pages/ProductsPage'
import OrdersPage from './pages/OrdersPage'
import ClientsPage from './pages/ClientsPage'
import SuppliersPage from './pages/SuppliersPage'
import EmployeesPage from './pages/EmployeesPage'
import PurchaseOrdersPage from './pages/PurchaseOrdersPage'
import DeliveriesPage from './pages/DeliveriesPage'
import ShiftsPage from './pages/ShiftsPage'
import EncashmentsPage from './pages/EncashmentsPage'
import InventoryPage from './pages/InventoryPage'
import WarehouseLayoutPage from './pages/WarehouseLayoutPage'
import AnalyticsPage from './pages/AnalyticsPage'
import PharmacyIndicatorsPage from './pages/PharmacyIndicatorsPage'
import PharmacyDashboardPage from './pages/PharmacyDashboardPage'
import CashRegisterPage from './pages/CashRegisterPage'
import BackupPage from './pages/BackupPage'
import UsersAdminPage from './pages/UsersAdminPage'

const PATHS_BY_ROLE: Record<string, string[]> = {
  admin: ['*'],
  manager: ['/', '/analytics', '/pharmacies', '/pharmacy-indicators', '/products', '/orders',
    '/clients', '/suppliers', '/employees', '/purchase-orders', '/deliveries', '/shifts',
    '/encashments', '/cash-register', '/users-admin', '/warehouse-layout'],
  analyst: ['/', '/analytics'],
  pharmacist: ['/', '/cash-register', '/orders', '/clients', '/shifts', '/products'],
  provisor: ['/', '/analytics', '/pharmacies', '/products', '/orders', '/clients', '/employees',
    '/shifts', '/encashments', '/inventory', '/warehouse-layout'],
  senior_provisor: ['/', '/analytics', '/pharmacies', '/products', '/orders', '/clients', '/employees',
    '/shifts', '/encashments', '/inventory', '/warehouse-layout'],
  rga: ['/', '/analytics', '/pharmacies', '/pharmacy-indicators', '/products', '/orders', '/clients',
    '/employees', '/suppliers', '/purchase-orders', '/deliveries', '/shifts', '/encashments', '/inventory',
    '/warehouse-layout'],
  cashier: ['/', '/cash-register', '/orders', '/clients', '/shifts'],
}

function isAllowed(roleSlug: string, path: string): boolean {
  const paths = PATHS_BY_ROLE[roleSlug]
  if (!paths) return true
  if (paths.includes('*')) return true
  return paths.some((p) => path === p || path.startsWith(p + '/'))
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RoleGate({ path, children }: { path: string; children: React.ReactNode }) {
  const navigate = useNavigate()
  const [checked, setChecked] = useState(false)
  const [allowed, setAllowed] = useState(true)

  useEffect(() => {
    api<{ user: { roleSlug: string } }>('/auth/me')
      .then((res) => {
        if (!isAllowed(res.user.roleSlug, path)) {
          setAllowed(false)
          navigate('/', { replace: true })
        }
      })
      .catch(() => {
        clearToken()
        navigate('/login', { replace: true })
      })
      .finally(() => setChecked(true))
  }, [path, navigate])

  if (!checked) return null
  if (!allowed) return null
  return <>{children}</>
}

function App() {
  return (
    <ConfirmProvider>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<HomePage />} />
          <Route path="pharmacies" element={<PharmaciesPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="clients" element={<ClientsPage />} />
          <Route path="suppliers" element={<RoleGate path="/suppliers"><SuppliersPage /></RoleGate>} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="purchase-orders" element={<RoleGate path="/purchase-orders"><PurchaseOrdersPage /></RoleGate>} />
          <Route path="deliveries" element={<RoleGate path="/deliveries"><DeliveriesPage /></RoleGate>} />
          <Route path="shifts" element={<ShiftsPage />} />
          <Route path="encashments" element={<RoleGate path="/encashments"><EncashmentsPage /></RoleGate>} />
          <Route path="inventory" element={<RoleGate path="/inventory"><InventoryPage /></RoleGate>} />
          <Route path="warehouse-layout" element={<RoleGate path="/warehouse-layout"><WarehouseLayoutPage /></RoleGate>} />
          <Route path="analytics" element={<RoleGate path="/analytics"><AnalyticsPage /></RoleGate>} />
          <Route path="pharmacy-indicators" element={<RoleGate path="/pharmacy-indicators"><PharmacyIndicatorsPage /></RoleGate>} />
          <Route path="pharmacies/:id/dashboard" element={<PharmacyDashboardPage />} />
          <Route path="cash-register" element={<RoleGate path="/cash-register"><CashRegisterPage /></RoleGate>} />
          <Route path="backup" element={<RoleGate path="/backup"><BackupPage /></RoleGate>} />
          <Route path="users-admin" element={<RoleGate path="/users-admin"><UsersAdminPage /></RoleGate>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </ConfirmProvider>
  )
}

export default App
