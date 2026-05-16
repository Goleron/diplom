import { pool } from '../config/database.js'
import * as deliveryRepo from '../repositories/delivery.repository.js'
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
  return deliveryRepo.create(data)
}

export async function markReceived(id: number): Promise<Delivery> {
  const delivery = await deliveryRepo.findById(id)
  if (!delivery) throw ApiError.notFound('Поставка не найдена')
  if (delivery.status !== 'expected') throw ApiError.badRequest('Поставка уже обработана')

  const updated = await deliveryRepo.markReceived(id)
  if (!updated) throw ApiError.notFound('Поставка не найдена')

  if (updated.pharmacy_id) {
    const items = await deliveryRepo.getPurchaseOrderItems(updated.purchase_order_id)
    const client = await pool.connect()
    try {
      for (const it of items) {
        await client.query(
          `INSERT INTO pharmacy_product_balance (pharmacy_id, product_id, quantity)
           VALUES ($1, $2, $3)
           ON CONFLICT (pharmacy_id, product_id)
           DO UPDATE SET quantity = pharmacy_product_balance.quantity + $3, updated_at = NOW()`,
          [updated.pharmacy_id, it.product_id, it.quantity]
        )
      }
    } finally {
      client.release()
    }
  }
  return updated
}

export async function cancelDelivery(id: number): Promise<Delivery> {
  const d = await deliveryRepo.cancel(id)
  if (!d) throw ApiError.notFound('Поставка не найдена или уже обработана')
  return d
}
