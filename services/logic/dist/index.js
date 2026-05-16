"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_js_1 = __importDefault(require("./app.js"));
const index_js_1 = require("./config/index.js");
const database_js_1 = require("./config/database.js");
async function main() {
    const ok = await (0, database_js_1.healthCheck)();
    if (!ok) {
        console.error('Database health check failed. Exiting.');
        process.exit(1);
    }
    app_js_1.default.listen(index_js_1.config.port, () => {
        console.log(`Logic Service listening on http://localhost:${index_js_1.config.port}`);
        console.log(`  Health: http://localhost:${index_js_1.config.port}/internal/health`);
    });
}
main().catch((err) => {
    console.error('Startup error:', err);
    process.exit(1);
});
