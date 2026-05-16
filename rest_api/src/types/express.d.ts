import type { UserPayload } from './api.types.js'

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload
    }
  }
}

export {}
