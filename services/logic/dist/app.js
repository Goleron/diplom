"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const internalAuth_js_1 = require("./middleware/internalAuth.js");
const decodeUserHeaders_js_1 = require("./middleware/decodeUserHeaders.js");
const requestLogger_js_1 = require("./middleware/requestLogger.js");
const errorHandler_js_1 = require("./middleware/errorHandler.js");
const index_js_1 = __importDefault(require("./routes/index.js"));
const database_js_1 = require("./config/database.js");
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.get('/internal/health', async (_req, res) => {
    let db = false;
    try {
        db = await (0, database_js_1.healthCheck)();
    }
    catch {
        // db stays false
    }
    res.status(200).json({ status: 'ok', service: 'pharmacy-crm-logic', db });
});
app.use('/internal', internalAuth_js_1.internalApiKeyMiddleware, decodeUserHeaders_js_1.decodeUserHeadersMiddleware, requestLogger_js_1.requestLogger, index_js_1.default);
app.use(errorHandler_js_1.errorHandler);
exports.default = app;
