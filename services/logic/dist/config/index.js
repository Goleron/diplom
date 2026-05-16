"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.config = void 0;
require("dotenv/config");
const path_1 = __importDefault(require("path"));
const isDev = (process.env.NODE_ENV ?? 'development') === 'development';
function env(key, devDefault) {
    const value = process.env[key];
    if (value)
        return value;
    if (isDev && devDefault !== undefined)
        return devDefault;
    throw new Error(`Missing required env variable: ${key}`);
}
exports.config = {
    nodeEnv: process.env.NODE_ENV ?? 'development',
    port: parseInt(process.env.PORT ?? '3001', 10),
    databaseUrl: env('DATABASE_URL', 'postgresql://localhost:5432/pharmacy_crm'),
    internalApiKey: env('INTERNAL_API_KEY', 'dev-internal-key'),
    backupDir: process.env.BACKUP_DIR ?? path_1.default.join(process.cwd(), 'backups'),
    jwt: {
        secret: env('JWT_SECRET', 'dev-secret-change-in-production-min-32'),
        expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
        refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    },
};
