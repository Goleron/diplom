import { Router } from 'express'
import * as clientController from '../controllers/client.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/', clientController.list)
router.get('/:id', clientController.getById)
router.post('/', clientController.create)
router.patch('/:id', clientController.update)
router.delete('/:id', clientController.remove)

export default router
