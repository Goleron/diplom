/**
 * Валидация на стороне веба — проверки перед отправкой в API.
 * Функции возвращают сообщение об ошибке или null, если всё ок.
 */

export function required(value: unknown, label = 'Поле'): string | null {
  if (value == null) return `${label} обязательно`
  if (typeof value === 'string' && !value.trim()) return `${label} не может быть пустым`
  return null
}

export function email(value: string): string | null {
  if (!value?.trim()) return 'Email обязателен'
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!re.test(value.trim())) return 'Некорректный email'
  return null
}

export function minLength(value: string, n: number, label = 'Поле'): string | null {
  if (value.length < n) return `${label} не менее ${n} символов`
  return null
}

export function numberMin(value: number | string, min: number, label = 'Значение'): string | null {
  const n = typeof value === 'string' ? parseFloat(value) : value
  if (Number.isNaN(n)) return `${label}: введите число`
  if (n < min) return `${label} не может быть меньше ${min}`
  return null
}

export function numberPositive(value: number | string, label = 'Значение'): string | null {
  return numberMin(value, 0.0001, label)
}

export function intPositive(value: number | string, label = 'Количество'): string | null {
  const n = typeof value === 'string' ? parseInt(value, 10) : value
  if (Number.isNaN(n) || !Number.isInteger(n)) return `${label}: введите целое число`
  if (n < 1) return `${label} должно быть больше 0`
  return null
}

/** Номер телефона: 10–11 цифр, допускаются +7, 8, пробелы, дефисы, скобки; до 32 символов */
export function phone(value: string | null | undefined, label = 'Телефон'): string | null {
  if (value == null || !String(value).trim()) return null
  const s = String(value).trim()
  if (s.length > 32) return `${label}: не более 32 символов`
  if (!/^[+\d\s\-()]+$/.test(s)) return `${label}: допускаются только цифры, +, пробелы, дефисы, скобки`
  const digits = s.replace(/\D/g, '')
  if (digits.length < 10 || digits.length > 11) return `${label}: укажите 10–11 цифр (российский формат)`
  return null
}

// ——— Формы ———

export interface PharmacyForm {
  name: string
  address?: string
  city?: string
  phone?: string
  working_hours?: string
  status: string
}

export function validatePharmacyForm(form: PharmacyForm): string | null {
  const err = required(form.name, 'Название аптеки')
  if (err) return err
  if (form.phone?.trim()) {
    const pe = phone(form.phone, 'Телефон аптеки')
    if (pe) return pe
  }
  if (form.status && !['active', 'inactive'].includes(form.status)) return 'Недопустимый статус'
  return null
}

export interface ProductForm {
  name: string
  barcode: string
  unit?: string
  default_price: string | number
}

export function validateProductForm(form: ProductForm): string | null {
  const err = required(form.name, 'Название товара') ?? required(form.barcode, 'Штрихкод')
  if (err) return err
  const priceErr = numberMin(form.default_price ?? 0, 0, 'Цена')
  if (priceErr) return priceErr
  return null
}

export interface ClientForm {
  full_name: string
  phone?: string
  email?: string
}

export function validateClientForm(form: ClientForm): string | null {
  const err = required(form.full_name, 'ФИО')
  if (err) return err
  if (form.phone?.trim()) {
    const pe = phone(form.phone, 'Телефон')
    if (pe) return pe
  }
  if (form.email?.trim()) {
    const e = email(form.email)
    if (e) return e
  }
  return null
}

export interface SupplierForm {
  name: string
  inn?: string
  phone?: string
  contact_name?: string
}

export function validateSupplierForm(form: SupplierForm): string | null {
  const err = required(form.name, 'Название поставщика')
  if (err) return err
  if (form.phone?.trim()) {
    const pe = phone(form.phone, 'Телефон')
    if (pe) return pe
  }
  return null
}

export interface EmployeeForm {
  full_name: string
  role_slug: string
  phone?: string
  is_active?: boolean
}

export function validateEmployeeForm(form: EmployeeForm): string | null {
  const err = required(form.full_name, 'ФИО') ?? required(form.role_slug, 'Роль')
  if (err) return err
  if (form.phone?.trim()) {
    const pe = phone(form.phone, 'Телефон')
    if (pe) return pe
  }
  return null
}

export interface OrderItemForm {
  product_id: number
  product_name?: string
  quantity: number
  price: string
}

export interface OrderForm {
  pharmacy_id: number
  client_id?: number | ''
  items: OrderItemForm[]
}

