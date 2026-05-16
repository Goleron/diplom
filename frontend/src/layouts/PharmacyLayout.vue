<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const pharmacyId = computed(() => route.params.id)

// Макет: название аптеки по id (позже — из API)
const pharmacyName = computed(() => {
  const names = {
    1: 'Аптека №1 Центральная',
    2: 'Аптека №2 Южная',
    3: 'Аптека №3 Складская',
    4: 'Аптека №4',
  }
  return names[pharmacyId.value] ?? `Аптека #${pharmacyId.value}`
})

const tabs = [
  { name: 'Касса', routeName: 'pharmacy-cash', path: 'cash', icon: 'cash' },
  { name: 'Смена', routeName: 'pharmacy-shift', path: 'shift', icon: 'shift' },
  { name: 'Инвентаризация', routeName: 'pharmacy-inventory', path: 'inventory', icon: 'inventory' },
  { name: 'Препараты', routeName: 'pharmacy-preparations', path: 'preparations', icon: 'preparations' },
  { name: 'Инкассация', routeName: 'pharmacy-encashment', path: 'encashment', icon: 'encashment' },
]

function isActive(tab) {
  return route.name === tab.routeName
}
</script>

<template>
  <div class="space-y-4">
    <!-- Шапка рабочего места аптеки -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex min-w-0 items-center gap-3">
        <router-link
          :to="{ name: 'pharmacies' }"
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
          aria-label="К списку аптек"
        >
          <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </router-link>
        <div class="min-w-0">
          <h2 class="truncate text-xl font-semibold text-zinc-900">{{ pharmacyName }}</h2>
          <p class="truncate text-sm text-zinc-500">Рабочее место</p>
        </div>
      </div>
    </div>

    <!-- Поднавигация: Касса, Смена, Инвентаризация, Препараты, Инкассация -->
    <nav class="flex gap-1 overflow-x-auto rounded-xl bg-zinc-100 p-1" aria-label="Разделы аптеки">
      <router-link
        v-for="tab in tabs"
        :key="tab.routeName"
        :to="{ name: tab.routeName, params: { id: pharmacyId } }"
        :aria-current="isActive(tab) ? 'page' : undefined"
        class="shrink-0 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        :class="isActive(tab) ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
      >
        {{ tab.name }}
      </router-link>
    </nav>

    <router-view v-slot="{ Component }">
      <transition name="fade" mode="out-in">
        <component :is="Component" :pharmacy-id="pharmacyId" :pharmacy-name="pharmacyName" />
      </transition>
    </router-view>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
