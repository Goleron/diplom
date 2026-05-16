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
exports.listSlots = listSlots;
exports.getSalesStats = getSalesStats;
exports.createSlot = createSlot;
exports.patchSlot = patchSlot;
exports.autoAssign = autoAssign;
const warehouseSlotRepo = __importStar(require("../repositories/warehouseSlot.repository.js"));
const productRepo = __importStar(require("../repositories/product.repository.js"));
const userPharmaciesService = __importStar(require("./userPharmacies.service.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listSlots(userId, roleSlug, pharmacyId) {
    await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId);
    try {
        return await warehouseSlotRepo.listByPharmacy(pharmacyId);
    }
    catch (e) {
        if (isMissingWarehouseTableError(e)) {
            throw ApiError_js_1.ApiError.badRequest('Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql');
        }
        throw e;
    }
}
async function getSalesStats(userId, roleSlug, pharmacyId, days) {
    await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId);
    const d = Math.min(365, Math.max(1, days));
    try {
        return await warehouseSlotRepo.getSalesStats(pharmacyId, d);
    }
    catch (e) {
        if (isMissingWarehouseTableError(e)) {
            throw ApiError_js_1.ApiError.badRequest('Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql');
        }
        throw e;
    }
}
async function createSlot(userId, roleSlug, input, actorUserId) {
    await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, input.pharmacy_id);
    try {
        return await warehouseSlotRepo.createSlot(input, actorUserId);
    }
    catch (e) {
        if (isUniqueViolation(e)) {
            throw ApiError_js_1.ApiError.badRequest('Слот с таким кодом уже существует в этой аптеке');
        }
        if (isMissingWarehouseTableError(e)) {
            throw ApiError_js_1.ApiError.badRequest('Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql');
        }
        throw e;
    }
}
async function patchSlot(userId, roleSlug, pharmacyId, slotId, patch, actorUserId) {
    await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId);
    if (patch.product_id !== undefined && patch.product_id !== null) {
        const p = await productRepo.findById(patch.product_id);
        if (!p)
            throw ApiError_js_1.ApiError.badRequest('Товар не найден');
    }
    try {
        const row = await warehouseSlotRepo.patchSlot(pharmacyId, slotId, patch, actorUserId);
        if (!row)
            throw ApiError_js_1.ApiError.notFound('Слот не найден');
        return row;
    }
    catch (e) {
        if (e instanceof ApiError_js_1.ApiError)
            throw e;
        if (isUniqueViolation(e)) {
            throw ApiError_js_1.ApiError.badRequest('Нарушение уникальности: товар уже размещён в другом слоте или код слота занят');
        }
        if (isMissingWarehouseTableError(e)) {
            throw ApiError_js_1.ApiError.badRequest('Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql');
        }
        throw e;
    }
}
async function autoAssign(userId, roleSlug, pharmacyId, days, actorUserId) {
    await userPharmaciesService.ensurePharmacyAccess(userId, roleSlug, pharmacyId);
    const d = Math.min(365, Math.max(1, days));
    try {
        return await warehouseSlotRepo.autoAssignByStats(pharmacyId, d, actorUserId);
    }
    catch (e) {
        if (isMissingWarehouseTableError(e)) {
            throw ApiError_js_1.ApiError.badRequest('Таблицы складской раскладки не найдены. Выполните миграцию database/schema/006_warehouse_slots_and_layout.sql');
        }
        throw e;
    }
}
function isUniqueViolation(e) {
    return e?.code === '23505';
}
function isMissingWarehouseTableError(e) {
    const code = e?.code;
    const msg = String(e?.message ?? '');
    return code === '42P01' || msg.includes('warehouse_slots');
}