export function validateOrderForm(form: OrderForm): string | null {
  if (!form.pharmacy_id) return 'Выберите аптеку'
  if (!form.items?.length) return 'Добавьте хотя бы один товар'
  for (let i = 0; i < form.items.length; i++) {
    const it = form.items[i]
    const qErr = intPositive(it.quantity, `Количество в позиции ${i + 1}`)
    if (qErr) return qErr
    const pErr = numberMin(it.price ?? 0, 0, `Цена в позиции ${i + 1}`)
    if (pErr) return pErr
  }
  return null
}

export interface PurchaseOrderItemForm {
  product_id: number
  quantity: number
  price: string | number
}

export interface PurchaseOrderForm {
  supplier_id: number
  order_date: string
  items: PurchaseOrderItemForm[]
}

export function validatePurchaseOrderForm(form: PurchaseOrderForm): string | null {
  if (!form.supplier_id) return 'Выберите поставщика'
  if (!form.order_date?.trim()) return 'Укажите дату заявки'
  if (!form.items?.length) return 'Добавьте хотя бы одну позицию'
  for (let i = 0; i < form.items.length; i++) {
    const it = form.items[i]
    const qErr = intPositive(it.quantity, `Количество в позиции ${i + 1}`)
    if (qErr) return qErr
    const pErr = numberMin(it.price ?? 0, 0, `Цена в позиции ${i + 1}`)
    if (pErr) return pErr
  }
  return null
}

export interface DeliveryForm {
  purchase_order_id: number
  pharmacy_id: number
}

export function validateDeliveryForm(form: DeliveryForm): string | null {
  if (!form.purchase_order_id) return 'Выберите заявку на закупку'
  if (!form.pharmacy_id) {
    return 'Выберите аптеку прихода. Если списка нет — сначала добавьте аптеки в разделе «Аптеки».'
  }
  return null
}

export interface EncashmentForm {
  pharmacy_id: number
  amount: string | number
  comment?: string
}

export function validateEncashmentForm(form: EncashmentForm): string | null {
  if (!form.pharmacy_id) return 'Выберите аптеку'
  const a = typeof form.amount === 'string' ? parseFloat(form.amount) : form.amount
  if (Number.isNaN(a) || a <= 0) return 'Укажите корректную сумму (больше 0)'
  return null
}

export interface PharmacyPlanForm {
  year: number | string
  month: number | string | null
  plan_amount: number | string
}

export function validatePharmacyPlanForm(form: PharmacyPlanForm): string | null {
  const y = typeof form.year === 'string' ? parseInt(form.year, 10) : form.year
  if (!Number.isInteger(y) || y < 2000 || y > 2100) return 'Год: укажите число 2000–2100'

  const m = form.month == null || form.month === '' ? null : (typeof form.month === 'string' ? parseInt(form.month, 10) : form.month)
  if (m != null && (!Number.isInteger(m) || m < 1 || m > 12)) return 'Месяц: укажите 1–12'

  const a = typeof form.plan_amount === 'string' ? parseFloat(form.plan_amount) : form.plan_amount
  if (Number.isNaN(a)) return 'План: введите число'
  if (a < 0) return 'План не может быть отрицательным'
  return null
}

export interface ShiftForm {
  pharmacy_id: number
}

export function validateShiftForm(form: ShiftForm): string | null {
  if (!form.pharmacy_id) return 'Выберите аптеку'
  return null
}

export interface LoginForm {
  email: string
  password: string
}

export function validateLoginForm(form: LoginForm): string | null {
  const e = email(form.email)
  if (e) return e
  if (!form.password?.trim()) return 'Введите пароль'
  return null
}

export interface RegisterForm {
  full_name: string
  email: string
  password: string
}

export function validateRegisterForm(form: RegisterForm): string | null {
  const r = required(form.full_name, 'ФИО')
  if (r) return r
  const e = email(form.email)
  if (e) return e
  const p = minLength(form.password ?? '', 6, 'Пароль')
  if (p) return p
  return null
}

export interface InventoryItemForm {
  product_id: number
  fact_qty: number
}

export function validateInventoryItemForm(form: InventoryItemForm): string | null {
  const err = numberMin(form.fact_qty, 0, 'Фактическое количество')
  if (err) return err
  return null
}

export function validateInventorySnapshotForm(form: { pharmacy_id: number }): string | null {
  if (!form.pharmacy_id) return 'Выберите аптеку'
  return null
}
