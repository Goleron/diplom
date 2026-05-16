import { Router } from 'express'
import * as pharmacyController from '../controllers/pharmacy.controller.js'
import * as balanceController from '../controllers/balance.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/', pharmacyController.list)
router.get('/:id/balance', balanceController.listByPharmacy)
router.get('/:id', pharmacyController.getById)
router.post('/', pharmacyController.create)
router.patch('/:id', pharmacyController.update)
router.delete('/:id', pharmacyController.remove)

export default router
