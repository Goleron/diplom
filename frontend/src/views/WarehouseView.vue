<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

function openTsd() {
  router.push({ name: 'tsd' })
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-xl font-semibold text-zinc-900">Склад</h2>
        <p class="mt-1 text-sm text-zinc-500">Остатки, приход и расход. Связь с ТСД и мобильным приложением</p>
      </div>
      <div class="flex gap-2">
        <button type="button" class="btn-secondary shrink-0" @click="openTsd">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
          </svg>
          Открыть ТСД
        </button>
        <button type="button" class="btn-primary shrink-0">
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          Приход
        </button>
      </div>
    </div>

    <!-- Карточка-ссылка на ТСД -->
    <router-link
      :to="{ name: 'tsd' }"
      class="card flex items-center gap-4 p-6 transition-shadow hover:shadow-card-hover"
    >
      <div class="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-100 text-accent-600">
        <svg class="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
        </svg>
      </div>
      <div class="min-w-0 flex-1">
        <h3 class="font-semibold text-zinc-900">ТСД — режим терминала</h3>
        <p class="mt-1 text-sm text-zinc-500">Приход, расход и инвентаризация со сканером штрихкодов</p>
      </div>
      <svg class="h-5 w-5 shrink-0 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
      </svg>
    </router-link>

    <div class="card overflow-hidden">
      <div class="p-6 text-center text-zinc-500">
        <p class="text-sm">Остатки и документы склада будут загружаться из API.</p>
        <p class="mt-1 text-xs">Модуль готов к подключению к бэкенду и мобильному приложению.</p>
      </div>
    </div>
  </div>
</template>
