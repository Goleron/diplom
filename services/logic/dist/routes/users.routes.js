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
const express_1 = require("express");
const userPharmaciesService = __importStar(require("../services/userPharmacies.service.js"));
const userService = __importStar(require("../services/user.service.js"));
const validate_js_1 = require("../middleware/validate.js");
const auth_schemas_js_1 = require("../validators/auth.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const ApiError_js_1 = require("../utils/ApiError.js");
const router = (0, express_1.Router)();
function getUserId(req) {
    const v = req.headers['x-user-id'];
    if (v === undefined || v === null)
        return null;
    const n = Number(v);
    return Number.isInteger(n) && n > 0 ? n : null;
}
function getRoleSlug(req) {
    const v = req.headers['x-user-role-slug'];
    return typeof v === 'string' ? v : '';
}
function requireAdmin(req) {
    if (getRoleSlug(req) !== 'admin')
        throw ApiError_js_1.ApiError.forbidden('Доступ только для администратора');
}
router.get('/me/pharmacies', async (req, res, next) => {
    try {
        const userId = getUserId(req);
        const roleSlug = getRoleSlug(req);
        if (!userId)
            throw ApiError_js_1.ApiError.unauthorized('Требуется авторизация');
        const data = await userPharmaciesService.getPharmaciesForUser(userId, roleSlug);
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
/** Список пользователей (только админ). */
router.get('/', async (req, res, next) => {
    try {
        requireAdmin(req);
        const data = await userService.listUsers();
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
/** Один пользователь (только админ). */
router.get('/:id', async (req, res, next) => {
    try {
        requireAdmin(req);
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const user = await userService.getUserById(id);
        if (!user)
            throw ApiError_js_1.ApiError.notFound('Пользователь не найден');
        res.status(200).json(user);
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, validate_js_1.validateBody)(auth_schemas_js_1.userCreateAdminSchema), async (req, res, next) => {
    try {
        requireAdmin(req);
        const { email, password, full_name, role_id } = req.body;
        const user = await userService.createUserAdmin({ email, password, full_name, role_id });
        res.status(201).json(user);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id', (0, validate_js_1.validateBody)(auth_schemas_js_1.userUpdateAdminSchema), async (req, res, next) => {
    try {
        requireAdmin(req);
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const { full_name, role_id, password, is_active } = req.body;
        const user = await userService.updateUserAdmin(id, { full_name, role_id, password, is_active });
        if (!user)
            throw ApiError_js_1.ApiError.notFound('Пользователь не найден');
        res.status(200).json(user);
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id', async (req, res, next) => {
    try {
        requireAdmin(req);
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const ok = await userService.deleteUser(id);
        if (!ok)
            throw ApiError_js_1.ApiError.notFound('Пользователь не найден');
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
