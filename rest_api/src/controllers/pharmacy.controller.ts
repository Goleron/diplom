import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as pharmacyService from '../services/pharmacy.service.js'
import { ApiError } from '../utils/ApiError.js'

const createPharmacySchema = z.object({
  name: z.string().min(1, 'Название обязательно'),
  address: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  working_hours: z.string().optional(),
})

const updatePharmacySchema = createPharmacySchema.partial()

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const city = typeof req.query.city === 'string' ? req.query.city : undefined
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const list = await pharmacyService.listPharmacies({ status, city, search, limit, offset })
    res.status(200).json({ data: list })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id аптеки')
    const pharmacy = await pharmacyService.getPharmacyById(id)
    res.status(200).json(pharmacy)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createPharmacySchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map(e => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const pharmacy = await pharmacyService.createPharmacy(parsed.data)
    res.status(201).json(pharmacy)
  } catch (e) {
    next(e)
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id аптеки')
    const parsed = updatePharmacySchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map(e => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const pharmacy = await pharmacyService.updatePharmacy(id, parsed.data)
    res.status(200).json(pharmacy)
  } catch (e) {
    next(e)
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id аптеки')
    await pharmacyService.deletePharmacy(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}
