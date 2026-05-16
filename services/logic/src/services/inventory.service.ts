import * as inventoryRepo from '../repositories/inventory.repository.js'
import type { InventorySnapshot, InventorySnapshotItem } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export async function listSnapshots(
  filters: inventoryRepo.ListSnapshotsFilters
): Promise<InventorySnapshot[]> {
  return inventoryRepo.list(filters)
}

export async function getSnapshotById(
  id: number
): Promise<InventorySnapshot & { items: InventorySnapshotItem[] }> {
  const s = await inventoryRepo.findById(id)
  if (!s) throw ApiError.notFound('Снимок инвентаризации не найден')
  return s
}

export async function createSnapshot(
  data: inventoryRepo.CreateSnapshotInput
): Promise<InventorySnapshot & { items: InventorySnapshotItem[] }> {
  const created = await inventoryRepo.create(data)
  return getSnapshotById(created.id)
}

export async function updateItemFactQty(
  snapshotId: number,
  productId: number,
  factQty: number
): Promise<InventorySnapshotItem> {
  if (factQty < 0) throw ApiError.badRequest('Фактическое количество не может быть отрицательным')
  const item = await inventoryRepo.updateItemFactQty(snapshotId, productId, factQty)
  if (!item) throw ApiError.notFound('Позиция не найдена')
  return item
}

export async function applySnapshot(id: number): Promise<void> {
  const snapshot = await inventoryRepo.findById(id)
  if (!snapshot) throw ApiError.notFound('Снимок инвентаризации не найден')
  if (snapshot.applied_at) throw ApiError.badRequest('Инвентаризация уже применена')
  await inventoryRepo.applySnapshot(id)
}
