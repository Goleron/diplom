"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const database_js_1 = require("../config/database.js");
const index_js_1 = require("../config/index.js");
const ApiError_js_1 = require("../utils/ApiError.js");
const bcrypt_1 = __importDefault(require("bcrypt"));
const router = (0, express_1.Router)();
function getRoleSlug(req) {
    const v = req.headers['x-user-role-slug'];
    return typeof v === 'string' ? v : '';
}
function requireAdmin(req) {
    if (getRoleSlug(req) !== 'admin')
        throw ApiError_js_1.ApiError.forbidden('Доступ только для администратора');
}
async function buildBackupData() {
    const [roles, users, pharmacies, products, clients, employees, pharmacyEmployees, suppliers, orders, orderItems, purchaseOrders, purchaseOrderItems, deliveries, shifts, shiftEmployees, encashments, inventorySnapshots, inventoryItems, pharmacyBalance, pharmacyPlans, warehouseSlots, warehouseSlotEvents] = await Promise.all([
        database_js_1.pool.query('SELECT id, slug, name, description, created_at FROM roles ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT id, email, full_name, role_id, is_active, created_at, updated_at FROM users ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM pharmacies ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM products ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM clients ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM employees ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM pharmacy_employees ORDER BY pharmacy_id, employee_id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM suppliers ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM orders ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM order_items ORDER BY order_id, id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM purchase_orders ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM purchase_order_items ORDER BY purchase_order_id, id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM deliveries ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM shifts ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM shift_employees ORDER BY shift_id, employee_id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM encashments ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM inventory_snapshots ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM inventory_snapshot_items ORDER BY id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM pharmacy_product_balance ORDER BY pharmacy_id, product_id').then((r) => r.rows),
        database_js_1.pool.query('SELECT * FROM pharmacy_plans ORDER BY id').then((r) => r.rows).catch(() => []),
        database_js_1.pool.query('SELECT * FROM warehouse_slots ORDER BY pharmacy_id, pick_priority, id').then((r) => r.rows).catch(() => []),
        database_js_1.pool.query('SELECT * FROM warehouse_slot_events ORDER BY id').then((r) => r.rows).catch(() => []),
    ]);
    return {
        exported_at: new Date().toISOString(),
        version: 1,
        data: {
            roles,
            users,
            pharmacies,
            products,
            clients,
            employees,
            pharmacy_employees: pharmacyEmployees,
            suppliers,
            orders,
            order_items: orderItems,
            purchase_orders: purchaseOrders,
            purchase_order_items: purchaseOrderItems,
            deliveries,
            shifts,
            shift_employees: shiftEmployees,
            encashments,
            inventory_snapshots: inventorySnapshots,
            inventory_snapshot_items: inventoryItems,
            pharmacy_product_balance: pharmacyBalance,
            pharmacy_plans: pharmacyPlans ?? [],
            warehouse_slots: warehouseSlots ?? [],
            warehouse_slot_events: warehouseSlotEvents ?? [],
        },
    };
}
/** Экспорт данных БД в JSON (только для администратора). Пароли не включаются. */
router.get('/export', async (req, res, next) => {
    try {
        requireAdmin(req);
        const backup = await buildBackupData();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="pharmacy-crm-backup-${new Date().toISOString().slice(0, 10)}.json"`);
        res.status(200).json(backup);
    }
    catch (e) {
        next(e);
    }
});
/** Сохранить резервную копию на сервер (для ежедневных бекапов). */
router.post('/save', async (req, res, next) => {
    try {
        requireAdmin(req);
        await promises_1.default.mkdir(index_js_1.config.backupDir, { recursive: true });
        const backup = await buildBackupData();
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const filename = `backup-${stamp}.json`;
        const filePath = path_1.default.join(index_js_1.config.backupDir, filename);
        await promises_1.default.writeFile(filePath, JSON.stringify(backup, null, 2), 'utf8');
        res.status(200).json({ saved: true, filename });
    }
    catch (e) {
        next(e);
    }
});
/** Список бекапов на сервере. */
router.get('/list', async (req, res, next) => {
    try {
        requireAdmin(req);
        await promises_1.default.mkdir(index_js_1.config.backupDir, { recursive: true });
        const entries = await promises_1.default.readdir(index_js_1.config.backupDir, { withFileTypes: true });
        const files = await Promise.all(entries
            .filter((e) => e.isFile() && e.name.endsWith('.json'))
            .map(async (e) => {
            const stat = await promises_1.default.stat(path_1.default.join(index_js_1.config.backupDir, e.name));
            return { filename: e.name, created: stat.mtime.toISOString() };
        }));
        files.sort((a, b) => b.created.localeCompare(a.created));
        res.status(200).json({ data: files });
    }
    catch (e) {
        next(e);
    }
});
/** Скачать бекап с сервера по имени файла. */
router.get('/file/:filename', async (req, res, next) => {
    try {
        requireAdmin(req);
        const name = path_1.default.basename(req.params.filename);
        if (!name.endsWith('.json') || name.includes('..'))
            throw ApiError_js_1.ApiError.badRequest('Недопустимое имя файла');
        const filePath = path_1.default.join(index_js_1.config.backupDir, name);
        const content = await promises_1.default.readFile(filePath, 'utf8');
        const backup = JSON.parse(content);
        res.status(200).json(backup);
    }
    catch (e) {
        if (e?.code === 'ENOENT') {
            next(ApiError_js_1.ApiError.notFound('Файл бекапа не найден'));
            return;
        }
        next(e);
    }
});
const DEFAULT_RESTORE_PASSWORD = 'restore-change-me';
const ALLOWED_TABLES = new Set([
    'roles', 'users', 'pharmacies', 'employees', 'pharmacy_employees', 'products',
    'clients', 'suppliers', 'orders', 'order_items', 'purchase_orders',
    'purchase_order_items', 'deliveries', 'shifts', 'shift_employees', 'encashments',
    'inventory_snapshots', 'inventory_snapshot_items', 'pharmacy_product_balance',
    'pharmacy_plans', 'warehouse_slots', 'warehouse_slot_events', 'refresh_tokens',
]);
const SAFE_IDENTIFIER = /^[a-z_][a-z0-9_]*$/;
function assertSafeIdentifier(name) {
    if (!SAFE_IDENTIFIER.test(name)) {
        throw ApiError_js_1.ApiError.badRequest(`Недопустимое имя идентификатора: "${name}"`);
    }
}
/** Восстановление из резервной копии (только администратор). Пароли пользователей сбрасываются. */
router.post('/restore', async (req, res, next) => {
    try {
        requireAdmin(req);
        const backup = req.body;
        if (!backup?.data)
            throw ApiError_js_1.ApiError.badRequest('Некорректные данные бекапа');
        const d = backup.data;
        const passwordHash = await bcrypt_1.default.hash(DEFAULT_RESTORE_PASSWORD, 10);
        const client = await database_js_1.pool.connect();
        try {
            await client.query('BEGIN');
            const tablesToTruncate = [
                'refresh_tokens', 'order_items', 'orders', 'purchase_order_items', 'purchase_orders',
                'deliveries', 'shift_employees', 'shifts', 'encashments', 'inventory_snapshot_items',
                'inventory_snapshots', 'warehouse_slot_events', 'warehouse_slots', 'pharmacy_product_balance', 'pharmacy_employees',
                'employees', 'users', 'products', 'clients', 'suppliers', 'pharmacies', 'roles',
            ];
            await client.query(`TRUNCATE TABLE ${tablesToTruncate.join(', ')} RESTART IDENTITY CASCADE`);
            await client.query('TRUNCATE TABLE pharmacy_plans RESTART IDENTITY CASCADE').catch(() => null);
            const insertOrder = ['roles', 'users', 'pharmacies', 'employees', 'pharmacy_employees', 'products', 'clients', 'suppliers', 'orders', 'order_items', 'purchase_orders', 'purchase_order_items', 'deliveries', 'shifts', 'shift_employees', 'encashments', 'inventory_snapshots', 'inventory_snapshot_items', 'pharmacy_product_balance', 'pharmacy_plans', 'warehouse_slots', 'warehouse_slot_events'];
            for (const table of insertOrder) {
                if (!ALLOWED_TABLES.has(table))
                    continue;
                const rows = d[table];
                if (!Array.isArray(rows) || rows.length === 0)
                    continue;
                const first = rows[0];
                let cols = Object.keys(first).filter((c) => c !== 'password_hash');
                cols.forEach(assertSafeIdentifier);
                if (table === 'users')
                    cols = [...cols, 'password_hash'];
                const colList = cols.map((c) => `"${c}"`).join(', ');
                for (const row of rows) {
                    const r = row;
                    const values = cols.map((c) => (c === 'password_hash' ? passwordHash : r[c]));
                    const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');
                    await client.query(`INSERT INTO "${table}" (${colList}) VALUES (${placeholders})`, values);
                }
            }
            await client.query('COMMIT');
            res.status(200).json({ restored: true, message: 'Данные восстановлены. Пароли сброшены на: ' + DEFAULT_RESTORE_PASSWORD });
        }
        catch (txErr) {
            await client.query('ROLLBACK').catch(() => null);
            throw txErr;
        }
        finally {
            client.release();
        }
    }
    catch (e) {
        next(e);
    }
});
exports.default = router;
