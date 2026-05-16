<script setup>
const stats = [
  { label: 'Аптеки', value: '12', change: '+2', trend: 'up', icon: 'store', color: 'accent' },
  { label: 'Заказы за месяц', value: '1 247', change: '+18%', trend: 'up', icon: 'sales', color: 'blue' },
  { label: 'Остатки на складе', value: '3 891', change: '-5%', trend: 'down', icon: 'warehouse', color: 'amber' },
  { label: 'Заявки на закупку', value: '23', change: '4 новых', trend: 'neutral', icon: 'cart', color: 'violet' },
]
</script>

<template>
  <div class="space-y-8">
    <div>
      <h2 class="text-xl font-semibold text-zinc-900">Главная</h2>
      <p class="mt-1 text-sm text-zinc-500">
        Сводка по аптечной сети и ключевым показателям
      </p>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="card p-6 transition-shadow hover:shadow-card-hover"
      >
        <div class="flex items-start justify-between">
          <div>
            <p class="text-sm font-medium text-zinc-500">{{ stat.label }}</p>
            <p class="mt-1 text-2xl font-bold tracking-tight text-zinc-900">{{ stat.value }}</p>
            <p
              class="mt-1 text-sm font-medium"
              :class="{
                'text-accent-600': stat.trend === 'up',
                'text-amber-600': stat.trend === 'down',
                'text-zinc-500': stat.trend === 'neutral',
              }"
            >
              {{ stat.change }}
            </p>
          </div>
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent-100 text-accent-600"
          >
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="card p-6">
        <h3 class="text-base font-semibold text-zinc-900">Продажи по дням</h3>
        <p class="mt-1 text-sm text-zinc-500">Последние 7 дней</p>
        <div class="mt-6 flex h-48 items-end justify-between gap-2">
          <div
            v-for="(h, i) in [72, 45, 88, 62, 95, 78, 84]"
            :key="i"
            class="flex-1 rounded-t-lg bg-accent-500/80 transition-all hover:bg-accent-600"
            :style="{ height: h + '%' }"
            :title="`День ${i + 1}: ${h}`"
          />
        </div>
        <div class="mt-2 flex justify-between text-xs text-zinc-400">
          <span>Пн</span>
          <span>Вт</span>
          <span>Ср</span>
          <span>Чт</span>
          <span>Пт</span>
          <span>Сб</span>
          <span>Вс</span>
        </div>
      </div>
      <div class="card p-6">
        <h3 class="text-base font-semibold text-zinc-900">Быстрые действия</h3>
        <p class="mt-1 text-sm text-zinc-500">Переход к основным разделам</p>
        <div class="mt-6 grid grid-cols-2 gap-3">
          <router-link
            to="/pharmacies"
            class="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 transition-colors hover:border-accent-200 hover:bg-accent-50/50"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-600">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <span class="font-medium text-zinc-800">Аптеки</span>
          </router-link>
          <router-link
            to="/sales"
            class="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 transition-colors hover:border-accent-200 hover:bg-accent-50/50"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-600">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span class="font-medium text-zinc-800">Продажи</span>
          </router-link>
          <router-link
            to="/warehouse"
            class="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 transition-colors hover:border-accent-200 hover:bg-accent-50/50"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-600">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <span class="font-medium text-zinc-800">Склад</span>
          </router-link>
          <router-link
            to="/analytics"
            class="flex items-center gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-4 transition-colors hover:border-accent-200 hover:bg-accent-50/50"
          >
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-100 text-accent-600">
              <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span class="font-medium text-zinc-800">Аналитика</span>
          </router-link>
        </div>
      </div>
    </div>
  </div>
</template>
