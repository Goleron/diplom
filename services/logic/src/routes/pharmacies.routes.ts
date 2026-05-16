import { Router, Request, Response, NextFunction } from 'express'
import * as pharmacyService from '../services/pharmacy.service.js'
import * as userPharmaciesService from '../services/userPharmacies.service.js'
import * as balanceController from '../controllers/balance.controller.js'
import * as pharmacyDashboardRepo from '../repositories/pharmacyDashboard.repository.js'
import * as pharmacyPlanRepo from '../repositories/pharmacyPlan.repository.js'
import { validateBody } from '../middleware/validate.js'
import { pharmacyCreateSchema, pharmacyUpdateSchema, pharmacyPlanUpsertSchema } from '../validators/common.schemas.js'
import { parseId, parseLimit, parseOffset } from '../utils/parseParams.js'
import { ApiError } from '../utils/ApiError.js'
import { getUserId, getRoleSlug, requireAdmin, requireRole } from '../middleware/requireRole.js'
import * as warehouseLayoutService from '../services/warehouseLayout.service.js'
import type { PatchWarehouseSlotInput } from '../repositories/warehouseSlot.repository.js'
import {
  warehouseSlotCreateSchema,
  warehouseSlotPatchSchema,
  warehouseAutoAssignSchema,
} from '../validators/common.schemas.js'

const router = Router()

const warehouseLayoutWrite = requireRole('admin', 'manager', 'provisor', 'senior_provisor', 'rga')

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const city = typeof req.query.city === 'string' ? req.query.city : undefined
    const search = typeof req.query.search === 'string' ? req.query.search : undefined
    const limit = parseLimit(req.query.limit)
    const offset = parseOffset(req.query.offset)
    const data = await pharmacyService.listPharmacies({ status, city, search, limit, offset })
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

/** Показатели аптек для РГА: свои аптеки + дашборд + план за текущий месяц. */
router.get('/indicators', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (!userId) throw ApiError.unauthorized('Требуется авторизация')
    let pharmacies: Awaited<ReturnType<typeof userPharmaciesService.getPharmaciesForUser>>
    try {
      pharmacies = await userPharmaciesService.getPharmaciesForUser(userId, roleSlug)
    } catch (e) {
      if ((e as { code?: string })?.code === '42703' || String((e as Error)?.message ?? '').includes('user_id')) {
        pharmacies = []
      } else {
        throw e
      }
    }
    const now = new Date()
    const year = now.getFullYear()
    const month = now.getMonth() + 1
    const result = await Promise.all(
      pharmacies.map(async (ph) => {
        const dashboard = await pharmacyDashboardRepo.getDashboard(ph.id)
        let plan: Awaited<ReturnType<typeof pharmacyPlanRepo.getForPeriod>> = null
        try {
          plan = await pharmacyPlanRepo.getForPeriod(ph.id, year, month)
        } catch {
          // Таблица pharmacy_plans может отсутствовать до применения миграции 003
        }
        return {
          ...dashboard,
          pharmacy_id: ph.id,
          pharmacy_name: ph.name,
          plan_amount: plan?.plan_amount ?? null,
          plan_year: plan?.year ?? null,
          plan_month: plan?.month ?? null,
        }
      })
    )
    res.status(200).json({ data: result })
  } catch (e) {
    next(e)
  }
})

router.get('/:id/balance', balanceController.listByPharmacy)

router.get('/:id/low-stock', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.id, 'id аптеки')
    const threshold = Number(req.query.threshold) || 5
    const { pool } = await import('../config/database.js')
    const result = await pool.query(
      `SELECT ppb.product_id, ppb.quantity, p.name AS product_name, p.barcode AS product_barcode
       FROM pharmacy_product_balance ppb
       JOIN products p ON p.id = ppb.product_id
       WHERE ppb.pharmacy_id = $1 AND ppb.quantity <= $2 AND ppb.quantity >= 0
       ORDER BY ppb.quantity ASC, p.name`,
      [pharmacyId, threshold]
    )
    const data = result.rows.map((r: Record<string, unknown>) => ({
      product_id: Number(r.product_id),
      quantity: Number(r.quantity),
      product_name: String(r.product_name),
      product_barcode: r.product_barcode != null ? String(r.product_barcode) : null,
    }))
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.get('/:id/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.id, 'id аптеки')
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (userId != null) await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId)
    else throw ApiError.unauthorized('Требуется авторизация')
    const dashboard = await pharmacyDashboardRepo.getDashboard(pharmacyId)
    res.status(200).json(dashboard)
  } catch (e) {
    next(e)
  }
})

