"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rowToDelivery = rowToDelivery;
exports.count = count;
exports.list = list;
exports.findById = findById;
exports.create = create;
exports.markReceived = markReceived;
exports.cancel = cancel;
exports.getPurchaseOrderItems = getPurchaseOrderItems;
const database_js_1 = require("../config/database.js");
function rowToDelivery(row) {
    return {
        id: Number(row.id),
        purchase_order_id: Number(row.purchase_order_id),
        pharmacy_id: row.pharmacy_id != null ? Number(row.pharmacy_id) : null,
        received_at: row.received_at != null ? String(row.received_at) : null,
        status: String(row.status),
        created_at: String(row.created_at),
    };
}
async function count(filters = {}) {
    const { purchase_order_id, status, pharmacy_id } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (purchase_order_id) {
        conditions.push(`purchase_order_id = $${idx++}`);
        params.push(purchase_order_id);
    }
    if (status) {
        conditions.push(`status = $${idx++}`);
        params.push(status);
    }
    if (pharmacy_id) {
        conditions.push(`pharmacy_id = $${idx++}`);
        params.push(pharmacy_id);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const r = await database_js_1.pool.query(`SELECT COUNT(*)::int AS total FROM deliveries ${where}`, params);
    return r.rows[0]?.total ?? 0;
}
async function list(filters = {}) {
    const { purchase_order_id, status, pharmacy_id, limit = 50, offset = 0 } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (purchase_order_id) {
        conditions.push(`purchase_order_id = $${idx++}`);
        params.push(purchase_order_id);
    }
    if (status) {
        conditions.push(`status = $${idx++}`);
        params.push(status);
    }
    if (pharmacy_id) {
        conditions.push(`pharmacy_id = $${idx++}`);
        params.push(pharmacy_id);
    }
    params.push(limit, offset);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await database_js_1.pool.query(`SELECT id, purchase_order_id, pharmacy_id, received_at, status, created_at
     FROM deliveries ${where}
     ORDER BY created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`, params);
    return result.rows.map((r) => rowToDelivery(r));
}
async function findById(id) {
    const result = await database_js_1.pool.query(`SELECT id, purchase_order_id, pharmacy_id, received_at, status, created_at
     FROM deliveries WHERE id = $1`, [id]);
    const row = result.rows[0];
    return row ? rowToDelivery(row) : null;
}
async function create(data) {
    const result = await database_js_1.pool.query(`INSERT INTO deliveries (purchase_order_id, pharmacy_id, status)
     VALUES ($1, $2, 'expected')
     RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`, [data.purchase_order_id, data.pharmacy_id]);
    return rowToDelivery(result.rows[0]);
}
async function markReceived(id) {
    const result = await database_js_1.pool.query(`UPDATE deliveries SET status = 'received', received_at = NOW()
     WHERE id = $1 AND status = 'expected'
     RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`, [id]);
    const row = result.rows[0];
    return row ? rowToDelivery(row) : null;
}
async function cancel(id) {
    const result = await database_js_1.pool.query(`UPDATE deliveries SET status = 'cancelled'
     WHERE id = $1 AND status = 'expected'
     RETURNING id, purchase_order_id, pharmacy_id, received_at, status, created_at`, [id]);
    const row = result.rows[0];
    return row ? rowToDelivery(row) : null;
}
async function getPurchaseOrderItems(purchaseOrderId) {
    const result = await database_js_1.pool.query('SELECT product_id, quantity FROM purchase_order_items WHERE purchase_order_id = $1', [purchaseOrderId]);
    return result.rows.map((r) => ({
        product_id: Number(r.product_id),
        quantity: Number(r.quantity),
    }));
}
