import { Router, Request, Response, NextFunction } from 'express'
import { pool } from '../config/database.js'
import { ApiError } from '../utils/ApiError.js'

const router = Router()

function getRoleSlug(req: Request): string {
  const v = req.headers['x-user-role-slug']
  return typeof v === 'string' ? v : ''
}

/** Список ролей (для админа при создании пользователей). */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (getRoleSlug(req) !== 'admin') throw ApiError.forbidden('Доступ только для администратора')
    const result = await pool.query(
      'SELECT id, slug, name, description FROM roles ORDER BY id'
    )
    const data = result.rows.map((row: Record<string, unknown>) => ({
      id: Number(row.id),
      slug: String(row.slug),
      name: String(row.name),
      description: row.description != null ? String(row.description) : null,
    }))
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

export default router
