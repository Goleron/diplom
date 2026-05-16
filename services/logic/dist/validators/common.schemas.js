"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.warehouseAutoAssignSchema = exports.warehouseSlotPatchSchema = exports.warehouseSlotCreateSchema = exports.inventoryUpdateItemSchema = exports.inventoryCreateSchema = exports.shiftAddEmployeeSchema = exports.shiftCreateSchema = exports.supplierUpdateSchema = exports.supplierCreateSchema = exports.employeeAssignSchema = exports.employeeUpdateSchema = exports.employeeCreateSchema = exports.pharmacyPlanPatchSchema = exports.pharmacyPlanUpsertSchema = exports.purchaseOrderStatusSchema = exports.purchaseOrderCreateSchema = exports.orderUpdateStatusSchema = exports.orderCreateSchema = exports.deliveryCreateSchema = exports.productUpdateSchema = exports.productCreateSchema = exports.encashmentCreateSchema = exports.clientUpdateSchema = exports.clientCreateSchema = exports.pharmacyUpdateSchema = exports.pharmacyCreateSchema = void 0;
const zod_1 = require("zod");
const phoneSchema = zod_1.z
    .string()
    .max(32, 'Телефон не более 32 символов')
    .optional()
    .nullable()
    .refine((v) => {
    if (!v || !v.trim())
        return true;
    const digits = v.replace(/\D/g, '');
    return /^[+\d\s\-()]+$/.test(v.trim()) && digits.length >= 10 && digits.length <= 11;
}, { message: 'Некорректный номер телефона (10–11 цифр, допускаются +7, 8, пробелы, дефисы, скобки)' });
exports.pharmacyCreateSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Название обязательно').max(255),
    address: zod_1.z.string().max(512).optional().nullable(),
    city: zod_1.z.string().max(128).optional().nullable(),
    phone: phoneSchema,
    working_hours: zod_1.z.string().max(64).optional().nullable(),
    status: zod_1.z.enum(['active', 'inactive']).default('active'),
});
exports.pharmacyUpdateSchema = exports.pharmacyCreateSchema.partial();
exports.clientCreateSchema = zod_1.z.object({
    full_name: zod_1.z.string().min(1, 'ФИО обязательно').max(255),
    phone: phoneSchema,
    email: zod_1.z.string().max(255).optional().refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Некорректный email'),
});
exports.clientUpdateSchema = exports.clientCreateSchema.partial();
exports.encashmentCreateSchema = zod_1.z.object({
    pharmacy_id: zod_1.z.number({ message: 'pharmacy_id обязателен' }),
    amount: zod_1.z.coerce.number().positive('Сумма должна быть положительной').transform((v) => v.toFixed(2)),
    comment: zod_1.z.string().max(500).optional().nullable(),
});
// Товары
exports.productCreateSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Название обязательно').max(512),
    barcode: zod_1.z.string().min(1, 'Штрихкод обязателен').max(32),
    unit: zod_1.z.string().max(16).default('шт.'),
    default_price: zod_1.z.coerce.number().min(0, 'Цена не может быть отрицательной'),
    requires_prescription: zod_1.z.boolean().optional().default(false),
});
exports.productUpdateSchema = zod_1.z
    .object({
    name: zod_1.z.string().min(1).max(512).optional(),
    barcode: zod_1.z.string().min(1).max(32).optional(),
    unit: zod_1.z.string().max(16).optional(),
    default_price: zod_1.z.coerce.number().min(0).optional(),
    requires_prescription: zod_1.z.boolean().optional(),
})
    .refine((d) => d.name !== undefined ||
    d.barcode !== undefined ||
    d.unit !== undefined ||
    d.default_price !== undefined ||
    d.requires_prescription !== undefined, { message: 'Укажите хотя бы одно поле для обновления товара' });
