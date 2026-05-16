import { Router, Request, Response, NextFunction } from 'express'
import * as pharmacyPlanRepo from '../repositories/pharmacyPlan.repository.js'
import { validateBody } from '../middleware/validate.js'
import { parseId } from '../utils/parseParams.js'
import { ApiError } from '../utils/ApiError.js'
import { pharmacyPlanPatchSchema } from '../validators/common.schemas.js'

const router = Router()

function getUserId(req: Request): number | null {
  const v = req.headers['x-user-id']
  if (v === undefined || v === null) return null
  const n = Number(v)
  return Number.isInteger(n) && n > 0 ? n : null
}
function getRoleSlug(req: Request): string {
  const v = req.headers['x-user-role-slug']
  return typeof v === 'string' ? v : ''
}

const PLANS_MIGRATION_HINT =
  'Таблица pharmacy_plans не создана в БД. Выполните миграцию database/schema/007_ensure_pharmacy_plans.sql (в каталоге database: npm run migrate) и перезапустите Logic.'

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (!userId) throw ApiError.unauthorized('Требуется авторизация')
    let plan: Awaited<ReturnType<typeof pharmacyPlanRepo.findById>>
    try {
      plan = await pharmacyPlanRepo.findById(id)
    } catch (e) {
      if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) throw ApiError.badRequest(PLANS_MIGRATION_HINT)
      throw e
    }
    if (!plan) throw ApiError.notFound('План не найден')
    if (roleSlug !== 'admin') {
      const { canAccessPharmacy } = await import('../services/userPharmacies.service.js')
      const ok = await canAccessPharmacy(userId, roleSlug, plan.pharmacy_id)
      if (!ok) throw ApiError.forbidden('Нет доступа к этому плану')
    }
    res.status(200).json(plan)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', validateBody(pharmacyPlanPatchSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    if (getRoleSlug(req) !== 'admin') throw ApiError.forbidden('Изменять план может только администратор')
    let plan: Awaited<ReturnType<typeof pharmacyPlanRepo.findById>>
    try {
      plan = await pharmacyPlanRepo.findById(id)
    } catch (e) {
      if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) throw ApiError.badRequest(PLANS_MIGRATION_HINT)
      throw e
    }
    if (!plan) throw ApiError.notFound('План не найден')
    const { year, month, plan_amount } = req.body as { year?: number; month?: number | null; plan_amount?: string }
    let updated: Awaited<ReturnType<typeof pharmacyPlanRepo.update>>
    try {
      updated = await pharmacyPlanRepo.update(id, { year, month, plan_amount })
    } catch (e) {
      if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) throw ApiError.badRequest(PLANS_MIGRATION_HINT)
      throw e
    }
    res.status(200).json(updated)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    if (getRoleSlug(req) !== 'admin') throw ApiError.forbidden('Удалять план может только администратор')
    let ok: boolean
    try {
      ok = await pharmacyPlanRepo.remove(id)
    } catch (e) {
      if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) throw ApiError.badRequest(PLANS_MIGRATION_HINT)
      throw e
    }
    if (!ok) throw ApiError.notFound('План не найден')
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
