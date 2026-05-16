import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as inventoryService from '../services/inventory.service.js'
import { ApiError } from '../utils/ApiError.js'

const createSnapshotSchema = z.object({
  pharmacy_id: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()),
})

const updateItemSchema = z.object({
  product_id: z.number().int().positive(),
  fact_qty: z.number().int().min(0),
})

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pharmacyId = Number(req.params.pharmacyId)
    if (!Number.isInteger(pharmacyId) || pharmacyId < 1) throw ApiError.badRequest('Некорректный id аптеки')
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const data = await inventoryService.listSnapshots({ pharmacy_id: pharmacyId, limit, offset })
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const snapshot = await inventoryService.getSnapshotById(id)
    res.status(200).json(snapshot)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createSnapshotSchema.safeParse(req.body)
    if (!parsed.success) throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    const userId = req.user?.id
    const snapshot = await inventoryService.createSnapshot({
      pharmacy_id: parsed.data.pharmacy_id,
      created_by: userId,
    })
    res.status(201).json(snapshot)
  } catch (e) {
    next(e)
  }
}

export async function updateItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const snapshotId = Number(req.params.id)
    if (!Number.isInteger(snapshotId) || snapshotId < 1) throw ApiError.badRequest('Некорректный id')
    const parsed = updateItemSchema.safeParse(req.body)
    if (!parsed.success) throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    const item = await inventoryService.updateItemFactQty(
      snapshotId,
      parsed.data.product_id,
      parsed.data.fact_qty
    )
    res.status(200).json(item)
  } catch (e) {
    next(e)
  }
}

export async function apply(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    await inventoryService.applySnapshot(id)
    res.status(200).json({ message: 'Инвентаризация применена, остатки обновлены' })
  } catch (e) {
    next(e)
  }
}
