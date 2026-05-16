import { Router } from 'express'
import * as shiftController from '../controllers/shift.controller.js'
import { authMiddleware } from '../middleware/auth.js'

const router = Router()

router.use(authMiddleware)

router.get('/pharmacy/:pharmacyId', shiftController.list)
router.get('/:id', shiftController.getById)
router.get('/:id/employees', shiftController.getEmployees)
router.post('/', shiftController.create)
router.patch('/:id/end', shiftController.end)
router.post('/:id/employees', shiftController.addEmployee)
router.delete('/:id/employees/:employeeId', shiftController.removeEmployee)

export default router
