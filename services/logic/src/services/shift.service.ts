import * as shiftRepo from '../repositories/shift.repository.js'
import * as pharmacyRepo from '../repositories/pharmacy.repository.js'
import type { Shift } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export async function listShifts(filters: shiftRepo.ListShiftsFilters): Promise<Shift[]> {
  return shiftRepo.list(filters)
}

export async function getShiftById(id: number): Promise<Shift> {
  const s = await shiftRepo.findById(id)
  if (!s) throw ApiError.notFound('Смена не найдена')
  return s
}

export async function getShiftEmployees(id: number): Promise<number[]> {
  return shiftRepo.getShiftEmployees(id)
}

export async function createShift(data: shiftRepo.CreateShiftInput): Promise<Shift> {
  const pharmacy = await pharmacyRepo.findById(data.pharmacy_id)
  if (!pharmacy) throw ApiError.notFound('Аптека не найдена')

  const activeShifts = await shiftRepo.list({
    pharmacy_id: data.pharmacy_id,
    active_only: true,
    limit: 1,
    offset: 0,
  })
  if (activeShifts.length > 0) {
    throw ApiError.badRequest(
      'У этой аптеки уже есть активная (незавершённая) смена. Завершите текущую смену перед открытием новой.'
    )
  }

  return shiftRepo.create(data)
}

export async function endShift(id: number): Promise<Shift> {
  const existing = await shiftRepo.findById(id)
  if (!existing) throw ApiError.notFound('Смена не найдена')
  if (existing.ended_at != null) throw ApiError.badRequest('Смена уже завершена')
  const s = await shiftRepo.endShift(id)
  if (!s) throw ApiError.notFound('Смена не найдена')
  return s
}

export async function addEmployeeToShift(shiftId: number, employeeId: number): Promise<void> {
  await shiftRepo.addEmployee(shiftId, employeeId)
}

export async function removeEmployeeFromShift(shiftId: number, employeeId: number): Promise<void> {
  const ok = await shiftRepo.removeEmployee(shiftId, employeeId)
  if (!ok) throw ApiError.notFound('Участник смены не найден')
}
