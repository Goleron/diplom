import { Router, Request, Response, NextFunction } from 'express'
import * as productService from '../services/product.service.js'
import * as productRepo from '../repositories/product.repository.js'
import { validateBody } from '../middleware/validate.js'
import { productCreateSchema, productUpdateSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const [data, total] = await Promise.all([
      productService.listProducts(limit, offset, search),
      productRepo.count(search),
    ])
    res.status(200).json({ data, total })
  } catch (e) {
    next(e)
  }
})

router.get('/barcode/:barcode', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.getProductByBarcode(req.params.barcode)
    res.status(200).json(product)
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const product = await productService.getProductById(id)
    res.status(200).json(product)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'rga', 'senior_provisor'), validateBody(productCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const product = await productService.createProduct(req.body)
    res.status(201).json(product)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', requireRole('admin', 'manager', 'rga', 'provisor', 'senior_provisor'), validateBody(productUpdateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const product = await productService.updateProduct(id, req.body)
    res.status(200).json(product)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', requireRole('admin', 'manager', 'rga', 'senior_provisor'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    await productService.deleteProduct(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
