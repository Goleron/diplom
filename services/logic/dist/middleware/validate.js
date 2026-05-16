"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBody = validateBody;
const ApiError_js_1 = require("../utils/ApiError.js");
function validateBody(schema) {
    return (req, _res, next) => {
        try {
            const result = schema.safeParse(req.body);
            if (result.success) {
                req.body = result.data;
                next();
            }
            else {
                const err = result.error;
                const first = err.issues[0];
                const msg = first
                    ? `${Array.isArray(first.path) && first.path.length ? first.path.join('.') + ': ' : ''}${first.message}`
                    : 'Ошибка валидации';
                next(ApiError_js_1.ApiError.badRequest(msg));
            }
        }
        catch (e) {
            next(e);
        }
    };
}
