"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.list = list;
exports.findById = findById;
exports.create = create;
const database_js_1 = require("../config/database.js");
function rowToEncashment(row) {
    return {
        id: Number(row.id),
        pharmacy_id: Number(row.pharmacy_id),
        user_id: Number(row.user_id),
        amount: String(row.amount),
        comment: row.comment != null ? String(row.comment) : null,
        created_at: String(row.created_at),
    };
}
async function list(filters) {
    const { pharmacy_id, limit = 50, offset = 0 } = filters;
    const result = await database_js_1.pool.query(`SELECT id, pharmacy_id, user_id, amount, comment, created_at
     FROM encashments WHERE pharmacy_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`, [pharmacy_id, limit, offset]);
    return result.rows.map((r) => rowToEncashment(r));
}
async function findById(id) {
    const result = await database_js_1.pool.query(`SELECT id, pharmacy_id, user_id, amount, comment, created_at
     FROM encashments WHERE id = $1`, [id]);
    const row = result.rows[0];
    return row ? rowToEncashment(row) : null;
}
async function create(data) {
    const result = await database_js_1.pool.query(`INSERT INTO encashments (pharmacy_id, user_id, amount, comment)
     VALUES ($1, $2, $3, $4)
     RETURNING id, pharmacy_id, user_id, amount, comment, created_at`, [data.pharmacy_id, data.user_id, data.amount, data.comment ?? null]);
    return rowToEncashment(result.rows[0]);
}
