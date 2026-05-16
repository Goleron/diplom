import * as shiftRepo from '../repositories/shift.repository.js'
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
  return shiftRepo.create(data)
}

export async function endShift(id: number): Promise<Shift> {
  const s = await shiftRepo.endShift(id)
  if (!s) throw ApiError.notFound('Смена не найдена или уже завершена')
  return s
}

export async function addEmployeeToShift(shiftId: number, employeeId: number): Promise<void> {
  await shiftRepo.addEmployee(shiftId, employeeId)
}

export async function removeEmployeeFromShift(shiftId: number, employeeId: number): Promise<void> {
  const ok = await shiftRepo.removeEmployee(shiftId, employeeId)
  if (!ok) throw ApiError.notFound('Участник смены не найден')
}
