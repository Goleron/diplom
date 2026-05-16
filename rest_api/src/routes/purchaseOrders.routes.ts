import { Router } from 'express'
import * as purchaseOrderController from '../controllers/purchaseOrder.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/', purchaseOrderController.list)
router.get('/:id', purchaseOrderController.getById)
router.post('/', purchaseOrderController.create)
router.patch('/:id/status', purchaseOrderController.updateStatus)

export default router
