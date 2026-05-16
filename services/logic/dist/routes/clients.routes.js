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
const clientService = __importStar(require("../services/client.service.js"));
const clientRepo = __importStar(require("../repositories/client.repository.js"));
const validate_js_1 = require("../middleware/validate.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const requireRole_js_1 = require("../middleware/requireRole.js");
const router = (0, express_1.Router)();
router.get('/', async (req, res, next) => {
    try {
        const search = typeof req.query.search === 'string' ? req.query.search : undefined;
        const limit = (0, parseParams_js_1.parseLimit)(req.query.limit);
        const offset = (0, parseParams_js_1.parseOffset)(req.query.offset);
        const [data, total] = await Promise.all([
            clientService.listClients({ search, limit, offset }),
            clientRepo.count({ search }),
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
        const client = await clientService.getClientById(id);
        res.status(200).json(client);
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/orders', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const limit = (0, parseParams_js_1.parseLimit)(req.query.limit);
        const offset = (0, parseParams_js_1.parseOffset)(req.query.offset);
        const data = await clientService.getClientOrders(id, limit, offset);
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist', 'cashier'), (0, validate_js_1.validateBody)(common_schemas_js_1.clientCreateSchema), async (req, res, next) => {
    try {
        const client = await clientService.createClient(req.body);
        res.status(201).json(client);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id', (0, requireRole_js_1.requireRole)('admin', 'manager'), (0, validate_js_1.validateBody)(common_schemas_js_1.clientUpdateSchema), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const client = await clientService.updateClient(id, req.body);
        res.status(200).json(client);
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id', requireRole_js_1.requireAdmin, async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        await clientService.deleteClient(id);
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
