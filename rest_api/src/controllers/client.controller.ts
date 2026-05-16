import { Request, Response, NextFunction } from 'express'
import { z } from 'zod'
import * as clientService from '../services/client.service.js'
import { ApiError } from '../utils/ApiError.js'

const createClientSchema = z.object({
  full_name: z.string().min(1, 'ФИО обязательно'),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
})

const updateClientSchema = createClientSchema.partial()

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const limit = req.query.limit != null ? Math.min(Number(req.query.limit), 100) : 50
    const offset = req.query.offset != null ? Math.max(0, Number(req.query.offset)) : 0
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const clients = await clientService.listClients({ search, limit, offset })
    res.status(200).json({ data: clients })
  } catch (e) {
    next(e)
  }
}

export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id клиента')
    const client = await clientService.getClientById(id)
    if (!client) throw ApiError.notFound('Клиент не найден')
    res.status(200).json(client)
  } catch (e) {
    next(e)
  }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const parsed = createClientSchema.safeParse({
      ...req.body,
      email: req.body.email === '' ? undefined : req.body.email,
    })
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const client = await clientService.createClient(parsed.data)
    res.status(201).json(client)
  } catch (e) {
    next(e)
  }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id клиента')
    const parsed = updateClientSchema.safeParse({
      ...req.body,
      email: req.body.email === '' ? undefined : req.body.email,
    })
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join('; ')
      throw ApiError.badRequest(msg)
    }
    const client = await clientService.updateClient(id, parsed.data)
    if (!client) throw ApiError.notFound('Клиент не найден')
    res.status(200).json(client)
  } catch (e) {
    next(e)
  }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw ApiError.badRequest('Некорректный id клиента')
    const deleted = await clientService.deleteClient(id)
    if (!deleted) throw ApiError.notFound('Клиент не найден')
    res.status(204).send()
  } catch (e) {
    next(e)
  }
}
