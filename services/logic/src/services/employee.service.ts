import * as employeeRepo from '../repositories/employee.repository.js'
import * as pharmacyRepo from '../repositories/pharmacy.repository.js'
import type { Employee } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export async function listEmployees(
  filters: employeeRepo.ListEmployeesFilters
): Promise<Employee[]> {
  return employeeRepo.list(filters)
}

export async function getEmployeeById(id: number): Promise<Employee> {
  const emp = await employeeRepo.findById(id)
  if (!emp) throw ApiError.notFound('Сотрудник не найден')
  return emp
}

export async function getEmployeePharmacies(id: number): Promise<number[]> {
  return employeeRepo.getPharmacyIds(id)
}

export async function createEmployee(data: employeeRepo.CreateEmployeeInput): Promise<Employee> {
  return employeeRepo.create(data)
}

export async function updateEmployee(
  id: number,
  data: employeeRepo.UpdateEmployeeInput
): Promise<Employee> {
  const emp = await employeeRepo.update(id, data)
  if (!emp) throw ApiError.notFound('Сотрудник не найден')
  return emp
}

export async function deleteEmployee(id: number): Promise<void> {
  const ok = await employeeRepo.remove(id)
  if (!ok) throw ApiError.notFound('Сотрудник не найден')
}

export async function assignToPharmacy(employeeId: number, pharmacyId: number): Promise<void> {
  const employee = await employeeRepo.findById(employeeId)
  if (!employee) throw ApiError.notFound('Сотрудник не найден')
  const pharmacy = await pharmacyRepo.findById(pharmacyId)
  if (!pharmacy) throw ApiError.notFound('Аптека не найдена')
  await employeeRepo.assignToPharmacy(employeeId, pharmacyId)
}

export async function unassignFromPharmacy(
  employeeId: number,
  pharmacyId: number
): Promise<void> {
  const ok = await employeeRepo.unassignFromPharmacy(employeeId, pharmacyId)
  if (!ok) throw ApiError.notFound('Привязка не найдена')
}
