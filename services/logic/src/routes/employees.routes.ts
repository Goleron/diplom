import { Router, Request, Response, NextFunction } from 'express'
import * as employeeService from '../services/employee.service.js'
import * as employeeRepo from '../repositories/employee.repository.js'
import { validateBody } from '../middleware/validate.js'
import { employeeCreateSchema, employeeUpdateSchema, employeeAssignSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole, requireAdmin } from '../middleware/requireRole.js'

const router = Router()

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      role_slug: typeof req.query.role_slug === 'string' ? req.query.role_slug : undefined,
      is_active: req.query.is_active === 'true' ? true : req.query.is_active === 'false' ? false : undefined,
      pharmacy_id: req.query.pharmacy_id != null ? Number(req.query.pharmacy_id) : undefined,
      search: typeof req.query.search === 'string' ? req.query.search : undefined,
      limit: parseLimit(req.query.limit),
      offset: parseOffset(req.query.offset),
    }
    const [data, total] = await Promise.all([
      employeeService.listEmployees(filters),
      employeeRepo.count(filters),
    ])
    res.status(200).json({ data, total })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const employee = await employeeService.getEmployeeById(id)
    res.status(200).json(employee)
  } catch (e) {
    next(e)
  }
})

router.get('/:id/pharmacies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const pharmacyIds = await employeeService.getEmployeePharmacies(id)
    res.status(200).json({ pharmacy_ids: pharmacyIds })
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager'), validateBody(employeeCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employee = await employeeService.createEmployee(req.body)
    res.status(201).json(employee)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', requireRole('admin', 'manager'), validateBody(employeeUpdateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const employee = await employeeService.updateEmployee(id, req.body)
    res.status(200).json(employee)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    await employeeService.deleteEmployee(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

router.post('/:id/assign', requireRole('admin', 'manager'), validateBody(employeeAssignSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employeeId = parseId(req.params.id)
    const { pharmacy_id } = req.body
    await employeeService.assignToPharmacy(employeeId, pharmacy_id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

router.delete('/:id/pharmacies/:pharmacyId', requireRole('admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const employeeId = parseId(req.params.id)
    const pharmacyId = parseId(req.params.pharmacyId, 'pharmacyId')
    await employeeService.unassignFromPharmacy(employeeId, pharmacyId)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
