import bcrypt from 'bcrypt'
import * as userRepo from '../repositories/user.repository.js'
import { ApiError } from '../utils/ApiError.js'
import type { User } from '../types/api.types.js'

export async function listUsers(): Promise<(User & { role_slug: string })[]> {
  return userRepo.list()
}

export async function getUserById(id: number): Promise<(User & { role_slug: string }) | null> {
  return userRepo.findById(id)
}

export interface CreateUserAdminInput {
  email: string
  password: string
  full_name: string
  role_id: number
}

export async function createUserAdmin(data: CreateUserAdminInput): Promise<User & { role_slug: string }> {
  const existing = await userRepo.existsByEmail(data.email)
  if (existing) throw ApiError.conflict('Пользователь с таким email уже существует')
  const password_hash = await bcrypt.hash(data.password, 10)
  return userRepo.create({
    email: data.email.trim(),
    password_hash,
    full_name: data.full_name.trim(),
    role_id: data.role_id,
  })
}

export interface UpdateUserAdminInput {
  full_name?: string
  role_id?: number
  password?: string
  is_active?: boolean
}

export async function updateUserAdmin(id: number, data: UpdateUserAdminInput): Promise<(User & { role_slug: string }) | null> {
  const user = await userRepo.findById(id)
  if (!user) return null
  const update: userRepo.UpdateUserInput = {}
  if (data.full_name !== undefined) update.full_name = data.full_name
  if (data.role_id !== undefined) update.role_id = data.role_id
  if (data.is_active !== undefined) update.is_active = data.is_active
  if (data.password !== undefined && data.password.trim()) {
    update.password_hash = await bcrypt.hash(data.password.trim(), 10)
  }
  if (Object.keys(update).length === 0) return user
  return userRepo.update(id, update)
}

export async function deleteUser(id: number): Promise<boolean> {
  return userRepo.remove(id)
}
