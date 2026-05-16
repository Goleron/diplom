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
exports.listDeliveries = listDeliveries;
exports.getDeliveryById = getDeliveryById;
exports.createDelivery = createDelivery;
exports.markReceived = markReceived;
exports.cancelDelivery = cancelDelivery;
const database_js_1 = require("../config/database.js");
const deliveryRepo = __importStar(require("../repositories/delivery.repository.js"));
const pharmacyRepo = __importStar(require("../repositories/pharmacy.repository.js"));
const purchaseOrderRepo = __importStar(require("../repositories/purchaseOrder.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listDeliveries(filters) {
    return deliveryRepo.list(filters);
}
async function getDeliveryById(id) {
    const d = await deliveryRepo.findById(id);
    if (!d)
        throw ApiError_js_1.ApiError.notFound('Поставка не найдена');
    return d;
}
async function createDelivery(data) {
    if (data.pharmacy_id == null || Number(data.pharmacy_id) < 1) {
        throw ApiError_js_1.ApiError.badRequest('Укажите аптеку прихода. Без неё при подтверждении получения остатки не обновятся.');
    }
    const order = await purchaseOrderRepo.findById(data.purchase_order_id);
    if (!order)
        throw ApiError_js_1.ApiError.notFound('Заявка на закупку не найдена');
    const pharmacy = await pharmacyRepo.findById(data.pharmacy_id);
    if (!pharmacy)
        throw ApiError_js_1.ApiError.notFound('Аптека не найдена');
    return deliveryRepo.create(data);
}
async function markReceived(id) {
    const delivery = await deliveryRepo.findById(id);
    if (!delivery)
        throw ApiError_js_1.ApiError.notFound('Поставка не найдена');
    if (delivery.status !== 'expected') {
        throw ApiError_js_1.ApiError.badRequest('Поставка уже получена или отменена');
    }
    if (delivery.pharmacy_id == null) {
        throw ApiError_js_1.ApiError.badRequest('У поставки не указана аптека прихода. Отмените поставку и создайте новую с выбором аптеки.');
    }
    const client = await database_js_1.pool.connect();
    try {
        await client.query('BEGIN');
        const updateResult = await client.query(`UPDATE deliveries SET status = 'received', received_at = NOW()
       WHERE id = $1 AND status = 'expected'
       RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`, [id]);
        if (updateResult.rowCount === 0) {
            await client.query('ROLLBACK');
            throw ApiError_js_1.ApiError.badRequest('Поставка уже получена или отменена');
        }
        const updated = deliveryRepo.rowToDelivery(updateResult.rows[0]);
        const itemsResult = await client.query('SELECT product_id, quantity FROM purchase_order_items WHERE purchase_order_id = $1', [updated.purchase_order_id]);
        for (const it of itemsResult.rows) {
            await client.query(`INSERT INTO pharmacy_product_balance (pharmacy_id, product_id, quantity)
         VALUES ($1, $2, $3)
         ON CONFLICT (pharmacy_id, product_id)
         DO UPDATE SET quantity = pharmacy_product_balance.quantity + $3, updated_at = NOW()`, [updated.pharmacy_id, it.product_id, it.quantity]);
        }
        await client.query('COMMIT');
        return updated;
    }
    catch (e) {
        await client.query('ROLLBACK').catch(() => null);
        throw e;
    }
    finally {
        client.release();
    }
}
async function cancelDelivery(id) {
    const d = await deliveryRepo.cancel(id);
    if (!d)
        throw ApiError_js_1.ApiError.notFound('Поставка не найдена или уже обработана');
    return d;
}
