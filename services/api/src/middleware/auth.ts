import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config/index.js'

export interface UserPayload {
  id: number
  email: string
  fullName: string
  roleId: number
  roleSlug: string
}

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload
    }
  }
}

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    next({ statusCode: 401, message: 'Требуется авторизация' })
    return
  }
  const token = header.slice(7)
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as jwt.JwtPayload & UserPayload
    req.user = {
      id: decoded.id,
      email: decoded.email,
      fullName: decoded.fullName,
      roleId: decoded.roleId,
      roleSlug: decoded.roleSlug,
    }
    next()
  } catch {
    next({ statusCode: 401, message: 'Недействительный или истёкший токен' })
  }
}
