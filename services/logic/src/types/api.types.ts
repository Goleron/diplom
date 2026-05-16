export interface UserPayload {
  id: number
  email: string
  fullName: string
  roleId: number
  roleSlug: string
}

export interface Role {
  id: number
  slug: string
  name: string
  description: string | null
}

export interface User {
  id: number
  email: string
  full_name: string
  role_id: number
  is_active: boolean
  created_at: string
  updated_at: string
  role_slug?: string
}

export interface Pharmacy {
  id: number
  name: string
  address: string | null
  city: string | null
  phone: string | null
  status: string
  working_hours: string | null
  created_at: string
  updated_at: string
}

/** Товар */
export interface Product {
  id: number
  name: string
  barcode: string
  unit: string
  default_price: string
  requires_prescription?: boolean
  created_at: string
  updated_at: string
}

/** Остаток по аптеке */
export interface PharmacyBalance {
  pharmacy_id: number
  product_id: number
  quantity: number
  shelf: string | null
  product_name?: string
  product_barcode?: string
}

/** Слот склада / торгового зала (ячейка раскладки) */
export interface WarehouseSlot {
  id: number
  pharmacy_id: number
  code: string
  zone: string | null
  pick_priority: number
  product_id: number | null
  note: string | null
  created_at: string
  updated_at: string
  product_name?: string | null
  product_barcode?: string | null
  stock_quantity?: number | null
}

/** Статистика продаж SKU за период (для автопривязки к слотам) */
export interface ProductSalesStat {
  product_id: number
  product_name: string
  units_sold: number
}

/** Заказ */
export interface Order {
  id: number
  pharmacy_id: number
  client_id: number | null
  user_id: number | null
  total: string
  status: string
  created_at: string
  updated_at: string
}

/** Позиция заказа (данные рецепта — для рецептурных товаров) */
export interface OrderItem {
  id?: number
  order_id?: number
  product_id: number
  quantity: number
  price: string
  prescription_doctor?: string | null
  prescription_date?: string | null
  prescription_number?: string | null
  product_name?: string
}

/** Клиент (карта лояльности) */
export interface Client {
  id: number
  full_name: string
  phone: string | null
  email: string | null
  created_at: string
  updated_at: string
}

/** Сотрудник */
export interface Employee {
  id: number
  full_name: string
  role_slug: string
  phone: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

/** Поставщик */
export interface Supplier {
  id: number
  name: string
  inn: string | null
  phone: string | null
  contact_name: string | null
  created_at: string
  updated_at: string
}

/** Заявка на закупку */
export interface PurchaseOrder {
  id: number
  supplier_id: number
  order_date: string
  total: string
  status: string
  created_at: string
  updated_at: string
}

/** Позиция заявки на закупку */
export interface PurchaseOrderItem {
  id?: number
  purchase_order_id?: number
  product_id: number
  quantity: number
  price: string
}

/** Смена */
export interface Shift {
  id: number
  pharmacy_id: number
  started_at: string
  ended_at: string | null
  created_at: string
}

/** Поставка (приход) */
export interface Delivery {
  id: number
  purchase_order_id: number
  pharmacy_id: number | null
  received_at: string | null
  status: string
  created_at: string
}

/** Инкассация */
export interface Encashment {
  id: number
  pharmacy_id: number
  user_id: number
  amount: string
  comment: string | null
  created_at: string
}

/** Снимок инвентаризации */
export interface InventorySnapshot {
  id: number
  pharmacy_id: number
  created_at: string
  created_by: number | null
  applied_at?: string | null
}

/** Позиция снимка инвентаризации */
export interface InventorySnapshotItem {
  id: number
  snapshot_id: number
  product_id: number
  system_qty: number
  fact_qty: number
  product_name?: string
  product_barcode?: string
}

/** План по аптеке (выручка на период) */
export interface PharmacyPlan {
  id: number
  pharmacy_id: number
  year: number
  month: number | null
  plan_amount: string
  created_at: string
  updated_at: string
}

/** Сводка по аптеке (дашборд РГА) */
export interface PharmacyDashboard {
  pharmacy_id: number
  revenue: string
  encashments_total: string
  balance: string
  orders_count: number
  orders_pending_count?: number
  deliveries_count: number
  deliveries_expected_count?: number
}
