import { Router, Request, Response, NextFunction } from 'express'
import * as deliveryService from '../services/delivery.service.js'
import * as deliveryRepo from '../repositories/delivery.repository.js'
import { validateBody } from '../middleware/validate.js'
import { deliveryCreateSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = {
      purchase_order_id: req.query.purchase_order_id != null ? Number(req.query.purchase_order_id) : undefined,
      pharmacy_id: req.query.pharmacy_id != null ? Number(req.query.pharmacy_id) : undefined,
      status: typeof req.query.status === 'string' ? req.query.status : undefined,
      limit: parseLimit(req.query.limit),
      offset: parseOffset(req.query.offset),
    }
    const [data, total] = await Promise.all([
      deliveryService.listDeliveries(filters),
      deliveryRepo.count(filters),
    ])
    res.status(200).json({ data, total })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const delivery = await deliveryService.getDeliveryById(id)
    res.status(200).json(delivery)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'rga', 'provisor', 'senior_provisor'), validateBody(deliveryCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const delivery = await deliveryService.createDelivery(req.body)
    res.status(201).json(delivery)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id/received', requireRole('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const delivery = await deliveryService.markReceived(id)
    res.status(200).json(delivery)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id/cancel', requireRole('admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const delivery = await deliveryService.cancelDelivery(id)
    res.status(200).json(delivery)
  } catch (e) {
    next(e)
  }
})

export default router
