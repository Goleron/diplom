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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.listUsers = listUsers;
exports.getUserById = getUserById;
exports.createUserAdmin = createUserAdmin;
exports.updateUserAdmin = updateUserAdmin;
exports.deleteUser = deleteUser;
const bcrypt_1 = __importDefault(require("bcrypt"));
const userRepo = __importStar(require("../repositories/user.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
async function listUsers() {
    return userRepo.list();
}
async function getUserById(id) {
    return userRepo.findById(id);
}
async function createUserAdmin(data) {
    const existing = await userRepo.existsByEmail(data.email);
    if (existing)
        throw ApiError_js_1.ApiError.conflict('Пользователь с таким email уже существует');
    const password_hash = await bcrypt_1.default.hash(data.password, 10);
    return userRepo.create({
        email: data.email.trim(),
        password_hash,
        full_name: data.full_name.trim(),
        role_id: data.role_id,
    });
}
async function updateUserAdmin(id, data) {
    const user = await userRepo.findById(id);
    if (!user)
        return null;
    const update = {};
    if (data.full_name !== undefined)
        update.full_name = data.full_name;
    if (data.role_id !== undefined)
        update.role_id = data.role_id;
    if (data.is_active !== undefined)
        update.is_active = data.is_active;
    if (data.password !== undefined && data.password.trim()) {
        update.password_hash = await bcrypt_1.default.hash(data.password.trim(), 10);
    }
    if (Object.keys(update).length === 0)
        return user;
    return userRepo.update(id, update);
}
async function deleteUser(id) {
    return userRepo.remove(id);
}
