import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { guest: true },
  },
  {
    path: '/',
    component: () => import('@/layouts/AppLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/views/DashboardView.vue'),
        meta: { title: 'Главная' },
      },
      // Список аптек — отдельный маршрут, всегда показывает данные
      {
        path: 'pharmacies',
        name: 'pharmacies',
        component: () => import('@/views/PharmaciesView.vue'),
        meta: { title: 'Аптеки' },
      },
      // Рабочее место конкретной аптеки — /pharmacies/:id/... переходит сюда
      {
        path: 'pharmacies/:id',
        component: () => import('@/layouts/PharmacyLayout.vue'),
        meta: { title: 'Рабочее место аптеки' },
        children: [
          {
            path: '',
            redirect: (to) => ({ path: `/pharmacies/${to.params.id}/cash` }),
          },
          {
            path: 'cash',
            name: 'pharmacy-cash',
            component: () => import('@/views/pharmacy/PharmacyCashView.vue'),
            meta: { title: 'Касса' },
          },
          {
            path: 'shift',
            name: 'pharmacy-shift',
            component: () => import('@/views/pharmacy/PharmacyShiftView.vue'),
            meta: { title: 'Смена' },
          },
          {
            path: 'inventory',
            name: 'pharmacy-inventory',
            component: () => import('@/views/pharmacy/PharmacyInventoryView.vue'),
            meta: { title: 'Инвентаризация' },
          },
          {
            path: 'preparations',
            name: 'pharmacy-preparations',
            component: () => import('@/views/pharmacy/PharmacyPreparationsView.vue'),
            meta: { title: 'Учёт препаратов' },
          },
          {
            path: 'encashment',
            name: 'pharmacy-encashment',
            component: () => import('@/views/pharmacy/PharmacyEncashmentView.vue'),
            meta: { title: 'Инкассация' },
          },
        ],
      },
      {
        path: 'sales',
        name: 'sales',
        component: () => import('@/views/SalesView.vue'),
        meta: { title: 'Продажи' },
      },
      {
        path: 'procurement',
        name: 'procurement',
        component: () => import('@/views/ProcurementView.vue'),
        meta: { title: 'Закупки' },
      },
      {
        path: 'warehouse',
        name: 'warehouse',
        component: () => import('@/views/WarehouseView.vue'),
        meta: { title: 'Склад' },
      },
      {
        path: 'analytics',
        name: 'analytics',
        component: () => import('@/views/AnalyticsView.vue'),
        meta: { title: 'Аналитика' },
      },
    ],
  },
  // ТСД — отдельный layout без сайдбара (режим терминала)
  {
    path: '/tsd',
    component: () => import('@/layouts/TsdLayout.vue'),
    meta: { requiresAuth: true, title: 'ТСД Склад' },
    children: [
      {
        path: '',
        name: 'tsd',
        component: () => import('@/views/TsdView.vue'),
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    next({ name: 'login' })
  } else if (to.meta.guest && auth.isAuthenticated) {
    next({ name: 'dashboard' })
  } else {
    next()
  }
})

export default router
