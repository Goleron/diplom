import { pool } from '../config/database.js'
import type { Encashment } from '../types/api.types.js'

export interface ListEncashmentsFilters {
  pharmacy_id: number
  limit?: number
  offset?: number
}

function rowToEncashment(row: Record<string, unknown>): Encashment {
  return {
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    user_id: Number(row.user_id),
    amount: String(row.amount),
    comment: row.comment != null ? String(row.comment) : null,
    created_at: String(row.created_at),
  }
}

export async function list(filters: ListEncashmentsFilters): Promise<Encashment[]> {
  const { pharmacy_id, limit = 50, offset = 0 } = filters
  const result = await pool.query(
    `SELECT id, pharmacy_id, user_id, amount, comment, created_at
     FROM encashments WHERE pharmacy_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [pharmacy_id, limit, offset]
  )
  return result.rows.map((r: Record<string, unknown>) => rowToEncashment(r))
}

export async function findById(id: number): Promise<Encashment | null> {
  const result = await pool.query(
    `SELECT id, pharmacy_id, user_id, amount, comment, created_at
     FROM encashments WHERE id = $1`,
    [id]
  )
  const row = result.rows[0]
  return row ? rowToEncashment(row) : null
}

export interface CreateEncashmentInput {
  pharmacy_id: number
  user_id: number
  amount: string
  comment?: string
}

export async function create(data: CreateEncashmentInput): Promise<Encashment> {
  const result = await pool.query(
    `INSERT INTO encashments (pharmacy_id, user_id, amount, comment)
     VALUES ($1, $2, $3, $4)
     RETURNING id, pharmacy_id, user_id, amount, comment, created_at`,
    [data.pharmacy_id, data.user_id, data.amount, data.comment ?? null]
  )
  return rowToEncashment(result.rows[0])
}
