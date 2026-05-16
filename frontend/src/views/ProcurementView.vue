<script setup>
import { ref, computed } from 'vue'

// Макет: поставщики
const suppliers = ref([
  { id: 1, name: 'ООО «ФармСнаб»', inn: '7707123456', phone: '+7 (495) 111-22-33', contact: 'Иванов П.С.', ordersCount: 12 },
  { id: 2, name: 'АО «МедТех»', inn: '7707987654', phone: '+7 (495) 222-33-44', contact: 'Петрова М.И.', ordersCount: 8 },
  { id: 3, name: 'ИП Сидоров', inn: '7705123456', phone: '+7 (495) 333-44-55', contact: 'Сидоров А.В.', ordersCount: 5 },
])

// Макет: заявки на закупку
const purchaseOrders = ref([
  { id: 1001, supplier: 'ООО «ФармСнаб»', date: '2025-01-28', status: 'confirmed', total: 145600, items: 24 },
  { id: 1002, supplier: 'АО «МедТех»', date: '2025-01-27', status: 'pending', total: 89200, items: 18 },
  { id: 1003, supplier: 'ООО «ФармСнаб»', date: '2025-01-26', status: 'delivered', total: 234100, items: 32 },
  { id: 1004, supplier: 'ИП Сидоров', date: '2025-01-25', status: 'cancelled', total: 15600, items: 5 },
])

// Макет: последние поставки
const deliveries = ref([
  { id: 501, orderId: 1003, supplier: 'ООО «ФармСнаб»', date: '2025-01-29', status: 'received' },
  { id: 502, orderId: 1002, supplier: 'АО «МедТех»', date: '—', status: 'expected' },
])

const statusLabels = {
  pending: 'На согласовании',
  confirmed: 'Подтверждена',
  delivered: 'Поставлена',
  cancelled: 'Отменена',
  received: 'Принята',
  expected: 'Ожидается',
}

const statusClass = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-accent-100 text-accent-700',
  delivered: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-zinc-100 text-zinc-600',
  received: 'bg-accent-100 text-accent-700',
  expected: 'bg-zinc-100 text-zinc-600',
}

const activeTab = ref('orders') // orders | suppliers | deliveries
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-xl font-semibold text-zinc-900">Закупки</h2>
        <p class="mt-1 text-sm text-zinc-500">Поставщики, заявки и поставки</p>
      </div>
      <button type="button" class="btn-primary shrink-0">
        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Новая заявка
      </button>
    </div>

    <!-- Вкладки -->
    <div class="flex gap-1 rounded-xl bg-zinc-100 p-1">
      <button
        type="button"
        :class="activeTab === 'orders' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
        class="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        @click="activeTab = 'orders'"
      >
        Заявки
      </button>
      <button
        type="button"
        :class="activeTab === 'suppliers' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
        class="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        @click="activeTab = 'suppliers'"
      >
        Поставщики
      </button>
      <button
        type="button"
        :class="activeTab === 'deliveries' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
        class="rounded-lg px-4 py-2.5 text-sm font-medium transition-colors"
        @click="activeTab = 'deliveries'"
      >
        Поставки
      </button>
    </div>

    <!-- Заявки на закупку -->
    <div v-if="activeTab === 'orders'" class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-6 py-4 font-semibold text-zinc-900">
        Заявки на закупку
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[600px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-6 py-3 font-semibold text-zinc-700">№</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Поставщик</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Дата</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Позиций</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Сумма</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Статус</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr v-for="order in purchaseOrders" :key="order.id" class="hover:bg-zinc-50/50">
              <td class="px-6 py-4 font-medium text-zinc-900">#{{ order.id }}</td>
              <td class="px-6 py-4 text-zinc-700">{{ order.supplier }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ order.date }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ order.items }}</td>
              <td class="px-6 py-4 font-medium text-zinc-900">{{ order.total.toLocaleString('ru-RU') }} ₽</td>
              <td class="px-6 py-4">
                <span
                  :class="statusClass[order.status]"
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                >
                  {{ statusLabels[order.status] }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Поставщики -->
    <div v-if="activeTab === 'suppliers'" class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-6 py-4 font-semibold text-zinc-900">
        Поставщики
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[560px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-6 py-3 font-semibold text-zinc-700">Название</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">ИНН</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Контакт</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Телефон</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Заказов</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr v-for="s in suppliers" :key="s.id" class="hover:bg-zinc-50/50">
              <td class="px-6 py-4 font-medium text-zinc-900">{{ s.name }}</td>
              <td class="px-6 py-4 font-mono text-zinc-600">{{ s.inn }}</td>
              <td class="px-6 py-4 text-zinc-700">{{ s.contact }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ s.phone }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ s.ordersCount }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Поставки -->
    <div v-if="activeTab === 'deliveries'" class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-6 py-4 font-semibold text-zinc-900">
        Последние поставки
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[500px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-6 py-3 font-semibold text-zinc-700">№ поставки</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Заявка</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Поставщик</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Дата</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Статус</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr v-for="d in deliveries" :key="d.id" class="hover:bg-zinc-50/50">
              <td class="px-6 py-4 font-medium text-zinc-900">#{{ d.id }}</td>
              <td class="px-6 py-4 text-zinc-600">#{{ d.orderId }}</td>
              <td class="px-6 py-4 text-zinc-700">{{ d.supplier }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ d.date }}</td>
              <td class="px-6 py-4">
                <span
                  :class="statusClass[d.status]"
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                >
                  {{ statusLabels[d.status] }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
