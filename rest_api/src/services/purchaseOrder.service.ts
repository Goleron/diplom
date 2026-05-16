import * as purchaseOrderRepo from '../repositories/purchaseOrder.repository.js'
import type { PurchaseOrder, PurchaseOrderItem } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export async function listPurchaseOrders(
  filters: purchaseOrderRepo.ListPurchaseOrdersFilters
): Promise<PurchaseOrder[]> {
  return purchaseOrderRepo.list(filters)
}

export async function getPurchaseOrderById(
  id: number
): Promise<PurchaseOrder & { items: PurchaseOrderItem[] }> {
  const po = await purchaseOrderRepo.findById(id)
  if (!po) throw ApiError.notFound('Заявка на закупку не найдена')
  return po
}

export async function createPurchaseOrder(
  data: purchaseOrderRepo.CreatePurchaseOrderInput
): Promise<PurchaseOrder & { items: PurchaseOrderItem[] }> {
  if (!data.items?.length) throw ApiError.badRequest('Нужна хотя бы одна позиция')
  return purchaseOrderRepo.create(data)
}

export async function updatePurchaseOrderStatus(
  id: number,
  status: string
): Promise<PurchaseOrder & { items: PurchaseOrderItem[] }> {
  const valid = ['pending', 'confirmed', 'delivered', 'cancelled']
  if (!valid.includes(status)) throw ApiError.badRequest('Недопустимый статус')
  const po = await purchaseOrderRepo.updateStatus(id, status)
  if (!po) throw ApiError.notFound('Заявка на закупку не найдена')
  return po
}
