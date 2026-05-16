import { pool } from '../config/database.js'
import type { PoolClient } from 'pg'
import type { WarehouseSlot } from '../types/api.types.js'

function rowToSlot(row: Record<string, unknown>): WarehouseSlot {
  return {
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    code: String(row.code),
    zone: row.zone != null ? String(row.zone) : null,
    pick_priority: Number(row.pick_priority),
    product_id: row.product_id != null ? Number(row.product_id) : null,
    note: row.note != null ? String(row.note) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    product_name: row.product_name != null ? String(row.product_name) : undefined,
    product_barcode: row.product_barcode != null ? String(row.product_barcode) : undefined,
    stock_quantity: row.stock_quantity != null ? Number(row.stock_quantity) : undefined,
  }
}

export async function listByPharmacy(pharmacyId: number): Promise<WarehouseSlot[]> {
  const r = await pool.query(
    `SELECT ws.id, ws.pharmacy_id, ws.code, ws.zone, ws.pick_priority, ws.product_id, ws.note,
            ws.created_at, ws.updated_at,
            p.name AS product_name, p.barcode AS product_barcode,
            ppb.quantity AS stock_quantity
     FROM warehouse_slots ws
     LEFT JOIN products p ON p.id = ws.product_id
     LEFT JOIN pharmacy_product_balance ppb
       ON ppb.pharmacy_id = ws.pharmacy_id AND ppb.product_id = ws.product_id
     WHERE ws.pharmacy_id = $1
     ORDER BY ws.pick_priority ASC, ws.code ASC`,
    [pharmacyId]
  )
  return r.rows.map((row) => rowToSlot(row as Record<string, unknown>))
}

export async function getById(pharmacyId: number, slotId: number): Promise<WarehouseSlot | null> {
  const r = await pool.query(
    `SELECT ws.id, ws.pharmacy_id, ws.code, ws.zone, ws.pick_priority, ws.product_id, ws.note,
            ws.created_at, ws.updated_at,
            p.name AS product_name, p.barcode AS product_barcode,
            ppb.quantity AS stock_quantity
     FROM warehouse_slots ws
     LEFT JOIN products p ON p.id = ws.product_id
     LEFT JOIN pharmacy_product_balance ppb
       ON ppb.pharmacy_id = ws.pharmacy_id AND ppb.product_id = ws.product_id
     WHERE ws.pharmacy_id = $1 AND ws.id = $2`,
    [pharmacyId, slotId]
  )
  const row = r.rows[0] as Record<string, unknown> | undefined
  return row ? rowToSlot(row) : null
}

async function syncBalanceShelf(client: PoolClient, pharmacyId: number, productId: number | null): Promise<void> {
  if (productId == null) return
  await client.query(
    `UPDATE pharmacy_product_balance ppb
     SET shelf = (
       SELECT ws.code FROM warehouse_slots ws
       WHERE ws.pharmacy_id = ppb.pharmacy_id AND ws.product_id = ppb.product_id
       LIMIT 1
     ),
     updated_at = NOW()
     WHERE ppb.pharmacy_id = $1 AND ppb.product_id = $2`,
    [pharmacyId, productId]
  )
}

