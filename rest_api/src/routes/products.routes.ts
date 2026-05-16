import { Router } from 'express'
import * as productController from '../controllers/product.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/', productController.list)
router.get('/barcode/:barcode', productController.getByBarcode)
router.get('/:id', productController.getById)
router.post('/', productController.create)
router.patch('/:id', productController.update)
router.delete('/:id', productController.remove)

export default router
