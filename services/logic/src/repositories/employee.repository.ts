import { pool } from '../config/database.js'
import type { Employee } from '../types/api.types.js'

export interface ListEmployeesFilters {
  role_slug?: string
  is_active?: boolean
  pharmacy_id?: number
  search?: string
  limit?: number
  offset?: number
}

function rowToEmployee(row: Record<string, unknown>): Employee {
  return {
    id: Number(row.id),
    full_name: String(row.full_name),
    role_slug: String(row.role_slug),
    phone: row.phone != null ? String(row.phone) : null,
    is_active: Boolean(row.is_active),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

export async function count(filters: ListEmployeesFilters = {}): Promise<number> {
  const { role_slug, is_active, pharmacy_id, search } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  let from = 'employees e'
  if (pharmacy_id) {
    from += ' JOIN pharmacy_employees pe ON pe.employee_id = e.id AND pe.pharmacy_id = $' + idx
    params.push(pharmacy_id)
    idx++
  }
  if (role_slug) { conditions.push(`e.role_slug = $${idx++}`); params.push(role_slug) }
  if (is_active !== undefined) { conditions.push(`e.is_active = $${idx++}`); params.push(is_active) }
  if (search?.trim()) { conditions.push(`(e.full_name ILIKE $${idx} OR e.phone ILIKE $${idx})`); params.push(`%${search.trim()}%`); idx++ }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const r = await pool.query(`SELECT COUNT(DISTINCT e.id)::int AS total FROM ${from} ${where}`, params)
  return r.rows[0]?.total ?? 0
}

export async function list(filters: ListEmployeesFilters = {}): Promise<Employee[]> {
  const { role_slug, is_active, pharmacy_id, search, limit = 50, offset = 0 } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1

  let from = 'employees e'
  if (pharmacy_id) {
    from += ' JOIN pharmacy_employees pe ON pe.employee_id = e.id AND pe.pharmacy_id = $' + idx
    params.push(pharmacy_id)
    idx++
  }
  if (role_slug) {
    conditions.push(`e.role_slug = $${idx++}`)
    params.push(role_slug)
  }
  if (is_active !== undefined) {
    conditions.push(`e.is_active = $${idx++}`)
    params.push(is_active)
  }
  if (search?.trim()) {
    conditions.push(`(e.full_name ILIKE $${idx} OR e.phone ILIKE $${idx})`)
    params.push(`%${search.trim()}%`)
    idx++
  }
  params.push(limit, offset)
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await pool.query(
    `SELECT DISTINCT e.id, e.full_name, e.role_slug, e.phone, e.is_active, e.created_at, e.updated_at
     FROM ${from}
     ${where}
     ORDER BY e.full_name
     LIMIT $${idx} OFFSET $${idx + 1}`,
    params
  )
  return result.rows.map((r: Record<string, unknown>) => rowToEmployee(r))
}

export async function findById(id: number): Promise<Employee | null> {
  const result = await pool.query(
    `SELECT id, full_name, role_slug, phone, is_active, created_at, updated_at
     FROM employees WHERE id = $1`,
    [id]
  )
  const row = result.rows[0]
  if (!row) return null
  return rowToEmployee(row)
}

/** Сотрудник по привязке к учётной записи (для РГА и др.). Возвращает null, если столбец user_id отсутствует (миграция 003 не применена). */
export async function findByUserId(userId: number): Promise<Employee | null> {
  try {
    const result = await pool.query(
      `SELECT id, full_name, role_slug, phone, is_active, created_at, updated_at
       FROM employees WHERE user_id = $1`,
      [userId]
    )
    const row = result.rows[0]
    if (!row) return null
    return rowToEmployee(row)
  } catch (e) {
    const code = (e as { code?: string })?.code
    if (code === '42703' || (typeof (e as Error)?.message === 'string' && (e as Error).message.includes('user_id'))) {
      return null
    }
    throw e
  }
}

export async function getPharmacyIds(employeeId: number): Promise<number[]> {
  const result = await pool.query(
    'SELECT pharmacy_id FROM pharmacy_employees WHERE employee_id = $1',
    [employeeId]
  )
  return result.rows.map((r: Record<string, unknown>) => Number(r.pharmacy_id))
}

export interface CreateEmployeeInput {
  full_name: string
  role_slug: string
  phone?: string
  is_active?: boolean
}

export async function create(data: CreateEmployeeInput): Promise<Employee> {
  const result = await pool.query(
    `INSERT INTO employees (full_name, role_slug, phone, is_active)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, role_slug, phone, is_active, created_at, updated_at`,
    [
      data.full_name,
      data.role_slug,
      data.phone ?? null,
      data.is_active ?? true,
    ]
  )
  return rowToEmployee(result.rows[0])
}

export interface UpdateEmployeeInput {
  full_name?: string
  role_slug?: string
  phone?: string
  is_active?: boolean
}

export async function update(id: number, data: UpdateEmployeeInput): Promise<Employee | null> {
  const fields: string[] = []
  const values: unknown[] = []
  let i = 1
  if (data.full_name !== undefined) { fields.push(`full_name = $${i++}`); values.push(data.full_name) }
  if (data.role_slug !== undefined) { fields.push(`role_slug = $${i++}`); values.push(data.role_slug) }
  if (data.phone !== undefined) { fields.push(`phone = $${i++}`); values.push(data.phone) }
  if (data.is_active !== undefined) { fields.push(`is_active = $${i++}`); values.push(data.is_active) }
  if (fields.length === 0) return findById(id)
  values.push(id)
  const result = await pool.query(
    `UPDATE employees SET ${fields.join(', ')} WHERE id = $${i}
     RETURNING id, full_name, role_slug, phone, is_active, created_at, updated_at`,
    values
  )
  const row = result.rows[0]
  return row ? rowToEmployee(row) : null
}

export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM employees WHERE id = $1', [id])
  return (result.rowCount ?? 0) > 0
}

export async function assignToPharmacy(employeeId: number, pharmacyId: number): Promise<void> {
  await pool.query(
    `INSERT INTO pharmacy_employees (pharmacy_id, employee_id) VALUES ($1, $2)
     ON CONFLICT (pharmacy_id, employee_id) DO NOTHING`,
    [pharmacyId, employeeId]
  )
}

export async function unassignFromPharmacy(employeeId: number, pharmacyId: number): Promise<boolean> {
  const result = await pool.query(
    'DELETE FROM pharmacy_employees WHERE employee_id = $1 AND pharmacy_id = $2',
    [employeeId, pharmacyId]
  )
  return (result.rowCount ?? 0) > 0
}
