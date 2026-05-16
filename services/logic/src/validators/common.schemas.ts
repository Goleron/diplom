import { z } from 'zod'

const phoneSchema = z
  .string()
  .max(32, 'Телефон не более 32 символов')
  .optional()
  .nullable()
  .refine(
    (v) => {
      if (!v || !v.trim()) return true
      const digits = v.replace(/\D/g, '')
      return /^[+\d\s\-()]+$/.test(v.trim()) && digits.length >= 10 && digits.length <= 11
    },
    { message: 'Некорректный номер телефона (10–11 цифр, допускаются +7, 8, пробелы, дефисы, скобки)' }
  )

export const pharmacyCreateSchema = z.object({
  name: z.string().min(1, 'Название обязательно').max(255),
  address: z.string().max(512).optional().nullable(),
  city: z.string().max(128).optional().nullable(),
  phone: phoneSchema,
  working_hours: z.string().max(64).optional().nullable(),
  status: z.enum(['active', 'inactive']).default('active'),
})

export const pharmacyUpdateSchema = pharmacyCreateSchema.partial()

export const clientCreateSchema = z.object({
  full_name: z.string().min(1, 'ФИО обязательно').max(255),
  phone: phoneSchema,
  email: z.string().max(255).optional().refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Некорректный email'),
})

export const clientUpdateSchema = clientCreateSchema.partial()

export const encashmentCreateSchema = z.object({
  pharmacy_id: z.number({ message: 'pharmacy_id обязателен' }),
  amount: z.coerce.number().positive('Сумма должна быть положительной').transform((v) => v.toFixed(2)),
  comment: z.string().max(500).optional().nullable(),
})

// Товары
export const productCreateSchema = z.object({
  name: z.string().min(1, 'Название обязательно').max(512),
  barcode: z.string().min(1, 'Штрихкод обязателен').max(32),
  unit: z.string().max(16).default('шт.'),
  default_price: z.coerce.number().min(0, 'Цена не может быть отрицательной'),
  requires_prescription: z.boolean().optional().default(false),
})

export const productUpdateSchema = z
  .object({
    name: z.string().min(1).max(512).optional(),
    barcode: z.string().min(1).max(32).optional(),
    unit: z.string().max(16).optional(),
    default_price: z.coerce.number().min(0).optional(),
    requires_prescription: z.boolean().optional(),
  })
  .refine(
    (d) =>
      d.name !== undefined ||
      d.barcode !== undefined ||
      d.unit !== undefined ||
      d.default_price !== undefined ||
      d.requires_prescription !== undefined,
    { message: 'Укажите хотя бы одно поле для обновления товара' }
  )

// Поставки: аптека прихода обязательна — без неё при «получении» остатки не обновятся
export const deliveryCreateSchema = z.object({
  purchase_order_id: z.coerce.number().int().positive({ message: 'Укажите корректную заявку на закупку' }),
  pharmacy_id: z.coerce
    .number({ message: 'Укажите аптеку прихода (pharmacy_id)' })
    .int()
    .positive({ message: 'Выберите аптеку прихода (нельзя оставлять пустым или 0)' }),
})

// Заказы (продажи). Для рецептурных товаров — данные рецепта (обязательны при продаже фармацевтом).
const orderItemSchema = z.object({
  product_id: z.number({ message: 'product_id обязателен' }),
  quantity: z.number().int().positive('Количество должно быть больше 0'),
  price: z.union([z.number(), z.string()]).transform((v) => String(v)),
  prescription_doctor: z.string().max(255).optional().nullable(),
  prescription_date: z.string().optional().nullable(),
  prescription_number: z.string().max(64).optional().nullable(),
})
export const orderCreateSchema = z.object({
  pharmacy_id: z.number({ message: 'pharmacy_id обязателен' }),
  client_id: z.number().optional().nullable(),
  items: z.array(orderItemSchema).min(1, 'Добавьте хотя бы одну позицию'),
})
export const orderUpdateStatusSchema = z.object({
  status: z.enum(['pending', 'completed', 'cancelled'], { message: 'Недопустимый статус' }),
})

