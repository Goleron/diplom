import { Router } from 'express'
import * as supplierController from '../controllers/supplier.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/', supplierController.list)
router.get('/:id', supplierController.getById)
router.post('/', supplierController.create)
router.patch('/:id', supplierController.update)
router.delete('/:id', supplierController.remove)

export default router
