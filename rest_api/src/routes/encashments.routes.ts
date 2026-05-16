import { Router } from 'express'
import * as encashmentController from '../controllers/encashment.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/pharmacy/:pharmacyId', encashmentController.list)
router.get('/:id', encashmentController.getById)
router.post('/', encashmentController.create)

export default router
