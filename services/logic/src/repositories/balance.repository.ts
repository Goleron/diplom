import { pool } from '../config/database.js'
import type { PharmacyBalance } from '../types/api.types.js'

export async function listByPharmacy(pharmacyId: number): Promise<PharmacyBalance[]> {
  const result = await pool.query(
    `SELECT ppb.pharmacy_id, ppb.product_id, ppb.quantity, ppb.shelf, p.name AS product_name, p.barcode AS product_barcode
     FROM pharmacy_product_balance ppb
     JOIN products p ON p.id = ppb.product_id
     WHERE ppb.pharmacy_id = $1
     ORDER BY p.name`,
    [pharmacyId]
  )
  return result.rows.map((row: Record<string, unknown>) => ({
    pharmacy_id: Number(row.pharmacy_id),
    product_id: Number(row.product_id),
    quantity: Number(row.quantity),
    shelf: row.shelf != null ? String(row.shelf) : null,
    product_name: row.product_name != null ? String(row.product_name) : undefined,
    product_barcode: row.product_barcode != null ? String(row.product_barcode) : undefined,
  }))
}
