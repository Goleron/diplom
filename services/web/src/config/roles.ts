/**
 * Конфигурация ролей: подписи и пункты меню (окна) для каждой роли.
 * Используется в Layout (меню, подпись в сайдбаре) и HomePage.
 */

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Администратор',
  manager: 'Менеджер',
  pharmacist: 'Фармацевт',
  provisor: 'Провизор',
  senior_provisor: 'Старший провизор',
  analyst: 'Аналитик',
  rga: 'РГА (руководитель группы аптек)',
  cashier: 'Кассир',
}

export interface NavItem {
  to: string
  label: string
  icon: string
}

export const ALL_NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Главная', icon: '◉' },
  { to: '/analytics', label: 'Аналитика', icon: '▣' },
  { to: '/pharmacies', label: 'Аптеки', icon: '◇' },
  { to: '/pharmacy-indicators', label: 'Показатели аптек', icon: '▥' },
  { to: '/products', label: 'Товары', icon: '▤' },
  { to: '/orders', label: 'Заказы', icon: '◎' },
  { to: '/clients', label: 'Клиенты', icon: '○' },
  { to: '/employees', label: 'Сотрудники', icon: '▥' },
  { to: '/suppliers', label: 'Поставщики', icon: '▦' },
  { to: '/purchase-orders', label: 'Заявки на закупку', icon: '▧' },
  { to: '/deliveries', label: 'Поставки', icon: '▨' },
  { to: '/shifts', label: 'Смены', icon: '▩' },
  { to: '/encashments', label: 'Инкассация', icon: '¢' },
  { to: '/inventory', label: 'Инвентаризация', icon: '▢' },
  { to: '/warehouse-layout', label: 'Раскладка склада', icon: '⌗' },
  { to: '/cash-register', label: 'Касса', icon: '¤' },
  { to: '/backup', label: 'Резервное копирование', icon: '⧉' },
  { to: '/users-admin', label: 'Учётные записи', icon: '👤' },
]

/** Пути, доступные роли (включённые в меню). Если роль не в списке — показываем все пункты (admin). */
const PATHS_BY_ROLE: Record<string, string[]> = {
  admin: [...ALL_NAV_ITEMS.map((i) => i.to), '/pharmacy-indicators', '/backup', '/users-admin'].filter((v, i, a) => a.indexOf(v) === i),
  manager: ALL_NAV_ITEMS.filter((i) => i.to !== '/inventory').map((i) => i.to),
  analyst: ['/', '/analytics'],
  pharmacist: ['/', '/cash-register', '/orders', '/clients', '/shifts', '/products'],
  provisor: ['/', '/analytics', '/pharmacies', '/products', '/orders', '/clients', '/employees', '/shifts', '/encashments', '/inventory', '/warehouse-layout'],
  senior_provisor: ['/', '/analytics', '/pharmacies', '/products', '/orders', '/clients', '/employees', '/shifts', '/encashments', '/inventory', '/warehouse-layout'],
  rga: ['/', '/analytics', '/pharmacies', '/pharmacy-indicators', '/products', '/orders', '/clients', '/employees', '/suppliers', '/purchase-orders', '/deliveries', '/shifts', '/encashments', '/inventory', '/warehouse-layout'],
  cashier: ['/', '/cash-register', '/orders', '/clients', '/shifts'],
}

export function getNavItemsForRole(roleSlug: string): NavItem[] {
  const paths = PATHS_BY_ROLE[roleSlug]
  if (!paths) return ALL_NAV_ITEMS
  return ALL_NAV_ITEMS.filter((item) => paths.includes(item.to))
}

export function getRoleLabel(roleSlug: string): string {
  return ROLE_LABELS[roleSlug] ?? roleSlug
}
