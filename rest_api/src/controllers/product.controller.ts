import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as productService from '../services/product.service.js'
import { ApiError } from '../utils/ApiError.js'

const createProductSchema = z.object({
  name: z.string().min(1, 'Название обязательно'),
  barcode: z.string().min(1, 'Штрихкод обязателен'),
  unit: z.string().optional(),
  default_price: z.number().min(0).optional(),
})

const updateProductSchema = createProductSchema.partial()

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const data = await productService.listProducts(limit, offset, search)
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id товара')
    const product = await productService.getProductById(id)
    res.status(200).json(product)
  } catch (e) {
    next(e)
  }
}

export async function getByBarcode(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const barcode = req.params.barcode
    const product = await productService.getProductByBarcode(barcode)
    if (!product) throw ApiError.notFound('Товар не найден')
    res.status(200).json(product)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createProductSchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map(e => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const product = await productService.createProduct(parsed.data)
    res.status(201).json(product)
  } catch (e) {
    next(e)
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id товара')
    const parsed = updateProductSchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map(e => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const product = await productService.updateProduct(id, parsed.data)
    res.status(200).json(product)
  } catch (e) {
    next(e)
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id товара')
    await productService.deleteProduct(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}
