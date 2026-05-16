import { Router, Request, Response, NextFunction } from 'express'
import * as inventoryService from '../services/inventory.service.js'
import { validateBody } from '../middleware/validate.js'
import { inventoryCreateSchema, inventoryUpdateItemSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/pharmacy/:pharmacyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.pharmacyId, 'pharmacyId')
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const data = await inventoryService.listSnapshots({ pharmacy_id: pharmacyId, limit, offset })
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const snapshot = await inventoryService.getSnapshotById(id)
    res.status(200).json(snapshot)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'provisor', 'senior_provisor'), validateBody(inventoryCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.headers['x-user-id'] ? Number(req.headers['x-user-id']) : undefined
    const snapshot = await inventoryService.createSnapshot({
      ...req.body,
      created_by: userId,
    })
    res.status(201).json(snapshot)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id/items', requireRole('admin', 'manager', 'provisor', 'senior_provisor'), validateBody(inventoryUpdateItemSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const snapshotId = parseId(req.params.id)
    const { product_id, fact_qty } = req.body
    const item = await inventoryService.updateItemFactQty(snapshotId, product_id, fact_qty)
    res.status(200).json(item)
  } catch (e) {
    next(e)
  }
})

router.post('/:id/apply', requireRole('admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    await inventoryService.applySnapshot(id)
    res.status(200).json({ message: 'Инвентаризация применена, остатки обновлены' })
  } catch (e) {
    next(e)
  }
})

export default router
