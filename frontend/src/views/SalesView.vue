<script setup>
import { ref } from 'vue'

// Макет: ключевые показатели по продажам
const stats = ref([
  { label: 'Выручка за сегодня', value: '87 420 ₽', count: 42 },
  { label: 'Выручка за месяц', value: '2 847 500 ₽', count: 1247 },
  { label: 'Средний чек', value: '2 283 ₽', count: null },
  { label: 'Активных заказов', value: '12', count: null },
])

// Макет: последние заказы
const recentOrders = ref([
  { id: 2105, date: '2025-01-29 15:42', pharmacy: 'Аптека №1 Центральная', total: 1250, items: 3, status: 'completed' },
  { id: 2104, date: '2025-01-29 15:38', pharmacy: 'Аптека №2 Южная', total: 890, items: 2, status: 'completed' },
  { id: 2103, date: '2025-01-29 15:25', pharmacy: 'Аптека №1 Центральная', total: 2340, items: 5, status: 'completed' },
  { id: 2102, date: '2025-01-29 15:10', pharmacy: 'Аптека №3 Складская', total: 450, items: 1, status: 'completed' },
  { id: 2101, date: '2025-01-29 14:55', pharmacy: 'Аптека №1 Центральная', total: 1890, items: 4, status: 'cancelled' },
])

// Макет: клиенты (регулярные покупатели / карты лояльности)
const clients = ref([
  { id: 1, name: 'Петрова Елена Сергеевна', phone: '+7 (495) 111-22-33', ordersCount: 24, totalSpent: 45600 },
  { id: 2, name: 'Иванов Алексей Петрович', phone: '+7 (495) 222-33-44', ordersCount: 18, totalSpent: 32100 },
  { id: 3, name: 'Сидорова Мария Ивановна', phone: '+7 (495) 333-44-55', ordersCount: 12, totalSpent: 18900 },
  { id: 4, name: 'Козлов Дмитрий Андреевич', phone: '+7 (495) 444-55-66', ordersCount: 8, totalSpent: 12400 },
])

const orderStatusLabels = {
  completed: 'Выполнен',
  cancelled: 'Отменён',
  pending: 'В обработке',
}

const orderStatusClass = {
  completed: 'bg-accent-100 text-accent-700',
  cancelled: 'bg-zinc-100 text-zinc-600',
  pending: 'bg-amber-100 text-amber-700',
}

const activeTab = ref('orders') // orders | clients
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-xl font-semibold text-zinc-900">Продажи</h2>
        <p class="mt-1 text-sm text-zinc-500">Заказы, клиенты и выручка</p>
      </div>
      <button type="button" class="btn-primary shrink-0">
        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Новый заказ
      </button>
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
        <p v-if="stat.count !== null" class="mt-1 text-sm text-zinc-500">
          {{ stat.count }} заказов
        </p>
      </div>
    </div>

    <!-- Вкладки -->
    <div class="flex gap-1 rounded-xl bg-zinc-100 p-1">
      <button
        type="button"
        :class="activeTab === 'orders' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
        class="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        @click="activeTab = 'orders'"
      >
        Заказы
      </button>
      <button
        type="button"
        :class="activeTab === 'clients' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
        class="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        @click="activeTab = 'clients'"
      >
        Клиенты
      </button>
    </div>

    <!-- Последние заказы -->
    <div v-if="activeTab === 'orders'" class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-6 py-4 font-semibold text-zinc-900">
        Последние заказы
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[600px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-6 py-3 font-semibold text-zinc-700">№ заказа</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Дата и время</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Аптека</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Позиций</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Сумма</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Статус</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr v-for="order in recentOrders" :key="order.id" class="hover:bg-zinc-50/50">
              <td class="px-6 py-4 font-medium text-zinc-900">#{{ order.id }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ order.date }}</td>
              <td class="px-6 py-4 text-zinc-700">{{ order.pharmacy }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ order.items }}</td>
              <td class="px-6 py-4 font-medium text-zinc-900">{{ order.total.toLocaleString('ru-RU') }} ₽</td>
              <td class="px-6 py-4">
                <span
                  :class="orderStatusClass[order.status]"
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                >
                  {{ orderStatusLabels[order.status] }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Клиенты -->
    <div v-if="activeTab === 'clients'" class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-6 py-4 font-semibold text-zinc-900">
        Клиенты (карты лояльности / регулярные покупатели)
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[560px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-6 py-3 font-semibold text-zinc-700">ФИО</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Телефон</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Заказов</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Сумма покупок</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr v-for="client in clients" :key="client.id" class="hover:bg-zinc-50/50">
              <td class="px-6 py-4 font-medium text-zinc-900">{{ client.name }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ client.phone }}</td>
              <td class="px-6 py-4 text-zinc-700">{{ client.ordersCount }}</td>
              <td class="px-6 py-4 font-medium text-zinc-900">{{ client.totalSpent.toLocaleString('ru-RU') }} ₽</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
