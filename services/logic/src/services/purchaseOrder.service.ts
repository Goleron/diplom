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
  try {
    return await purchaseOrderRepo.create(data)
  } catch (e) {
    if (e instanceof ApiError) throw e
    throw ApiError.badRequest(
      'Не удалось создать заявку на закупку. Проверьте существование поставщика и товаров.'
    )
  }
}

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
}

export async function updatePurchaseOrderStatus(
  id: number,
  newStatus: string
): Promise<PurchaseOrder & { items: PurchaseOrderItem[] }> {
  const valid = ['pending', 'confirmed', 'delivered', 'cancelled']
  if (!valid.includes(newStatus)) throw ApiError.badRequest('Недопустимый статус')

  const current = await purchaseOrderRepo.findById(id)
  if (!current) throw ApiError.notFound('Заявка на закупку не найдена')

  const allowed = ALLOWED_TRANSITIONS[current.status] ?? []
  if (!allowed.includes(newStatus)) {
    throw ApiError.badRequest(
      `Нельзя сменить статус с «${current.status}» на «${newStatus}»`
    )
  }

  const po = await purchaseOrderRepo.updateStatus(id, newStatus)
  if (!po) throw ApiError.notFound('Заявка на закупку не найдена')
  return po
}
