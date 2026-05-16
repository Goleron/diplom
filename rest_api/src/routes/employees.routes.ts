import { Router } from 'express'
import * as employeeController from '../controllers/employee.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/', employeeController.list)
router.get('/:id/pharmacies', employeeController.getPharmacies)
router.get('/:id', employeeController.getById)
router.post('/', employeeController.create)
router.patch('/:id', employeeController.update)
router.delete('/:id', employeeController.remove)
router.post('/:id/assign', employeeController.assignToPharmacy)
router.delete('/:id/pharmacies/:pharmacyId', employeeController.unassignFromPharmacy)

export default router
