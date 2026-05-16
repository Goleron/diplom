import { Router } from 'express'
import * as orderController from '../controllers/order.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/pharmacy/:pharmacyId', orderController.listByPharmacy)
router.get('/:id', orderController.getById)
router.post('/', orderController.create)
router.patch('/:id', orderController.updateStatus)

export default router
