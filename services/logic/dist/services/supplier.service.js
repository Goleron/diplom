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
exports.listSuppliers = listSuppliers;
exports.getSupplierById = getSupplierById;
exports.createSupplier = createSupplier;
exports.updateSupplier = updateSupplier;
exports.deleteSupplier = deleteSupplier;
const supplierRepo = __importStar(require("../repositories/supplier.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listSuppliers(filters) {
    return supplierRepo.list(filters);
}
async function getSupplierById(id) {
    const s = await supplierRepo.findById(id);
    if (!s)
        throw ApiError_js_1.ApiError.notFound('Поставщик не найден');
    return s;
}
async function createSupplier(data) {
    return supplierRepo.create(data);
}
async function updateSupplier(id, data) {
    const s = await supplierRepo.update(id, data);
    if (!s)
        throw ApiError_js_1.ApiError.notFound('Поставщик не найден');
    return s;
}
async function deleteSupplier(id) {
    const ok = await supplierRepo.remove(id);
    if (!ok)
        throw ApiError_js_1.ApiError.notFound('Поставщик не найден');
}
