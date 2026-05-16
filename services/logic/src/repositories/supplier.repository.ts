import { pool } from '../config/database.js'
import type { Supplier } from '../types/api.types.js'

export interface ListSuppliersFilters {
  search?: string
  limit?: number
  offset?: number
}

function rowToSupplier(row: Record<string, unknown>): Supplier {
  return {
    id: Number(row.id),
    name: String(row.name),
    inn: row.inn != null ? String(row.inn) : null,
    phone: row.phone != null ? String(row.phone) : null,
    contact_name: row.contact_name != null ? String(row.contact_name) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

export async function count(filters: ListSuppliersFilters = {}): Promise<number> {
  const { search } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  if (search?.trim()) {
    conditions.push(`(s.name ILIKE $${idx} OR s.inn ILIKE $${idx} OR s.contact_name ILIKE $${idx})`)
    params.push(`%${search.trim()}%`)
    idx++
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const r = await pool.query(`SELECT COUNT(*)::int AS total FROM suppliers s ${where}`, params)
  return r.rows[0]?.total ?? 0
}

export async function list(filters: ListSuppliersFilters = {}): Promise<Supplier[]> {
  const { search, limit = 50, offset = 0 } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  if (search?.trim()) {
    conditions.push(`(s.name ILIKE $${idx} OR s.inn ILIKE $${idx} OR s.contact_name ILIKE $${idx})`)
    params.push(`%${search.trim()}%`)
    idx++
  }
  params.push(limit, offset)
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await pool.query(
    `SELECT id, name, inn, phone, contact_name, created_at, updated_at
     FROM suppliers s ${where}
     ORDER BY s.name
     LIMIT $${idx} OFFSET $${idx + 1}`,
    params
  )
  return result.rows.map((r: Record<string, unknown>) => rowToSupplier(r))
}

export async function findById(id: number): Promise<Supplier | null> {
  const result = await pool.query(
    `SELECT id, name, inn, phone, contact_name, created_at, updated_at
     FROM suppliers WHERE id = $1`,
    [id]
  )
  const row = result.rows[0]
  return row ? rowToSupplier(row) : null
}

export interface CreateSupplierInput {
  name: string
  inn?: string
  phone?: string
  contact_name?: string
}

export async function create(data: CreateSupplierInput): Promise<Supplier> {
  const result = await pool.query(
    `INSERT INTO suppliers (name, inn, phone, contact_name)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, inn, phone, contact_name, created_at, updated_at`,
    [data.name, data.inn ?? null, data.phone ?? null, data.contact_name ?? null]
  )
  return rowToSupplier(result.rows[0])
}

export interface UpdateSupplierInput {
  name?: string
  inn?: string
  phone?: string
  contact_name?: string
}

export async function update(id: number, data: UpdateSupplierInput): Promise<Supplier | null> {
  const fields: string[] = []
  const values: unknown[] = []
  let i = 1
  if (data.name !== undefined) { fields.push(`name = $${i++}`); values.push(data.name) }
  if (data.inn !== undefined) { fields.push(`inn = $${i++}`); values.push(data.inn) }
  if (data.phone !== undefined) { fields.push(`phone = $${i++}`); values.push(data.phone) }
  if (data.contact_name !== undefined) { fields.push(`contact_name = $${i++}`); values.push(data.contact_name) }
  if (fields.length === 0) return findById(id)
  values.push(id)
  const result = await pool.query(
    `UPDATE suppliers SET ${fields.join(', ')} WHERE id = $${i}
     RETURNING id, name, inn, phone, contact_name, created_at, updated_at`,
    values
  )
  const row = result.rows[0]
  return row ? rowToSupplier(row) : null
}

export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM suppliers WHERE id = $1', [id])
  return (result.rowCount ?? 0) > 0
}