async function insertEvent(
  client: PoolClient,
  params: {
    slot_id: number
    pharmacy_id: number
    action: string
    product_id: number | null
    previous_product_id: number | null
    user_id: number | null
    payload?: unknown
  }
): Promise<void> {
  await client.query(
    `INSERT INTO warehouse_slot_events
      (slot_id, pharmacy_id, action, product_id, previous_product_id, user_id, payload)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [
      params.slot_id,
      params.pharmacy_id,
      params.action,
      params.product_id,
      params.previous_product_id,
      params.user_id,
      params.payload != null ? JSON.stringify(params.payload) : null,
    ]
  )
}

export interface CreateWarehouseSlotInput {
  pharmacy_id: number
  code: string
  zone?: string | null
  pick_priority?: number
  note?: string | null
}

export async function createSlot(input: CreateWarehouseSlotInput, userId: number | null): Promise<WarehouseSlot> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const ins = await client.query(
      `INSERT INTO warehouse_slots (pharmacy_id, code, zone, pick_priority, note)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, pharmacy_id, code, zone, pick_priority, product_id, note, created_at, updated_at`,
      [
        input.pharmacy_id,
        input.code.trim(),
        input.zone?.trim() || null,
        input.pick_priority ?? 100,
        input.note?.trim() || null,
      ]
    )
    const row = ins.rows[0] as Record<string, unknown>
    const id = Number(row.id)
    await insertEvent(client, {
      slot_id: id,
      pharmacy_id: input.pharmacy_id,
      action: 'slot_created',
      product_id: null,
      previous_product_id: null,
      user_id: userId,
      payload: { code: input.code },
    })
    await client.query('COMMIT')
    const full = await getById(input.pharmacy_id, id)
    return full!
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null)
    throw e
  } finally {
    client.release()
  }
}

export interface PatchWarehouseSlotInput {
  code?: string
  zone?: string | null
  pick_priority?: number
  product_id?: number | null
  note?: string | null
}

export async function patchSlot(
  pharmacyId: number,
  slotId: number,
  patch: PatchWarehouseSlotInput,
  userId: number | null
): Promise<WarehouseSlot | null> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const cur = await client.query(
      `SELECT id, product_id, code FROM warehouse_slots WHERE pharmacy_id = $1 AND id = $2 FOR UPDATE`,
      [pharmacyId, slotId]
    )
    const current = cur.rows[0] as { id: number; product_id: number | null; code: string } | undefined
    if (!current) {
      await client.query('ROLLBACK')
      return null
    }
    const prevProductId = current.product_id

    if (patch.product_id !== undefined && patch.product_id !== null) {
      await client.query(
        `UPDATE warehouse_slots SET product_id = NULL, updated_at = NOW()
         WHERE pharmacy_id = $1 AND product_id = $2 AND id <> $3`,
        [pharmacyId, patch.product_id, slotId]
      )
    }

    const sets: string[] = ['updated_at = NOW()']
    const vals: unknown[] = []
    let i = 1
    if (patch.code !== undefined) {
      sets.push(`code = $${i++}`)
      vals.push(patch.code.trim())
    }
    if (patch.zone !== undefined) {
      sets.push(`zone = $${i++}`)
      vals.push(patch.zone?.trim() || null)
    }
    if (patch.pick_priority !== undefined) {
      sets.push(`pick_priority = $${i++}`)
      vals.push(patch.pick_priority)
    }
    if (patch.note !== undefined) {
      sets.push(`note = $${i++}`)
      vals.push(patch.note?.trim() || null)
    }
    if (patch.product_id !== undefined) {
      sets.push(`product_id = $${i++}`)
      vals.push(patch.product_id)
    }
    vals.push(pharmacyId, slotId)
    await client.query(
      `UPDATE warehouse_slots SET ${sets.join(', ')} WHERE pharmacy_id = $${i++} AND id = $${i}`,
      vals
    )

    const newProductId = patch.product_id !== undefined ? patch.product_id : prevProductId

    if (patch.product_id !== undefined) {
      if (patch.product_id === null) {
        await insertEvent(client, {
          slot_id: slotId,
          pharmacy_id: pharmacyId,
          action: 'product_cleared',
          product_id: null,
          previous_product_id: prevProductId,
          user_id: userId,
        })
      } else {
        await insertEvent(client, {
          slot_id: slotId,
          pharmacy_id: pharmacyId,
          action: 'product_assigned',
          product_id: patch.product_id,
          previous_product_id: prevProductId,
          user_id: userId,
        })
      }
    } else if (patch.code !== undefined || patch.zone !== undefined || patch.pick_priority !== undefined || patch.note !== undefined) {
      await insertEvent(client, {
        slot_id: slotId,
        pharmacy_id: pharmacyId,
        action: 'slot_updated',
        product_id: newProductId,
        previous_product_id: prevProductId,
        user_id: userId,
        payload: patch,
      })
    }

    const toSync = new Set<number | null>()
    toSync.add(prevProductId)
    if (patch.product_id !== undefined) toSync.add(patch.product_id)
    for (const pid of toSync) {
      await syncBalanceShelf(client, pharmacyId, pid)
    }

    await client.query('COMMIT')
    return getById(pharmacyId, slotId)
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null)
    throw e
  } finally {
    client.release()
  }
}

export interface SalesStatRow {
  product_id: number
  product_name: string
  units_sold: number
}

export async function getSalesStats(pharmacyId: number, days: number): Promise<SalesStatRow[]> {
  const r = await pool.query(
    `SELECT oi.product_id,
            p.name AS product_name,
            COALESCE(SUM(oi.quantity), 0)::bigint AS units_sold
     FROM order_items oi
     INNER JOIN orders o ON o.id = oi.order_id
     INNER JOIN products p ON p.id = oi.product_id
     WHERE o.pharmacy_id = $1
       AND o.status = 'completed'
       AND o.created_at >= NOW() - ($2::int * INTERVAL '1 day')
     GROUP BY oi.product_id, p.name
     ORDER BY units_sold DESC, p.name ASC
     LIMIT 100`,
    [pharmacyId, days]
  )
  return r.rows.map((row) => ({
    product_id: Number((row as Record<string, unknown>).product_id),
    product_name: String((row as Record<string, unknown>).product_name),
    units_sold: Number((row as Record<string, unknown>).units_sold),
  }))
}

export async function autoAssignByStats(
  pharmacyId: number,
  days: number,
  userId: number | null
): Promise<{ assigned: number }> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const empty = await client.query(
      `SELECT id FROM warehouse_slots
       WHERE pharmacy_id = $1 AND product_id IS NULL
       ORDER BY pick_priority ASC, id ASC`,
      [pharmacyId]
    )
    const slotIds = empty.rows.map((x) => Number((x as Record<string, unknown>).id))
    if (slotIds.length === 0) {
      await client.query('COMMIT')
      return { assigned: 0 }
    }

    const stats = await client.query(
      `SELECT oi.product_id,
              COALESCE(SUM(oi.quantity), 0)::bigint AS units_sold
       FROM order_items oi
       INNER JOIN orders o ON o.id = oi.order_id
       WHERE o.pharmacy_id = $1
         AND o.status = 'completed'
         AND o.created_at >= NOW() - ($2::int * INTERVAL '1 day')
       GROUP BY oi.product_id
       ORDER BY units_sold DESC, oi.product_id ASC
       LIMIT 200`,
      [pharmacyId, days]
    )

    const inSlots = await client.query(
      `SELECT product_id FROM warehouse_slots WHERE pharmacy_id = $1 AND product_id IS NOT NULL`,
      [pharmacyId]
    )
    const placed = new Set(inSlots.rows.map((x) => Number((x as Record<string, unknown>).product_id)))

    let assigned = 0
    let slotIdx = 0
    for (const row of stats.rows) {
      if (slotIdx >= slotIds.length) break
      const productId = Number((row as Record<string, unknown>).product_id)
      if (placed.has(productId)) continue
      const stock = await client.query(
        `SELECT quantity FROM pharmacy_product_balance WHERE pharmacy_id = $1 AND product_id = $2`,
        [pharmacyId, productId]
      )
      const qty = stock.rows[0] ? Number((stock.rows[0] as Record<string, unknown>).quantity) : 0
      if (qty <= 0) continue

      const slotId = slotIds[slotIdx]!
      await client.query(
        `UPDATE warehouse_slots SET product_id = $1, updated_at = NOW() WHERE id = $2 AND pharmacy_id = $3 AND product_id IS NULL`,
        [productId, slotId, pharmacyId]
      )
      await insertEvent(client, {
        slot_id: slotId,
        pharmacy_id: pharmacyId,
        action: 'auto_layout',
        product_id: productId,
        previous_product_id: null,
        user_id: userId,
        payload: { days },
      })
      await syncBalanceShelf(client, pharmacyId, productId)
      placed.add(productId)
      assigned += 1
      slotIdx += 1
    }

    await client.query('COMMIT')
    return { assigned }
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null)
    throw e
  } finally {
    client.release()
  }
}
