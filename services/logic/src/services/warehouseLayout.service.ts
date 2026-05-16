import * as warehouseSlotRepo from '../repositories/warehouseSlot.repository.js'
import * as productRepo from '../repositories/product.repository.js'
import * as userPharmaciesService from './userPharmacies.service.js'
import { ApiError } from '../utils/ApiError.js'
import type { ProductSalesStat, WarehouseSlot } from '../types/api.types.js'

export async function listSlots(userId: number, roleSlug: string, pharmacyId: number): Promise<WarehouseSlot[]> {
  await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId)
  try {
    return await warehouseSlotRepo.listByPharmacy(pharmacyId)
  } catch (e) {
    if (isMissingWarehouseTableError(e)) {
      throw ApiError.badRequest(
        'Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql'
      )
    }
    throw e
  }
}

export async function getSalesStats(
  userId: number,
  roleSlug: string,
  pharmacyId: number,
  days: number
): Promise<ProductSalesStat[]> {
  await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId)
  const d = Math.min(365, Math.max(1, days))
  try {
    return await warehouseSlotRepo.getSalesStats(pharmacyId, d)
  } catch (e) {
    if (isMissingWarehouseTableError(e)) {
      throw ApiError.badRequest(
        'Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql'
      )
    }
    throw e
  }
}

export async function createSlot(
  userId: number,
  roleSlug: string,
  input: warehouseSlotRepo.CreateWarehouseSlotInput,
  actorUserId: number | null
): Promise<WarehouseSlot> {
  await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, input.pharmacy_id)
  try {
    return await warehouseSlotRepo.createSlot(input, actorUserId)
  } catch (e) {
    if (isUniqueViolation(e)) {
      throw ApiError.badRequest('Слот с таким кодом уже существует в этой аптеке')
    }
    if (isMissingWarehouseTableError(e)) {
      throw ApiError.badRequest(
        'Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql'
      )
    }
    throw e
  }
}

export async function patchSlot(
  userId: number,
  roleSlug: string,
  pharmacyId: number,
  slotId: number,
  patch: warehouseSlotRepo.PatchWarehouseSlotInput,
  actorUserId: number | null
): Promise<WarehouseSlot> {
  await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId)
  if (patch.product_id !== undefined && patch.product_id !== null) {
    const p = await productRepo.findById(patch.product_id)
    if (!p) throw ApiError.badRequest('Товар не найден')
  }
  try {
    const row = await warehouseSlotRepo.patchSlot(pharmacyId, slotId, patch, actorUserId)
    if (!row) throw ApiError.notFound('Слот не найден')
    return row
  } catch (e) {
    if (e instanceof ApiError) throw e
    if (isUniqueViolation(e)) {
      throw ApiError.badRequest('Нарушение уникальности: товар уже размещён в другом слоте или код слота занят')
    }
    if (isMissingWarehouseTableError(e)) {
      throw ApiError.badRequest(
        'Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql'
      )
    }
    throw e
  }
}

export async function autoAssign(
  userId: number,
  roleSlug: string,
  pharmacyId: number,
  days: number,
  actorUserId: number | null
): Promise<{ assigned: number }> {
  await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId)
  const d = Math.min(365, Math.max(1, days))
  try {
    return await warehouseSlotRepo.autoAssignByStats(pharmacyId, d, actorUserId)
  } catch (e) {
    if (isMissingWarehouseTableError(e)) {
      throw ApiError.badRequest(
        'Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql'
      )
    }
    throw e
  }
}

function isUniqueViolation(e: unknown): boolean {
  return (e as { code?: string })?.code === '23505'
}

function isMissingWarehouseTableError(e: unknown): boolean {
  const code = (e as { code?: string })?.code
  const msg = String((e as Error)?.message ?? '')
  return code === '42P01' || msg.includes('warehouse_slots')
}
