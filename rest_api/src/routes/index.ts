import { Router } from 'express'
import authRoutes from './auth.routes.js'
import pharmaciesRoutes from './pharmacies.routes.js'
import productsRoutes from './products.routes.js'
import ordersRoutes from './orders.routes.js'
import clientsRoutes from './clients.routes.js'
import employeesRoutes from './employees.routes.js'
import suppliersRoutes from './suppliers.routes.js'
import purchaseOrdersRoutes from './purchaseOrders.routes.js'
import shiftsRoutes from './shifts.routes.js'
import deliveriesRoutes from './deliveries.routes.js'
import encashmentsRoutes from './encashments.routes.js'
import inventoryRoutes from './inventory.routes.js'

const router = Router()

router.use('/auth', authRoutes)
router.use('/pharmacies', pharmaciesRoutes)
router.use('/products', productsRoutes)
router.use('/orders', ordersRoutes)
router.use('/clients', clientsRoutes)
router.use('/employees', employeesRoutes)
router.use('/suppliers', suppliersRoutes)
router.use('/purchase-orders', purchaseOrdersRoutes)
router.use('/shifts', shiftsRoutes)
router.use('/deliveries', deliveriesRoutes)
router.use('/encashments', encashmentsRoutes)
router.use('/inventory', inventoryRoutes)

// Health для оркестраторов и балансировщиков
router.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'pharmacy-crm-api' })
})

export default router
