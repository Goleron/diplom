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
const purchaseOrderService = __importStar(require("../services/purchaseOrder.service.js"));
const purchaseOrderRepo = __importStar(require("../repositories/purchaseOrder.repository.js"));
const validate_js_1 = require("../middleware/validate.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const requireRole_js_1 = require("../middleware/requireRole.js");
const router = (0, express_1.Router)();
router.get('/', async (req, res, next) => {
    try {
        const supplier_id = req.query.supplier_id != null ? Number(req.query.supplier_id) : undefined;
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const limit = (0, parseParams_js_1.parseLimit)(req.query.limit);
        const offset = (0, parseParams_js_1.parseOffset)(req.query.offset);
        const [data, total] = await Promise.all([
            purchaseOrderService.listPurchaseOrders({ supplier_id, status, limit, offset }),
            purchaseOrderRepo.count({ supplier_id, status }),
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
        const po = await purchaseOrderService.getPurchaseOrderById(id);
        res.status(200).json(po);
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, requireRole_js_1.requireRole)('admin', 'manager', 'rga', 'provisor', 'senior_provisor'), (0, validate_js_1.validateBody)(common_schemas_js_1.purchaseOrderCreateSchema), async (req, res, next) => {
    try {
        const po = await purchaseOrderService.createPurchaseOrder(req.body);
        res.status(201).json(po);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id/status', (0, requireRole_js_1.requireRole)('admin', 'manager', 'rga', 'provisor', 'senior_provisor'), (0, validate_js_1.validateBody)(common_schemas_js_1.purchaseOrderStatusSchema), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const { status } = req.body;
        const po = await purchaseOrderService.updatePurchaseOrderStatus(id, status);
        res.status(200).json(po);
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
