import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { config } from '../config/index.js'
import * as userRepo from '../repositories/user.repository.js'
import { ApiError } from '../utils/ApiError.js'
import type { UserPayload } from '../types/api.types.js'

const { secret, expiresIn } = config.jwt

export interface LoginResult {
  token: string
  user: { id: number; email: string; fullName: string; roleId: number; roleSlug: string }
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const user = await userRepo.findByEmail(email)
  if (!user) throw ApiError.unauthorized('Неверный email или пароль')
  const match = await bcrypt.compare(password, user.password_hash)
  if (!match) throw ApiError.unauthorized('Неверный email или пароль')
  await userRepo.updateLastLogin(user.id)
  const payload: UserPayload = {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    roleId: user.role_id,
    roleSlug: user.role_slug,
  }
  const token = jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions)
  return {
    token,
    user: {
      id: payload.id,
      email: payload.email,
      fullName: payload.fullName,
      roleId: payload.roleId,
      roleSlug: payload.roleSlug,
    },
  }
}

export function toPublicUser(payload: UserPayload): { id: number; email: string; fullName: string; roleId: number; roleSlug: string } {
  return {
    id: payload.id,
    email: payload.email,
    fullName: payload.fullName,
    roleId: payload.roleId,
    roleSlug: payload.roleSlug,
  }
}

export async function register(
  email: string,
  password: string,
  fullName: string,
  roleId?: number
): Promise<LoginResult> {
  const existing = await userRepo.existsByEmail(email)
  if (existing) throw ApiError.conflict('Пользователь с таким email уже зарегистрирован')
  const password_hash = await bcrypt.hash(password, 10)
  const user = await userRepo.create({
    email: email.trim(),
    password_hash,
    full_name: fullName.trim(),
    role_id: roleId,
  })
  const payload: UserPayload = {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    roleId: user.role_id,
    roleSlug: user.role_slug,
  }
  const token = jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions)
  return {
    token,
    user: {
      id: payload.id,
      email: payload.email,
      fullName: payload.fullName,
      roleId: payload.roleId,
      roleSlug: payload.roleSlug,
    },
  }
}
