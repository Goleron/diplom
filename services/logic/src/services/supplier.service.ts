import * as supplierRepo from '../repositories/supplier.repository.js'
import type { Supplier } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export async function listSuppliers(
  filters: supplierRepo.ListSuppliersFilters
): Promise<Supplier[]> {
  return supplierRepo.list(filters)
}

export async function getSupplierById(id: number): Promise<Supplier> {
  const s = await supplierRepo.findById(id)
  if (!s) throw ApiError.notFound('Поставщик не найден')
  return s
}

export async function createSupplier(data: supplierRepo.CreateSupplierInput): Promise<Supplier> {
  return supplierRepo.create(data)
}

export async function updateSupplier(
  id: number,
  data: supplierRepo.UpdateSupplierInput
): Promise<Supplier> {
  const s = await supplierRepo.update(id, data)
  if (!s) throw ApiError.notFound('Поставщик не найден')
  return s
}

export async function deleteSupplier(id: number): Promise<void> {
  const ok = await supplierRepo.remove(id)
  if (!ok) throw ApiError.notFound('Поставщик не найден')
}
