import { Router, Request, Response, NextFunction } from 'express'
import * as orderService from '../services/order.service.js'
import * as orderRepo from '../repositories/order.repository.js'
import { validateBody } from '../middleware/validate.js'
import { orderCreateSchema, orderUpdateStatusSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/pharmacy/:pharmacyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.pharmacyId, 'pharmacyId')
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const [data, total] = await Promise.all([
      orderService.listOrdersByPharmacy(pharmacyId, limit, offset, status),
      orderRepo.countByPharmacy(pharmacyId, status),
    ])
    res.status(200).json({ data, total })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const order = await orderService.getOrderById(id)
    res.status(200).json(order)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist', 'cashier'), validateBody(orderCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.headers['x-user-id'] ? Number(req.headers['x-user-id']) : undefined
    const roleSlug = typeof req.headers['x-user-role-slug'] === 'string' ? req.headers['x-user-role-slug'] : undefined
    const order = await orderService.createOrder(
      { ...req.body, user_id: userId ?? req.body.user_id },
      roleSlug
    )
    res.status(201).json(order)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', requireRole('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist', 'cashier'), validateBody(orderUpdateStatusSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const { status } = req.body
    const order = await orderService.updateOrderStatus(id, status)
    res.status(200).json(order)
  } catch (e) {
    next(e)
  }
})

export default router
