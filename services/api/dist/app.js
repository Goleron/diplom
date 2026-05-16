"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const index_js_1 = require("./config/index.js");
const index_js_2 = __importDefault(require("./routes/index.js"));
const errorHandler_js_1 = require("./middleware/errorHandler.js");
const requestLogger_js_1 = require("./middleware/requestLogger.js");
const app = (0, express_1.default)();
app.use((0, cors_1.default)({
    origin: index_js_1.config.corsOrigins,
    credentials: true,
}));
app.use(express_1.default.json());
app.use(requestLogger_js_1.requestLogger);
app.use('/api/v1', index_js_2.default);
app.use(errorHandler_js_1.errorHandler);
exports.default = app;
