import { pool } from '../config/database.js'
import type { Product } from '../types/api.types.js'

export async function list(limit = 50, offset = 0, search?: string): Promise<Product[]> {
  let query = `SELECT id, name, barcode, unit, default_price, created_at, updated_at FROM products`
  const params: unknown[] = []
  if (search?.trim()) {
    params.push(`%${search.trim()}%`)
    query += ` WHERE name ILIKE $1 OR barcode ILIKE $1`
  }
  params.push(limit, offset)
  const idx = params.length - 1
  query += ` ORDER BY name LIMIT $${idx} OFFSET $${idx + 1}`
  const result = await pool.query(query, params)
  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    name: String(row.name),
    barcode: String(row.barcode),
    unit: String(row.unit),
    default_price: String(row.default_price),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }))
}

export async function findById(id: number): Promise<Product | null> {
  const result = await pool.query(
    `SELECT id, name, barcode, unit, default_price, created_at, updated_at FROM products WHERE id = $1`,
    [id]
  )
  const row = result.rows[0]
  if (!row) return null
  return {
    id: Number(row.id),
    name: row.name,
    barcode: row.barcode,
    unit: row.unit,
    default_price: String(row.default_price),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export async function findByBarcode(barcode: string): Promise<Product | null> {
  const result = await pool.query(
    `SELECT id, name, barcode, unit, default_price, created_at, updated_at FROM products WHERE barcode = $1`,
    [barcode]
  )
  const row = result.rows[0]
  if (!row) return null
  return {
    id: Number(row.id),
    name: row.name,
    barcode: row.barcode,
    unit: row.unit,
    default_price: String(row.default_price),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export interface CreateProductInput {
  name: string
  barcode: string
  unit?: string
  default_price?: number
}

export async function create(data: CreateProductInput): Promise<Product> {
  const result = await pool.query(
    `INSERT INTO products (name, barcode, unit, default_price)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, barcode, unit, default_price, created_at, updated_at`,
    [data.name, data.barcode, data.unit ?? 'шт.', data.default_price ?? 0]
  )
  const row = result.rows[0]
  return {
    id: Number(row.id),
    name: row.name,
    barcode: row.barcode,
    unit: row.unit,
    default_price: String(row.default_price),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export async function update(id: number, data: { name?: string; barcode?: string; unit?: string; default_price?: number }): Promise<Product | null> {
  const fields: string[] = []
  const values: unknown[] = []
  let idx = 1
  if (data.name !== undefined) { fields.push(`name = $${idx++}`); values.push(data.name) }
  if (data.barcode !== undefined) { fields.push(`barcode = $${idx++}`); values.push(data.barcode) }
  if (data.unit !== undefined) { fields.push(`unit = $${idx++}`); values.push(data.unit) }
  if (data.default_price !== undefined) { fields.push(`default_price = $${idx++}`); values.push(data.default_price) }
  if (fields.length === 0) return findById(id)
  values.push(id)
  const result = await pool.query(
    `UPDATE products SET ${fields.join(', ')} WHERE id = $${idx}
     RETURNING id, name, barcode, unit, default_price, created_at, updated_at`,
    values
  )
  const row = result.rows[0]
  if (!row) return null
  return {
    id: Number(row.id),
    name: row.name,
    barcode: row.barcode,
    unit: row.unit,
    default_price: String(row.default_price),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export async function remove(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM products WHERE id = $1', [id])
  return (result.rowCount ?? 0) > 0
}
