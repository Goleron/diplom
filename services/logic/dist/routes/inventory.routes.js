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
const inventoryService = __importStar(require("../services/inventory.service.js"));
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
        const data = await inventoryService.listSnapshots({ pharmacy_id: pharmacyId, limit, offset });
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const snapshot = await inventoryService.getSnapshotById(id);
        res.status(200).json(snapshot);
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor'), (0, validate_js_1.validateBody)(common_schemas_js_1.inventoryCreateSchema), async (req, res, next) => {
    try {
        const userId = req.headers['x-user-id'] ? Number(req.headers['x-user-id']) : undefined;
        const snapshot = await inventoryService.createSnapshot({
            ...req.body,
            created_by: userId,
        });
        res.status(201).json(snapshot);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id/items', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor'), (0, validate_js_1.validateBody)(common_schemas_js_1.inventoryUpdateItemSchema), async (req, res, next) => {
    try {
        const snapshotId = (0, parseParams_js_1.parseId)(req.params.id);
        const { product_id, fact_qty } = req.body;
        const item = await inventoryService.updateItemFactQty(snapshotId, product_id, fact_qty);
        res.status(200).json(item);
    }
    catch (e) {
        next(e);
    }
});
router.post('/:id/apply', (0, requireRole_js_1.requireRole)('admin', 'manager'), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        await inventoryService.applySnapshot(id);
        res.status(200).json({ message: 'Инвентаризация применена, остатки обновлены' });
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
