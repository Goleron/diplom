import { pool } from '../config/database.js'
import type { Order, OrderItem } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export interface CreateOrderItemInput {
  product_id: number
  quantity: number
  price: string
  prescription_doctor?: string | null
  prescription_date?: string | null
  prescription_number?: string | null
}

export interface CreateOrderInput {
  pharmacy_id: number
  client_id?: number
  user_id?: number
  items: CreateOrderItemInput[]
}

export async function countByPharmacy(pharmacyId: number, status?: string): Promise<number> {
  const params: unknown[] = [pharmacyId]
  let q = 'SELECT COUNT(*)::int AS total FROM orders WHERE pharmacy_id = $1'
  if (status) { params.push(status); q += ' AND status = $2' }
  const r = await pool.query(q, params)
  return r.rows[0]?.total ?? 0
}

export async function listByPharmacy(pharmacyId: number, limit = 50, offset = 0, status?: string): Promise<Order[]> {
  let query = `SELECT id, pharmacy_id, client_id, user_id, total, status, created_at, updated_at FROM orders WHERE pharmacy_id = $1`
  const params: unknown[] = [pharmacyId]
  if (status) {
    params.push(status)
    query += ` AND status = $2`
  }
  const limitIdx = params.length + 1
  const offsetIdx = params.length + 2
  params.push(limit, offset)
  query += ` ORDER BY created_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`
  const result = await pool.query(query, params)
  return result.rows.map((row: Record<string, unknown>) => ({
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    client_id: row.client_id != null ? Number(row.client_id) : null,
    user_id: row.user_id != null ? Number(row.user_id) : null,
    total: String(row.total),
    status: String(row.status),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }))
}

function isUndefinedColumnError(e: unknown): boolean {
  const code = (e as { code?: string })?.code
  return code === '42703' || (typeof (e as Error)?.message === 'string' && (e as Error).message.includes('не существует'))
}

export async function findById(id: number): Promise<(Order & { items: OrderItem[] }) | null> {
  const orderResult = await pool.query(
    `SELECT id, pharmacy_id, client_id, user_id, total, status, created_at, updated_at FROM orders WHERE id = $1`,
    [id]
  )
  const row = orderResult.rows[0]
  if (!row) return null
  let itemsResult: { rows: Record<string, unknown>[] }
  try {
    itemsResult = await pool.query(
      `SELECT oi.id, oi.order_id, oi.product_id, oi.quantity, oi.price,
              oi.prescription_doctor, oi.prescription_date, oi.prescription_number,
              p.name AS product_name
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1`,
      [id]
    )
  } catch (e) {
    if (isUndefinedColumnError(e)) {
      itemsResult = await pool.query(
        `SELECT oi.id, oi.order_id, oi.product_id, oi.quantity, oi.price, p.name AS product_name
         FROM order_items oi LEFT JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1`,
        [id]
      )
    } else throw e
  }
  const order: Order & { items: OrderItem[] } = {
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    client_id: row.client_id != null ? Number(row.client_id) : null,
    user_id: row.user_id != null ? Number(row.user_id) : null,
    total: String(row.total),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items: itemsResult.rows.map((i: Record<string, unknown>) => ({
      id: Number(i.id),
      order_id: Number(i.order_id),
      product_id: Number(i.product_id),
      quantity: Number(i.quantity),
      price: String(i.price),
      prescription_doctor: i.prescription_doctor != null ? String(i.prescription_doctor) : null,
      prescription_date: i.prescription_date != null ? String(i.prescription_date) : null,
      prescription_number: i.prescription_number != null ? String(i.prescription_number) : null,
      product_name: i.product_name != null ? String(i.product_name) : undefined,
    })),
  }
  return order
}

/** Внутренняя реализация: при withPrescriptionCols=false не используем столбцы рецепта в order_items (если миграция 004 не применена). */
async function createOrderTx(data: CreateOrderInput, withPrescriptionCols: boolean): Promise<Order & { items: OrderItem[] }> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    for (const it of data.items) {
      const check = await client.query(
        `SELECT quantity FROM pharmacy_product_balance
         WHERE pharmacy_id = $1 AND product_id = $2
         FOR UPDATE`,
        [data.pharmacy_id, it.product_id]
      )
      const row = check.rows[0]
      const available = row ? Number(row.quantity) : 0
      if (available < it.quantity) {
        throw ApiError.badRequest(
          `Недостаточно товара (product_id=${it.product_id}): есть ${available}, нужно ${it.quantity}`
        )
      }
    }

    const total = data.items.reduce((sum, it) => sum + Number(it.price) * it.quantity, 0).toFixed(2)
    const orderResult = await client.query(
      `INSERT INTO orders (pharmacy_id, client_id, user_id, total, status)
       VALUES ($1, $2, $3, $4, 'completed')
       RETURNING id, pharmacy_id, client_id, user_id, total, status, created_at, updated_at`,
      [data.pharmacy_id, data.client_id ?? null, data.user_id ?? null, total]
    )
    const orderRow = orderResult.rows[0]
    const orderId = Number(orderRow.id)

    if (withPrescriptionCols) {
      for (const it of data.items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price, prescription_doctor, prescription_date, prescription_number)
           VALUES ($1, $2, $3, $4, $5, $6::date, $7)`,
          [
            orderId,
            it.product_id,
            it.quantity,
            it.price,
            it.prescription_doctor ?? null,
            it.prescription_date ?? null,
            it.prescription_number ?? null,
          ]
        )
      }
    } else {
      for (const it of data.items) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)`,
          [orderId, it.product_id, it.quantity, it.price]
        )
      }
    }

    for (const it of data.items) {
      await client.query(
        `UPDATE pharmacy_product_balance
         SET quantity = quantity - $3, updated_at = NOW()
         WHERE pharmacy_id = $1 AND product_id = $2`,
        [data.pharmacy_id, it.product_id, it.quantity]
      )
    }
    await client.query('COMMIT')
    const created = await findById(orderId)
    if (!created) throw ApiError.internal('Заказ не найден сразу после создания')
    return created
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null)
    throw e
  } finally {
    client.release()
  }
}

export async function create(data: CreateOrderInput): Promise<Order & { items: OrderItem[] }> {
  try {
    return await createOrderTx(data, true)
  } catch (e) {
    if (isUndefinedColumnError(e)) {
      return await createOrderTx(data, false)
    }
    throw e
  }
}

export async function updateStatus(id: number, newStatus: string): Promise<(Order & { items: OrderItem[] }) | null> {
  const order = await findById(id)
  if (!order) return null
  const oldStatus = order.status
  if (oldStatus === newStatus) return order
  if (!['pending', 'completed', 'cancelled'].includes(newStatus)) return null

  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    if (oldStatus === 'completed' && newStatus === 'cancelled') {
      const itemsResult = await client.query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
        [id]
      )
      for (const row of itemsResult.rows) {
        await client.query(
          `INSERT INTO pharmacy_product_balance (pharmacy_id, product_id, quantity)
           VALUES ($1, $2, $3)
           ON CONFLICT (pharmacy_id, product_id)
           DO UPDATE SET quantity = pharmacy_product_balance.quantity + $3, updated_at = NOW()`,
          [order.pharmacy_id, row.product_id, row.quantity]
        )
      }
    }
    await client.query(
      `UPDATE orders SET status = $1 WHERE id = $2`,
      [newStatus, id]
    )
    await client.query('COMMIT')
    return findById(id)
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}
