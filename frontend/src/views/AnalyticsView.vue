<script setup>
import { ref } from 'vue'

// Макет: ключевые показатели
const stats = ref([
  { label: 'Выручка за месяц', value: '2 847 500 ₽', change: '+12%', trend: 'up' },
  { label: 'Закупки за месяц', value: '1 923 100 ₽', change: '+8%', trend: 'up' },
  { label: 'Заказов за месяц', value: '1 247', change: '+18%', trend: 'up' },
  { label: 'Средний чек', value: '2 283 ₽', change: '-2%', trend: 'down' },
])

// Макет: продажи по аптекам (для графика)
const salesByPharmacy = ref([
  { name: 'Аптека №1 Центральная', amount: 892000, percent: 31 },
  { name: 'Аптека №2 Южная', amount: 756000, percent: 27 },
  { name: 'Аптека №3 Складская', amount: 634500, percent: 22 },
  { name: 'Остальные', amount: 565000, percent: 20 },
])

// Макет: продажи по дням (последние 7 дней)
const salesByDay = ref([
  { day: 'Пн', amount: 380, label: '380 тыс. ₽' },
  { day: 'Вт', amount: 420, label: '420 тыс. ₽' },
  { day: 'Ср', amount: 395, label: '395 тыс. ₽' },
  { day: 'Чт', amount: 450, label: '450 тыс. ₽' },
  { day: 'Пт', amount: 510, label: '510 тыс. ₽' },
  { day: 'Сб', amount: 480, label: '480 тыс. ₽' },
  { day: 'Вс', amount: 212, label: '212 тыс. ₽' },
])

const maxBar = Math.max(...salesByDay.value.map((d) => d.amount))

// Макет: топ препаратов по продажам
const topProducts = ref([
  { name: 'Парацетамол 500мг №20', sold: 342, revenue: 30438 },
  { name: 'Ибупрофен 200мг №20', sold: 298, revenue: 35760 },
  { name: 'Аспирин Кардио 100мг №28', sold: 215, revenue: 38700 },
  { name: 'Но-шпа 40мг №24', sold: 189, revenue: 47250 },
  { name: 'Цитрамон П №10', sold: 176, revenue: 15840 },
])
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="text-xl font-semibold text-zinc-900">Аналитика</h2>
      <p class="mt-1 text-sm text-zinc-500">Отчёты, дашборды и выгрузки по аптекам и отделам</p>
    </div>

    <!-- Ключевые показатели -->
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="card p-6 transition-shadow hover:shadow-card-hover"
      >
        <p class="text-sm font-medium text-zinc-500">{{ stat.label }}</p>
        <p class="mt-1 text-2xl font-bold tracking-tight text-zinc-900">{{ stat.value }}</p>
        <p
          class="mt-1 text-sm font-medium"
          :class="stat.trend === 'up' ? 'text-accent-600' : 'text-amber-600'"
        >
          {{ stat.change }} к прошлому месяцу
        </p>
      </div>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <!-- Продажи по дням (столбчатая диаграмма) -->
      <div class="card p-6">
        <h3 class="text-base font-semibold text-zinc-900">Продажи по дням</h3>
        <p class="mt-1 text-sm text-zinc-500">Последние 7 дней</p>
        <div class="mt-6 flex h-48 items-end justify-between gap-2">
          <div
            v-for="d in salesByDay"
            :key="d.day"
            class="flex flex-1 flex-col items-center gap-2"
          >
            <div
              class="w-full rounded-t bg-accent-500/80 transition-colors hover:bg-accent-600"
              :style="{ height: (d.amount / maxBar) * 100 + '%', minHeight: '8px' }"
              :title="d.label"
            />
            <span class="text-xs font-medium text-zinc-600">{{ d.day }}</span>
          </div>
        </div>
      </div>

      <!-- Продажи по аптекам -->
      <div class="card p-6">
        <h3 class="text-base font-semibold text-zinc-900">Выручка по аптекам</h3>
        <p class="mt-1 text-sm text-zinc-500">За текущий месяц</p>
        <ul class="mt-6 space-y-4">
          <li v-for="ph in salesByPharmacy" :key="ph.name" class="flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium text-zinc-900">{{ ph.name }}</p>
              <p class="text-xs text-zinc-500">{{ ph.amount.toLocaleString('ru-RU') }} ₽ ({{ ph.percent }}%)</p>
            </div>
            <div class="h-2 w-24 overflow-hidden rounded-full bg-zinc-100">
              <div
                class="h-full rounded-full bg-accent-500"
                :style="{ width: ph.percent + '%' }"
              />
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Топ препаратов -->
    <div class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-6 py-4 font-semibold text-zinc-900">
        Топ препаратов по продажам (месяц)
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[500px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-6 py-3 font-semibold text-zinc-700">Наименование</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Продано (шт.)</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Выручка</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr v-for="(p, i) in topProducts" :key="p.name" class="hover:bg-zinc-50/50">
              <td class="px-6 py-4">
                <span class="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 text-xs font-semibold text-zinc-600">
                  {{ i + 1 }}
                </span>
                {{ p.name }}
              </td>
              <td class="px-6 py-4 font-medium text-zinc-900">{{ p.sold }}</td>
              <td class="px-6 py-4 font-medium text-zinc-900">{{ p.revenue.toLocaleString('ru-RU') }} ₽</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Быстрые отчёты -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div class="card p-5">
        <h3 class="font-semibold text-zinc-900">Отчёт по продажам</h3>
        <p class="mt-1 text-sm text-zinc-500">Выгрузка по периоду и аптекам</p>
        <button type="button" class="btn-secondary mt-4 w-full text-sm">Сформировать</button>
      </div>
      <div class="card p-5">
        <h3 class="font-semibold text-zinc-900">Остатки на складе</h3>
        <p class="mt-1 text-sm text-zinc-500">Актуальные остатки по номенклатуре</p>
        <button type="button" class="btn-secondary mt-4 w-full text-sm">Сформировать</button>
      </div>
      <div class="card p-5">
        <h3 class="font-semibold text-zinc-900">Закупки</h3>
        <p class="mt-1 text-sm text-zinc-500">Заявки и поставки за период</p>
        <button type="button" class="btn-secondary mt-4 w-full text-sm">Сформировать</button>
      </div>
    </div>
  </div>
</template>
