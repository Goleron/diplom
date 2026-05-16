import { Request, Response, NextFunction } from 'express'
import { config } from '../config/index.js'
import { ApiError } from '../utils/ApiError.js'

export function internalApiKeyMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const key = req.headers['x-internal-api-key']
  if (key !== config.internalApiKey) {
    next(ApiError.unauthorized('Invalid internal API key'))
    return
  }
  next()
}
