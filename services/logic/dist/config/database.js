"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pool = void 0;
exports.healthCheck = healthCheck;
const pg_1 = require("pg");
const index_js_1 = require("./index.js");
exports.pool = new pg_1.Pool({
    connectionString: index_js_1.config.databaseUrl,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});
exports.pool.on('error', (err) => {
    console.error('Unexpected DB pool error', err);
});
async function healthCheck() {
    const client = await exports.pool.connect();
    try {
        await client.query('SELECT 1');
        return true;
    }
    finally {
        client.release();
    }
}
