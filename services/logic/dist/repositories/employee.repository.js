"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.count = count;
exports.list = list;
exports.findById = findById;
exports.findByUserId = findByUserId;
exports.getPharmacyIds = getPharmacyIds;
exports.create = create;
exports.update = update;
exports.remove = remove;
exports.assignToPharmacy = assignToPharmacy;
exports.unassignFromPharmacy = unassignFromPharmacy;
const database_js_1 = require("../config/database.js");
function rowToEmployee(row) {
    return {
        id: Number(row.id),
        full_name: String(row.full_name),
        role_slug: String(row.role_slug),
        phone: row.phone != null ? String(row.phone) : null,
        is_active: Boolean(row.is_active),
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    };
}
async function count(filters = {}) {
    const { role_slug, is_active, pharmacy_id, search } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    let from = 'employees e';
    if (pharmacy_id) {
        from += ' JOIN pharmacy_employees pe ON pe.employee_id = e.id AND pe.pharmacy_id = $' + idx;
        params.push(pharmacy_id);
        idx++;
    }
    if (role_slug) {
        conditions.push(`e.role_slug = $${idx++}`);
        params.push(role_slug);
    }
    if (is_active !== undefined) {
        conditions.push(`e.is_active = $${idx++}`);
        params.push(is_active);
    }
    if (search?.trim()) {
        conditions.push(`(e.full_name ILIKE $${idx} OR e.phone ILIKE $${idx})`);
        params.push(`%${search.trim()}%`);
        idx++;
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const r = await database_js_1.pool.query(`SELECT COUNT(DISTINCT e.id)::int AS total FROM ${from} ${where}`, params);
    return r.rows[0]?.total ?? 0;
}
async function list(filters = {}) {
    const { role_slug, is_active, pharmacy_id, search, limit = 50, offset = 0 } = filters;
    const conditions = [];
    const params = [];
    let idx = 1;
    let from = 'employees e';
    if (pharmacy_id) {
        from += ' JOIN pharmacy_employees pe ON pe.employee_id = e.id AND pe.pharmacy_id = $' + idx;
        params.push(pharmacy_id);
        idx++;
    }
    if (role_slug) {
        conditions.push(`e.role_slug = $${idx++}`);
        params.push(role_slug);
    }
    if (is_active !== undefined) {
        conditions.push(`e.is_active = $${idx++}`);
        params.push(is_active);
    }
    if (search?.trim()) {
        conditions.push(`(e.full_name ILIKE $${idx} OR e.phone ILIKE $${idx})`);
        params.push(`%${search.trim()}%`);
        idx++;
    }
    params.push(limit, offset);
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await database_js_1.pool.query(`SELECT DISTINCT e.id, e.full_name, e.role_slug, e.phone, e.is_active, e.created_at, e.updated_at
     FROM ${from}
     ${where}
     ORDER BY e.full_name
     LIMIT $${idx} OFFSET $${idx + 1}`, params);
    return result.rows.map((r) => rowToEmployee(r));
}
async function findById(id) {
    const result = await database_js_1.pool.query(`SELECT id, full_name, role_slug, phone, is_active, created_at, updated_at
     FROM employees WHERE id = $1`, [id]);
    const row = result.rows[0];
    if (!row)
        return null;
    return rowToEmployee(row);
}
/** Сотрудник по привязке к учётной записи (для РГА и др.). Возвращает null, если столбец user_id отсутствует (миграция 003 не применена). */
async function findByUserId(userId) {
    try {
        const result = await database_js_1.pool.query(`SELECT id, full_name, role_slug, phone, is_active, created_at, updated_at
       FROM employees WHERE user_id = $1`, [userId]);
        const row = result.rows[0];
        if (!row)
            return null;
        return rowToEmployee(row);
    }
    catch (e) {
        const code = e?.code;
        if (code === '42703' || (typeof e?.message === 'string' && e.message.includes('user_id'))) {
            return null;
        }
        throw e;
    }
}
async function getPharmacyIds(employeeId) {
    const result = await database_js_1.pool.query('SELECT pharmacy_id FROM pharmacy_employees WHERE employee_id = $1', [employeeId]);
    return result.rows.map((r) => Number(r.pharmacy_id));
}
async function create(data) {
    const result = await database_js_1.pool.query(`INSERT INTO employees (full_name, role_slug, phone, is_active)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, role_slug, phone, is_active, created_at, updated_at`, [
        data.full_name,
        data.role_slug,
        data.phone ?? null,
        data.is_active ?? true,
    ]);
    return rowToEmployee(result.rows[0]);
}
async function update(id, data) {
    const fields = [];
    const values = [];
    let i = 1;
    if (data.full_name !== undefined) {
        fields.push(`full_name = $${i++}`);
        values.push(data.full_name);
    }
    if (data.role_slug !== undefined) {
        fields.push(`role_slug = $${i++}`);
        values.push(data.role_slug);
    }
    if (data.phone !== undefined) {
        fields.push(`phone = $${i++}`);
        values.push(data.phone);
    }
    if (data.is_active !== undefined) {
        fields.push(`is_active = $${i++}`);
        values.push(data.is_active);
    }
    if (fields.length === 0)
        return findById(id);
    values.push(id);
    const result = await database_js_1.pool.query(`UPDATE employees SET ${fields.join(', ')} WHERE id = $${i}
     RETURNING id, full_name, role_slug, phone, is_active, created_at, updated_at`, values);
    const row = result.rows[0];
    return row ? rowToEmployee(row) : null;
}
async function remove(id) {
    const result = await database_js_1.pool.query('DELETE FROM employees WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
async function assignToPharmacy(employeeId, pharmacyId) {
    await database_js_1.pool.query(`INSERT INTO pharmacy_employees (pharmacy_id, employee_id) VALUES ($1, $2)
     ON CONFLICT (pharmacy_id, employee_id) DO NOTHING`, [pharmacyId, employeeId]);
}
async function unassignFromPharmacy(employeeId, pharmacyId) {
    const result = await database_js_1.pool.query('DELETE FROM pharmacy_employees WHERE employee_id = $1 AND pharmacy_id = $2', [employeeId, pharmacyId]);
    return (result.rowCount ?? 0) > 0;
}
