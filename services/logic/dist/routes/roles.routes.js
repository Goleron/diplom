"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_js_1 = require("../config/database.js");
const ApiError_js_1 = require("../utils/ApiError.js");
const router = (0, express_1.Router)();
function getRoleSlug(req) {
    const v = req.headers['x-user-role-slug'];
    return typeof v === 'string' ? v : '';
}
/** Список ролей (для админа при создании пользователей). */
router.get('/', async (req, res, next) => {
    try {
        if (getRoleSlug(req) !== 'admin')
            throw ApiError_js_1.ApiError.forbidden('Доступ только для администратора');
        const result = await database_js_1.pool.query('SELECT id, slug, name, description FROM roles ORDER BY id');
        const data = result.rows.map((row) => ({
            id: Number(row.id),
            slug: String(row.slug),
            name: String(row.name),
            description: row.description != null ? String(row.description) : null,
        }));
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