router.get('/:id/plans', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.id, 'id аптеки')
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (userId != null) await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId)
    else throw ApiError.unauthorized('Требуется авторизация')
    let data: Awaited<ReturnType<typeof pharmacyPlanRepo.listByPharmacy>>
    try {
      data = await pharmacyPlanRepo.listByPharmacy(pharmacyId)
    } catch (e) {
      if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) {
        throw ApiError.badRequest(
          'Таблица планов по аптекам (pharmacy_plans) не создана в БД. Выполните миграцию database/schema/007_ensure_pharmacy_plans.sql (из папки database: npm run migrate) и перезапустите Logic.'
        )
      }
      throw e
    }
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.post('/:id/plans', validateBody(pharmacyPlanUpsertSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.id, 'id аптеки')
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (!userId) throw ApiError.unauthorized('Требуется авторизация')
    if (roleSlug !== 'admin') throw ApiError.forbidden('Указывать план по аптеке может только администратор')
    const pharmacy = await pharmacyService.getPharmacyById(pharmacyId)
    if (!pharmacy) throw ApiError.notFound('Аптека не найдена')
    const { year, month, plan_amount } = req.body as { year: number; month?: number | null; plan_amount: string }
    let plan: Awaited<ReturnType<typeof pharmacyPlanRepo.create>>
    try {
      plan = await pharmacyPlanRepo.create({
        pharmacy_id: pharmacyId,
        year,
        month: month ?? null,
        plan_amount: String(plan_amount),
      })
    } catch (e) {
      if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) {
        throw ApiError.badRequest(
          'Таблица планов по аптекам (pharmacy_plans) не создана в БД. Выполните миграцию database/schema/007_ensure_pharmacy_plans.sql (из папки database: npm run migrate) и перезапустите Logic.'
        )
      }
      throw e
    }
    res.status(201).json(plan)
  } catch (e) {
    next(e)
  }
})

router.get('/:id/warehouse-slots', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.id, 'id аптеки')
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (!userId) throw ApiError.unauthorized('Требуется авторизация')
    const data = await warehouseLayoutService.listSlots(userId, roleSlug, pharmacyId)
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.get('/:id/warehouse-sales-stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacyId = parseId(req.params.id, 'id аптеки')
    const userId = getUserId(req)
    const roleSlug = getRoleSlug(req)
    if (!userId) throw ApiError.unauthorized('Требуется авторизация')
    const days = Number(req.query.days)
    const data = await warehouseLayoutService.getSalesStats(
      userId,
      roleSlug,
      pharmacyId,
      Number.isFinite(days) && days > 0 ? days : 30
    )
    res.status(200).json({ data })
  } catch (e) {
    next(e)
  }
})

router.post(
  '/:id/warehouse-slots',
  warehouseLayoutWrite,
  validateBody(warehouseSlotCreateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pharmacyId = parseId(req.params.id, 'id аптеки')
      const userId = getUserId(req)
      const roleSlug = getRoleSlug(req)
      if (!userId) throw ApiError.unauthorized('Требуется авторизация')
      const body = req.body as {
        code: string
        zone?: string | null
        pick_priority?: number
        note?: string | null
      }
      const slot = await warehouseLayoutService.createSlot(
        userId,
        roleSlug,
        {
          pharmacy_id: pharmacyId,
          code: body.code,
          zone: body.zone,
          pick_priority: body.pick_priority,
          note: body.note,
        },
        userId
      )
      res.status(201).json(slot)
    } catch (e) {
      next(e)
    }
  }
)

router.patch(
  '/:id/warehouse-slots/:slotId',
  warehouseLayoutWrite,
  validateBody(warehouseSlotPatchSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pharmacyId = parseId(req.params.id, 'id аптеки')
      const slotId = parseId(req.params.slotId, 'id слота')
      const userId = getUserId(req)
      const roleSlug = getRoleSlug(req)
      if (!userId) throw ApiError.unauthorized('Требуется авторизация')
      const slot = await warehouseLayoutService.patchSlot(
        userId,
        roleSlug,
        pharmacyId,
        slotId,
        req.body as PatchWarehouseSlotInput,
        userId
      )
      res.status(200).json(slot)
    } catch (e) {
      next(e)
    }
  }
)

router.post(
  '/:id/warehouse-slots/auto-assign',
  warehouseLayoutWrite,
  validateBody(warehouseAutoAssignSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const pharmacyId = parseId(req.params.id, 'id аптеки')
      const userId = getUserId(req)
      const roleSlug = getRoleSlug(req)
      if (!userId) throw ApiError.unauthorized('Требуется авторизация')
      const body = req.body as { days?: number }
      const result = await warehouseLayoutService.autoAssign(
        userId,
        roleSlug,
        pharmacyId,
        body.days ?? 30,
        userId
      )
      res.status(200).json(result)
    } catch (e) {
      next(e)
    }
  }
)

router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const pharmacy = await pharmacyService.getPharmacyById(id)
    res.status(200).json(pharmacy)
  } catch (e) {
    next(e)
  }
})

router.post('/', requireAdmin, validateBody(pharmacyCreateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pharmacy = await pharmacyService.createPharmacy(req.body)
    res.status(201).json(pharmacy)
  } catch (e) {
    next(e)
  }
})

router.patch('/:id', requireAdmin, validateBody(pharmacyUpdateSchema), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    const pharmacy = await pharmacyService.updatePharmacy(id, req.body)
    res.status(200).json(pharmacy)
  } catch (e) {
    next(e)
  }
})

router.delete('/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = parseId(req.params.id)
    await pharmacyService.deletePharmacy(id)
    res.status(204).send()
  } catch (e) {
    next(e)
  }
})

export default router
