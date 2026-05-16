import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as deliveryService from '../services/delivery.service.js'
import { ApiError } from '../utils/ApiError.js'

const createDeliverySchema = z.object({
  purchase_order_id: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()),
  pharmacy_id: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()).optional(),
})

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const purchase_order_id = req.query.purchase_order_id != null ? Number(req.query.purchase_order_id) : undefined
    const pharmacy_id = req.query.pharmacy_id != null ? Number(req.query.pharmacy_id) : undefined
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const data = await deliveryService.listDeliveries({
      purchase_order_id: Number.isInteger(purchase_order_id) ? purchase_order_id : undefined,
      pharmacy_id: Number.isInteger(pharmacy_id) ? pharmacy_id : undefined,
      status,
      limit,
      offset,
    })
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const delivery = await deliveryService.getDeliveryById(id)
    res.status(200).json(delivery)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createDeliverySchema.safeParse(req.body)
    if (!parsed.success) throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    const delivery = await deliveryService.createDelivery(parsed.data)
    res.status(201).json(delivery)
  } catch (e) {
    next(e)
  }
}

export async function markReceived(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const delivery = await deliveryService.markReceived(id)
    res.status(200).json(delivery)
  } catch (e) {
    next(e)
  }
}

export async function cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const delivery = await deliveryService.cancelDelivery(id)
    res.status(200).json(delivery)
  } catch (e) {
    next(e)
  }
}
