import { pool } from '../config/database.js'
import type { Shift } from '../types/api.types.js'

export interface ListShiftsFilters {
  pharmacy_id: number
  active_only?: boolean
  limit?: number
  offset?: number
}

function rowToShift(row: Record<string, unknown>): Shift {
  return {
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    started_at: String(row.started_at),
    ended_at: row.ended_at != null ? String(row.ended_at) : null,
    created_at: String(row.created_at),
  }
}

export async function list(filters: ListShiftsFilters): Promise<Shift[]> {
  const { pharmacy_id, active_only, limit = 50, offset = 0 } = filters
  let query = `SELECT id, pharmacy_id, started_at, ended_at, created_at FROM shifts WHERE pharmacy_id = $1`
  const params: unknown[] = [pharmacy_id]
  if (active_only) {
    query += ' AND ended_at IS NULL'
  }
  const limitIdx = params.length + 1
  const offsetIdx = params.length + 2
  params.push(limit, offset)
  query += ` ORDER BY started_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`
  const result = await pool.query(query, params)
  return result.rows.map((r: Record<string, unknown>) => rowToShift(r))
}

export async function findById(id: number): Promise<Shift | null> {
  const result = await pool.query(
    'SELECT id, pharmacy_id, started_at, ended_at, created_at FROM shifts WHERE id = $1',
    [id]
  )
  const row = result.rows[0]
  return row ? rowToShift(row) : null
}

export async function getShiftEmployees(shiftId: number): Promise<number[]> {
  const result = await pool.query(
    'SELECT employee_id FROM shift_employees WHERE shift_id = $1 AND left_at IS NULL',
    [shiftId]
  )
  return result.rows.map((r: Record<string, unknown>) => Number(r.employee_id))
}

export interface CreateShiftInput {
  pharmacy_id: number
  started_at?: string
}

export async function create(data: CreateShiftInput): Promise<Shift> {
  const startedAt = data.started_at ?? new Date().toISOString()
  const result = await pool.query(
    `INSERT INTO shifts (pharmacy_id, started_at) VALUES ($1, $2)
     RETURNING id, pharmacy_id, started_at, ended_at, created_at`,
    [data.pharmacy_id, startedAt]
  )
  return rowToShift(result.rows[0])
}

export async function endShift(id: number): Promise<Shift | null> {
  const result = await pool.query(
    `UPDATE shifts SET ended_at = NOW() WHERE id = $1 AND ended_at IS NULL
     RETURNING id, pharmacy_id, started_at, ended_at, created_at`,
    [id]
  )
  const row = result.rows[0]
  return row ? rowToShift(row) : null
}

export async function addEmployee(shiftId: number, employeeId: number): Promise<void> {
  await pool.query(
    `INSERT INTO shift_employees (shift_id, employee_id) VALUES ($1, $2)
     ON CONFLICT (shift_id, employee_id) DO NOTHING`,
    [shiftId, employeeId]
  )
}

export async function removeEmployee(shiftId: number, employeeId: number): Promise<boolean> {
  const result = await pool.query(
    `UPDATE shift_employees SET left_at = NOW() WHERE shift_id = $1 AND employee_id = $2 AND left_at IS NULL`,
    [shiftId, employeeId]
  )
  return (result.rowCount ?? 0) > 0
}
