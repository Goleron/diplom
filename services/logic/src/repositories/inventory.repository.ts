import { pool } from '../config/database.js'
import type { InventorySnapshot, InventorySnapshotItem } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export interface ListSnapshotsFilters {
  pharmacy_id: number
  limit?: number
  offset?: number
}

export async function list(filters: ListSnapshotsFilters): Promise<InventorySnapshot[]> {
  const { pharmacy_id, limit = 50, offset = 0 } = filters
  const result = await pool.query(
    `SELECT id, pharmacy_id, created_at, created_by, applied_at
     FROM inventory_snapshots WHERE pharmacy_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [pharmacy_id, limit, offset]
  ).catch(async (e) => {
    if (isColumnMissing(e)) {
      return pool.query(
        `SELECT id, pharmacy_id, created_at, created_by
         FROM inventory_snapshots WHERE pharmacy_id = $1
         ORDER BY created_at DESC
         LIMIT $2 OFFSET $3`,
        [pharmacy_id, limit, offset]
      )
    }
    throw e
  })
  return result.rows.map((r: Record<string, unknown>) => ({
    id: Number(r.id),
    pharmacy_id: Number(r.pharmacy_id),
    created_at: String(r.created_at),
    created_by: r.created_by != null ? Number(r.created_by) : null,
    applied_at: r.applied_at != null ? String(r.applied_at) : null,
  }))
}

function isColumnMissing(e: unknown): boolean {
  const code = (e as { code?: string })?.code
  return code === '42703'
}

export async function findById(
  id: number
): Promise<(InventorySnapshot & { items: InventorySnapshotItem[] }) | null> {
  let snapResult: { rows: Record<string, unknown>[] }
  try {
    snapResult = await pool.query(
      'SELECT id, pharmacy_id, created_at, created_by, applied_at FROM inventory_snapshots WHERE id = $1',
      [id]
    )
  } catch (e) {
    if (isColumnMissing(e)) {
      snapResult = await pool.query(
        'SELECT id, pharmacy_id, created_at, created_by FROM inventory_snapshots WHERE id = $1',
        [id]
      )
    } else throw e
  }
  const row = snapResult.rows[0]
  if (!row) return null
  const itemsResult = await pool.query(
    `SELECT si.id, si.snapshot_id, si.product_id, si.system_qty, si.fact_qty,
            p.name AS product_name, p.barcode AS product_barcode
     FROM inventory_snapshot_items si
     JOIN products p ON p.id = si.product_id
     WHERE si.snapshot_id = $1
     ORDER BY p.name`,
    [id]
  )
  return {
    id: Number(row.id),
    pharmacy_id: Number(row.pharmacy_id),
    created_at: String(row.created_at),
    created_by: row.created_by != null ? Number(row.created_by) : null,
    applied_at: row.applied_at != null ? String(row.applied_at) : null,
    items: itemsResult.rows.map((i: Record<string, unknown>) => ({
      id: Number(i.id),
      snapshot_id: Number(i.snapshot_id),
      product_id: Number(i.product_id),
      system_qty: Number(i.system_qty),
      fact_qty: Number(i.fact_qty),
      product_name: i.product_name != null ? String(i.product_name) : undefined,
      product_barcode: i.product_barcode != null ? String(i.product_barcode) : undefined,
    })),
  }
}

export interface CreateSnapshotInput {
  pharmacy_id: number
  created_by?: number
}

export async function create(data: CreateSnapshotInput): Promise<InventorySnapshot & { items: InventorySnapshotItem[] }> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const snapResult = await client.query(
      `INSERT INTO inventory_snapshots (pharmacy_id, created_by)
       VALUES ($1, $2)
       RETURNING id, pharmacy_id, created_at, created_by`,
      [data.pharmacy_id, data.created_by ?? null]
    )
    const snapshotId = Number(snapResult.rows[0].id)
    await client.query(
      `INSERT INTO inventory_snapshot_items (snapshot_id, product_id, system_qty, fact_qty)
       SELECT $1, ppb.product_id, ppb.quantity, ppb.quantity
       FROM pharmacy_product_balance ppb
       WHERE ppb.pharmacy_id = $2 AND ppb.quantity > 0`,
      [snapshotId, data.pharmacy_id]
    )
    await client.query('COMMIT')
    const created = await findById(snapshotId)
    if (!created) throw ApiError.internal('Внутренняя ошибка при создании снимка инвентаризации')
    return created
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}

export async function updateItemFactQty(
  snapshotId: number,
  productId: number,
  factQty: number
): Promise<InventorySnapshotItem | null> {
  const result = await pool.query(
    `UPDATE inventory_snapshot_items SET fact_qty = $1
     WHERE snapshot_id = $2 AND product_id = $3
     RETURNING id, snapshot_id, product_id, system_qty, fact_qty`,
    [factQty, snapshotId, productId]
  )
  const row = result.rows[0]
  return row
    ? {
        id: Number(row.id),
        snapshot_id: Number(row.snapshot_id),
        product_id: Number(row.product_id),
        system_qty: Number(row.system_qty),
        fact_qty: Number(row.fact_qty),
      }
    : null
}

export async function applySnapshot(id: number): Promise<boolean> {
  const snapshot = await findById(id)
  if (!snapshot) return false
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    let hasAppliedAt = true
    try {
      const lockResult = await client.query(
        `SELECT applied_at FROM inventory_snapshots WHERE id = $1 FOR UPDATE`,
        [id]
      )
      if (lockResult.rows[0]?.applied_at != null) {
        await client.query('ROLLBACK')
        throw ApiError.badRequest('Инвентаризация уже применена')
      }
    } catch (e) {
      if (isColumnMissing(e)) {
        hasAppliedAt = false
      } else throw e
    }

    for (const item of snapshot.items) {
      const diff = item.fact_qty - item.system_qty
      if (diff === 0) continue
      await client.query(
        `INSERT INTO pharmacy_product_balance (pharmacy_id, product_id, quantity)
         VALUES ($1, $2, GREATEST($3, 0))
         ON CONFLICT (pharmacy_id, product_id)
         DO UPDATE SET quantity = GREATEST(pharmacy_product_balance.quantity + $3, 0), updated_at = NOW()`,
        [snapshot.pharmacy_id, item.product_id, diff]
      )
    }

    if (hasAppliedAt) {
      await client.query(
        `UPDATE inventory_snapshots SET applied_at = NOW() WHERE id = $1`,
        [id]
      )
    }

    await client.query('COMMIT')
    return true
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null)
    throw e
  } finally {
    client.release()
  }
}
