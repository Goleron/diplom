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
exports.getPharmaciesForUser = getPharmaciesForUser;
exports.canAccessPharmacy = canAccessPharmacy;
exports.ensurePharmacyAccess = ensurePharmacyAccess;
const employeeRepo = __importStar(require("../repositories/employee.repository.js"));
const pharmacyRepo = __importStar(require("../repositories/pharmacy.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
/**
 * Список аптек, к которым пользователь имеет доступ (для РГА — только привязанные).
 * Admin, analyst, manager — все аптеки (аналитика/отчёты); RGA — аптеки по employee->pharmacy_employees.
 */
async function getPharmaciesForUser(userId, roleSlug) {
    if (roleSlug === 'admin' || roleSlug === 'analyst' || roleSlug === 'manager') {
        return pharmacyRepo.list({ limit: 500, offset: 0 });
    }
    if (roleSlug === 'rga' || roleSlug === 'cashier' || roleSlug === 'senior_provisor') {
        const employee = await employeeRepo.findByUserId(userId);
        if (!employee)
            return [];
        const pharmacyIds = await employeeRepo.getPharmacyIds(employee.id);
        if (pharmacyIds.length === 0)
            return [];
        return pharmacyRepo.listByIds(pharmacyIds);
    }
    return [];
}
/**
 * Может ли пользователь обращаться к данной аптеке (дашборд, планы и т.д.).
 * Admin, analyst, manager — доступ ко всем аптекам (просмотр аналитики/показателей).
 */
async function canAccessPharmacy(userId, roleSlug, pharmacyId) {
    if (roleSlug === 'admin' || roleSlug === 'analyst' || roleSlug === 'manager')
        return true;
    if (roleSlug === 'rga' || roleSlug === 'cashier' || roleSlug === 'senior_provisor') {
        const employee = await employeeRepo.findByUserId(userId);
        if (!employee)
            return false;
        const pharmacyIds = await employeeRepo.getPharmacyIds(employee.id);
        return pharmacyIds.includes(pharmacyId);
    }
    return false;
}
async function ensurePharmacyAccess(userId, roleSlug, pharmacyId) {
    const ok = await canAccessPharmacy(userId, roleSlug, pharmacyId);
    if (!ok)
        throw ApiError_js_1.ApiError.forbidden('Нет доступа к этой аптеке');
}
