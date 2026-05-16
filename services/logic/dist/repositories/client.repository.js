"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.count = count;
exports.list = list;
exports.findById = findById;
exports.create = create;
exports.update = update;
exports.remove = remove;
const database_js_1 = require("../config/database.js");
async function count(filters = {}) {
    const { search } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (search?.trim()) {
        conditions.push(`(c.full_name ILIKE $${idx} OR c.phone ILIKE $${idx} OR c.email ILIKE $${idx})`);
        params.push(`%${search.trim()}%`);
        idx++;
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const r = await database_js_1.pool.query(`SELECT COUNT(*)::int AS total FROM clients c ${where}`, params);
    return r.rows[0]?.total ?? 0;
}
async function list(filters = {}) {
    const { search, limit = 50, offset = 0 } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (search?.trim()) {
        conditions.push(`(c.full_name ILIKE $${idx} OR c.phone ILIKE $${idx} OR c.email ILIKE $${idx})`);
        params.push(`%${search.trim()}%`);
        idx++;
    }
    params.push(limit, offset);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await database_js_1.pool.query(`SELECT id, full_name, phone, email, created_at, updated_at
     FROM clients c
     ${where}
     ORDER BY c.full_name
     LIMIT $${idx} OFFSET $${idx + 1}`, params);
    return result.rows.map((row) => ({
        id: Number(row.id),
        full_name: String(row.full_name),
        phone: row.phone != null ? String(row.phone) : null,
        email: row.email != null ? String(row.email) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    }));
}
async function findById(id) {
    const result = await database_js_1.pool.query(`SELECT id, full_name, phone, email, created_at, updated_at
     FROM clients WHERE id = $1`, [id]);
    const row = result.rows[0];
    if (!row)
        return null;
    return {
        id: Number(row.id),
        full_name: row.full_name,
        phone: row.phone,
        email: row.email,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}
async function create(data) {
    const result = await database_js_1.pool.query(`INSERT INTO clients (full_name, phone, email)
     VALUES ($1, $2, $3)
     RETURNING id, full_name, phone, email, created_at, updated_at`, [data.full_name, data.phone ?? null, data.email ?? null]);
    const row = result.rows[0];
    return {
        id: Number(row.id),
        full_name: row.full_name,
        phone: row.phone,
        email: row.email,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}
async function update(id, data) {
    const fields = [];
    const values = [];
    let idx = 1;
    if (data.full_name !== undefined) {
        fields.push(`full_name = $${idx++}`);
        values.push(data.full_name);
    }
    if (data.phone !== undefined) {
        fields.push(`phone = $${idx++}`);
        values.push(data.phone);
    }
    if (data.email !== undefined) {
        fields.push(`email = $${idx++}`);
        values.push(data.email);
    }
    if (fields.length === 0)
        return findById(id);
    values.push(id);
    const result = await database_js_1.pool.query(`UPDATE clients SET ${fields.join(', ')} WHERE id = $${idx}
     RETURNING id, full_name, phone, email, created_at, updated_at`, values);
    const row = result.rows[0];
    if (!row)
        return null;
    return {
        id: Number(row.id),
        full_name: row.full_name,
        phone: row.phone,
        email: row.email,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}
async function remove(id) {
    const result = await database_js_1.pool.query('DELETE FROM clients WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
