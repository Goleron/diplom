import { Router, Request, Response, NextFunction } from 'express'
import * as encashmentService from '../services/encashment.service.js'
import { validateBody } from '../middleware/validate.js'
import { encashmentCreateSchema } from '../validators/common.schemas.js'
import { ApiError } from '../utils/ApiError.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { requireRole } from '../middleware/requireRole.js'

const router = Router()

router.get('/pharmacy/:pharmacyId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.pharmacyId, 'pharmacyId')
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const data = await encashmentService.listEncashments({ pharmacy_id: pharmacyId, limit, offset })
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const encashment = await encashmentService.getEncashmentById(id)
    res.status(200).json(encashment)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireRole('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist', 'cashier'), validateBody(encashmentCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.headers['x-user-id'] ? Number(req.headers['x-user-id']) : req.body.user_id
    if (userId == null || !Number.isInteger(userId) || userId < 1) {
      throw ApiError.badRequest('Требуется авторизация. Войдите в систему и повторите запрос.')
    }
    const encashment = await encashmentService.createEncashment({
      ...req.body,
      user_id: userId,
    })
    res.status(201).json(encashment)
  } catch (e) {
    next(e)
  }
})

export default router
