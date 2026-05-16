import * as pharmacyRepo from '../repositories/pharmacy.repository.js'
import { ApiError } from '../utils/ApiError.js'
import type { Pharmacy } from '../types/api.types.js'
import type { ListPharmaciesFilters } from '../repositories/pharmacy.repository.js'

export async function listPharmacies(filters: ListPharmaciesFilters): Promise<Pharmacy[]> {
  return pharmacyRepo.list(filters)
}

export async function getPharmacyById(id: number): Promise<Pharmacy> {
  const pharmacy = await pharmacyRepo.findById(id)
  if (!pharmacy) throw ApiError.notFound('Аптека не найдена')
  return pharmacy
}

export async function createPharmacy(data: pharmacyRepo.CreatePharmacyInput): Promise<Pharmacy> {
  return pharmacyRepo.create(data)
}

export async function updatePharmacy(id: number, data: pharmacyRepo.UpdatePharmacyInput): Promise<Pharmacy> {
  const pharmacy = await pharmacyRepo.update(id, data)
  if (!pharmacy) throw ApiError.notFound('Аптека не найдена')
  return pharmacy
}

export async function deletePharmacy(id: number): Promise<void> {
  const deleted = await pharmacyRepo.remove(id)
  if (!deleted) throw ApiError.notFound('Аптека не найдена')
}
