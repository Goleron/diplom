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
exports.login = login;
exports.toPublicUser = toPublicUser;
exports.register = register;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const index_js_1 = require("../config/index.js");
const userRepo = __importStar(require("../repositories/user.repository.js"));
const ApiError_js_1 = require("../utils/ApiError.js");
const { secret, expiresIn } = index_js_1.config.jwt;
async function login(email, password) {
    const user = await userRepo.findByEmail(email);
    if (!user)
        throw ApiError_js_1.ApiError.unauthorized('Неверный email или пароль');
    const match = await bcrypt_1.default.compare(password, user.password_hash);
    if (!match)
        throw ApiError_js_1.ApiError.unauthorized('Неверный email или пароль');
    await userRepo.updateLastLogin(user.id);
    const payload = {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        roleId: user.role_id,
        roleSlug: user.role_slug,
    };
    const token = jsonwebtoken_1.default.sign(payload, secret, { expiresIn });
    return {
        token,
        user: {
            id: payload.id,
            email: payload.email,
            fullName: payload.fullName,
            roleId: payload.roleId,
            roleSlug: payload.roleSlug,
        },
    };
}
function toPublicUser(payload) {
    return {
        id: payload.id,
        email: payload.email,
        fullName: payload.fullName,
        roleId: payload.roleId,
        roleSlug: payload.roleSlug,
    };
}
async function register(email, password, fullName, roleId) {
    const existing = await userRepo.existsByEmail(email);
    if (existing)
        throw ApiError_js_1.ApiError.conflict('Пользователь с таким email уже зарегистрирован');
    const password_hash = await bcrypt_1.default.hash(password, 10);
    const user = await userRepo.create({
        email: email.trim(),
        password_hash,
        full_name: fullName.trim(),
        role_id: roleId,
    });
    const payload = {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        roleId: user.role_id,
        roleSlug: user.role_slug,
    };
    const token = jsonwebtoken_1.default.sign(payload, secret, { expiresIn });
    return {
        token,
        user: {
            id: payload.id,
            email: payload.email,
            fullName: payload.fullName,
            roleId: payload.roleId,
            roleSlug: payload.roleSlug,
        },
    };
}
