"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listByPharmacy = listByPharmacy;
const database_js_1 = require("../config/database.js");
const parseParams_js_1 = require("../utils/parseParams.js");
async function listByPharmacy(req, res, next) {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.id, 'id аптеки');
        const result = await database_js_1.pool.query(`SELECT ppb.pharmacy_id, ppb.product_id, ppb.quantity, ppb.shelf, p.name AS product_name, p.barcode AS product_barcode
       FROM pharmacy_product_balance ppb
       JOIN products p ON p.id = ppb.product_id
       WHERE ppb.pharmacy_id = $1
       ORDER BY p.name`, [pharmacyId]);
        const data = result.rows.map((row) => ({
            pharmacy_id: Number(row.pharmacy_id),
            product_id: Number(row.product_id),
            quantity: Number(row.quantity),
            shelf: row.shelf != null ? String(row.shelf) : null,
            product_name: row.product_name != null ? String(row.product_name) : undefined,
            product_barcode: row.product_barcode != null ? String(row.product_barcode) : undefined,
        }));
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
}
