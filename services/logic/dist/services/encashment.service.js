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
exports.listEncashments = listEncashments;
exports.getEncashmentById = getEncashmentById;
exports.createEncashment = createEncashment;
const encashmentRepo = __importStar(require("../repositories/encashment.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listEncashments(filters) {
    return encashmentRepo.list(filters);
}
async function getEncashmentById(id) {
    const e = await encashmentRepo.findById(id);
    if (!e)
        throw ApiError_js_1.ApiError.notFound('Инкассация не найдена');
    return e;
}
async function createEncashment(data) {
    if (data.user_id == null || !Number.isInteger(Number(data.user_id)) || Number(data.user_id) < 1) {
        throw ApiError_js_1.ApiError.badRequest('Требуется авторизация: не указан пользователь для инкассации.');
    }
    return encashmentRepo.create(data);
}
