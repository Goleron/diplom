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
const deliveryService = __importStar(require("../services/delivery.service.js"));
const deliveryRepo = __importStar(require("../repositories/delivery.repository.js"));
const validate_js_1 = require("../middleware/validate.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const requireRole_js_1 = require("../middleware/requireRole.js");
const router = (0, express_1.Router)();
router.get('/', async (req, res, next) => {
    try {
        const filters = {
            purchase_order_id: req.query.purchase_order_id != null ? Number(req.query.purchase_order_id) : undefined,
            pharmacy_id: req.query.pharmacy_id != null ? Number(req.query.pharmacy_id) : undefined,
            status: typeof req.query.status === 'string' ? req.query.status : undefined,
            limit: (0, parseParams_js_1.parseLimit)(req.query.limit),
            offset: (0, parseParams_js_1.parseOffset)(req.query.offset),
        };
        const [data, total] = await Promise.all([
            deliveryService.listDeliveries(filters),
            deliveryRepo.count(filters),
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
        const delivery = await deliveryService.getDeliveryById(id);
        res.status(200).json(delivery);
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, requireRole_js_1.requireRole)('admin', 'manager', 'rga', 'provisor', 'senior_provisor'), (0, validate_js_1.validateBody)(common_schemas_js_1.deliveryCreateSchema), async (req, res, next) => {
    try {
        const delivery = await deliveryService.createDelivery(req.body);
        res.status(201).json(delivery);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id/received', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist'), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const delivery = await deliveryService.markReceived(id);
        res.status(200).json(delivery);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id/cancel', (0, requireRole_js_1.requireRole)('admin', 'manager'), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const delivery = await deliveryService.cancelDelivery(id);
        res.status(200).json(delivery);
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
