import { Router } from 'express'
import authRoutes from './auth.routes.js'
import usersRoutes from './users.routes.js'
import pharmaciesRoutes from './pharmacies.routes.js'
import pharmacyPlansRoutes from './pharmacyPlans.routes.js'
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
import backupRoutes from './backup.routes.js'
import rolesRoutes from './roles.routes.js'

const router = Router()

router.use('/auth', authRoutes)
router.use('/backup', backupRoutes)
router.use('/users', usersRoutes)
router.use('/roles', rolesRoutes)
router.use('/pharmacies', pharmaciesRoutes)
router.use('/pharmacy-plans', pharmacyPlansRoutes)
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

export default router