// Поставки: аптека прихода обязательна — без неё при «получении» остатки не обновятся
exports.deliveryCreateSchema = zod_1.z.object({
    purchase_order_id: zod_1.z.coerce.number().int().positive({ message: 'Укажите корректную заявку на закупку' }),
    pharmacy_id: zod_1.z.coerce
        .number({ message: 'Укажите аптеку прихода (pharmacy_id)' })
        .int()
        .positive({ message: 'Выберите аптеку прихода (нельзя оставлять пустым или 0)' }),
});
// Заказы (продажи). Для рецептурных товаров — данные рецепта (обязательны при продаже фармацевтом).
const orderItemSchema = zod_1.z.object({
    product_id: zod_1.z.number({ message: 'product_id обязателен' }),
    quantity: zod_1.z.number().int().positive('Количество должно быть больше 0'),
    price: zod_1.z.union([zod_1.z.number(), zod_1.z.string()]).transform((v) => String(v)),
    prescription_doctor: zod_1.z.string().max(255).optional().nullable(),
    prescription_date: zod_1.z.string().optional().nullable(),
    prescription_number: zod_1.z.string().max(64).optional().nullable(),
});
exports.orderCreateSchema = zod_1.z.object({
    pharmacy_id: zod_1.z.number({ message: 'pharmacy_id обязателен' }),
    client_id: zod_1.z.number().optional().nullable(),
    items: zod_1.z.array(orderItemSchema).min(1, 'Добавьте хотя бы одну позицию'),
});
exports.orderUpdateStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(['pending', 'completed', 'cancelled'], { message: 'Недопустимый статус' }),
});
// Заявки на закупку
const purchaseOrderItemSchema = zod_1.z.object({
    product_id: zod_1.z.number(),
    quantity: zod_1.z.number().int().positive(),
    price: zod_1.z.union([zod_1.z.number(), zod_1.z.string()]).transform((v) => String(v)),
});
exports.purchaseOrderCreateSchema = zod_1.z.object({
    supplier_id: zod_1.z.number({ message: 'supplier_id обязателен' }),
    order_date: zod_1.z.string().min(1, 'Укажите дату заявки'),
    items: zod_1.z.array(purchaseOrderItemSchema).min(1, 'Добавьте хотя бы одну позицию'),
});
exports.purchaseOrderStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(['pending', 'confirmed', 'delivered', 'cancelled'], { message: 'Недопустимый статус' }),
});
// Планы по аптеке
exports.pharmacyPlanUpsertSchema = zod_1.z.object({
    year: zod_1.z.coerce.number().int().min(2000).max(2100),
    month: zod_1.z.union([zod_1.z.coerce.number().int().min(1).max(12), zod_1.z.null()]).optional(),
    plan_amount: zod_1.z.coerce.number().min(0, 'План не может быть отрицательным').transform((v) => v.toFixed(2)),
});
exports.pharmacyPlanPatchSchema = zod_1.z
    .object({
    year: zod_1.z.coerce.number().int().min(2000).max(2100).optional(),
    month: zod_1.z.union([zod_1.z.coerce.number().int().min(1).max(12), zod_1.z.null()]).optional(),
    plan_amount: zod_1.z.coerce.number().min(0, 'План не может быть отрицательным').transform((v) => v.toFixed(2)).optional(),
})
    .refine((d) => d.year !== undefined || d.month !== undefined || d.plan_amount !== undefined, {
    message: 'Укажите хотя бы одно поле для обновления плана',
});
// Сотрудники
exports.employeeCreateSchema = zod_1.z.object({
    full_name: zod_1.z.string().min(1, 'ФИО обязательно').max(255),
    role_slug: zod_1.z.string().min(1, 'Роль обязательна').max(32),
    phone: phoneSchema,
    is_active: zod_1.z.boolean().optional().default(true),
});
exports.employeeUpdateSchema = exports.employeeCreateSchema.partial();
exports.employeeAssignSchema = zod_1.z.object({
    pharmacy_id: zod_1.z.number({ message: 'pharmacy_id обязателен' }),
});
// Поставщики
exports.supplierCreateSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Название обязательно').max(255),
    inn: zod_1.z.string().max(12).optional().nullable(),
    phone: phoneSchema,
    contact_name: zod_1.z.string().max(255).optional().nullable(),
});
exports.supplierUpdateSchema = exports.supplierCreateSchema.partial();
// Смены
exports.shiftCreateSchema = zod_1.z.object({
    pharmacy_id: zod_1.z.number({ message: 'pharmacy_id обязателен' }),
    started_at: zod_1.z.string().optional(),
});
exports.shiftAddEmployeeSchema = zod_1.z.object({
    employee_id: zod_1.z.number({ message: 'employee_id обязателен' }),
});
// Инвентаризация
exports.inventoryCreateSchema = zod_1.z.object({
    pharmacy_id: zod_1.z.number({ message: 'pharmacy_id обязателен' }),
});
exports.inventoryUpdateItemSchema = zod_1.z.object({
    product_id: zod_1.z.number({ message: 'product_id обязателен' }),
    fact_qty: zod_1.z.number().int().min(0, 'Фактическое количество не может быть отрицательным'),
});
// Складская раскладка (слоты)
exports.warehouseSlotCreateSchema = zod_1.z.object({
    code: zod_1.z.string().min(1, 'Код слота обязателен').max(32),
    zone: zod_1.z.string().max(64).optional().nullable(),
    pick_priority: zod_1.z.coerce.number().int().min(0).max(999999).default(100),
    note: zod_1.z.string().max(500).optional().nullable(),
});
exports.warehouseSlotPatchSchema = zod_1.z
    .object({
    code: zod_1.z.string().min(1).max(32).optional(),
    zone: zod_1.z.string().max(64).optional().nullable(),
    pick_priority: zod_1.z.coerce.number().int().min(0).max(999999).optional(),
    product_id: zod_1.z.union([zod_1.z.number().int().positive(), zod_1.z.null()]).optional(),
    note: zod_1.z.string().max(500).optional().nullable(),
})
    .refine((d) => d.code !== undefined ||
    d.zone !== undefined ||
    d.pick_priority !== undefined ||
    d.product_id !== undefined ||
    d.note !== undefined, { message: 'Укажите хотя бы одно поле для обновления' });
exports.warehouseAutoAssignSchema = zod_1.z.object({
    days: zod_1.z.coerce.number().int().min(1).max(365).default(30),
});
