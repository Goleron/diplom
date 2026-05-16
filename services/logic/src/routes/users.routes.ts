import { Router, Request, Response, NextFunction } from 'express'
import * as userPharmaciesService from '../services/userPharmacies.service.js'
import * as userService from '../services/user.service.js'
import { validateBody } from '../middleware/validate.js'
import { userCreateAdminSchema, userUpdateAdminSchema } from '../validators/auth.schemas.js'
import { parseId } from '../utils/parseParams.js'
import { ApiError } from '../utils/ApiError.js'

const router = Router()

function getUserId(req: Request): number | null {
  const v = req.headers['x-user-id']
  if (v === undefined || v === null) return null
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

function getRoleSlug(req: Request): string {
  const v = req.headers['x-user-role-slug']
  return typeof v === 'string' ? v : ''
}

function requireAdmin(req: Request): void {
  if (getRoleSlug(req) !== 'admin') throw ApiError.forbidden('Доступ только для администратора')
}

router.get('/me/pharmacies', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (!userId) throw ApiError.unauthorized('Требуется авторизация')
    const data = await userPharmaciesService.getPharmaciesForUser(userId, roleSlug)
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

/** Список пользователей (только админ). */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireAdmin(req)
    const data = await userService.listUsers()
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

/** Один пользователь (только админ). */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireAdmin(req)
    const id = parseId(req.params.id)
    const user = await userService.getUserById(id)
    if (!user) throw ApiError.notFound('Пользователь не найден')
    res.status(200).json(user)
  } catch (e) {
    next(e)
  }
})

router.post('/', validateBody(userCreateAdminSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireAdmin(req)
    const { email, password, full_name, role_id } = req.body
    const user = await userService.createUserAdmin({ email, password, full_name, role_id })
    res.status(201).json(user)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', validateBody(userUpdateAdminSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireAdmin(req)
    const id = parseId(req.params.id)
    const { full_name, role_id, password, is_active } = req.body
    const user = await userService.updateUserAdmin(id, { full_name, role_id, password, is_active })
    if (!user) throw ApiError.notFound('Пользователь не найден')
    res.status(200).json(user)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    requireAdmin(req)
    const id = parseId(req.params.id)
    const ok = await userService.deleteUser(id)
    if (!ok) throw ApiError.notFound('Пользователь не найден')
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
