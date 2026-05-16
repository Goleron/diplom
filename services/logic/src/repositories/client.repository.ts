import { pool } from '../config/database.js'
import type { Client } from '../types/api.types.js'

export interface ListClientsFilters {
  search?: string
  limit?: number
  offset?: number
}

export async function count(filters: ListClientsFilters = {}): Promise<number> {
  const { search } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  if (search?.trim()) {
    conditions.push(`(c.full_name ILIKE $${idx} OR c.phone ILIKE $${idx} OR c.email ILIKE $${idx})`)
    params.push(`%${search.trim()}%`)
    idx++
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const r = await pool.query(`SELECT COUNT(*)::int AS total FROM clients c ${where}`, params)
  return r.rows[0]?.total ?? 0
}

export async function list(filters: ListClientsFilters = {}): Promise<Client[]> {
  const { search, limit = 50, offset = 0 } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1

  if (search?.trim()) {
    conditions.push(`(c.full_name ILIKE $${idx} OR c.phone ILIKE $${idx} OR c.email ILIKE $${idx})`)
    params.push(`%${search.trim()}%`)
    idx++
  }
  params.push(limit, offset)
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await pool.query(
    `SELECT id, full_name, phone, email, created_at, updated_at
     FROM clients c
     ${where}
     ORDER BY c.full_name
     LIMIT $${idx} OFFSET $${idx + 1}`,
    params
  )
  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    full_name: String(row.full_name),
    phone: row.phone != null ? String(row.phone) : null,
    email: row.email != null ? String(row.email) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }))
}

export async function findById(id: number): Promise<Client | null> {
  const result = await pool.query(
    `SELECT id, full_name, phone, email, created_at, updated_at
     FROM clients WHERE id = $1`,
    [id]
  )
  const row = result.rows[0]
  if (!row) return null
  return {
    id: Number(row.id),
    full_name: row.full_name,
    phone: row.phone,
    email: row.email,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export interface CreateClientInput {
  full_name: string
  phone?: string
  email?: string
}

export async function create(data: CreateClientInput): Promise<Client> {
  const result = await pool.query(
    `INSERT INTO clients (full_name, phone, email)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, phone, email, created_at, updated_at`,
    [data.full_name, data.phone ?? null, data.email ?? null]
  )
  const row = result.rows[0]
  return {
    id: Number(row.id),
    full_name: row.full_name,
    phone: row.phone,
    email: row.email,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export interface UpdateClientInput {
  full_name?: string
  phone?: string
  email?: string
}

export async function update(id: number, data: UpdateClientInput): Promise<Client | null> {
  const fields: string[] = []
  const values: unknown[] = []
  let idx = 1
  if (data.full_name !== undefined) {
    fields.push(`full_name = $${idx++}`)
    values.push(data.full_name)
  }
  if (data.phone !== undefined) {
    fields.push(`phone = $${idx++}`)
    values.push(data.phone)
  }
  if (data.email !== undefined) {
    fields.push(`email = $${idx++}`)
    values.push(data.email)
  }
  if (fields.length === 0) return findById(id)
  values.push(id)
  const result = await pool.query(
    `UPDATE clients SET ${fields.join(', ')} WHERE id = $${idx}
     RETURNING id, full_name, phone, email, created_at, updated_at`,
    values
  )
  const row = result.rows[0]
  if (!row) return null
  return {
    id: Number(row.id),
    full_name: row.full_name,
    phone: row.phone,
    email: row.email,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM clients WHERE id = $1', [id])
  return (result.rowCount ?? 0) > 0
}
