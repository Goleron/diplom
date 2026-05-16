import { Request, Response, NextFunction } from 'express'
import { callLogic } from './lib/logicClient.js'

/** Прокси GET запроса в Logic */
export function proxyGet(path: string, mapParams?: (req: Request) => string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const p = mapParams ? mapParams(req) : path
      const q = new URLSearchParams(req.query as Record<string, string>).toString()
      const fullPath = q ? `${p}?${q}` : p
      const { status, data } = await callLogic('GET', fullPath, {
        userId: req.user?.id,
        userEmail: req.user?.email,
        userName: req.user?.fullName,
        userRoleId: req.user?.roleId,
        userRoleSlug: req.user?.roleSlug,
      })
      res.status(status).json(data)
    } catch (e) {
      console.error('[API] Logic request failed:', e instanceof Error ? e.message : e)
      next({ statusCode: 502, message: 'Logic service unavailable' })
    }
  }
}

/** Прокси POST без авторизации (login, register) */
export function proxyPostPublic(path: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { status, data } = await callLogic('POST', path, { body: req.body })
      res.status(status).json(data)
    } catch (e) {
      console.error('[API] Logic request failed:', e instanceof Error ? e.message : e)
      next({ statusCode: 502, message: 'Logic service unavailable' })
    }
  }
}

/** Прокси POST с передачей user */
export function proxyPost(path: string, mapPath?: (req: Request) => string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const p = mapPath ? mapPath(req) : path
      const { status, data } = await callLogic('POST', p, {
        body: req.body,
        userId: req.user?.id,
        userEmail: req.user?.email,
        userName: req.user?.fullName,
        userRoleId: req.user?.roleId,
        userRoleSlug: req.user?.roleSlug,
      })
      res.status(status).json(data)
    } catch (e) {
      console.error('[API] Logic request failed:', e instanceof Error ? e.message : e)
      next({ statusCode: 502, message: 'Logic service unavailable' })
    }
  }
}

/** Прокси PATCH */
export function proxyPatch(path: string, mapPath?: (req: Request) => string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const p = mapPath ? mapPath(req) : path
      const { status, data } = await callLogic('PATCH', p, {
        body: req.body,
        userId: req.user?.id,
        userEmail: req.user?.email,
        userName: req.user?.fullName,
        userRoleId: req.user?.roleId,
        userRoleSlug: req.user?.roleSlug,
      })
      res.status(status).json(data)
    } catch (e) {
      console.error('[API] Logic request failed:', e instanceof Error ? e.message : e)
      next({ statusCode: 502, message: 'Logic service unavailable' })
    }
  }
}

/** Прокси DELETE */
export function proxyDelete(path: string, mapPath?: (req: Request) => string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const p = mapPath ? mapPath(req) : path
      const { status, data } = await callLogic('DELETE', p, {
        userId: req.user?.id,
        userEmail: req.user?.email,
        userName: req.user?.fullName,
        userRoleId: req.user?.roleId,
        userRoleSlug: req.user?.roleSlug,
      })
      if (status === 204) return res.status(204).send()
      res.status(status).json(data)
    } catch (e) {
      console.error('[API] Logic request failed:', e instanceof Error ? e.message : e)
      next({ statusCode: 502, message: 'Logic service unavailable' })
    }
  }
}
