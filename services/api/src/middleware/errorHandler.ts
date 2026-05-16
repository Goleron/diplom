import { Request, Response, NextFunction } from 'express'
import { config } from '../config/index.js'

export function errorHandler(
  err: { statusCode?: number; message?: string },
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  const status = err.statusCode ?? 500
  const message = err.message ?? 'Внутренняя ошибка сервера'
  res.status(status).json({
    error: config.nodeEnv === 'production' && status === 500 ? 'Внутренняя ошибка сервера' : message,
    code: status === 401 ? 'UNAUTHORIZED' : status === 404 ? 'NOT_FOUND' : status === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR',
  })
}
