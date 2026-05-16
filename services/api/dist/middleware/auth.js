"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authMiddleware = authMiddleware;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const index_js_1 = require("../config/index.js");
function authMiddleware(req, _res, next) {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
        next({ statusCode: 401, message: 'Требуется авторизация' });
        return;
    }
    const token = header.slice(7);
    try {
        const decoded = jsonwebtoken_1.default.verify(token, index_js_1.config.jwt.secret);
        req.user = {
            id: decoded.id,
            email: decoded.email,
            fullName: decoded.fullName,
            roleId: decoded.roleId,
            roleSlug: decoded.roleSlug,
        };
        next();
    }
    catch {
        next({ statusCode: 401, message: 'Недействительный или истёкший токен' });
    }
}
