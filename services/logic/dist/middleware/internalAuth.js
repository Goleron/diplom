"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.internalApiKeyMiddleware = internalApiKeyMiddleware;
const index_js_1 = require("../config/index.js");
const ApiError_js_1 = require("../utils/ApiError.js");
function internalApiKeyMiddleware(req, _res, next) {
    const key = req.headers['x-internal-api-key'];
    if (key !== index_js_1.config.internalApiKey) {
        next(ApiError_js_1.ApiError.unauthorized('Invalid internal API key'));
        return;
    }
    next();
}
