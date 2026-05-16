"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRoleSlug = getRoleSlug;
exports.getUserId = getUserId;
exports.requireAuth = requireAuth;
exports.requireRole = requireRole;
exports.requireAdmin = requireAdmin;
const ApiError_js_1 = require("../utils/ApiError.js");
function getRoleSlug(req) {
    const v = req.headers['x-user-role-slug'];
    return typeof v === 'string' ? v : '';
}
function getUserId(req) {
    const v = req.headers['x-user-id'];
    if (v === undefined || v === null)
        return null;
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
}
function requireAuth(req, _res, next) {
    if (!getUserId(req)) {
        next(ApiError_js_1.ApiError.unauthorized('Требуется авторизация'));
        return;
    }
    next();
}
function requireRole(...allowed) {
    return (req, _res, next) => {
        const role = getRoleSlug(req);
        if (!role || !allowed.includes(role)) {
            next(ApiError_js_1.ApiError.forbidden('Недостаточно прав для этого действия'));
            return;
        }
        next();
    };
}
function requireAdmin(req, _res, next) {
    if (getRoleSlug(req) !== 'admin') {
        next(ApiError_js_1.ApiError.forbidden('Доступ только для администратора'));
        return;
    }
    next();
}
