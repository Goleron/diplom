import { pool } from '../config/database.js'
import type { PurchaseOrder, PurchaseOrderItem } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export interface ListPurchaseOrdersFilters {
  supplier_id?: number
  status?: string
  limit?: number
  offset?: number
}

export async function count(filters: ListPurchaseOrdersFilters = {}): Promise<number> {
  const { supplier_id, status } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  if (supplier_id) { conditions.push(`supplier_id = $${idx++}`); params.push(supplier_id) }
  if (status) { conditions.push(`status = $${idx++}`); params.push(status) }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const r = await pool.query(`SELECT COUNT(*)::int AS total FROM purchase_orders ${where}`, params)
  return r.rows[0]?.total ?? 0
}

export async function list(
  filters: ListPurchaseOrdersFilters = {}
): Promise<PurchaseOrder[]> {
  const { supplier_id, status, limit = 50, offset = 0 } = filters
  const conditions: string[] = []
  const params: unknown[] = []
  let idx = 1
  if (supplier_id) {
    conditions.push(`supplier_id = $${idx++}`)
    params.push(supplier_id)
  }
  if (status) {
    conditions.push(`status = $${idx++}`)
    params.push(status)
  }
  params.push(limit, offset)
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const result = await pool.query(
    `SELECT id, supplier_id, order_date, total, status, created_at, updated_at
     FROM purchase_orders ${where}
     ORDER BY order_date DESC, id DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    params
  )
  return result.rows.map((r: Record<string, unknown>) => ({
    id: Number(r.id),
    supplier_id: Number(r.supplier_id),
    order_date: String(r.order_date).slice(0, 10),
    total: String(r.total),
    status: String(r.status),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }))
}

export async function findById(
  id: number
): Promise<(PurchaseOrder & { items: PurchaseOrderItem[] }) | null> {
  const orderResult = await pool.query(
    `SELECT id, supplier_id, order_date, total, status, created_at, updated_at
     FROM purchase_orders WHERE id = $1`,
    [id]
  )
  const row = orderResult.rows[0]
  if (!row) return null
  const itemsResult = await pool.query(
    `SELECT id, purchase_order_id, product_id, quantity, price
     FROM purchase_order_items WHERE purchase_order_id = $1`,
    [id]
  )
  return {
    id: Number(row.id),
    supplier_id: Number(row.supplier_id),
    order_date: String(row.order_date).slice(0, 10),
    total: String(row.total),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items: itemsResult.rows.map((i: Record<string, unknown>) => ({
      id: Number(i.id),
      purchase_order_id: Number(i.purchase_order_id),
      product_id: Number(i.product_id),
      quantity: Number(i.quantity),
      price: String(i.price),
    })),
  }
}

export interface CreatePurchaseOrderInput {
  supplier_id: number
  order_date: string
  items: { product_id: number; quantity: number; price: string }[]
}

export async function create(
  data: CreatePurchaseOrderInput
): Promise<PurchaseOrder & { items: PurchaseOrderItem[] }> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const total = data.items
      .reduce((sum, it) => sum + Number(it.price) * it.quantity, 0)
      .toFixed(2)
    const orderResult = await client.query(
      `INSERT INTO purchase_orders (supplier_id, order_date, total, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, supplier_id, order_date, total, status, created_at, updated_at`,
      [data.supplier_id, data.order_date, total]
    )
    const orderRow = orderResult.rows[0]
    const orderId = Number(orderRow.id)
    for (const it of data.items) {
      await client.query(
        `INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, price)
         VALUES ($1, $2, $3, $4)`,
        [orderId, it.product_id, it.quantity, it.price]
      )
    }
    await client.query('COMMIT')
    const created = await findById(orderId)
    if (!created) throw ApiError.internal('Внутренняя ошибка при создании заявки на закупку')
    return created
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}

export async function updateStatus(
  id: number,
  status: string
): Promise<(PurchaseOrder & { items: PurchaseOrderItem[] }) | null> {
  const result = await pool.query(
    `UPDATE purchase_orders SET status = $1 WHERE id = $2
     RETURNING id`,
    [status, id]
  )
  if (result.rowCount === 0) return null
  return findById(id)
}
