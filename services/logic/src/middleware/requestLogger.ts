import { Request, Response, NextFunction } from 'express'
import { ApiError } from '../utils/ApiError.js'

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now()
  const onFinish = () => {
    const duration = Date.now() - start
    const status = res.statusCode
    const msg = `${req.method} ${req.originalUrl || req.url} ${status} ${duration}ms`
    if (status >= 500) {
      console.error(msg)
    } else if (status >= 400) {
      console.warn(msg)
    } else {
      console.log(msg)
    }
  }
  res.on('finish', onFinish)
  next()
}
