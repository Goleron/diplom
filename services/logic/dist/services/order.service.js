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
exports.listOrdersByPharmacy = listOrdersByPharmacy;
exports.getOrderById = getOrderById;
exports.createOrder = createOrder;
exports.updateOrderStatus = updateOrderStatus;
const orderRepo = __importStar(require("../repositories/order.repository.js"));
const productRepo = __importStar(require("../repositories/product.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listOrdersByPharmacy(pharmacyId, limit, offset, status) {
    return orderRepo.listByPharmacy(pharmacyId, limit ?? 50, offset ?? 0, status);
}
async function getOrderById(id) {
    const order = await orderRepo.findById(id);
    if (!order)
        throw ApiError_js_1.ApiError.notFound('Заказ не найден');
    return order;
}
/** roleSlug: кассир не может продавать рецептурные товары */
async function createOrder(data, roleSlug) {
    if (!data.items?.length)
        throw ApiError_js_1.ApiError.badRequest('Заказ должен содержать хотя бы одну позицию');
    if (roleSlug === 'cashier') {
        for (const it of data.items) {
            const product = await productRepo.findById(it.product_id);
            if (product?.requires_prescription) {
                throw ApiError_js_1.ApiError.forbidden('Кассир не может продавать рецептурный товар. Обратитесь к фармацевту.');
            }
        }
    }
    try {
        return await orderRepo.create(data);
    }
    catch (e) {
        if (e instanceof ApiError_js_1.ApiError)
            throw e;
        const msg = e instanceof Error ? e.message : 'Ошибка при создании заказа';
        throw ApiError_js_1.ApiError.badRequest(msg, 'ORDER_CREATE_FAILED');
    }
}
async function updateOrderStatus(id, status) {
    const order = await orderRepo.updateStatus(id, status);
    if (!order)
        throw ApiError_js_1.ApiError.notFound('Заказ не найден');
    if (!['pending', 'completed', 'cancelled'].includes(status)) {
        throw ApiError_js_1.ApiError.badRequest('Недопустимый статус');
    }
    return order;
}
