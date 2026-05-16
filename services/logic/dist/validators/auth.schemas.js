"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userUpdateAdminSchema = exports.userCreateAdminSchema = exports.registerSchema = exports.loginSchema = void 0;
const zod_1 = require("zod");
exports.loginSchema = zod_1.z.object({
    email: zod_1.z.string().email('Некорректный email').min(1, 'Email обязателен'),
    password: zod_1.z.string().min(1, 'Пароль обязателен'),
});
exports.registerSchema = zod_1.z.object({
    email: zod_1.z.string().email('Некорректный email').min(1, 'Email обязателен'),
    password: zod_1.z.string().min(6, 'Пароль не менее 6 символов'),
    full_name: zod_1.z.string().min(1, 'ФИО обязательно').max(255),
    role_id: zod_1.z.coerce.number().optional(),
});
exports.userCreateAdminSchema = zod_1.z.object({
    email: zod_1.z.string().email('Некорректный email').min(1, 'Email обязателен'),
    password: zod_1.z.string().min(6, 'Пароль не менее 6 символов'),
    full_name: zod_1.z.string().min(1, 'ФИО обязательно').max(255),
    role_id: zod_1.z.coerce.number().int().positive('Укажите роль'),
});
exports.userUpdateAdminSchema = zod_1.z.object({
    full_name: zod_1.z.string().min(1).max(255).optional(),
    role_id: zod_1.z.coerce.number().int().positive().optional(),
    password: zod_1.z.string().min(6).optional().nullable(),
    is_active: zod_1.z.boolean().optional(),
});
