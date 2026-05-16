import { pool } from '../config/database.js'
import type { User } from '../types/api.types.js'

export async function findByEmail(email: string): Promise<(User & { password_hash: string; role_slug: string }) | null> {
  const result = await pool.query(
    `SELECT u.id, u.email, u.password_hash, u.full_name, u.role_id, u.is_active, u.created_at, u.updated_at, r.slug AS role_slug
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE LOWER(u.email) = LOWER($1) AND u.is_active = TRUE`,
    [email]
  )
  const row = result.rows[0]
  if (!row) return null
  return {
    id: Number(row.id),
    email: row.email,
    password_hash: row.password_hash,
    full_name: row.full_name,
    role_id: row.role_id,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    role_slug: row.role_slug,
  }
}

export async function updateLastLogin(userId: number): Promise<void> {
  await pool.query(
    'UPDATE users SET last_login_at = NOW() WHERE id = $1',
    [userId]
  )
}

export interface CreateUserInput {
  email: string
  password_hash: string
  full_name: string
  role_id?: number
}

export async function create(data: CreateUserInput): Promise<User & { role_slug: string }> {
  const roleId = data.role_id ?? 3
  const result = await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email, full_name, role_id, is_active, created_at, updated_at`,
    [data.email.toLowerCase().trim(), data.password_hash, data.full_name, roleId]
  )
  const row = result.rows[0]
  const roleResult = await pool.query('SELECT slug FROM roles WHERE id = $1', [roleId])
  const roleSlug = roleResult.rows[0]?.slug ?? 'pharmacist'
  return {
    id: Number(row.id),
    email: row.email,
    full_name: row.full_name,
    role_id: row.role_id,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    role_slug: roleSlug,
  }
}

export async function existsByEmail(email: string): Promise<boolean> {
  const result = await pool.query(
    'SELECT 1 FROM users WHERE LOWER(email) = LOWER($1)',
    [email]
  )
  return result.rows.length > 0
}

export async function list(): Promise<(User & { role_slug: string })[]> {
  const result = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.role_id, u.is_active, u.created_at, u.updated_at, r.slug AS role_slug
     FROM users u
     JOIN roles r ON r.id = u.role_id
     ORDER BY u.email`
  )
  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    email: String(row.email),
    full_name: String(row.full_name),
    role_id: Number(row.role_id),
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    role_slug: String(row.role_slug),
  }))
}

export async function findById(id: number): Promise<(User & { role_slug: string }) | null> {
  const result = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.role_id, u.is_active, u.created_at, u.updated_at, r.slug AS role_slug
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE u.id = $1`,
    [id]
  )
  const row = result.rows[0]
  if (!row) return null
  return {
    id: Number(row.id),
    email: row.email,
    full_name: row.full_name,
    role_id: row.role_id,
    is_active: row.is_active,
    created_at: row.created_at,
    updated_at: row.updated_at,
    role_slug: row.role_slug,
  }
}

export interface UpdateUserInput {
  full_name?: string
  role_id?: number
  password_hash?: string
  is_active?: boolean
}

export async function update(id: number, data: UpdateUserInput): Promise<(User & { role_slug: string }) | null> {
  const fields: string[] = []
  const values: unknown[] = []
  let idx = 1
  if (data.full_name !== undefined) { fields.push(`full_name = $${idx++}`); values.push(data.full_name) }
  if (data.role_id !== undefined) { fields.push(`role_id = $${idx++}`); values.push(data.role_id) }
  if (data.password_hash !== undefined) { fields.push(`password_hash = $${idx++}`); values.push(data.password_hash) }
  if (data.is_active !== undefined) { fields.push(`is_active = $${idx++}`); values.push(data.is_active) }
  if (fields.length === 0) return findById(id)
  values.push(id)
  await pool.query(
    `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${idx}`,
    values
  )
  return findById(id)
}

export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM users WHERE id = $1', [id])
  return (result.rowCount ?? 0) > 0
}
