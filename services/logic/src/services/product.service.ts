import * as productRepo from '../repositories/product.repository.js'
import { ApiError } from '../utils/ApiError.js'
import type { Product } from '../types/api.types.js'

export async function listProducts(limit?: number, offset?: number, search?: string): Promise<Product[]> {
  return productRepo.list(limit ?? 50, offset ?? 0, search)
}

export async function getProductById(id: number): Promise<Product> {
  const product = await productRepo.findById(id)
  if (!product) throw ApiError.notFound('Товар не найден')
  return product
}

export async function getProductByBarcode(barcode: string): Promise<Product> {
  const product = await productRepo.findByBarcode(barcode)
  if (!product) throw ApiError.notFound('Товар не найден')
  return product
}

function isUniqueViolation(e: unknown): boolean {
  return (e as { code?: string })?.code === '23505'
}

export async function createProduct(data: productRepo.CreateProductInput): Promise<Product> {
  const existing = await productRepo.findByBarcode(data.barcode)
  if (existing) throw ApiError.conflict('Товар с таким штрихкодом уже существует')
  try {
    return await productRepo.create(data)
  } catch (e) {
    if (isUniqueViolation(e)) throw ApiError.conflict('Товар с таким штрихкодом уже существует')
    throw e
  }
}

export async function updateProduct(id: number, data: Parameters<typeof productRepo.update>[1]): Promise<Product> {
  try {
    const product = await productRepo.update(id, data)
    if (!product) throw ApiError.notFound('Товар не найден')
    return product
  } catch (e) {
    if (e instanceof ApiError) throw e
    if (isUniqueViolation(e)) throw ApiError.conflict('Товар с таким штрихкодом уже существует')
    throw e
  }
}

export async function deleteProduct(id: number): Promise<void> {
  const deleted = await productRepo.remove(id)
  if (!deleted) throw ApiError.notFound('Товар не найден')
}
