import { pool } from '../config/database.js'
import * as deliveryRepo from '../repositories/delivery.repository.js'
import * as pharmacyRepo from '../repositories/pharmacy.repository.js'
import * as purchaseOrderRepo from '../repositories/purchaseOrder.repository.js'
import type { Delivery } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export async function listDeliveries(
  filters: deliveryRepo.ListDeliveriesFilters
): Promise<Delivery[]> {
  return deliveryRepo.list(filters)
}

export async function getDeliveryById(id: number): Promise<Delivery> {
  const d = await deliveryRepo.findById(id)
  if (!d) throw ApiError.notFound('Поставка не найдена')
  return d
}

export async function createDelivery(data: deliveryRepo.CreateDeliveryInput): Promise<Delivery> {
  if (data.pharmacy_id == null || Number(data.pharmacy_id) < 1) {
    throw ApiError.badRequest('Укажите аптеку прихода. Без неё при подтверждении получения остатки не обновятся.')
  }
  const order = await purchaseOrderRepo.findById(data.purchase_order_id)
  if (!order) throw ApiError.notFound('Заявка на закупку не найдена')
  const pharmacy = await pharmacyRepo.findById(data.pharmacy_id)
  if (!pharmacy) throw ApiError.notFound('Аптека не найдена')
  return deliveryRepo.create(data)
}

export async function markReceived(id: number): Promise<Delivery> {
  const delivery = await deliveryRepo.findById(id)
  if (!delivery) throw ApiError.notFound('Поставка не найдена')
  if (delivery.status !== 'expected') {
    throw ApiError.badRequest('Поставка уже получена или отменена')
  }
  if (delivery.pharmacy_id == null) {
    throw ApiError.badRequest(
      'У поставки не указана аптека прихода. Отмените поставку и создайте новую с выбором аптеки.'
    )
  }

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const updateResult = await client.query(
      `UPDATE deliveries SET status = 'received', received_at = NOW()
       WHERE id = $1 AND status = 'expected'
       RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`,
      [id]
    )
    if (updateResult.rowCount === 0) {
      await client.query('ROLLBACK')
      throw ApiError.badRequest('Поставка уже получена или отменена')
    }
    const updated = deliveryRepo.rowToDelivery(updateResult.rows[0])

    const itemsResult = await client.query(
      'SELECT product_id, quantity FROM purchase_order_items WHERE purchase_order_id = $1',
      [updated.purchase_order_id]
    )

    for (const it of itemsResult.rows) {
      await client.query(
        `INSERT INTO pharmacy_product_balance (pharmacy_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (pharmacy_id, product_id)
         DO UPDATE SET quantity = pharmacy_product_balance.quantity + $3, updated_at = NOW()`,
        [updated.pharmacy_id, it.product_id, it.quantity]
      )
    }

    await client.query('COMMIT')
    return updated
  } catch (e) {
    await client.query('ROLLBACK').catch(() => null)
    throw e
  } finally {
    client.release()
  }
}

export async function cancelDelivery(id: number): Promise<Delivery> {
  const d = await deliveryRepo.cancel(id)
  if (!d) throw ApiError.notFound('Поставка не найдена или уже обработана')
  return d
}
