"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.list = list;
exports.listByIds = listByIds;
exports.findById = findById;
exports.create = create;
exports.update = update;
exports.remove = remove;
const database_js_1 = require("../config/database.js");
async function list(filters) {
    const { status, city, search, limit = 50, offset = 0 } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    if (status) {
        conditions.push(`p.status = $${idx++}`);
        params.push(status);
    }
    if (city) {
        conditions.push(`p.city = $${idx++}`);
        params.push(city);
    }
    if (search?.trim()) {
        conditions.push(`(p.name ILIKE $${idx} OR p.address ILIKE $${idx} OR p.city ILIKE $${idx})`);
        params.push(`%${search.trim()}%`);
        idx++;
    }
    params.push(limit, offset);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await database_js_1.pool.query(`SELECT id, name, address, city, phone, status, working_hours, created_at, updated_at
     FROM pharmacies p
     ${where}
     ORDER BY p.name
     LIMIT $${idx} OFFSET $${idx + 1}`, params);
    return result.rows.map((row) => ({
        id: Number(row.id),
        name: String(row.name),
        address: row.address != null ? String(row.address) : null,
        city: row.city != null ? String(row.city) : null,
        phone: row.phone != null ? String(row.phone) : null,
        status: String(row.status),
        working_hours: row.working_hours != null ? String(row.working_hours) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    }));
}
/** Список аптек по списку id (порядок как в ids). */
async function listByIds(ids) {
    if (ids.length === 0)
        return [];
    const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
    const result = await database_js_1.pool.query(`SELECT id, name, address, city, phone, status, working_hours, created_at, updated_at
     FROM pharmacies WHERE id IN (${placeholders}) ORDER BY name`, ids);
    return result.rows.map((row) => ({
        id: Number(row.id),
        name: String(row.name),
        address: row.address != null ? String(row.address) : null,
        city: row.city != null ? String(row.city) : null,
        phone: row.phone != null ? String(row.phone) : null,
        status: String(row.status),
        working_hours: row.working_hours != null ? String(row.working_hours) : null,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    }));
}
async function findById(id) {
    const result = await database_js_1.pool.query(`SELECT id, name, address, city, phone, status, working_hours, created_at, updated_at
     FROM pharmacies WHERE id = $1`, [id]);
    const row = result.rows[0];
    if (!row)
        return null;
    return {
        id: Number(row.id),
        name: row.name,
        address: row.address,
        city: row.city,
        phone: row.phone,
        status: row.status,
        working_hours: row.working_hours,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}
async function create(data) {
    const result = await database_js_1.pool.query(`INSERT INTO pharmacies (name, address, city, phone, status, working_hours)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, address, city, phone, status, working_hours, created_at, updated_at`, [
        data.name,
        data.address ?? null,
        data.city ?? null,
        data.phone ?? null,
        data.status ?? 'active',
        data.working_hours ?? null,
    ]);
    const row = result.rows[0];
    return {
        id: Number(row.id),
        name: row.name,
        address: row.address,
        city: row.city,
        phone: row.phone,
        status: row.status,
        working_hours: row.working_hours,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}
async function update(id, data) {
    const fields = [];
    const values = [];
    let idx = 1;
    if (data.name !== undefined) {
        fields.push(`name = $${idx++}`);
        values.push(data.name);
    }
    if (data.address !== undefined) {
        fields.push(`address = $${idx++}`);
        values.push(data.address);
    }
    if (data.city !== undefined) {
        fields.push(`city = $${idx++}`);
        values.push(data.city);
    }
    if (data.phone !== undefined) {
        fields.push(`phone = $${idx++}`);
        values.push(data.phone);
    }
    if (data.status !== undefined) {
        fields.push(`status = $${idx++}`);
        values.push(data.status);
    }
    if (data.working_hours !== undefined) {
        fields.push(`working_hours = $${idx++}`);
        values.push(data.working_hours);
    }
    if (fields.length === 0)
        return findById(id);
    values.push(id);
    const result = await database_js_1.pool.query(`UPDATE pharmacies SET ${fields.join(', ')} WHERE id = $${idx}
     RETURNING id, name, address, city, phone, status, working_hours, created_at, updated_at`, values);
    const row = result.rows[0];
    if (!row)
        return null;
    return {
        id: Number(row.id),
        name: row.name,
        address: row.address,
        city: row.city,
        phone: row.phone,
        status: row.status,
        working_hours: row.working_hours,
        created_at: row.created_at,
        updated_at: row.updated_at,
    };
}
async function remove(id) {
    const result = await database_js_1.pool.query('DELETE FROM pharmacies WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
