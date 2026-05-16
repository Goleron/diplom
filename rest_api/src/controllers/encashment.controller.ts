import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as encashmentService from '../services/encashment.service.js'
import { ApiError } from '../utils/ApiError.js'

const createEncashmentSchema = z.object({
  pharmacy_id: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()),
  amount: z.union([z.string(), z.number()]).transform((v) => String(v)).pipe(z.string().min(1)),
  comment: z.string().optional(),
})

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pharmacyId = Number(req.params.pharmacyId)
    if (!Number.isInteger(pharmacyId) || pharmacyId < 1) throw ApiError.badRequest('Некорректный id аптеки')
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const data = await encashmentService.listEncashments({ pharmacy_id: pharmacyId, limit, offset })
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const encashment = await encashmentService.getEncashmentById(id)
    res.status(200).json(encashment)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createEncashmentSchema.safeParse(req.body)
    if (!parsed.success) throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    const userId = req.user?.id
    if (!userId) throw ApiError.unauthorized()
    const encashment = await encashmentService.createEncashment({
      pharmacy_id: parsed.data.pharmacy_id,
      user_id: userId,
      amount: parsed.data.amount,
      comment: parsed.data.comment,
    })
    res.status(201).json(encashment)
  } catch (e) {
    next(e)
  }
}
