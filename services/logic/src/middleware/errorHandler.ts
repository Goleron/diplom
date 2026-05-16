import { Request, Response, NextFunction } from 'express'
import { ApiError } from '../utils/ApiError.js'
import { config } from '../config/index.js'

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const route = `${req.method} ${req.originalUrl || req.url}`
  if (err instanceof ApiError) {
    if (err.statusCode >= 500) {
      console.error('[ApiError]', route, err.statusCode, err.message)
    } else if (err.statusCode >= 400) {
      console.warn('[ApiError]', route, err.statusCode, err.message)
    }
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    })
    return
  }
  if (err instanceof SyntaxError) {
    console.warn('[SyntaxError]', route, err.message)
    res.status(400).json({ error: 'Неверный формат JSON', code: 'BAD_JSON' })
    return
  }
  console.error('Unhandled error:', route, err)
  const status = 500
  const message = config.nodeEnv === 'production' ? 'Внутренняя ошибка сервера' : String(err)
  res.status(status).json({ error: message, code: 'INTERNAL_ERROR' })
}
