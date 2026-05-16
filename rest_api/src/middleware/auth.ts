import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config/index.js'
import { ApiError } from '../utils/ApiError.js'
import type { UserPayload } from '../types/api.types.js'

const JWT_SECRET = config.jwt.secret

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    next(ApiError.unauthorized('Отсутствует или неверный заголовок Authorization'))
    return
  }
  const token = header.slice(7)
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & UserPayload
    req.user = {
      id: decoded.id,
      email: decoded.email,
      fullName: decoded.fullName,
      roleId: decoded.roleId,
      roleSlug: decoded.roleSlug,
    }
    next()
  } catch {
    next(ApiError.unauthorized('Недействительный или истёкший токен'))
  }
}

/** Опциональная авторизация: если токен есть — верифицируем и кладём user, иначе просто next */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    next()
    return
  }
  const token = header.slice(7)
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & UserPayload
    req.user = {
      id: decoded.id,
      email: decoded.email,
      fullName: decoded.fullName,
      roleId: decoded.roleId,
      roleSlug: decoded.roleSlug,
    }
  } catch {
    // ignore invalid token
  }
  next()
}
