import { Router } from 'express'
import * as inventoryController from '../controllers/inventory.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/pharmacy/:pharmacyId', inventoryController.list)
router.get('/:id', inventoryController.getById)
router.post('/', inventoryController.create)
router.patch('/:id/items', inventoryController.updateItem)
router.post('/:id/apply', inventoryController.apply)

export default router
