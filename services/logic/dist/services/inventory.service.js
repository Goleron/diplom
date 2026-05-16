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
exports.listSnapshots = listSnapshots;
exports.getSnapshotById = getSnapshotById;
exports.createSnapshot = createSnapshot;
exports.updateItemFactQty = updateItemFactQty;
exports.applySnapshot = applySnapshot;
const inventoryRepo = __importStar(require("../repositories/inventory.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listSnapshots(filters) {
    return inventoryRepo.list(filters);
}
async function getSnapshotById(id) {
    const s = await inventoryRepo.findById(id);
    if (!s)
        throw ApiError_js_1.ApiError.notFound('Снимок инвентаризации не найден');
    return s;
}
async function createSnapshot(data) {
    const created = await inventoryRepo.create(data);
    return getSnapshotById(created.id);
}
async function updateItemFactQty(snapshotId, productId, factQty) {
    if (factQty < 0)
        throw ApiError_js_1.ApiError.badRequest('Фактическое количество не может быть отрицательным');
    const item = await inventoryRepo.updateItemFactQty(snapshotId, productId, factQty);
    if (!item)
        throw ApiError_js_1.ApiError.notFound('Позиция не найдена');
    return item;
}
async function applySnapshot(id) {
    const snapshot = await inventoryRepo.findById(id);
    if (!snapshot)
        throw ApiError_js_1.ApiError.notFound('Снимок инвентаризации не найден');
    if (snapshot.applied_at)
        throw ApiError_js_1.ApiError.badRequest('Инвентаризация уже применена');
    await inventoryRepo.applySnapshot(id);
}
