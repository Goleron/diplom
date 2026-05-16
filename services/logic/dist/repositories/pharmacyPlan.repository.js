"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isPharmacyPlansTableMissingError = isPharmacyPlansTableMissingError;
exports.listByPharmacy = listByPharmacy;
exports.findById = findById;
exports.create = create;
exports.update = update;
exports.remove = remove;
exports.getForPeriod = getForPeriod;
const database_js_1 = require("../config/database.js");
/** Ошибка «таблица pharmacy_plans отсутствует» (миграция не применена). */
function isPharmacyPlansTableMissingError(e) {
    const code = e?.code;
    const msg = String(e?.message ?? '');
    return code === '42P01' || (msg.includes('pharmacy_plans') && (msg.includes('не существует') || msg.includes('does not exist')));
}
function rowToPlan(row) {
    return {
        id: Number(row.id),
        pharmacy_id: Number(row.pharmacy_id),
        year: Number(row.year),
        month: row.month != null ? Number(row.month) : null,
        plan_amount: String(row.plan_amount),
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    };
}
async function listByPharmacy(pharmacyId) {
    const result = await database_js_1.pool.query(`SELECT id, pharmacy_id, year, month, plan_amount, created_at, updated_at
     FROM pharmacy_plans WHERE pharmacy_id = $1 ORDER BY year DESC, month DESC NULLS LAST`, [pharmacyId]);
    return result.rows.map((r) => rowToPlan(r));
}
async function findById(id) {
    const result = await database_js_1.pool.query(`SELECT id, pharmacy_id, year, month, plan_amount, created_at, updated_at
     FROM pharmacy_plans WHERE id = $1`, [id]);
    const row = result.rows[0];
    return row ? rowToPlan(row) : null;
}
async function create(data) {
    const result = await database_js_1.pool.query(`INSERT INTO pharmacy_plans (pharmacy_id, year, month, plan_amount)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (pharmacy_id, year, month) DO UPDATE SET plan_amount = $4, updated_at = NOW()
     RETURNING id, pharmacy_id, year, month, plan_amount, created_at, updated_at`, [data.pharmacy_id, data.year, data.month ?? null, data.plan_amount]);
    return rowToPlan(result.rows[0]);
}
async function update(id, data) {
    const fields = [];
    const values = [];
    let idx = 1;
    if (data.year !== undefined) {
        fields.push(`year = $${idx++}`);
        values.push(data.year);
    }
    if (data.month !== undefined) {
        fields.push(`month = $${idx++}`);
        values.push(data.month);
    }
    if (data.plan_amount !== undefined) {
        fields.push(`plan_amount = $${idx++}`);
        values.push(data.plan_amount);
    }
    if (fields.length === 0)
        return findById(id);
    values.push(id);
    const result = await database_js_1.pool.query(`UPDATE pharmacy_plans SET ${fields.join(', ')}, updated_at = NOW() WHERE id = $${idx}
     RETURNING id, pharmacy_id, year, month, plan_amount, created_at, updated_at`, values);
    const row = result.rows[0];
    return row ? rowToPlan(row) : null;
}
async function remove(id) {
    const result = await database_js_1.pool.query('DELETE FROM pharmacy_plans WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
/** План по аптеке за конкретный период (год или год+месяц). month=null — годовой. */
async function getForPeriod(pharmacyId, year, month) {
    const result = await database_js_1.pool.query(`SELECT id, pharmacy_id, year, month, plan_amount, created_at, updated_at
     FROM pharmacy_plans WHERE pharmacy_id = $1 AND year = $2 AND (($3::SMALLINT IS NULL AND month IS NULL) OR month = $3)`, [pharmacyId, year, month]);
    const row = result.rows[0];
    return row ? rowToPlan(row) : null;
}
