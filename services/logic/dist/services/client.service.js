"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.listClients = listClients;
exports.getClientById = getClientById;
exports.createClient = createClient;
exports.updateClient = updateClient;
exports.deleteClient = deleteClient;
exports.getClientOrders = getClientOrders;
const clientRepo = __importStar(require("../repositories/client.repository.js"));
const database_js_1 = require("../config/database.js");
async function listClients(filters) {
    return clientRepo.list(filters);
}
async function getClientById(id) {
    return clientRepo.findById(id);
}
async function createClient(data) {
    return clientRepo.create(data);
}
async function updateClient(id, data) {
    return clientRepo.update(id, data);
}
async function deleteClient(id) {
    return clientRepo.remove(id);
}
async function getClientOrders(clientId, limit = 50, offset = 0) {
    const result = await database_js_1.pool.query(`SELECT id, pharmacy_id, client_id, user_id, total, status, created_at, updated_at
     FROM orders WHERE client_id = $1
     ORDER BY created_at DESC LIMIT $2 OFFSET $3`, [clientId, limit, offset]);
    return result.rows.map((row) => ({
        id: Number(row.id),
        pharmacy_id: Number(row.pharmacy_id),
        client_id: row.client_id != null ? Number(row.client_id) : null,
        user_id: row.user_id != null ? Number(row.user_id) : null,
        total: String(row.total),
        status: String(row.status),
        created_at: String(row.created_at),
        updated_at: String(row.updated_at),
    }));
}
