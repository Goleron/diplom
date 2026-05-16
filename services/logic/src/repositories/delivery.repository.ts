import { pool } from '../config/database.js'
import type { Delivery } from '../types/api.types.js'

export interface ListDeliveriesFilters {
  purchase_order_id?: number
  status?: string
  pharmacy_id?: number
  limit?: number
  offset?: number
}

export function rowToDelivery(row: Record<string, unknown>): Delivery {
  return {
    id: Number(row.id),
    purchase_order_id: Number(row.purchase_order_id),
    pharmacy_id: row.pharmacy_id != null ? Number(row.pharmacy_id) : null,
    received_at: row.received_at != null ? String(row.received_at) : null,
    status: String(row.status),
    created_at: String(row.created_at),
  }
}

export async function count(filters: ListDeliveriesFilters = {}): Promise<number> {
  const { purchase_order_id, status, pharmacy_id } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  if (purchase_order_id) { conditions.push(`purchase_order_id = $${idx++}`); params.push(purchase_order_id) }
  if (status) { conditions.push(`status = $${idx++}`); params.push(status) }
  if (pharmacy_id) { conditions.push(`pharmacy_id = $${idx++}`); params.push(pharmacy_id) }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const r = await pool.query(`SELECT COUNT(*)::int AS total FROM deliveries ${where}`, params)
  return r.rows[0]?.total ?? 0
}

export async function list(filters: ListDeliveriesFilters = {}): Promise<Delivery[]> {
  const { purchase_order_id, status, pharmacy_id, limit = 50, offset = 0 } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  if (purchase_order_id) {
    conditions.push(`purchase_order_id = $${idx++}`)
    params.push(purchase_order_id)
  }
  if (status) {
    conditions.push(`status = $${idx++}`)
    params.push(status)
  }
  if (pharmacy_id) {
    conditions.push(`pharmacy_id = $${idx++}`)
    params.push(pharmacy_id)
  }
  params.push(limit, offset)
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await pool.query(
    `SELECT id, purchase_order_id, pharmacy_id, received_at, status, created_at
     FROM deliveries ${where}
     ORDER BY created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    params
  )
  return result.rows.map((r: Record<string, unknown>) => rowToDelivery(r))
}

export async function findById(id: number): Promise<Delivery | null> {
  const result = await pool.query(
    `SELECT id, purchase_order_id, pharmacy_id, received_at, status, created_at
     FROM deliveries WHERE id = $1`,
    [id]
  )
  const row = result.rows[0]
  return row ? rowToDelivery(row) : null
}

export interface CreateDeliveryInput {
  purchase_order_id: number
  pharmacy_id: number
}

export async function create(data: CreateDeliveryInput): Promise<Delivery> {
  const result = await pool.query(
    `INSERT INTO deliveries (purchase_order_id, pharmacy_id, status)
     VALUES ($1, $2, 'expected')
     RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`,
    [data.purchase_order_id, data.pharmacy_id]
  )
  return rowToDelivery(result.rows[0])
}

export async function markReceived(id: number): Promise<Delivery | null> {
  const result = await pool.query(
    `UPDATE deliveries SET status = 'received', received_at = NOW()
     WHERE id = $1 AND status = 'expected'
     RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`,
    [id]
  )
  const row = result.rows[0]
  return row ? rowToDelivery(row) : null
}

export async function cancel(id: number): Promise<Delivery | null> {
  const result = await pool.query(
    `UPDATE deliveries SET status = 'cancelled'
     WHERE id = $1 AND status = 'expected'
     RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`,
    [id]
  )
  const row = result.rows[0]
  return row ? rowToDelivery(row) : null
}

export async function getPurchaseOrderItems(purchaseOrderId: number): Promise<{ product_id: number; quantity: number }[]> {
  const result = await pool.query(
    'SELECT product_id, quantity FROM purchase_order_items WHERE purchase_order_id = $1',
    [purchaseOrderId]
  )
  return result.rows.map((r: Record<string, unknown>) => ({
    product_id: Number(r.product_id),
    quantity: Number(r.quantity),
  }))
}
