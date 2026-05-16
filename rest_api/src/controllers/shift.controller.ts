import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as shiftService from '../services/shift.service.js'
import { ApiError } from '../utils/ApiError.js'

const createShiftSchema = z.object({
  pharmacy_id: z.union([z.number(), z.string()]).transform((v) => Number(v)).pipe(z.number().int().positive()),
  started_at: z.string().optional(),
})

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const pharmacyId = Number(req.params.pharmacyId)
    if (!Number.isInteger(pharmacyId) || pharmacyId < 1) throw ApiError.badRequest('Некорректный id аптеки')
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const active_only = req.query.active_only === 'true'
    const shifts = await shiftService.listShifts({ pharmacy_id: pharmacyId, active_only, limit, offset })
    res.status(200).json({ data: shifts })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const shift = await shiftService.getShiftById(id)
    res.status(200).json(shift)
  } catch (e) {
    next(e)
  }
}

export async function getEmployees(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const employeeIds = await shiftService.getShiftEmployees(id)
    res.status(200).json({ employee_ids: employeeIds })
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createShiftSchema.safeParse(req.body)
    if (!parsed.success) throw ApiError.badRequest(parsed.error.errors.map((e) => e.message).join('; '))
    const shift = await shiftService.createShift(parsed.data)
    res.status(201).json(shift)
  } catch (e) {
    next(e)
  }
}

export async function end(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id')
    const shift = await shiftService.endShift(id)
    res.status(200).json(shift)
  } catch (e) {
    next(e)
  }
}

const assignSchema = z.object({ employee_id: z.number().int().positive() })

export async function addEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const shiftId = Number(req.params.id)
    if (!Number.isInteger(shiftId) || shiftId < 1) throw ApiError.badRequest('Некорректный id')
    const parsed = assignSchema.safeParse({
      employee_id: typeof req.body.employee_id === 'string' ? Number(req.body.employee_id) : req.body.employee_id,
    })
    if (!parsed.success) throw ApiError.badRequest('employee_id обязателен')
    await shiftService.addEmployeeToShift(shiftId, parsed.data.employee_id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}

export async function removeEmployee(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const shiftId = Number(req.params.id)
    const employeeId = Number(req.params.employeeId)
    if (!Number.isInteger(shiftId) || shiftId < 1 || !Number.isInteger(employeeId) || employeeId < 1) {
      throw ApiError.badRequest('Некорректные id')
    }
    await shiftService.removeEmployeeFromShift(shiftId, employeeId)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}
