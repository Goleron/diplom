"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApiError = void 0;
class ApiError extends Error {
    statusCode;
    code;
    constructor(statusCode, message, code) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.name = 'ApiError';
        Object.setPrototypeOf(this, ApiError.prototype);
    }
    static unauthorized(message = 'Требуется авторизация') {
        return new ApiError(401, message, 'UNAUTHORIZED');
    }
    static forbidden(message = 'Доступ запрещён') {
        return new ApiError(403, message, 'FORBIDDEN');
    }
    static notFound(message = 'Ресурс не найден') {
        return new ApiError(404, message, 'NOT_FOUND');
    }
    static badRequest(message, code) {
        return new ApiError(400, message, code ?? 'BAD_REQUEST');
    }
    static conflict(message) {
        return new ApiError(409, message, 'CONFLICT');
    }
    static internal(message = 'Внутренняя ошибка сервера') {
        return new ApiError(500, message, 'INTERNAL_ERROR');
    }
}
exports.ApiError = ApiError;
