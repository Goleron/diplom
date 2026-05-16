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
exports.listShifts = listShifts;
exports.getShiftById = getShiftById;
exports.getShiftEmployees = getShiftEmployees;
exports.createShift = createShift;
exports.endShift = endShift;
exports.addEmployeeToShift = addEmployeeToShift;
exports.removeEmployeeFromShift = removeEmployeeFromShift;
const shiftRepo = __importStar(require("../repositories/shift.repository.js"));
const pharmacyRepo = __importStar(require("../repositories/pharmacy.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listShifts(filters) {
    return shiftRepo.list(filters);
}
async function getShiftById(id) {
    const s = await shiftRepo.findById(id);
    if (!s)
        throw ApiError_js_1.ApiError.notFound('Смена не найдена');
    return s;
}
async function getShiftEmployees(id) {
    return shiftRepo.getShiftEmployees(id);
}
async function createShift(data) {
    const pharmacy = await pharmacyRepo.findById(data.pharmacy_id);
    if (!pharmacy)
        throw ApiError_js_1.ApiError.notFound('Аптека не найдена');
    const activeShifts = await shiftRepo.list({
        pharmacy_id: data.pharmacy_id,
        active_only: true,
        limit: 1,
        offset: 0,
    });
    if (activeShifts.length > 0) {
        throw ApiError_js_1.ApiError.badRequest('У этой аптеки уже есть активная (незавершённая) смена. Завершите текущую смену перед открытием новой.');
    }
    return shiftRepo.create(data);
}
async function endShift(id) {
    const existing = await shiftRepo.findById(id);
    if (!existing)
        throw ApiError_js_1.ApiError.notFound('Смена не найдена');
    if (existing.ended_at != null)
        throw ApiError_js_1.ApiError.badRequest('Смена уже завершена');
    const s = await shiftRepo.endShift(id);
    if (!s)
        throw ApiError_js_1.ApiError.notFound('Смена не найдена');
    return s;
}
async function addEmployeeToShift(shiftId, employeeId) {
    await shiftRepo.addEmployee(shiftId, employeeId);
}
async function removeEmployeeFromShift(shiftId, employeeId) {
    const ok = await shiftRepo.removeEmployee(shiftId, employeeId);
    if (!ok)
        throw ApiError_js_1.ApiError.notFound('Участник смены не найден');
}
