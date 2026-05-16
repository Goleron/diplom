import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as employeeService from '../services/employee.service.js'
import { ApiError } from '../utils/ApiError.js'

const createEmployeeSchema = z.object({
  full_name: z.string().min(1, 'ФИО обязательно'),
  role_slug: z.string().min(1, 'Роль обязательна'),
  phone: z.string().optional(),
  is_active: z.boolean().optional(),
})

const updateEmployeeSchema = createEmployeeSchema.partial()

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const role_slug = typeof req.query.role_slug === 'string' ? req.query.role_slug : undefined
    const is_active =
      req.query.is_active === 'true' ? true
        : req.query.is_active === 'false' ? false
        : undefined
    const pharmacy_id =
      req.query.pharmacy_id != null ? Number(req.query.pharmacy_id) : undefined
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const employees = await employeeService.listEmployees({
      role_slug,
      is_active,
      pharmacy_id: Number.isInteger(pharmacy_id) ? pharmacy_id : undefined,
      search,
      limit,
      offset,
    })
    res.status(200).json({ data: employees })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const employee = await employeeService.getEmployeeById(id)
    res.status(200).json(employee)
  } catch (e) {
    next(e)
  }
}

export async function getPharmacies(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const pharmacyIds = await employeeService.getEmployeePharmacies(id)
    res.status(200).json({ pharmacy_ids: pharmacyIds })
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createEmployeeSchema.safeParse(req.body)
    if (!parsed.success) {
      throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    }
    const employee = await employeeService.createEmployee(parsed.data)
    res.status(201).json(employee)
  } catch (e) {
    next(e)
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const parsed = updateEmployeeSchema.safeParse(req.body)
    if (!parsed.success) {
      throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    }
    const employee = await employeeService.updateEmployee(id, parsed.data)
    res.status(200).json(employee)
  } catch (e) {
    next(e)
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    await employeeService.deleteEmployee(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}

const assignSchema = z.object({ pharmacy_id: z.number().int().positive() })

export async function assignToPharmacy(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employeeId = Number(req.params.id)
    if (!Number.isInteger(employeeId) || employeeId < 1) throw ApiError.badRequest('Некорректный id')
    const parsed = assignSchema.safeParse({
      pharmacy_id: typeof req.body.pharmacy_id === 'string' ? Number(req.body.pharmacy_id) : req.body.pharmacy_id,
    })
    if (!parsed.success) throw ApiError.badRequest('pharmacy_id обязателен')
    await employeeService.assignToPharmacy(employeeId, parsed.data.pharmacy_id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}

export async function unassignFromPharmacy(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const employeeId = Number(req.params.id)
    const pharmacyId = Number(req.params.pharmacyId)
    if (!Number.isInteger(employeeId) || employeeId < 1 ||
        !Number.isInteger(pharmacyId) || pharmacyId < 1) {
      throw ApiError.badRequest('Некорректные id')
    }
    await employeeService.unassignFromPharmacy(employeeId, pharmacyId)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}
