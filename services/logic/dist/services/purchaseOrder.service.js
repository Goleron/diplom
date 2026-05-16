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
exports.listPurchaseOrders = listPurchaseOrders;
exports.getPurchaseOrderById = getPurchaseOrderById;
exports.createPurchaseOrder = createPurchaseOrder;
exports.updatePurchaseOrderStatus = updatePurchaseOrderStatus;
const purchaseOrderRepo = __importStar(require("../repositories/purchaseOrder.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listPurchaseOrders(filters) {
    return purchaseOrderRepo.list(filters);
}
async function getPurchaseOrderById(id) {
    const po = await purchaseOrderRepo.findById(id);
    if (!po)
        throw ApiError_js_1.ApiError.notFound('Заявка на закупку не найдена');
    return po;
}
async function createPurchaseOrder(data) {
    if (!data.items?.length)
        throw ApiError_js_1.ApiError.badRequest('Нужна хотя бы одна позиция');
    try {
        return await purchaseOrderRepo.create(data);
    }
    catch (e) {
        if (e instanceof ApiError_js_1.ApiError)
            throw e;
        throw ApiError_js_1.ApiError.badRequest('Не удалось создать заявку на закупку. Проверьте существование поставщика и товаров.');
    }
}
const ALLOWED_TRANSITIONS = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
};
async function updatePurchaseOrderStatus(id, newStatus) {
    const valid = ['pending', 'confirmed', 'delivered', 'cancelled'];
    if (!valid.includes(newStatus))
        throw ApiError_js_1.ApiError.badRequest('Недопустимый статус');
    const current = await purchaseOrderRepo.findById(id);
    if (!current)
        throw ApiError_js_1.ApiError.notFound('Заявка на закупку не найдена');
    const allowed = ALLOWED_TRANSITIONS[current.status] ?? [];
    if (!allowed.includes(newStatus)) {
        throw ApiError_js_1.ApiError.badRequest(`Нельзя сменить статус с «${current.status}» на «${newStatus}»`);
    }
    const po = await purchaseOrderRepo.updateStatus(id, newStatus);
    if (!po)
        throw ApiError_js_1.ApiError.notFound('Заявка на закупку не найдена');
    return po;
}
