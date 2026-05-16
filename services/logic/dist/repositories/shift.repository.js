"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.list = list;
exports.findById = findById;
exports.getShiftEmployees = getShiftEmployees;
exports.create = create;
exports.endShift = endShift;
exports.addEmployee = addEmployee;
exports.removeEmployee = removeEmployee;
const database_js_1 = require("../config/database.js");
function rowToShift(row) {
    return {
        id: Number(row.id),
        pharmacy_id: Number(row.pharmacy_id),
        started_at: String(row.started_at),
        ended_at: row.ended_at != null ? String(row.ended_at) : null,
        created_at: String(row.created_at),
    };
}
async function list(filters) {
    const { pharmacy_id, active_only, limit = 50, offset = 0 } = filters;
    let query = `SELECT id, pharmacy_id, started_at, ended_at, created_at FROM shifts WHERE pharmacy_id = $1`;
    const params = [pharmacy_id];
    if (active_only) {
        query += ' AND ended_at IS NULL';
    }
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    params.push(limit, offset);
    query += ` ORDER BY started_at DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`;
    const result = await database_js_1.pool.query(query, params);
    return result.rows.map((r) => rowToShift(r));
}
async function findById(id) {
    const result = await database_js_1.pool.query('SELECT id, pharmacy_id, started_at, ended_at, created_at FROM shifts WHERE id = $1', [id]);
    const row = result.rows[0];
    return row ? rowToShift(row) : null;
}
async function getShiftEmployees(shiftId) {
    const result = await database_js_1.pool.query('SELECT employee_id FROM shift_employees WHERE shift_id = $1 AND left_at IS NULL', [shiftId]);
    return result.rows.map((r) => Number(r.employee_id));
}
async function create(data) {
    const startedAt = data.started_at ?? new Date().toISOString();
    const result = await database_js_1.pool.query(`INSERT INTO shifts (pharmacy_id, started_at) VALUES ($1, $2)
     RETURNING id, pharmacy_id, started_at, ended_at, created_at`, [data.pharmacy_id, startedAt]);
    return rowToShift(result.rows[0]);
}
async function endShift(id) {
    const result = await database_js_1.pool.query(`UPDATE shifts SET ended_at = NOW() WHERE id = $1 AND ended_at IS NULL
     RETURNING id, pharmacy_id, started_at, ended_at, created_at`, [id]);
    const row = result.rows[0];
    return row ? rowToShift(row) : null;
}
async function addEmployee(shiftId, employeeId) {
    await database_js_1.pool.query(`INSERT INTO shift_employees (shift_id, employee_id) VALUES ($1, $2)
     ON CONFLICT (shift_id, employee_id) DO NOTHING`, [shiftId, employeeId]);
}
async function removeEmployee(shiftId, employeeId) {
    const result = await database_js_1.pool.query(`UPDATE shift_employees SET left_at = NOW() WHERE shift_id = $1 AND employee_id = $2 AND left_at IS NULL`, [shiftId, employeeId]);
    return (result.rowCount ?? 0) > 0;
}
