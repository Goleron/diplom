"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.count = count;
exports.list = list;
exports.findById = findById;
exports.findByBarcode = findByBarcode;
exports.create = create;
exports.update = update;
exports.remove = remove;
const database_js_1 = require("../config/database.js");
const PRODUCT_COLS_FULL = 'id, name, barcode, unit, default_price, COALESCE(requires_prescription, false) AS requires_prescription, created_at, updated_at';
const PRODUCT_COLS_MIN = 'id, name, barcode, unit, default_price, created_at, updated_at';
function rowToProduct(row) {
    return {
        id: Number(row.id),
        name: String(row.name),
        barcode: String(row.barcode),
        unit: String(row.unit ?? 'шт.'),
        default_price: String(row.default_price),
        requires_prescription: row.requires_prescription !== undefined ? Boolean(row.requires_prescription) : false,
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    };
}
function isUndefinedColumnError(e) {
    const code = e?.code;
    return code === '42703' || (typeof e?.message === 'string' && e.message.includes('не существует'));
}
async function count(search) {
    const params = [];
    let q = 'SELECT COUNT(*)::int AS total FROM products';
    if (search?.trim()) {
        params.push(`%${search.trim()}%`);
        q += ' WHERE name ILIKE $1 OR barcode ILIKE $1';
    }
    const r = await database_js_1.pool.query(q, params);
    return r.rows[0]?.total ?? 0;
}
async function list(limit = 50, offset = 0, search) {
    const params = [];
    let baseQuery = `SELECT ${PRODUCT_COLS_FULL} FROM products`;
    if (search?.trim()) {
        params.push(`%${search.trim()}%`);
        baseQuery += ` WHERE name ILIKE $1 OR barcode ILIKE $1`;
    }
    const idx = params.length + 1;
    const tail = ` ORDER BY name LIMIT $${idx} OFFSET $${idx + 1}`;
    params.push(limit, offset);
    try {
        const result = await database_js_1.pool.query(baseQuery + tail, params);
        return result.rows.map((row) => rowToProduct(row));
    }
    catch (e) {
        if (isUndefinedColumnError(e)) {
            const minQuery = `SELECT ${PRODUCT_COLS_MIN} FROM products` + (search?.trim() ? ` WHERE name ILIKE $1 OR barcode ILIKE $1` : '') + tail;
            const result = await database_js_1.pool.query(minQuery, params);
            return result.rows.map((row) => rowToProduct(row));
        }
        throw e;
    }
}
async function findById(id) {
    try {
        const result = await database_js_1.pool.query(`SELECT ${PRODUCT_COLS_FULL} FROM products WHERE id = $1`, [id]);
        const row = result.rows[0];
        if (!row)
            return null;
        return rowToProduct(row);
    }
    catch (e) {
        if (isUndefinedColumnError(e)) {
            const result = await database_js_1.pool.query(`SELECT ${PRODUCT_COLS_MIN} FROM products WHERE id = $1`, [id]);
            const row = result.rows[0];
            if (!row)
                return null;
            return rowToProduct(row);
        }
        throw e;
    }
}
async function findByBarcode(barcode) {
    try {
        const result = await database_js_1.pool.query(`SELECT ${PRODUCT_COLS_FULL} FROM products WHERE barcode = $1`, [barcode]);
        const row = result.rows[0];
        if (!row)
            return null;
        return rowToProduct(row);
    }
    catch (e) {
        if (isUndefinedColumnError(e)) {
            const result = await database_js_1.pool.query(`SELECT ${PRODUCT_COLS_MIN} FROM products WHERE barcode = $1`, [barcode]);
            const row = result.rows[0];
            if (!row)
                return null;
            return rowToProduct(row);
        }
        throw e;
    }
}
async function create(data) {
    try {
        const result = await database_js_1.pool.query(`INSERT INTO products (name, barcode, unit, default_price, requires_prescription)
       VALUES ($1, $2, $3, $4, COALESCE($5, false))
       RETURNING id, name, barcode, unit, default_price, COALESCE(requires_prescription, false) AS requires_prescription, created_at, updated_at`, [data.name, data.barcode, data.unit ?? 'шт.', data.default_price ?? 0, data.requires_prescription ?? false]);
        return rowToProduct(result.rows[0]);
    }
    catch (e) {
        if (isUndefinedColumnError(e)) {
            const result = await database_js_1.pool.query(`INSERT INTO products (name, barcode, unit, default_price)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, barcode, unit, default_price, created_at, updated_at`, [data.name, data.barcode, data.unit ?? 'шт.', data.default_price ?? 0]);
            return rowToProduct(result.rows[0]);
        }
        throw e;
    }
}
async function update(id, data) {
    const fields = [];
    const values = [];
    let idx = 1;
    if (data.name !== undefined) {
        fields.push(`name = $${idx++}`);
        values.push(data.name);
    }
    if (data.barcode !== undefined) {
        fields.push(`barcode = $${idx++}`);
        values.push(data.barcode);
    }
    if (data.unit !== undefined) {
        fields.push(`unit = $${idx++}`);
        values.push(data.unit);
    }
    if (data.default_price !== undefined) {
        fields.push(`default_price = $${idx++}`);
        values.push(data.default_price);
    }
    if (data.requires_prescription !== undefined) {
        fields.push(`requires_prescription = $${idx++}`);
        values.push(data.requires_prescription);
    }
    if (fields.length === 0)
        return findById(id);
    values.push(id);
    try {
        const result = await database_js_1.pool.query(`UPDATE products SET ${fields.join(', ')} WHERE id = $${idx} RETURNING ${PRODUCT_COLS_FULL}`, values);
        const row = result.rows[0];
        if (!row)
            return null;
        return rowToProduct(row);
    }
    catch (e) {
        if (isUndefinedColumnError(e) && data.requires_prescription !== undefined) {
            const f2 = fields.filter((f) => !f.startsWith('requires_prescription'));
            const v2 = [...fields.map((_, i) => i).filter((i) => !fields[i].startsWith('requires_prescription')).map((i) => values[i]), id];
            if (f2.length === 0)
                return findById(id);
            const result = await database_js_1.pool.query(`UPDATE products SET ${f2.join(', ')} WHERE id = $${f2.length + 1} RETURNING ${PRODUCT_COLS_MIN}`, v2);
            const row = result.rows[0];
            if (!row)
                return null;
            return rowToProduct(row);
        }
        throw e;
    }
}
async function remove(id) {
    const result = await database_js_1.pool.query('DELETE FROM products WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
}
