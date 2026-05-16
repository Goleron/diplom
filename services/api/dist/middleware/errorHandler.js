"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const index_js_1 = require("../config/index.js");
function errorHandler(err, _req, res, _next) {
    const status = err.statusCode ?? 500;
    const message = err.message ?? 'Внутренняя ошибка сервера';
    res.status(status).json({
        error: index_js_1.config.nodeEnv === 'production' && status === 500 ? 'Внутренняя ошибка сервера' : message,
        code: status === 401 ? 'UNAUTHORIZED' : status === 404 ? 'NOT_FOUND' : status === 400 ? 'BAD_REQUEST' : 'INTERNAL_ERROR',
    });
}
