import * as orderRepo from '../repositories/order.repository.js'
import * as productRepo from '../repositories/product.repository.js'
import { ApiError } from '../utils/ApiError.js'
import type { Order, OrderItem } from '../types/api.types.js'

export async function listOrdersByPharmacy(pharmacyId: number, limit?: number, offset?: number, status?: string): Promise<Order[]> {
  return orderRepo.listByPharmacy(pharmacyId, limit ?? 50, offset ?? 0, status)
}

export async function getOrderById(id: number): Promise<Order & { items: OrderItem[] }> {
  const order = await orderRepo.findById(id)
  if (!order) throw ApiError.notFound('Заказ не найден')
  return order
}

/** roleSlug: кассир не может продавать рецептурные товары */
export async function createOrder(data: orderRepo.CreateOrderInput, roleSlug?: string): Promise<Order & { items: OrderItem[] }> {
  if (!data.items?.length) throw ApiError.badRequest('Заказ должен содержать хотя бы одну позицию')
  if (roleSlug === 'cashier') {
    for (const it of data.items) {
      const product = await productRepo.findById(it.product_id)
      if (product?.requires_prescription) {
        throw ApiError.forbidden('Кассир не может продавать рецептурный товар. Обратитесь к фармацевту.')
      }
    }
  }
  try {
    return await orderRepo.create(data)
  } catch (e) {
    if (e instanceof ApiError) throw e
    const msg = e instanceof Error ? e.message : 'Ошибка при создании заказа'
    throw ApiError.badRequest(msg, 'ORDER_CREATE_FAILED')
  }
}

export async function updateOrderStatus(id: number, status: string): Promise<Order & { items: OrderItem[] }> {
  const order = await orderRepo.updateStatus(id, status)
  if (!order) throw ApiError.notFound('Заказ не найден')
  if (!['pending', 'completed', 'cancelled'].includes(status)) {
    throw ApiError.badRequest('Недопустимый статус')
  }
  return order
}