// Заявки на закупку
const purchaseOrderItemSchema = z.object({
  product_id: z.number(),
  quantity: z.number().int().positive(),
  price: z.union([z.number(), z.string()]).transform((v) => String(v)),
})
export const purchaseOrderCreateSchema = z.object({
  supplier_id: z.number({ message: 'supplier_id обязателен' }),
  order_date: z.string().min(1, 'Укажите дату заявки'),
  items: z.array(purchaseOrderItemSchema).min(1, 'Добавьте хотя бы одну позицию'),
})
export const purchaseOrderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'delivered', 'cancelled'], { message: 'Недопустимый статус' }),
})

// Планы по аптеке
export const pharmacyPlanUpsertSchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.union([z.coerce.number().int().min(1).max(12), z.null()]).optional(),
  plan_amount: z.coerce.number().min(0, 'План не может быть отрицательным').transform((v) => v.toFixed(2)),
})

export const pharmacyPlanPatchSchema = z
  .object({
    year: z.coerce.number().int().min(2000).max(2100).optional(),
    month: z.union([z.coerce.number().int().min(1).max(12), z.null()]).optional(),
    plan_amount: z.coerce.number().min(0, 'План не может быть отрицательным').transform((v) => v.toFixed(2)).optional(),
  })
  .refine((d) => d.year !== undefined || d.month !== undefined || d.plan_amount !== undefined, {
    message: 'Укажите хотя бы одно поле для обновления плана',
  })

// Сотрудники
export const employeeCreateSchema = z.object({
  full_name: z.string().min(1, 'ФИО обязательно').max(255),
  role_slug: z.string().min(1, 'Роль обязательна').max(32),
  phone: phoneSchema,
  is_active: z.boolean().optional().default(true),
})
export const employeeUpdateSchema = employeeCreateSchema.partial()
export const employeeAssignSchema = z.object({
  pharmacy_id: z.number({ message: 'pharmacy_id обязателен' }),
})

// Поставщики
export const supplierCreateSchema = z.object({
  name: z.string().min(1, 'Название обязательно').max(255),
  inn: z.string().max(12).optional().nullable(),
  phone: phoneSchema,
  contact_name: z.string().max(255).optional().nullable(),
})
export const supplierUpdateSchema = supplierCreateSchema.partial()

// Смены
export const shiftCreateSchema = z.object({
  pharmacy_id: z.number({ message: 'pharmacy_id обязателен' }),
  started_at: z.string().optional(),
})
export const shiftAddEmployeeSchema = z.object({
  employee_id: z.number({ message: 'employee_id обязателен' }),
})

// Инвентаризация
export const inventoryCreateSchema = z.object({
  pharmacy_id: z.number({ message: 'pharmacy_id обязателен' }),
})
export const inventoryUpdateItemSchema = z.object({
  product_id: z.number({ message: 'product_id обязателен' }),
  fact_qty: z.number().int().min(0, 'Фактическое количество не может быть отрицательным'),
})

// Складская раскладка (слоты)
export const warehouseSlotCreateSchema = z.object({
  code: z.string().min(1, 'Код слота обязателен').max(32),
  zone: z.string().max(64).optional().nullable(),
  pick_priority: z.coerce.number().int().min(0).max(999999).default(100),
  note: z.string().max(500).optional().nullable(),
})

export const warehouseSlotPatchSchema = z
  .object({
    code: z.string().min(1).max(32).optional(),
    zone: z.string().max(64).optional().nullable(),
    pick_priority: z.coerce.number().int().min(0).max(999999).optional(),
    product_id: z.union([z.number().int().positive(), z.null()]).optional(),
    note: z.string().max(500).optional().nullable(),
  })
  .refine(
    (d) =>
      d.code !== undefined ||
      d.zone !== undefined ||
      d.pick_priority !== undefined ||
      d.product_id !== undefined ||
      d.note !== undefined,
    { message: 'Укажите хотя бы одно поле для обновления' }
  )

export const warehouseAutoAssignSchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
})
