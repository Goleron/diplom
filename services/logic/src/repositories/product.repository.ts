import { pool } from '../config/database.js'
import type { Product } from '../types/api.types.js'

const PRODUCT_COLS_FULL = 'id, name, barcode, unit, default_price, COALESCE(requires_prescription, false) AS requires_prescription, created_at, updated_at'
const PRODUCT_COLS_MIN = 'id, name, barcode, unit, default_price, created_at, updated_at'

function rowToProduct(row: Record<string, unknown>): Product {
  return {
    id: Number(row.id),
    name: String(row.name),
    barcode: String(row.barcode),
    unit: String(row.unit ?? 'шт.'),
    default_price: String(row.default_price),
    requires_prescription: row.requires_prescription !== undefined ? Boolean(row.requires_prescription) : false,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

function isUndefinedColumnError(e: unknown): boolean {
  const code = (e as { code?: string })?.code
  return code === '42703' || (typeof (e as Error)?.message === 'string' && (e as Error).message.includes('не существует'))
}

export async function count(search?: string): Promise<number> {
  const params: unknown[] = []
  let q = 'SELECT COUNT(*)::int AS total FROM products'
  if (search?.trim()) {
    params.push(`%${search.trim()}%`)
    q += ' WHERE name ILIKE $1 OR barcode ILIKE $1'
  }
  const r = await pool.query(q, params)
  return r.rows[0]?.total ?? 0
}

export async function list(limit = 50, offset = 0, search?: string): Promise<Product[]> {
  const params: unknown[] = []
  let baseQuery = `SELECT ${PRODUCT_COLS_FULL} FROM products`
  if (search?.trim()) {
    params.push(`%${search.trim()}%`)
    baseQuery += ` WHERE name ILIKE $1 OR barcode ILIKE $1`
  }
  const idx = params.length + 1
  const tail = ` ORDER BY name LIMIT $${idx} OFFSET $${idx + 1}`
  params.push(limit, offset)
  try {
    const result = await pool.query(baseQuery + tail, params)
    return result.rows.map((row: Record<string, unknown>) => rowToProduct(row))
  } catch (e) {
    if (isUndefinedColumnError(e)) {
      const minQuery = `SELECT ${PRODUCT_COLS_MIN} FROM products` + (search?.trim() ? ` WHERE name ILIKE $1 OR barcode ILIKE $1` : '') + tail
      const result = await pool.query(minQuery, params)
      return result.rows.map((row: Record<string, unknown>) => rowToProduct(row))
    }
    throw e
  }
}

export async function findById(id: number): Promise<Product | null> {
  try {
    const result = await pool.query(
      `SELECT ${PRODUCT_COLS_FULL} FROM products WHERE id = $1`,
      [id]
    )
    const row = result.rows[0]
    if (!row) return null
    return rowToProduct(row)
  } catch (e) {
    if (isUndefinedColumnError(e)) {
      const result = await pool.query(`SELECT ${PRODUCT_COLS_MIN} FROM products WHERE id = $1`, [id])
      const row = result.rows[0]
      if (!row) return null
      return rowToProduct(row)
    }
    throw e
  }
}

export async function findByBarcode(barcode: string): Promise<Product | null> {
  try {
    const result = await pool.query(
      `SELECT ${PRODUCT_COLS_FULL} FROM products WHERE barcode = $1`,
      [barcode]
    )
    const row = result.rows[0]
    if (!row) return null
    return rowToProduct(row)
  } catch (e) {
    if (isUndefinedColumnError(e)) {
      const result = await pool.query(`SELECT ${PRODUCT_COLS_MIN} FROM products WHERE barcode = $1`, [barcode])
      const row = result.rows[0]
      if (!row) return null
      return rowToProduct(row)
    }
    throw e
  }
}

export interface CreateProductInput {
  name: string
  barcode: string
  unit?: string
  default_price?: number
  requires_prescription?: boolean
}

export async function create(data: CreateProductInput): Promise<Product> {
  try {
    const result = await pool.query(
      `INSERT INTO products (name, barcode, unit, default_price, requires_prescription)
       VALUES ($1, $2, $3, $4, COALESCE($5, false))
       RETURNING id, name, barcode, unit, default_price, COALESCE(requires_prescription, false) AS requires_prescription, created_at, updated_at`,
      [data.name, data.barcode, data.unit ?? 'шт.', data.default_price ?? 0, data.requires_prescription ?? false]
    )
    return rowToProduct(result.rows[0])
  } catch (e) {
    if (isUndefinedColumnError(e)) {
      const result = await pool.query(
        `INSERT INTO products (name, barcode, unit, default_price)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, barcode, unit, default_price, created_at, updated_at`,
        [data.name, data.barcode, data.unit ?? 'шт.', data.default_price ?? 0]
      )
      return rowToProduct(result.rows[0])
    }
    throw e
  }
}

export async function update(id: number, data: { name?: string; barcode?: string; unit?: string; default_price?: number; requires_prescription?: boolean }): Promise<Product | null> {
  const fields: string[] = []
  const values: unknown[] = []
  let idx = 1
  if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name) }
  if (data.barcode !== undefined) { fields.push(`barcode = $${idx++}`); values.push(data.barcode) }
  if (data.unit !== undefined) { fields.push(`unit = $${idx++}`); values.push(data.unit) }
  if (data.default_price !== undefined) { fields.push(`default_price = $${idx++}`); values.push(data.default_price) }
  if (data.requires_prescription !== undefined) { fields.push(`requires_prescription = $${idx++}`); values.push(data.requires_prescription) }
  if (fields.length === 0) return findById(id)
  values.push(id)
  try {
    const result = await pool.query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${idx} RETURNING ${PRODUCT_COLS_FULL}`,
      values
    )
    const row = result.rows[0]
    if (!row) return null
    return rowToProduct(row)
  } catch (e) {
    if (isUndefinedColumnError(e) && data.requires_prescription !== undefined) {
      const f2 = fields.filter((f) => !f.startsWith('requires_prescription'))
      const v2 = [...fields.map((_, i) => i).filter((i) => !fields[i].startsWith('requires_prescription')).map((i) => values[i]), id]
      if (f2.length === 0) return findById(id)
      const result = await pool.query(
        `UPDATE products SET ${f2.join(', ')} WHERE id = $${f2.length + 1} RETURNING ${PRODUCT_COLS_MIN}`,
        v2
      )
      const row = result.rows[0]
      if (!row) return null
      return rowToProduct(row)
    }
    throw e
  }
}

export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM products WHERE id = $1', [id])
  return (result.rowCount ?? 0) > 0
}
