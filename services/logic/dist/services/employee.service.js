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
exports.listEmployees = listEmployees;
exports.getEmployeeById = getEmployeeById;
exports.getEmployeePharmacies = getEmployeePharmacies;
exports.createEmployee = createEmployee;
exports.updateEmployee = updateEmployee;
exports.deleteEmployee = deleteEmployee;
exports.assignToPharmacy = assignToPharmacy;
exports.unassignFromPharmacy = unassignFromPharmacy;
const employeeRepo = __importStar(require("../repositories/employee.repository.js"));
const pharmacyRepo = __importStar(require("../repositories/pharmacy.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listEmployees(filters) {
    return employeeRepo.list(filters);
}
async function getEmployeeById(id) {
    const emp = await employeeRepo.findById(id);
    if (!emp)
        throw ApiError_js_1.ApiError.notFound('Сотрудник не найден');
    return emp;
}
async function getEmployeePharmacies(id) {
    return employeeRepo.getPharmacyIds(id);
}
async function createEmployee(data) {
    return employeeRepo.create(data);
}
async function updateEmployee(id, data) {
    const emp = await employeeRepo.update(id, data);
    if (!emp)
        throw ApiError_js_1.ApiError.notFound('Сотрудник не найден');
    return emp;
}
async function deleteEmployee(id) {
    const ok = await employeeRepo.remove(id);
    if (!ok)
        throw ApiError_js_1.ApiError.notFound('Сотрудник не найден');
}
async function assignToPharmacy(employeeId, pharmacyId) {
    const employee = await employeeRepo.findById(employeeId);
    if (!employee)
        throw ApiError_js_1.ApiError.notFound('Сотрудник не найден');
    const pharmacy = await pharmacyRepo.findById(pharmacyId);
    if (!pharmacy)
        throw ApiError_js_1.ApiError.notFound('Аптека не найдена');
    await employeeRepo.assignToPharmacy(employeeId, pharmacyId);
}
async function unassignFromPharmacy(employeeId, pharmacyId) {
    const ok = await employeeRepo.unassignFromPharmacy(employeeId, pharmacyId);
    if (!ok)
        throw ApiError_js_1.ApiError.notFound('Привязка не найдена');
}
