"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseId = parseId;
exports.parseLimit = parseLimit;
exports.parseOffset = parseOffset;
const ApiError_js_1 = require("./ApiError.js");
const POSITIVE_INT = /^[1-9]\d*$/;
/**
 * Парсит параметр :id в число. Выбрасывает ApiError.badRequest при некорректном значении.
 */
function parseId(param, paramName = 'id') {
    if (param === undefined || param === null) {
        throw ApiError_js_1.ApiError.badRequest(`Отсутствует параметр ${paramName}`);
    }
    const s = String(param).trim();
    if (!POSITIVE_INT.test(s)) {
        throw ApiError_js_1.ApiError.badRequest(`Некорректный ${paramName}: ожидается целое число больше 0`);
    }
    return parseInt(s, 10);
}
/**
 * Парсит query limit/offset: допустимый диапазон, иначе подставляет значение по умолчанию.
 */
function parseLimit(value, max = 100, defaultValue = 50) {
    if (value == null)
        return defaultValue;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 1)
        return defaultValue;
    return Math.min(n, max);
}
function parseOffset(value, defaultValue = 0) {
    if (value == null)
        return defaultValue;
    const n = Number(value);
    if (!Number.isInteger(n) || n < 0)
        return defaultValue;
    return n;
}
