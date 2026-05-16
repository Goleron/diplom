import { Router, Request, Response, NextFunction } from 'express'
import * as shiftService from '../services/shift.service.js'
import { validateBody } from '../middleware/validate.js'
import { shiftCreateSchema, shiftAddEmployeeSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/pharmacy/:pharmacyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.pharmacyId, 'pharmacyId')
    const active_only = req.query.active_only === 'true'
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const data = await shiftService.listShifts({ pharmacy_id: pharmacyId, active_only, limit, offset })
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const shift = await shiftService.getShiftById(id)
    res.status(200).json(shift)
  } catch (e) {
    next(e)
  }
})

router.get('/:id/employees', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const employeeIds = await shiftService.getShiftEmployees(id)
    res.status(200).json({ employee_ids: employeeIds })
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'provisor', 'senior_provisor'), validateBody(shiftCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shift = await shiftService.createShift(req.body)
    res.status(201).json(shift)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id/end', requireRole('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const shift = await shiftService.endShift(id)
    res.status(200).json(shift)
  } catch (e) {
    next(e)
  }
})

router.post('/:id/employees', requireRole('admin', 'manager', 'provisor', 'senior_provisor'), validateBody(shiftAddEmployeeSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shiftId = parseId(req.params.id)
    const { employee_id } = req.body
    await shiftService.addEmployeeToShift(shiftId, employee_id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

router.delete('/:id/employees/:employeeId', requireRole('admin', 'manager', 'provisor', 'senior_provisor'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const shiftId = parseId(req.params.id)
    const employeeId = parseId(req.params.employeeId, 'employeeId')
    await shiftService.removeEmployeeFromShift(shiftId, employeeId)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
