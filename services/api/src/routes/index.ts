import { Router } from 'express'
import { authMiddleware } from '../middleware/auth.js'
import {
  proxyGet,
  proxyPost,
  proxyPostPublic,
  proxyPatch,
  proxyDelete,
} from '../proxy.js'
import { config } from '../config/index.js'

const router = Router()

router.get('/health', async (_req, res) => {
  let logic: { status: string; service?: string; db?: boolean } | { error: string } = { error: 'unreachable' }
  try {
    const controller = new AbortController()
    const t = setTimeout(() => controller.abort(), 5000)
    const r = await fetch(`${config.logicServiceUrl}/internal/health`, { signal: controller.signal })
    clearTimeout(t)
    if (r.ok) {
      const body = await r.json() as { status?: string; service?: string; db?: boolean }
      logic = { status: body.status ?? 'ok', service: body.service, db: body.db }
    } else {
      logic = { error: `Logic returned ${r.status}` }
    }
  } catch (e) {
    logic = { error: e instanceof Error ? e.message : 'Logic unreachable' }
  }
  const apiOk = true
  const logicOk = 'status' in logic && logic.status === 'ok'
  const overall = apiOk && logicOk ? 'ok' : 'degraded'
  res.status(200).json({
    status: overall,
    service: 'pharmacy-crm-api',
    logic,
  })
})

router.post('/auth/login', proxyPostPublic('/auth/login'))
router.post('/auth/register', (_req, res) => {
  res.status(403).json({ error: 'Регистрация отключена. Корпоративная система с закрытым доступом.' })
})
router.get('/auth/me', authMiddleware, (req, res) => {
  res.status(200).json({ user: req.user })
})

router.use(authMiddleware)

router.get('/users/me/pharmacies', proxyGet('/users/me/pharmacies'))
router.get('/users', proxyGet('/users'))
router.get('/roles', proxyGet('/roles'))
router.get('/users/:id', proxyGet('/users/:id', (r) => `/users/${r.params.id}`))
router.post('/users', proxyPost('/users'))
router.patch('/users/:id', proxyPatch('/users/:id', (r) => `/users/${r.params.id}`))
router.delete('/users/:id', proxyDelete('/users/:id', (r) => `/users/${r.params.id}`))
router.get('/pharmacies', proxyGet('/pharmacies'))
router.get('/pharmacies/indicators', proxyGet('/pharmacies/indicators'))
router.get('/pharmacies/:id', proxyGet('/pharmacies/:id', (r) => `/pharmacies/${r.params.id}`))
router.get('/pharmacies/:id/balance', proxyGet('/pharmacies/:id/balance', (r) => `/pharmacies/${r.params.id}/balance`))
router.get('/pharmacies/:id/low-stock', proxyGet('/pharmacies/:id/low-stock', (r) => `/pharmacies/${r.params.id}/low-stock`))
router.get('/pharmacies/:id/dashboard', proxyGet('/pharmacies/:id/dashboard', (r) => `/pharmacies/${r.params.id}/dashboard`))
router.get('/pharmacies/:id/plans', proxyGet('/pharmacies/:id/plans', (r) => `/pharmacies/${r.params.id}/plans`))
router.post('/pharmacies/:id/plans', proxyPost('/pharmacies/:id/plans', (r) => `/pharmacies/${r.params.id}/plans`))
router.get('/pharmacies/:id/warehouse-slots', proxyGet('/pharmacies/:id/warehouse-slots', (r) => `/pharmacies/${r.params.id}/warehouse-slots`))
router.get('/pharmacies/:id/warehouse-sales-stats', proxyGet('/pharmacies/:id/warehouse-sales-stats', (r) => `/pharmacies/${r.params.id}/warehouse-sales-stats`))
router.post('/pharmacies/:id/warehouse-slots', proxyPost('/pharmacies/:id/warehouse-slots', (r) => `/pharmacies/${r.params.id}/warehouse-slots`))
router.patch(
  '/pharmacies/:id/warehouse-slots/:slotId',
  proxyPatch('/pharmacies/:id/warehouse-slots/:slotId', (r) => `/pharmacies/${r.params.id}/warehouse-slots/${r.params.slotId}`)
)
router.post(
  '/pharmacies/:id/warehouse-slots/auto-assign',
  proxyPost('/pharmacies/:id/warehouse-slots/auto-assign', (r) => `/pharmacies/${r.params.id}/warehouse-slots/auto-assign`)
)
router.get('/pharmacy-plans/:id', proxyGet('/pharmacy-plans/:id', (r) => `/pharmacy-plans/${r.params.id}`))
router.patch('/pharmacy-plans/:id', proxyPatch('/pharmacy-plans/:id', (r) => `/pharmacy-plans/${r.params.id}`))
router.delete('/pharmacy-plans/:id', proxyDelete('/pharmacy-plans/:id', (r) => `/pharmacy-plans/${r.params.id}`))

