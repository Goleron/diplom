"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
const ApiError_js_1 = require("../utils/ApiError.js");
const index_js_1 = require("../config/index.js");
function errorHandler(err, req, res, _next) {
    const route = `${req.method} ${req.originalUrl || req.url}`;
    if (err instanceof ApiError_js_1.ApiError) {
        if (err.statusCode >= 500) {
            console.error('[ApiError]', route, err.statusCode, err.message);
        }
        else if (err.statusCode >= 400) {
            console.warn('[ApiError]', route, err.statusCode, err.message);
        }
        res.status(err.statusCode).json({
            error: err.message,
            code: err.code,
        });
        return;
    }
    if (err instanceof SyntaxError) {
        console.warn('[SyntaxError]', route, err.message);
        res.status(400).json({ error: 'Неверный формат JSON', code: 'BAD_JSON' });
        return;
    }
    console.error('Unhandled error:', route, err);
    const status = 500;
    const message = index_js_1.config.nodeEnv === 'production' ? 'Внутренняя ошибка сервера' : String(err);
    res.status(status).json({ error: message, code: 'INTERNAL_ERROR' });
}
