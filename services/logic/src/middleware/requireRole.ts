import { Request, Response, NextFunction } from 'express'
import { ApiError } from '../utils/ApiError.js'

export function getRoleSlug(req: Request): string {
  const v = req.headers['x-user-role-slug']
  return typeof v === 'string' ? v : ''
}

export function getUserId(req: Request): number | null {
  const v = req.headers['x-user-id']
  if (v === undefined || v === null) return null
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!getUserId(req)) {
    next(ApiError.unauthorized('Требуется авторизация'))
    return
  }
  next()
}

export function requireRole(...allowed: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const role = getRoleSlug(req)
    if (!role || !allowed.includes(role)) {
      next(ApiError.forbidden('Недостаточно прав для этого действия'))
      return
    }
    next()
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (getRoleSlug(req) !== 'admin') {
    next(ApiError.forbidden('Доступ только для администратора'))
    return
  }
  next()
}
