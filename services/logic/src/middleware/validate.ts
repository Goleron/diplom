import { Request, Response, NextFunction } from 'express'
import { z, ZodError } from 'zod'
import { ApiError } from '../utils/ApiError.js'

export function validateBody<T>(schema: z.ZodSchema<T>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      const result = schema.safeParse(req.body)
      if (result.success) {
        req.body = result.data
        next()
      } else {
        const err = result.error as ZodError
        const first = err.issues[0]
        const msg = first
          ? `${Array.isArray(first.path) && first.path.length ? first.path.join('.') + ': ' : ''}${first.message}`
          : 'Ошибка валидации'
        next(ApiError.badRequest(msg))
      }
    } catch (e) {
      next(e)
    }
  }
}
