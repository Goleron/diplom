import { Router, Request, Response, NextFunction } from 'express'
import * as clientService from '../services/client.service.js'
import * as clientRepo from '../repositories/client.repository.js'
import { validateBody } from '../middleware/validate.js'
import { clientCreateSchema, clientUpdateSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole, requireAdmin } from '../middleware/requireRole.js'

const router = Router()

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const [data, total] = await Promise.all([
      clientService.listClients({ search, limit, offset }),
      clientRepo.count({ search }),
    ])
    res.status(200).json({ data, total })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const client = await clientService.getClientById(id)
    res.status(200).json(client)
  } catch (e) {
    next(e)
  }
})

router.get('/:id/orders', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const data = await clientService.getClientOrders(id, limit, offset)
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist', 'cashier'), validateBody(clientCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const client = await clientService.createClient(req.body)
    res.status(201).json(client)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', requireRole('admin', 'manager'), validateBody(clientUpdateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const client = await clientService.updateClient(id, req.body)
    res.status(200).json(client)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    await clientService.deleteClient(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
