"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeUserHeadersMiddleware = decodeUserHeadersMiddleware;
function decodeBase64Header(value) {
    if (value === undefined || value === '')
        return '';
    try {
        return Buffer.from(value, 'base64').toString('utf8');
    }
    catch {
        return value;
    }
}
/** Декодирует X-User-Name и X-User-Email из Base64 (кириллица в заголовках HTTP недопустима) */
function decodeUserHeadersMiddleware(req, _res, next) {
    const name = req.headers['x-user-name'];
    const email = req.headers['x-user-email'];
    if (typeof name === 'string')
        req.headers['x-user-name'] = decodeBase64Header(name);
    if (typeof email === 'string')
        req.headers['x-user-email'] = decodeBase64Header(email);
    next();
}