router.get('/backup/export', proxyGet('/backup/export'))
router.post('/backup/save', proxyPost('/backup/save'))
router.get('/backup/list', proxyGet('/backup/list'))
router.get('/backup/file/:filename', proxyGet('/backup/file/:filename', (r) => `/backup/file/${encodeURIComponent(r.params.filename)}`))
router.post('/backup/restore', proxyPost('/backup/restore'))
router.post('/pharmacies', proxyPost('/pharmacies'))
router.patch('/pharmacies/:id', proxyPatch('/pharmacies/:id', (r) => `/pharmacies/${r.params.id}`))
router.delete('/pharmacies/:id', proxyDelete('/pharmacies/:id', (r) => `/pharmacies/${r.params.id}`))

router.get('/products', proxyGet('/products'))
router.get('/products/barcode/:barcode', proxyGet('/products/barcode/:barcode', (r) => `/products/barcode/${r.params.barcode}`))
router.get('/products/:id', proxyGet('/products/:id', (r) => `/products/${r.params.id}`))
router.post('/products', proxyPost('/products'))
router.patch('/products/:id', proxyPatch('/products/:id', (r) => `/products/${r.params.id}`))
router.delete('/products/:id', proxyDelete('/products/:id', (r) => `/products/${r.params.id}`))

router.get('/orders/pharmacy/:pharmacyId', proxyGet('/orders/pharmacy/:pharmacyId', (r) => `/orders/pharmacy/${r.params.pharmacyId}`))
router.get('/orders/:id', proxyGet('/orders/:id', (r) => `/orders/${r.params.id}`))
router.post('/orders', proxyPost('/orders'))
router.patch('/orders/:id', proxyPatch('/orders/:id', (r) => `/orders/${r.params.id}`))

router.get('/clients', proxyGet('/clients'))
router.get('/clients/:id', proxyGet('/clients/:id', (r) => `/clients/${r.params.id}`))
router.get('/clients/:id/orders', proxyGet('/clients/:id/orders', (r) => `/clients/${r.params.id}/orders`))
router.post('/clients', proxyPost('/clients'))
router.patch('/clients/:id', proxyPatch('/clients/:id', (r) => `/clients/${r.params.id}`))
router.delete('/clients/:id', proxyDelete('/clients/:id', (r) => `/clients/${r.params.id}`))

router.get('/employees', proxyGet('/employees'))
router.get('/employees/:id', proxyGet('/employees/:id', (r) => `/employees/${r.params.id}`))
router.get('/employees/:id/pharmacies', proxyGet('/employees/:id/pharmacies', (r) => `/employees/${r.params.id}/pharmacies`))
router.post('/employees', proxyPost('/employees'))
router.patch('/employees/:id', proxyPatch('/employees/:id', (r) => `/employees/${r.params.id}`))
router.delete('/employees/:id', proxyDelete('/employees/:id', (r) => `/employees/${r.params.id}`))
router.post('/employees/:id/assign', proxyPost('/employees/:id/assign', (r) => `/employees/${r.params.id}/assign`))
router.delete('/employees/:id/pharmacies/:pharmacyId', proxyDelete('/employees/:id/pharmacies/:pharmacyId', (r) => `/employees/${r.params.id}/pharmacies/${r.params.pharmacyId}`))

