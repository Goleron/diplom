<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const navItems = [
  { path: '/', name: 'Главная', icon: 'dashboard' },
  { path: '/pharmacies', name: 'Аптеки', icon: 'store', routeName: 'pharmacies' },
  { path: '/sales', name: 'Продажи', icon: 'sales' },
  { path: '/procurement', name: 'Закупки', icon: 'cart' },
  { path: '/warehouse', name: 'Склад', icon: 'warehouse' },
  { path: '/tsd', name: 'ТСД', icon: 'tsd' },
  { path: '/analytics', name: 'Аналитика', icon: 'chart' },
]

function isActive(path) {
  if (path === '/') return route.path === '/'
  return route.path.startsWith(path)
}

const icons = {
  dashboard:
    'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
  store:
    'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
  sales:
    'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  cart:
    'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z',
  warehouse:
    'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
  tsd:
    'M12 18h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z',
  chart:
    'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
}
</script>

<template>
  <aside
    class="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar-bg lg:flex"
    aria-label="Боковое меню"
  >
    <div class="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-6">
      <div
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-600 text-white"
        aria-hidden="true"
      >
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517L6 18.089V3a1 1 0 011-1h6a1 1 0 011 1v2a1 1 0 001 1h1a1 1 0 011 1v2.5z"
          />
        </svg>
      </div>
      <span class="text-lg font-semibold tracking-tight text-white">CRM Аптека</span>
    </div>
    <nav class="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" role="navigation">
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.routeName ? { name: item.routeName } : item.path"
        :aria-current="isActive(item.path) ? 'page' : undefined"
        class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors"
        :class="
          isActive(item.path)
            ? 'bg-sidebar-active text-accent-400'
            : 'text-zinc-400 hover:bg-sidebar-hover hover:text-zinc-200'
        "
      >
        <svg
          class="h-5 w-5 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            :d="icons[item.icon]"
          />
        </svg>
        {{ item.name }}
      </router-link>
    </nav>
    <div class="border-t border-sidebar-border p-3">
      <p class="px-3 py-2 text-xs font-medium uppercase tracking-wider text-zinc-500">
        Информационная система
      </p>
    </div>
  </aside>
</template>
