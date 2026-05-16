"use strict";
/**
 * Роли и права доступа (для фильтрации по аптекам и разделам на бэкенде).
 * См. TASKS_ORDERS_AND_ROLES.md: после добавления user_pharmacies / employee_id
 * здесь можно задать, кому возвращать «все аптеки», а кому — только разрешённые.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ROLES_PHARMACY_SCOPED = exports.ROLES_FULL_ACCESS = void 0;
exports.hasFullAccess = hasFullAccess;
/** Роли с полным доступом ко всем аптекам (без фильтра по pharmacy_id). */
exports.ROLES_FULL_ACCESS = new Set(['admin', 'manager', 'analyst']);
/** Роли, работающие только со своими аптеками (привязка через employee или user_pharmacies). */
exports.ROLES_PHARMACY_SCOPED = new Set([
    'pharmacist',
    'provisor',
    'senior_provisor',
    'cashier',
    'rga',
]);
function hasFullAccess(roleSlug) {
    return exports.ROLES_FULL_ACCESS.has(roleSlug);
}
