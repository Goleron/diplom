import { Router, Request, Response, NextFunction } from 'express'
import * as purchaseOrderService from '../services/purchaseOrder.service.js'
import * as purchaseOrderRepo from '../repositories/purchaseOrder.repository.js'
import { validateBody } from '../middleware/validate.js'
import { purchaseOrderCreateSchema, purchaseOrderStatusSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const supplier_id = req.query.supplier_id != null ? Number(req.query.supplier_id) : undefined
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const [data, total] = await Promise.all([
      purchaseOrderService.listPurchaseOrders({ supplier_id, status, limit, offset }),
      purchaseOrderRepo.count({ supplier_id, status }),
    ])
    res.status(200).json({ data, total })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const po = await purchaseOrderService.getPurchaseOrderById(id)
    res.status(200).json(po)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'rga', 'provisor', 'senior_provisor'), validateBody(purchaseOrderCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const po = await purchaseOrderService.createPurchaseOrder(req.body)
    res.status(201).json(po)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id/status', requireRole('admin', 'manager', 'rga', 'provisor', 'senior_provisor'), validateBody(purchaseOrderStatusSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const { status } = req.body
    const po = await purchaseOrderService.updatePurchaseOrderStatus(id, status)
    res.status(200).json(po)
  } catch (e) {
    next(e)
  }
})

export default router
