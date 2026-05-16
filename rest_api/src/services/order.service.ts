import * as orderRepo from '../repositories/order.repository.js'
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

export async function createOrder(data: orderRepo.CreateOrderInput): Promise<Order & { items: OrderItem[] }> {
  if (!data.items?.length) throw ApiError.badRequest('Заказ должен содержать хотя бы одну позицию')
  try {
    return await orderRepo.create(data)
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Ошибка при создании заказа'
    throw ApiError.badRequest(msg)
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
