import { pool } from '../config/database.js'
import type { PharmacyPlan } from '../types/api.types.js'

/** Ошибка «таблица pharmacy_plans отсутствует» (миграция не применена). */
export function isPharmacyPlansTableMissingError(e: unknown): boolean {
  const code = (e as { code?: string })?.code
  const msg = String((e as Error)?.message ?? '')
  return code === '42P01' || (msg.includes('pharmacy_plans') && (msg.includes('не существует') || msg.includes('does not exist')))
}

function rowToPlan(row: Record<string, unknown>): PharmacyPlan {
  return {
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    year: Number(row.year),
    month: row.month != null ? Number(row.month) : null,
    plan_amount: String(row.plan_amount),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

export async function listByPharmacy(pharmacyId: number): Promise<PharmacyPlan[]> {
  const result = await pool.query(
    `SELECT id, pharmacy_id, year, month, plan_amount, created_at, updated_at
     FROM pharmacy_plans WHERE pharmacy_id = $1 ORDER BY year DESC, month DESC NULLS LAST`,
    [pharmacyId]
  )
  return result.rows.map((r: Record<string, unknown>) => rowToPlan(r))
}

export async function findById(id: number): Promise<PharmacyPlan | null> {
  const result = await pool.query(
    `SELECT id, pharmacy_id, year, month, plan_amount, created_at, updated_at
     FROM pharmacy_plans WHERE id = $1`,
    [id]
  )
  const row = result.rows[0]
  return row ? rowToPlan(row) : null
}

export interface CreatePharmacyPlanInput {
  pharmacy_id: number
  year: number
  month?: number | null
  plan_amount: string
}

export async function create(data: CreatePharmacyPlanInput): Promise<PharmacyPlan> {
  const result = await pool.query(
    `INSERT INTO pharmacy_plans (pharmacy_id, year, month, plan_amount)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (pharmacy_id, year, month) DO UPDATE SET plan_amount = $4, updated_at = NOW()
     RETURNING id, pharmacy_id, year, month, plan_amount, created_at, updated_at`,
    [data.pharmacy_id, data.year, data.month ?? null, data.plan_amount]
  )
  return rowToPlan(result.rows[0])
}

export async function update(id: number, data: { year?: number; month?: number | null; plan_amount?: string }): Promise<PharmacyPlan | null> {
  const fields: string[] = []
  const values: unknown[] = []
  let idx = 1
  if (data.year !== undefined) { fields.push(`year = $${idx++}`); values.push(data.year) }
  if (data.month !== undefined) { fields.push(`month = $${idx++}`); values.push(data.month) }
  if (data.plan_amount !== undefined) { fields.push(`plan_amount = $${idx++}`); values.push(data.plan_amount) }
  if (fields.length === 0) return findById(id)
  values.push(id)
  const result = await pool.query(
    `UPDATE pharmacy_plans SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${idx}
     RETURNING id, pharmacy_id, year, month, plan_amount, created_at, updated_at`,
    values
  )
  const row = result.rows[0]
  return row ? rowToPlan(row) : null
}

export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM pharmacy_plans WHERE id = $1', [id])
  return (result.rowCount ?? 0) > 0
}

/** План по аптеке за конкретный период (год или год+месяц). month=null — годовой. */
export async function getForPeriod(pharmacyId: number, year: number, month: number | null): Promise<PharmacyPlan | null> {
  const result = await pool.query(
    `SELECT id, pharmacy_id, year, month, plan_amount, created_at, updated_at
     FROM pharmacy_plans WHERE pharmacy_id = $1 AND year = $2 AND (($3::SMALLINT IS NULL AND month IS NULL) OR month = $3)`,
    [pharmacyId, year, month]
  )
  const row = result.rows[0]
  return row ? rowToPlan(row) : null
}