router.get('/suppliers', proxyGet('/suppliers'))
router.get('/suppliers/:id', proxyGet('/suppliers/:id', (r) => `/suppliers/${r.params.id}`))
router.post('/suppliers', proxyPost('/suppliers'))
router.patch('/suppliers/:id', proxyPatch('/suppliers/:id', (r) => `/suppliers/${r.params.id}`))
router.delete('/suppliers/:id', proxyDelete('/suppliers/:id', (r) => `/suppliers/${r.params.id}`))

router.get('/purchase-orders', proxyGet('/purchase-orders'))
router.get('/purchase-orders/:id', proxyGet('/purchase-orders/:id', (r) => `/purchase-orders/${r.params.id}`))
router.post('/purchase-orders', proxyPost('/purchase-orders'))
router.patch('/purchase-orders/:id/status', proxyPatch('/purchase-orders/:id/status', (r) => `/purchase-orders/${r.params.id}/status`))

router.get('/shifts/pharmacy/:pharmacyId', proxyGet('/shifts/pharmacy/:pharmacyId', (r) => `/shifts/pharmacy/${r.params.pharmacyId}`))
router.get('/shifts/:id', proxyGet('/shifts/:id', (r) => `/shifts/${r.params.id}`))
router.get('/shifts/:id/employees', proxyGet('/shifts/:id/employees', (r) => `/shifts/${r.params.id}/employees`))
router.post('/shifts', proxyPost('/shifts'))
router.patch('/shifts/:id/end', proxyPatch('/shifts/:id/end', (r) => `/shifts/${r.params.id}/end`))
router.post('/shifts/:id/employees', proxyPost('/shifts/:id/employees', (r) => `/shifts/${r.params.id}/employees`))
router.delete('/shifts/:id/employees/:employeeId', proxyDelete('/shifts/:id/employees/:employeeId', (r) => `/shifts/${r.params.id}/employees/${r.params.employeeId}`))

router.get('/deliveries', proxyGet('/deliveries'))
router.get('/deliveries/:id', proxyGet('/deliveries/:id', (r) => `/deliveries/${r.params.id}`))
router.post('/deliveries', proxyPost('/deliveries'))
router.patch('/deliveries/:id/received', proxyPatch('/deliveries/:id/received', (r) => `/deliveries/${r.params.id}/received`))
router.patch('/deliveries/:id/cancel', proxyPatch('/deliveries/:id/cancel', (r) => `/deliveries/${r.params.id}/cancel`))

router.get('/encashments/pharmacy/:pharmacyId', proxyGet('/encashments/pharmacy/:pharmacyId', (r) => `/encashments/pharmacy/${r.params.pharmacyId}`))
router.get('/encashments/:id', proxyGet('/encashments/:id', (r) => `/encashments/${r.params.id}`))
router.post('/encashments', proxyPost('/encashments'))

router.get('/inventory/pharmacy/:pharmacyId', proxyGet('/inventory/pharmacy/:pharmacyId', (r) => `/inventory/pharmacy/${r.params.pharmacyId}`))
router.get('/inventory/:id', proxyGet('/inventory/:id', (r) => `/inventory/${r.params.id}`))
router.post('/inventory', proxyPost('/inventory'))
router.patch('/inventory/:id/items', proxyPatch('/inventory/:id/items', (r) => `/inventory/${r.params.id}/items`))
router.post('/inventory/:id/apply', proxyPost('/inventory/:id/apply', (r) => `/inventory/${r.params.id}/apply`))

export default router
