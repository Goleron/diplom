import { Router, Request, Response, NextFunction } from 'express'
import * as authService from '../services/auth.service.js'
import { validateBody } from '../middleware/validate.js'
import { loginSchema, registerSchema } from '../validators/auth.schemas.js'

const router = Router()

router.post('/login', validateBody(loginSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body
    const result = await authService.login(email, password)
    res.status(200).json(result)
  } catch (e) {
    next(e)
  }
})

router.post('/register', validateBody(registerSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, full_name, role_id } = req.body
    const result = await authService.register(email, password, full_name, role_id)
    res.status(201).json(result)
  } catch (e) {
    next(e)
  }
})

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.headers['x-user-id'])
    const email = String(req.headers['x-user-email'] ?? '')
    const fullName = String(req.headers['x-user-name'] ?? '')
    const roleId = Number(req.headers['x-user-role-id'])
    const roleSlug = String(req.headers['x-user-role-slug'] ?? '')
    if (!id) return res.status(401).json({ error: 'X-User-Id required' })
    res.status(200).json({
      user: { id, email, fullName, roleId, roleSlug },
    })
  } catch (e) {
    next(e)
  }
})

export default router
