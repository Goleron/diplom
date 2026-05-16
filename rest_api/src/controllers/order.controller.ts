import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as orderService from '../services/order.service.js'
import { ApiError } from '../utils/ApiError.js'

const createOrderSchema = z.object({
  pharmacy_id: z.union([z.number(), z.string()]).transform(v => Number(v)).pipe(z.number().int().positive()),
  client_id: z.union([z.number(), z.string()]).transform(v => Number(v)).pipe(z.number().int().positive()).optional(),
  items: z.array(z.object({
    product_id: z.union([z.number(), z.string()]).transform(v => Number(v)).pipe(z.number().int().positive()),
    quantity: z.union([z.number(), z.string()]).transform(v => Number(v)).pipe(z.number().int().positive()),
    price: z.union([z.string(), z.number()]).transform(v => String(v)),
  })).min(1, 'Нужна хотя бы одна позиция'),
})

const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'completed', 'cancelled']),
})

export async function listByPharmacy(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pharmacyId = Number(req.params.pharmacyId)
    if (!Number.isInteger(pharmacyId) || pharmacyId < 1) throw ApiError.badRequest('Некорректный id аптеки')
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const data = await orderService.listOrdersByPharmacy(pharmacyId, limit, offset, status)
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id заказа')
    const order = await orderService.getOrderById(id)
    res.status(200).json(order)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createOrderSchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map(e => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const payload = parsed.data
    const userId = req.user?.id
    const order = await orderService.createOrder({
      pharmacy_id: payload.pharmacy_id,
      client_id: payload.client_id,
      user_id: userId,
      items: payload.items,
    })
    res.status(201).json(order)
  } catch (e) {
    next(e)
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id заказа')
    const parsed = updateOrderStatusSchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map(e => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const order = await orderService.updateOrderStatus(id, parsed.data.status)
    res.status(200).json(order)
  } catch (e) {
    next(e)
  }
}
