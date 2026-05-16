"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const pharmacyService = __importStar(require("../services/pharmacy.service.js"));
const userPharmaciesService = __importStar(require("../services/userPharmacies.service.js"));
const balanceController = __importStar(require("../controllers/balance.controller.js"));
const pharmacyDashboardRepo = __importStar(require("../repositories/pharmacyDashboard.repository.js"));
const pharmacyPlanRepo = __importStar(require("../repositories/pharmacyPlan.repository.js"));
const validate_js_1 = require("../middleware/validate.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const ApiError_js_1 = require("../utils/ApiError.js");
const requireRole_js_1 = require("../middleware/requireRole.js");
const warehouseLayoutService = __importStar(require("../services/warehouseLayout.service.js"));
const common_schemas_js_2 = require("../validators/common.schemas.js");
const router = (0, express_1.Router)();
const warehouseLayoutWrite = (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor', 'rga');
router.get('/', async (req, res, next) => {
    try {
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const city = typeof req.query.city === 'string' ? req.query.city : undefined;
        const search = typeof req.query.search === 'string' ? req.query.search : undefined;
        const limit = (0, parseParams_js_1.parseLimit)(req.query.limit);
        const offset = (0, parseParams_js_1.parseOffset)(req.query.offset);
        const data = await pharmacyService.listPharmacies({ status, city, search, limit, offset });
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
/** Показатели аптек для РГА: свои аптеки + дашборд + план за текущий месяц. */
router.get('/indicators', async (req, res, next) => {
    try {
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        let pharmacies;
        try {
            pharmacies = await userPharmaciesService.getPharmaciesForUser(userId, roleSlug);
        }
        catch (e) {
            if (e?.code === '42703' || String(e?.message ?? '').includes('user_id')) {
                pharmacies = [];
            }
            else {
                throw e;
            }
        }
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const result = await Promise.all(pharmacies.map(async (ph) => {
            const dashboard = await pharmacyDashboardRepo.getDashboard(ph.id);
            let plan = null;
            try {
                plan = await pharmacyPlanRepo.getForPeriod(ph.id, year, month);
            }
            catch {
                // Таблица pharmacy_plans может отсутствовать до применения миграции 003
            }
            return {
                ...dashboard,
                pharmacy_id: ph.id,
                pharmacy_name: ph.name,
                plan_amount: plan?.plan_amount ?? null,
                plan_year: plan?.year ?? null,
                plan_month: plan?.month ?? null,
            };
        }));
        res.status(200).json({ data: result });
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/balance', balanceController.listByPharmacy);
router.get('/:id/low-stock', async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const threshold = Number(req.query.threshold) || 5;
        const { pool } = await import('../config/database.js');
        const result = await pool.query(`SELECT ppb.product_id, ppb.quantity, p.name AS product_name, p.barcode AS product_barcode
       FROM pharmacy_product_balance ppb
       JOIN products p ON p.id = ppb.product_id
       WHERE ppb.pharmacy_id = $1 AND ppb.quantity <= $2 AND ppb.quantity >= 0
       ORDER BY ppb.quantity ASC, p.name`, [pharmacyId, threshold]);
        const data = result.rows.map((r) => ({
            product_id: Number(r.product_id),
            quantity: Number(r.quantity),
            product_name: String(r.product_name),
            product_barcode: r.product_barcode != null ? String(r.product_barcode) : null,
        }));
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/dashboard', async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (userId != null)
            await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId);
        else
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        const dashboard = await pharmacyDashboardRepo.getDashboard(pharmacyId);
        res.status(200).json(dashboard);
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/plans', async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (userId != null)
            await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId);
        else
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        let data;
        try {
            data = await pharmacyPlanRepo.listByPharmacy(pharmacyId);
        }
        catch (e) {
            if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) {
                throw ApiError_js_1.ApiError.badRequest('Таблица планов по аптекам (pharmacy_plans) не создана в БД. Выполните миграцию database/schema/007_ensure_pharmacy_plans.sql (из папки database: npm run migrate) и перезапустите Logic.');
            }
            throw e;
        }
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
router.post('/:id/plans', (0, validate_js_1.validateBody)(common_schemas_js_1.pharmacyPlanUpsertSchema), async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        if (roleSlug !== 'admin')
            throw ApiError_js_1.ApiError.forbidden('Указывать план по аптеке может только администратор');
        const pharmacy = await pharmacyService.getPharmacyById(pharmacyId);
        if (!pharmacy)
            throw ApiError_js_1.ApiError.notFound('Аптека не найдена');
        const { year, month, plan_amount } = req.body;
        let plan;
        try {
            plan = await pharmacyPlanRepo.create({
                pharmacy_id: pharmacyId,
                year,
                month: month ?? null,
                plan_amount: String(plan_amount),
            });
        }
        catch (e) {
            if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e)) {
                throw ApiError_js_1.ApiError.badRequest('Таблица планов по аптекам (pharmacy_plans) не создана в БД. Выполните миграцию database/schema/007_ensure_pharmacy_plans.sql (из папки database: npm run migrate) и перезапустите Logic.');
            }
            throw e;
        }
        res.status(201).json(plan);
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/warehouse-slots', async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        const data = await warehouseLayoutService.listSlots(userId, roleSlug, pharmacyId);
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/warehouse-sales-stats', async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        const days = Number(req.query.days);
        const data = await warehouseLayoutService.getSalesStats(userId, roleSlug, pharmacyId, Number.isFinite(days) && days > 0 ? days : 30);
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
router.post('/:id/warehouse-slots', warehouseLayoutWrite, (0, validate_js_1.validateBody)(common_schemas_js_2.warehouseSlotCreateSchema), async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        const body = req.body;
        const slot = await warehouseLayoutService.createSlot(userId, roleSlug, {
            pharmacy_id: pharmacyId,
            code: body.code,
            zone: body.zone,
            pick_priority: body.pick_priority,
            note: body.note,
        }, userId);
        res.status(201).json(slot);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id/warehouse-slots/:slotId', warehouseLayoutWrite, (0, validate_js_1.validateBody)(common_schemas_js_2.warehouseSlotPatchSchema), async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const slotId = (0, parseParams_js_1.parseId)(req.params.slotId, 'id слота');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        const slot = await warehouseLayoutService.patchSlot(userId, roleSlug, pharmacyId, slotId, req.body, userId);
        res.status(200).json(slot);
    }
    catch (e) {
        next(e);
    }
});
router.post('/:id/warehouse-slots/auto-assign', warehouseLayoutWrite, (0, validate_js_1.validateBody)(common_schemas_js_2.warehouseAutoAssignSchema), async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const userId = (0, requireRole_js_1.getUserId)(req);
        const roleSlug = (0, requireRole_js_1.getRoleSlug)(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        const body = req.body;
        const result = await warehouseLayoutService.autoAssign(userId, roleSlug, pharmacyId, body.days ?? 30, userId);
        res.status(200).json(result);
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const pharmacy = await pharmacyService.getPharmacyById(id);
        res.status(200).json(pharmacy);
    }
    catch (e) {
        next(e);
    }
});
router.post('/', requireRole_js_1.requireAdmin, (0, validate_js_1.validateBody)(common_schemas_js_1.pharmacyCreateSchema), async (req, res, next) => {
    try {
        const pharmacy = await pharmacyService.createPharmacy(req.body);
        res.status(201).json(pharmacy);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id', requireRole_js_1.requireAdmin, (0, validate_js_1.validateBody)(common_schemas_js_1.pharmacyUpdateSchema), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const pharmacy = await pharmacyService.updatePharmacy(id, req.body);
        res.status(200).json(pharmacy);
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id', requireRole_js_1.requireAdmin, async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        await pharmacyService.deletePharmacy(id);
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
