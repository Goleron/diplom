/**
 * Роли и права доступа (для фильтрации по аптекам и разделам на бэкенде).
 * См. TASKS_ORDERS_AND_ROLES.md: после добавления user_pharmacies / employee_id
 * здесь можно задать, кому возвращать «все аптеки», а кому — только разрешённые.
 */

/** Роли с полным доступом ко всем аптекам (без фильтра по pharmacy_id). */
export const ROLES_FULL_ACCESS = new Set<string>(['admin', 'manager', 'analyst'])

/** Роли, работающие только со своими аптеками (привязка через employee или user_pharmacies). */
export const ROLES_PHARMACY_SCOPED = new Set<string>([
  'pharmacist',
  'provisor',
  'senior_provisor',
  'cashier',
  'rga',
])

export function hasFullAccess(roleSlug: string): boolean {
  return ROLES_FULL_ACCESS.has(roleSlug)
}
