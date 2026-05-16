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
const employeeService = __importStar(require("../services/employee.service.js"));
const employeeRepo = __importStar(require("../repositories/employee.repository.js"));
const validate_js_1 = require("../middleware/validate.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const requireRole_js_1 = require("../middleware/requireRole.js");
const router = (0, express_1.Router)();
router.get('/', async (req, res, next) => {
    try {
        const filters = {
            role_slug: typeof req.query.role_slug === 'string' ? req.query.role_slug : undefined,
            is_active: req.query.is_active === 'true' ? true : req.query.is_active === 'false' ? false : undefined,
            pharmacy_id: req.query.pharmacy_id != null ? Number(req.query.pharmacy_id) : undefined,
            search: typeof req.query.search === 'string' ? req.query.search : undefined,
            limit: (0, parseParams_js_1.parseLimit)(req.query.limit),
            offset: (0, parseParams_js_1.parseOffset)(req.query.offset),
        };
        const [data, total] = await Promise.all([
            employeeService.listEmployees(filters),
            employeeRepo.count(filters),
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
        const employee = await employeeService.getEmployeeById(id);
        res.status(200).json(employee);
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/pharmacies', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const pharmacyIds = await employeeService.getEmployeePharmacies(id);
        res.status(200).json({ pharmacy_ids: pharmacyIds });
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, requireRole_js_1.requireRole)('admin', 'manager'), (0, validate_js_1.validateBody)(common_schemas_js_1.employeeCreateSchema), async (req, res, next) => {
    try {
        const employee = await employeeService.createEmployee(req.body);
        res.status(201).json(employee);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id', (0, requireRole_js_1.requireRole)('admin', 'manager'), (0, validate_js_1.validateBody)(common_schemas_js_1.employeeUpdateSchema), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const employee = await employeeService.updateEmployee(id, req.body);
        res.status(200).json(employee);
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id', requireRole_js_1.requireAdmin, async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        await employeeService.deleteEmployee(id);
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
router.post('/:id/assign', (0, requireRole_js_1.requireRole)('admin', 'manager'), (0, validate_js_1.validateBody)(common_schemas_js_1.employeeAssignSchema), async (req, res, next) => {
    try {
        const employeeId = (0, parseParams_js_1.parseId)(req.params.id);
        const { pharmacy_id } = req.body;
        await employeeService.assignToPharmacy(employeeId, pharmacy_id);
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id/pharmacies/:pharmacyId', (0, requireRole_js_1.requireRole)('admin', 'manager'), async (req, res, next) => {
    try {
        const employeeId = (0, parseParams_js_1.parseId)(req.params.id);
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.pharmacyId, 'pharmacyId');
        await employeeService.unassignFromPharmacy(employeeId, pharmacyId);
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
