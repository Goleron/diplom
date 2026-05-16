import * as encashmentRepo from '../repositories/encashment.repository.js'
import type { Encashment } from '../types/api.types.js'
import { ApiError } from '../utils/ApiError.js'

export async function listEncashments(
  filters: encashmentRepo.ListEncashmentsFilters
): Promise<Encashment[]> {
  return encashmentRepo.list(filters)
}

export async function getEncashmentById(id: number): Promise<Encashment> {
  const e = await encashmentRepo.findById(id)
  if (!e) throw ApiError.notFound('Инкассация не найдена')
  return e
}

export async function createEncashment(data: encashmentRepo.CreateEncashmentInput): Promise<Encashment> {
  if (data.user_id == null || !Number.isInteger(Number(data.user_id)) || Number(data.user_id) < 1) {
    throw ApiError.badRequest('Требуется авторизация: не указан пользователь для инкассации.')
  }
  return encashmentRepo.create(data)
}
