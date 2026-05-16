"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.count = count;
exports.list = list;
exports.findById = findById;
exports.create = create;
exports.update = update;
exports.remove = remove;
const database_js_1 = require("../config/database.js");
function rowToSupplier(row) {
    return {
        id: Number(row.id),
        name: String(row.name),
        inn: row.inn != null ? String(row.inn) : null,
        phone: row.phone != null ? String(row.phone) : null,
        contact_name: row.contact_name != null ? String(row.contact_name) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    };
}
async function count(filters = {}) {
    const { search } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (search?.trim()) {
        conditions.push(`(s.name ILIKE $${idx} OR s.inn ILIKE $${idx} OR s.contact_name ILIKE $${idx})`);
        params.push(`%${search.trim()}%`);
        idx++;
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const r = await database_js_1.pool.query(`SELECT COUNT(*)::int AS total FROM suppliers s ${where}`, params);
    return r.rows[0]?.total ?? 0;
}
async function list(filters = {}) {
    const { search, limit = 50, offset = 0 } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (search?.trim()) {
        conditions.push(`(s.name ILIKE $${idx} OR s.inn ILIKE $${idx} OR s.contact_name ILIKE $${idx})`);
        params.push(`%${search.trim()}%`);
        idx++;
    }
    params.push(limit, offset);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await database_js_1.pool.query(`SELECT id, name, inn, phone, contact_name, created_at, updated_at
     FROM suppliers s ${where}
     ORDER BY s.name
     LIMIT $${idx} OFFSET $${idx + 1}`, params);
    return result.rows.map((r) => rowToSupplier(r));
}
async function findById(id) {
    const result = await database_js_1.pool.query(`SELECT id, name, inn, phone, contact_name, created_at, updated_at
     FROM suppliers WHERE id = $1`, [id]);
    const row = result.rows[0];
    return row ? rowToSupplier(row) : null;
}
async function create(data) {
    const result = await database_js_1.pool.query(`INSERT INTO suppliers (name, inn, phone, contact_name)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, inn, phone, contact_name, created_at, updated_at`, [data.name, data.inn ?? null, data.phone ?? null, data.contact_name ?? null]);
    return rowToSupplier(result.rows[0]);
}
async function update(id, data) {
    const fields = [];
    const values = [];
    let i = 1;
    if (data.name !== undefined) {
        fields.push(`name = $${i++}`);
        values.push(data.name);
    }
    if (data.inn !== undefined) {
        fields.push(`inn = $${i++}`);
        values.push(data.inn);
    }
    if (data.phone !== undefined) {
        fields.push(`phone = $${i++}`);
        values.push(data.phone);
    }
    if (data.contact_name !== undefined) {
        fields.push(`contact_name = $${i++}`);
        values.push(data.contact_name);
    }
    if (fields.length === 0)
        return findById(id);
    values.push(id);
    const result = await database_js_1.pool.query(`UPDATE suppliers SET ${fields.join(', ')} WHERE id = $${i}
     RETURNING id, name, inn, phone, contact_name, created_at, updated_at`, values);
    const row = result.rows[0];
    return row ? rowToSupplier(row) : null;
}
async function remove(id) {
    const result = await database_js_1.pool.query('DELETE FROM suppliers WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
