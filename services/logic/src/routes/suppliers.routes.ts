import { Router, Request, Response, NextFunction } from 'express'
import * as supplierService from '../services/supplier.service.js'
import * as supplierRepo from '../repositories/supplier.repository.js'
import { validateBody } from '../middleware/validate.js'
import { supplierCreateSchema, supplierUpdateSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole, requireAdmin } from '../middleware/requireRole.js'

const router = Router()

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const [data, total] = await Promise.all([
      supplierService.listSuppliers({ search, limit, offset }),
      supplierRepo.count({ search }),
    ])
    res.status(200).json({ data, total })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const supplier = await supplierService.getSupplierById(id)
    res.status(200).json(supplier)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'rga'), validateBody(supplierCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const supplier = await supplierService.createSupplier(req.body)
    res.status(201).json(supplier)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', requireRole('admin', 'manager', 'rga'), validateBody(supplierUpdateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const supplier = await supplierService.updateSupplier(id, req.body)
    res.status(200).json(supplier)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    await supplierService.deleteSupplier(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
