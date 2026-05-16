import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as authService from '../services/auth.service.js'
import { ApiError } from '../utils/ApiError.js'

const loginBodySchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(1, 'Пароль обязателен'),
})

const registerBodySchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(6, 'Пароль не менее 6 символов'),
  full_name: z.string().min(1, 'ФИО обязательно'),
  role_id: z.number().int().positive().optional(),
})

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = loginBodySchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map(e => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const { email, password } = parsed.data
    const result = await authService.login(email, password)
    res.status(200).json(result)
  } catch (e) {
    next(e)
  }
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = registerBodySchema.safeParse(req.body)
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const { email, password, full_name, role_id } = parsed.data
    const result = await authService.register(email, password, full_name, role_id)
    res.status(201).json(result)
  } catch (e) {
    next(e)
  }
}

export async function me(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw ApiError.unauthorized()
    }
    const user = authService.toPublicUser(req.user)
    res.status(200).json({ user })
  } catch (e) {
    next(e)
  }
}
