import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Некорректный email').min(1, 'Email обязателен'),
  password: z.string().min(1, 'Пароль обязателен'),
})

export const registerSchema = z.object({
  email: z.string().email('Некорректный email').min(1, 'Email обязателен'),
  password: z.string().min(6, 'Пароль не менее 6 символов'),
  full_name: z.string().min(1, 'ФИО обязательно').max(255),
  role_id: z.coerce.number().optional(),
})

export const userCreateAdminSchema = z.object({
  email: z.string().email('Некорректный email').min(1, 'Email обязателен'),
  password: z.string().min(6, 'Пароль не менее 6 символов'),
  full_name: z.string().min(1, 'ФИО обязательно').max(255),
  role_id: z.coerce.number().int().positive('Укажите роль'),
})

export const userUpdateAdminSchema = z.object({
  full_name: z.string().min(1).max(255).optional(),
  role_id: z.coerce.number().int().positive().optional(),
  password: z.string().min(6).optional().nullable(),
  is_active: z.boolean().optional(),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
