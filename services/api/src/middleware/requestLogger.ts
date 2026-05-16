import { Request, Response, NextFunction } from 'express'

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now()
  res.on('finish', () => {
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
  })
  next()
}
