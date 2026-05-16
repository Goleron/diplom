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
const shiftService = __importStar(require("../services/shift.service.js"));
const validate_js_1 = require("../middleware/validate.js");
const common_schemas_js_1 = require("../validators/common.schemas.js");
const parseParams_js_1 = require("../utils/parseParams.js");
const requireRole_js_1 = require("../middleware/requireRole.js");
const router = (0, express_1.Router)();
router.get('/pharmacy/:pharmacyId', async (req, res, next) => {
    try {
        const pharmacyId = (0, parseParams_js_1.parseId)(req.params.pharmacyId, 'pharmacyId');
        const active_only = req.query.active_only === 'true';
        const limit = (0, parseParams_js_1.parseLimit)(req.query.limit);
        const offset = (0, parseParams_js_1.parseOffset)(req.query.offset);
        const data = await shiftService.listShifts({ pharmacy_id: pharmacyId, active_only, limit, offset });
        res.status(200).json({ data });
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const shift = await shiftService.getShiftById(id);
        res.status(200).json(shift);
    }
    catch (e) {
        next(e);
    }
});
router.get('/:id/employees', async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const employeeIds = await shiftService.getShiftEmployees(id);
        res.status(200).json({ employee_ids: employeeIds });
    }
    catch (e) {
        next(e);
    }
});
router.post('/', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor'), (0, validate_js_1.validateBody)(common_schemas_js_1.shiftCreateSchema), async (req, res, next) => {
    try {
        const shift = await shiftService.createShift(req.body);
        res.status(201).json(shift);
    }
    catch (e) {
        next(e);
    }
});
router.patch('/:id/end', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor', 'pharmacist'), async (req, res, next) => {
    try {
        const id = (0, parseParams_js_1.parseId)(req.params.id);
        const shift = await shiftService.endShift(id);
        res.status(200).json(shift);
    }
    catch (e) {
        next(e);
    }
});
router.post('/:id/employees', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor'), (0, validate_js_1.validateBody)(common_schemas_js_1.shiftAddEmployeeSchema), async (req, res, next) => {
    try {
        const shiftId = (0, parseParams_js_1.parseId)(req.params.id);
        const { employee_id } = req.body;
        await shiftService.addEmployeeToShift(shiftId, employee_id);
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
router.delete('/:id/employees/:employeeId', (0, requireRole_js_1.requireRole)('admin', 'manager', 'provisor', 'senior_provisor'), async (req, res, next) => {
    try {
        const shiftId = (0, parseParams_js_1.parseId)(req.params.id);
        const employeeId = (0, parseParams_js_1.parseId)(req.params.employeeId, 'employeeId');
        await shiftService.removeEmployeeFromShift(shiftId, employeeId);
        res.status(204).send();
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
