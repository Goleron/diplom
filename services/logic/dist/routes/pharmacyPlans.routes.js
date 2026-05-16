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
const pharmacyPlanRepo = __importStar(require("../repositories/pharmacyPlan.repository.js"));
const validate_js_1 = require("../middleware/validate.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const ApiError_js_1 = require("../utils/ApiError.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const router = (0, express_1.Router)();
function getUserId(req) {
    const v = req.headers['x-user-id'];
    if (v === undefined || v === null)
        return null;
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
}
function getRoleSlug(req) {
    const v = req.headers['x-user-role-slug'];
    return typeof v === 'string' ? v : '';
}
const PLANS_MIGRATION_HINT = 'Таблица pharmacy_plans не создана в БД. Выполните миграцию database/schema/007_ensure_pharmacy_plans.sql (в каталоге database: npm run migrate) и перезапустите Logic.';
router.get('/:id', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const userId = getUserId(req);
        const roleSlug = getRoleSlug(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        let plan;
        try {
            plan = await pharmacyPlanRepo.findById(id);
        }
        catch (e) {
            if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e))
                throw ApiError_js_1.ApiError.badRequest(PLANS_MIGRATION_HINT);
            throw e;
        }
        if (!plan)
            throw ApiError_js_1.ApiError.notFound('План не найден');
        if (roleSlug !== 'admin') {
            const { canAccessPharmacy } = await import('../services/userPharmacies.service.js');
            const ok = await canAccessPharmacy(userId, roleSlug, plan.pharmacy_id);
            if (!ok)
                throw ApiError_js_1.ApiError.forbidden('Нет доступа к этому плану');
        }
        res.status(200).json(plan);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id', (0, validate_js_1.validateBody)(common_schemas_js_1.pharmacyPlanPatchSchema), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        if (getRoleSlug(req) !== 'admin')
            throw ApiError_js_1.ApiError.forbidden('Изменять план может только администратор');
        let plan;
        try {
            plan = await pharmacyPlanRepo.findById(id);
        }
        catch (e) {
            if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e))
                throw ApiError_js_1.ApiError.badRequest(PLANS_MIGRATION_HINT);
            throw e;
        }
        if (!plan)
            throw ApiError_js_1.ApiError.notFound('План не найден');
        const { year, month, plan_amount } = req.body;
        let updated;
        try {
            updated = await pharmacyPlanRepo.update(id, { year, month, plan_amount });
        }
        catch (e) {
            if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e))
                throw ApiError_js_1.ApiError.badRequest(PLANS_MIGRATION_HINT);
            throw e;
        }
        res.status(200).json(updated);
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        if (getRoleSlug(req) !== 'admin')
            throw ApiError_js_1.ApiError.forbidden('Удалять план может только администратор');
        let ok;
        try {
            ok = await pharmacyPlanRepo.remove(id);
        }
        catch (e) {
            if (pharmacyPlanRepo.isPharmacyPlansTableMissingError(e))
                throw ApiError_js_1.ApiError.badRequest(PLANS_MIGRATION_HINT);
            throw e;
        }
        if (!ok)
            throw ApiError_js_1.ApiError.notFound('План не найден');
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
