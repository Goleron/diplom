import * as employeeRepo from '../repositories/employee.repository.js'
import * as pharmacyRepo from '../repositories/pharmacy.repository.js'
import type { Pharmacy } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

/**
 * Список аптек, к которым пользователь имеет доступ (для РГА — только привязанные).
 * Admin, analyst, manager — все аптеки (аналитика/отчёты); RGA — аптеки по employee->pharmacy_employees.
 */
export async function getPharmaciesForUser(userId: number, roleSlug: string): Promise<Pharmacy[]> {
  if (roleSlug === 'admin' || roleSlug === 'analyst' || roleSlug === 'manager') {
    return pharmacyRepo.list({ limit: 500, offset: 0 })
  }
  if (roleSlug === 'rga' || roleSlug === 'cashier' || roleSlug === 'senior_provisor') {
    const employee = await employeeRepo.findByUserId(userId)
    if (!employee) return []
    const pharmacyIds = await employeeRepo.getPharmacyIds(employee.id)
    if (pharmacyIds.length === 0) return []
    return pharmacyRepo.listByIds(pharmacyIds)
  }
  return []
}

/**
 * Может ли пользователь обращаться к данной аптеке (дашборд, планы и т.д.).
 * Admin, analyst, manager — доступ ко всем аптекам (просмотр аналитики/показателей).
 */
export async function canAccessPharmacy(userId: number, roleSlug: string, pharmacyId: number): Promise<boolean> {
  if (roleSlug === 'admin' || roleSlug === 'analyst' || roleSlug === 'manager') return true
  if (roleSlug === 'rga' || roleSlug === 'cashier' || roleSlug === 'senior_provisor') {
    const employee = await employeeRepo.findByUserId(userId)
    if (!employee) return false
    const pharmacyIds = await employeeRepo.getPharmacyIds(employee.id)
    return pharmacyIds.includes(pharmacyId)
  }
  return false
}

export async function ensurePharmacyAccess(userId: number, roleSlug: string, pharmacyId: number): Promise<void> {
  const ok = await canAccessPharmacy(userId, roleSlug, pharmacyId)
  if (!ok) throw ApiError.forbidden('Нет доступа к этой аптеке')
}
