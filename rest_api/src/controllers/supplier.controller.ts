import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as supplierService from '../services/supplier.service.js'
import { ApiError } from '../utils/ApiError.js'

const createSupplierSchema = z.object({
  name: z.string().min(1, 'Название обязательно'),
  inn: z.string().optional(),
  phone: z.string().optional(),
  contact_name: z.string().optional(),
})

const updateSupplierSchema = createSupplierSchema.partial()

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const suppliers = await supplierService.listSuppliers({ search, limit, offset })
    res.status(200).json({ data: suppliers })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const supplier = await supplierService.getSupplierById(id)
    res.status(200).json(supplier)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createSupplierSchema.safeParse(req.body)
    if (!parsed.success) {
      throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    }
    const supplier = await supplierService.createSupplier(parsed.data)
    res.status(201).json(supplier)
  } catch (e) {
    next(e)
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const parsed = updateSupplierSchema.safeParse(req.body)
    if (!parsed.success) {
      throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    }
    const supplier = await supplierService.updateSupplier(id, parsed.data)
    res.status(200).json(supplier)
  } catch (e) {
    next(e)
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    await supplierService.deleteSupplier(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}
