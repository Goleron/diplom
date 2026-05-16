import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as purchaseOrderService from '../services/purchaseOrder.service.js'
import { ApiError } from '../utils/ApiError.js'

const createPurchaseOrderSchema = z.object({
  supplier_id: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()),
  order_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Формат даты: YYYY-MM-DD'),
  items: z
    .array(
      z.object({
        product_id: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()),
        quantity: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()),
        price: z.union([z.string(), z.number()]).transform((v) => String(v)),
      })
    )
    .min(1, 'Нужна хотя бы одна позиция'),
})

const updateStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'delivered', 'cancelled']),
})

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const supplier_id =
      req.query.supplier_id != null ? Number(req.query.supplier_id) : undefined
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const data = await purchaseOrderService.listPurchaseOrders({
      supplier_id: Number.isInteger(supplier_id) ? supplier_id : undefined,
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
    const po = await purchaseOrderService.getPurchaseOrderById(id)
    res.status(200).json(po)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createPurchaseOrderSchema.safeParse(req.body)
    if (!parsed.success) {
      throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    }
    const po = await purchaseOrderService.createPurchaseOrder(parsed.data)
    res.status(201).json(po)
  } catch (e) {
    next(e)
  }
}

export async function updateStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const parsed = updateStatusSchema.safeParse(req.body)
    if (!parsed.success) {
      throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    }
    const po = await purchaseOrderService.updatePurchaseOrderStatus(id, parsed.data.status)
    res.status(200).json(po)
  } catch (e) {
    next(e)
  }
}
