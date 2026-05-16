"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.count = count;
exports.list = list;
exports.findById = findById;
exports.create = create;
exports.updateStatus = updateStatus;
const database_js_1 = require("../config/database.js");
const ApiError_js_1 = require("../utils/ApiError.js");
async function count(filters = {}) {
    const { supplier_id, status } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (supplier_id) {
        conditions.push(`supplier_id = $${idx++}`);
        params.push(supplier_id);
    }
    if (status) {
        conditions.push(`status = $${idx++}`);
        params.push(status);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const r = await database_js_1.pool.query(`SELECT COUNT(*)::int AS total FROM purchase_orders ${where}`, params);
    return r.rows[0]?.total ?? 0;
}
async function list(filters = {}) {
    const { supplier_id, status, limit = 50, offset = 0 } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (supplier_id) {
        conditions.push(`supplier_id = $${idx++}`);
        params.push(supplier_id);
    }
    if (status) {
        conditions.push(`status = $${idx++}`);
        params.push(status);
    }
    params.push(limit, offset);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await database_js_1.pool.query(`SELECT id, supplier_id, order_date, total, status, created_at, updated_at
     FROM purchase_orders ${where}
     ORDER BY order_date DESC, id DESC
     LIMIT $${idx} OFFSET $${idx + 1}`, params);
    return result.rows.map((r) => ({
        id: Number(r.id),
        supplier_id: Number(r.supplier_id),
        order_date: String(r.order_date).slice(0, 10),
        total: String(r.total),
        status: String(r.status),
        created_at: String(r.created_at),
        updated_at: String(r.updated_at),
    }));
}
async function findById(id) {
    const orderResult = await database_js_1.pool.query(`SELECT id, supplier_id, order_date, total, status, created_at, updated_at
     FROM purchase_orders WHERE id = $1`, [id]);
    const row = orderResult.rows[0];
    if (!row)
        return null;
    const itemsResult = await database_js_1.pool.query(`SELECT id, purchase_order_id, product_id, quantity, price
     FROM purchase_order_items WHERE purchase_order_id = $1`, [id]);
    return {
        id: Number(row.id),
        supplier_id: Number(row.supplier_id),
        order_date: String(row.order_date).slice(0, 10),
        total: String(row.total),
        status: row.status,
        created_at: row.created_at,
        updated_at: row.updated_at,
        items: itemsResult.rows.map((i) => ({
            id: Number(i.id),
            purchase_order_id: Number(i.purchase_order_id),
            product_id: Number(i.product_id),
            quantity: Number(i.quantity),
            price: String(i.price),
        })),
    };
}
async function create(data) {
    const client = await database_js_1.pool.connect();
    try {
        await client.query('BEGIN');
        const total = data.items
            .reduce((sum, it) => sum + Number(it.price) * it.quantity, 0)
            .toFixed(2);
        const orderResult = await client.query(`INSERT INTO purchase_orders (supplier_id, order_date, total, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id, supplier_id, order_date, total, status, created_at, updated_at`, [data.supplier_id, data.order_date, total]);
        const orderRow = orderResult.rows[0];
        const orderId = Number(orderRow.id);
        for (const it of data.items) {
            await client.query(`INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, price)
         VALUES ($1, $2, $3, $4)`, [orderId, it.product_id, it.quantity, it.price]);
        }
        await client.query('COMMIT');
        const created = await findById(orderId);
        if (!created)
            throw ApiError_js_1.ApiError.internal('Внутренняя ошибка при создании заявки на закупку');
        return created;
    }
    catch (e) {
        await client.query('ROLLBACK');
        throw e;
    }
    finally {
        client.release();
    }
}
async function updateStatus(id, status) {
    const result = await database_js_1.pool.query(`UPDATE purchase_orders SET status = $1 WHERE id = $2
     RETURNING id`, [status, id]);
    if (result.rowCount === 0)
        return null;
    return findById(id);
}
