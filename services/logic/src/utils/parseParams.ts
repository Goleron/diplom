import { ApiError } from './ApiError.js'

const POSITIVE_INT = /^[1-9]\d*$/

/**
 * Парсит параметр :id в число. Выбрасывает ApiError.badRequest при некорректном значении.
 */
export function parseId(param: unknown, paramName = 'id'): number {
  if (param === undefined || param === null) {
    throw ApiError.badRequest(`Отсутствует параметр ${paramName}`)
  }
  const s = String(param).trim()
  if (!POSITIVE_INT.test(s)) {
    throw ApiError.badRequest(`Некорректный ${paramName}: ожидается целое число больше 0`)
  }
  return parseInt(s, 10)
}

/**
 * Парсит query limit/offset: допустимый диапазон, иначе подставляет значение по умолчанию.
 */
export function parseLimit(value: unknown, max = 100, defaultValue = 50): number {
  if (value == null) return defaultValue
  const n = Number(value)
  if (!Number.isInteger(n) || n < 1) return defaultValue
  return Math.min(n, max)
}

export function parseOffset(value: unknown, defaultValue = 0): number {
  if (value == null) return defaultValue
  const n = Number(value)
  if (!Number.isInteger(n) || n < 0) return defaultValue
  return n
}
