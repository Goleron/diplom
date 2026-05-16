import { Request, Response, NextFunction } from 'express'

function decodeBase64Header(value: string | undefined): string {
  if (value === undefined || value === '') return ''
  try {
    return Buffer.from(value, 'base64').toString('utf8')
  } catch {
    return value
  }
}

/** Декодирует X-User-Name и X-User-Email из Base64 (кириллица в заголовках HTTP недопустима) */
export function decodeUserHeadersMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const name = req.headers['x-user-name']
  const email = req.headers['x-user-email']
  if (typeof name === 'string') (req.headers as Record<string, string>)['x-user-name'] = decodeBase64Header(name)
  if (typeof email === 'string') (req.headers as Record<string, string>)['x-user-email'] = decodeBase64Header(email)
  next()
}
