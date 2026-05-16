import { Router } from 'express'
import * as deliveryController from '../controllers/delivery.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/', deliveryController.list)
router.post('/', deliveryController.create)
router.get('/:id', deliveryController.getById)
router.patch('/:id/received', deliveryController.markReceived)
router.patch('/:id/cancel', deliveryController.cancel)

export default router
