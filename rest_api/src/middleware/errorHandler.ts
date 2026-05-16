import { Request, Response, NextFunction } from 'express'
import { ApiError } from '../utils/ApiError.js'
import { config } from '../config/index.js'

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    })
    return
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'Неверный формат JSON', code: 'BAD_JSON' })
    return
  }
  console.error('Unhandled error:', err)
  const status = 500
  const message = config.nodeEnv === 'production' ? 'Внутренняя ошибка сервера' : String(err)
  res.status(status).json({ error: message, code: 'INTERNAL_ERROR' })
}
