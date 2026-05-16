"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_js_1 = require("../middleware/auth.js");
const proxy_js_1 = require("../proxy.js");
const index_js_1 = require("../config/index.js");
const router = (0, express_1.Router)();
router.get('/health', async (_req, res) => {
    let logic = { error: 'unreachable' };
    try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 5000);
        const r = await fetch(`${index_js_1.config.logicServiceUrl}/internal/health`, { signal: controller.signal });
        clearTimeout(t);
        if (r.ok) {
            const body = await r.json();
            logic = { status: body.status ?? 'ok', service: body.service, db: body.db };
        }
        else {
            logic = { error: `Logic returned ${r.status}` };
        }
    }
    catch (e) {
        logic = { error: e instanceof Error ? e.message : 'Logic unreachable' };
    }
    const apiOk = true;
    const logicOk = 'status' in logic && logic.status === 'ok';
    const overall = apiOk && logicOk ? 'ok' : 'degraded';
    res.status(200).json({
        status: overall,
        service: 'pharmacy-crm-api',
        logic,
    });
});
router.post('/auth/login', (0, proxy_js_1.proxyPostPublic)('/auth/login'));
router.post('/auth/register', (_req, res) => {
    res.status(403).json({ error: 'Регистрация отключена. Корпоративная система с закрытым доступом.' });
});
router.get('/auth/me', auth_js_1.authMiddleware, (req, res) => {
    res.status(200).json({ user: req.user });
});
router.use(auth_js_1.authMiddleware);
router.get('/users/me/pharmacies', (0, proxy_js_1.proxyGet)('/users/me/pharmacies'));
router.get('/users', (0, proxy_js_1.proxyGet)('/users'));
router.get('/roles', (0, proxy_js_1.proxyGet)('/roles'));
router.get('/users/:id', (0, proxy_js_1.proxyGet)('/users/:id', (r) => `/users/${r.params.id}`));
router.post('/users', (0, proxy_js_1.proxyPost)('/users'));
router.patch('/users/:id', (0, proxy_js_1.proxyPatch)('/users/:id', (r) => `/users/${r.params.id}`));
router.delete('/users/:id', (0, proxy_js_1.proxyDelete)('/users/:id', (r) => `/users/${r.params.id}`));
router.get('/pharmacies', (0, proxy_js_1.proxyGet)('/pharmacies'));
router.get('/pharmacies/indicators', (0, proxy_js_1.proxyGet)('/pharmacies/indicators'));
router.get('/pharmacies/:id', (0, proxy_js_1.proxyGet)('/pharmacies/:id', (r) => `/pharmacies/${r.params.id}`));
router.get('/pharmacies/:id/balance', (0, proxy_js_1.proxyGet)('/pharmacies/:id/balance', (r) => `/pharmacies/${r.params.id}/balance`));
router.get('/pharmacies/:id/low-stock', (0, proxy_js_1.proxyGet)('/pharmacies/:id/low-stock', (r) => `/pharmacies/${r.params.id}/low-stock`));
router.get('/pharmacies/:id/dashboard', (0, proxy_js_1.proxyGet)('/pharmacies/:id/dashboard', (r) => `/pharmacies/${r.params.id}/dashboard`));
router.get('/pharmacies/:id/plans', (0, proxy_js_1.proxyGet)('/pharmacies/:id/plans', (r) => `/pharmacies/${r.params.id}/plans`));
router.post('/pharmacies/:id/plans', (0, proxy_js_1.proxyPost)('/pharmacies/:id/plans', (r) => `/pharmacies/${r.params.id}/plans`));
router.get('/pharmacies/:id/warehouse-slots', (0, proxy_js_1.proxyGet)('/pharmacies/:id/warehouse-slots', (r) => `/pharmacies/${r.params.id}/warehouse-slots`));
router.get('/pharmacies/:id/warehouse-sales-stats', (0, proxy_js_1.proxyGet)('/pharmacies/:id/warehouse-sales-stats', (r) => `/pharmacies/${r.params.id}/warehouse-sales-stats`));
router.post('/pharmacies/:id/warehouse-slots', (0, proxy_js_1.proxyPost)('/pharmacies/:id/warehouse-slots', (r) => `/pharmacies/${r.params.id}/warehouse-slots`));
router.patch('/pharmacies/:id/warehouse-slots/:slotId', (0, proxy_js_1.proxyPatch)('/pharmacies/:id/warehouse-slots/:slotId', (r) => `/pharmacies/${r.params.id}/warehouse-slots/${r.params.slotId}`));
router.post('/pharmacies/:id/warehouse-slots/auto-assign', (0, proxy_js_1.proxyPost)('/pharmacies/:id/warehouse-slots/auto-assign', (r) => `/pharmacies/${r.params.id}/warehouse-slots/auto-assign`));
router.get('/pharmacy-plans/:id', (0, proxy_js_1.proxyGet)('/pharmacy-plans/:id', (r) => `/pharmacy-plans/${r.params.id}`));
router.patch('/pharmacy-plans/:id', (0, proxy_js_1.proxyPatch)('/pharmacy-plans/:id', (r) => `/pharmacy-plans/${r.params.id}`));
router.delete('/pharmacy-plans/:id', (0, proxy_js_1.proxyDelete)('/pharmacy-plans/:id', (r) => `/pharmacy-plans/${r.params.id}`));
router.get('/backup/export', (0, proxy_js_1.proxyGet)('/backup/export'));
router.post('/backup/save', (0, proxy_js_1.proxyPost)('/backup/save'));
router.get('/backup/list', (0, proxy_js_1.proxyGet)('/backup/list'));
router.get('/backup/file/:filename', (0, proxy_js_1.proxyGet)('/backup/file/:filename', (r) => `/backup/file/${encodeURIComponent(r.params.filename)}`));
router.post('/backup/restore', (0, proxy_js_1.proxyPost)('/backup/restore'));
router.post('/pharmacies', (0, proxy_js_1.proxyPost)('/pharmacies'));
router.patch('/pharmacies/:id', (0, proxy_js_1.proxyPatch)('/pharmacies/:id', (r) => `/pharmacies/${r.params.id}`));
router.delete('/pharmacies/:id', (0, proxy_js_1.proxyDelete)('/pharmacies/:id', (r) => `/pharmacies/${r.params.id}`));
router.get('/products', (0, proxy_js_1.proxyGet)('/products'));
router.get('/products/barcode/:barcode', (0, proxy_js_1.proxyGet)('/products/barcode/:barcode', (r) => `/products/barcode/${r.params.barcode}`));
router.get('/products/:id', (0, proxy_js_1.proxyGet)('/products/:id', (r) => `/products/${r.params.id}`));
router.post('/products', (0, proxy_js_1.proxyPost)('/products'));
router.patch('/products/:id', (0, proxy_js_1.proxyPatch)('/products/:id', (r) => `/products/${r.params.id}`));
router.delete('/products/:id', (0, proxy_js_1.proxyDelete)('/products/:id', (r) => `/products/${r.params.id}`));
router.get('/orders/pharmacy/:pharmacyId', (0, proxy_js_1.proxyGet)('/orders/pharmacy/:pharmacyId', (r) => `/orders/pharmacy/${r.params.pharmacyId}`));
router.get('/orders/:id', (0, proxy_js_1.proxyGet)('/orders/:id', (r) => `/orders/${r.params.id}`));
router.post('/orders', (0, proxy_js_1.proxyPost)('/orders'));
router.patch('/orders/:id', (0, proxy_js_1.proxyPatch)('/orders/:id', (r) => `/orders/${r.params.id}`));
router.get('/clients', (0, proxy_js_1.proxyGet)('/clients'));
router.get('/clients/:id', (0, proxy_js_1.proxyGet)('/clients/:id', (r) => `/clients/${r.params.id}`));
router.get('/clients/:id/orders', (0, proxy_js_1.proxyGet)('/clients/:id/orders', (r) => `/clients/${r.params.id}/orders`));
router.post('/clients', (0, proxy_js_1.proxyPost)('/clients'));
router.patch('/clients/:id', (0, proxy_js_1.proxyPatch)('/clients/:id', (r) => `/clients/${r.params.id}`));
router.delete('/clients/:id', (0, proxy_js_1.proxyDelete)('/clients/:id', (r) => `/clients/${r.params.id}`));
router.get('/employees', (0, proxy_js_1.proxyGet)('/employees'));
router.get('/employees/:id', (0, proxy_js_1.proxyGet)('/employees/:id', (r) => `/employees/${r.params.id}`));
router.get('/employees/:id/pharmacies', (0, proxy_js_1.proxyGet)('/employees/:id/pharmacies', (r) => `/employees/${r.params.id}/pharmacies`));
router.post('/employees', (0, proxy_js_1.proxyPost)('/employees'));
router.patch('/employees/:id', (0, proxy_js_1.proxyPatch)('/employees/:id', (r) => `/employees/${r.params.id}`));
router.delete('/employees/:id', (0, proxy_js_1.proxyDelete)('/employees/:id', (r) => `/employees/${r.params.id}`));
router.post('/employees/:id/assign', (0, proxy_js_1.proxyPost)('/employees/:id/assign', (r) => `/employees/${r.params.id}/assign`));
router.delete('/employees/:id/pharmacies/:pharmacyId', (0, proxy_js_1.proxyDelete)('/employees/:id/pharmacies/:pharmacyId', (r) => `/employees/${r.params.id}/pharmacies/${r.params.pharmacyId}`));
router.get('/suppliers', (0, proxy_js_1.proxyGet)('/suppliers'));
router.get('/suppliers/:id', (0, proxy_js_1.proxyGet)('/suppliers/:id', (r) => `/suppliers/${r.params.id}`));
router.post('/suppliers', (0, proxy_js_1.proxyPost)('/suppliers'));
router.patch('/suppliers/:id', (0, proxy_js_1.proxyPatch)('/suppliers/:id', (r) => `/suppliers/${r.params.id}`));
router.delete('/suppliers/:id', (0, proxy_js_1.proxyDelete)('/suppliers/:id', (r) => `/suppliers/${r.params.id}`));
router.get('/purchase-orders', (0, proxy_js_1.proxyGet)('/purchase-orders'));
router.get('/purchase-orders/:id', (0, proxy_js_1.proxyGet)('/purchase-orders/:id', (r) => `/purchase-orders/${r.params.id}`));
router.post('/purchase-orders', (0, proxy_js_1.proxyPost)('/purchase-orders'));
router.patch('/purchase-orders/:id/status', (0, proxy_js_1.proxyPatch)('/purchase-orders/:id/status', (r) => `/purchase-orders/${r.params.id}/status`));
router.get('/shifts/pharmacy/:pharmacyId', (0, proxy_js_1.proxyGet)('/shifts/pharmacy/:pharmacyId', (r) => `/shifts/pharmacy/${r.params.pharmacyId}`));
router.get('/shifts/:id', (0, proxy_js_1.proxyGet)('/shifts/:id', (r) => `/shifts/${r.params.id}`));
router.get('/shifts/:id/employees', (0, proxy_js_1.proxyGet)('/shifts/:id/employees', (r) => `/shifts/${r.params.id}/employees`));
router.post('/shifts', (0, proxy_js_1.proxyPost)('/shifts'));
router.patch('/shifts/:id/end', (0, proxy_js_1.proxyPatch)('/shifts/:id/end', (r) => `/shifts/${r.params.id}/end`));
router.post('/shifts/:id/employees', (0, proxy_js_1.proxyPost)('/shifts/:id/employees', (r) => `/shifts/${r.params.id}/employees`));
router.delete('/shifts/:id/employees/:employeeId', (0, proxy_js_1.proxyDelete)('/shifts/:id/employees/:employeeId', (r) => `/shifts/${r.params.id}/employees/${r.params.employeeId}`));
router.get('/deliveries', (0, proxy_js_1.proxyGet)('/deliveries'));
router.get('/deliveries/:id', (0, proxy_js_1.proxyGet)('/deliveries/:id', (r) => `/deliveries/${r.params.id}`));
router.post('/deliveries', (0, proxy_js_1.proxyPost)('/deliveries'));
router.patch('/deliveries/:id/received', (0, proxy_js_1.proxyPatch)('/deliveries/:id/received', (r) => `/deliveries/${r.params.id}/received`));
router.patch('/deliveries/:id/cancel', (0, proxy_js_1.proxyPatch)('/deliveries/:id/cancel', (r) => `/deliveries/${r.params.id}/cancel`));
router.get('/encashments/pharmacy/:pharmacyId', (0, proxy_js_1.proxyGet)('/encashments/pharmacy/:pharmacyId', (r) => `/encashments/pharmacy/${r.params.pharmacyId}`));
router.get('/encashments/:id', (0, proxy_js_1.proxyGet)('/encashments/:id', (r) => `/encashments/${r.params.id}`));
router.post('/encashments', (0, proxy_js_1.proxyPost)('/encashments'));
router.get('/inventory/pharmacy/:pharmacyId', (0, proxy_js_1.proxyGet)('/inventory/pharmacy/:pharmacyId', (r) => `/inventory/pharmacy/${r.params.pharmacyId}`));
router.get('/inventory/:id', (0, proxy_js_1.proxyGet)('/inventory/:id', (r) => `/inventory/${r.params.id}`));
router.post('/inventory', (0, proxy_js_1.proxyPost)('/inventory'));
router.patch('/inventory/:id/items', (0, proxy_js_1.proxyPatch)('/inventory/:id/items', (r) => `/inventory/${r.params.id}/items`));
router.post('/inventory/:id/apply', (0, proxy_js_1.proxyPost)('/inventory/:id/apply', (r) => `/inventory/${r.params.id}/apply`));
exports.default = router;
