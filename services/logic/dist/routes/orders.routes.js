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
const orderService = __importStar(require("../services/order.service.js"));
const orderRepo = __importStar(require("../repositories/order.repository.js"));
const validate_js_1 = require("../middleware/validate.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const requireRole_js_1 = require("../middleware/requireRole.js");
const router = (0, express_1.Router)();
router.get('/pharmacy/:pharmacyId', async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.pharmacyId, 'pharmacyId');
        const limit = (0, parseParams_js_1.parseLimit)(req.query.limit);
        const offset = (0, parseParams_js_1.parseOffset)(req.query.offset);
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const [data, total] = await Promise.all([
            orderService.listOrdersByPharmacy(pharmacyId, limit, offset, status),
            orderRepo.countByPharmacy(pharmacyId, status),
        ]);
        res.status(200).json({ data, total });
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const order = await orderService.getOrderById(id);
        res.status(200).json(order);
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist', 'cashier'), (0, validate_js_1.validateBody)(common_schemas_js_1.orderCreateSchema), async (req, res, next) => {
    try {
        const userId = req.headers['x-user-id'] ? Number(req.headers['x-user-id']) : undefined;
        const roleSlug = typeof req.headers['x-user-role-slug'] === 'string' ? req.headers['x-user-role-slug'] : undefined;
        const order = await orderService.createOrder({ ...req.body, user_id: userId ?? req.body.user_id }, roleSlug);
        res.status(201).json(order);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist', 'cashier'), (0, validate_js_1.validateBody)(common_schemas_js_1.orderUpdateStatusSchema), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const { status } = req.body;
        const order = await orderService.updateOrderStatus(id, status);
        res.status(200).json(order);
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
