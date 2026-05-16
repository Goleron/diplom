<script setup>
import { ref, computed } from 'vue'
import { validateBarcode } from '@/utils/validation'

// Макет: тип операции (приход / расход / инвентаризация)
const operationType = ref('receipt') // receipt | issue | inventory

// Макет: список отсканированных позиций
const scannedItems = ref([
  { barcode: '4607011412345', name: 'Парацетамол 500мг №20', qty: 10, unit: 'уп.' },
  { barcode: '4607011456789', name: 'Ибупрофен 200мг №20', qty: 5, unit: 'уп.' },
  { barcode: '4607011490123', name: 'Аспирин Кардио 100мг №28', qty: 3, unit: 'уп.' },
])

// Макет: последние документы по складу (для наглядности)
const recentDocuments = ref([
  { id: 301, type: 'Приход', date: '2025-01-29 14:20', positions: 12, status: 'Проведён' },
  { id: 302, type: 'Расход', date: '2025-01-29 11:05', positions: 8, status: 'Проведён' },
  { id: 303, type: 'Инвентаризация', date: '2025-01-28 18:00', positions: 45, status: 'Проведён' },
])

const totalQty = computed(() =>
  scannedItems.value.reduce((sum, item) => sum + item.qty, 0)
)

const barcodeInput = ref('')
const barcodeError = ref('')
const currentBarcode = ref('')

const operationLabels = {
  receipt: 'Приход',
  issue: 'Расход',
  inventory: 'Инвентаризация',
}

const operationDescriptions = {
  receipt: 'Сканируйте товары для приёмки на склад',
  issue: 'Сканируйте товары для отпуска со склада',
  inventory: 'Сканируйте товары для сверки остатков',
}

function setOperation(type) {
  operationType.value = type
  scannedItems.value = []
}

function onBarcodeSubmit() {
  barcodeError.value = validateBarcode(barcodeInput.value || currentBarcode.value)
  if (barcodeError.value) return
  const code = (barcodeInput.value || currentBarcode.value).trim()
  scannedItems.value.push({
    barcode: code,
    name: `Товар по штрихкоду ${code.slice(-6)}`,
    qty: 1,
    unit: 'шт.',
  })
  barcodeInput.value = ''
  currentBarcode.value = ''
  barcodeError.value = ''
}

function removeItem(index) {
  scannedItems.value.splice(index, 1)
}

function clearAll() {
  scannedItems.value = []
  barcodeInput.value = ''
  currentBarcode.value = ''
}

function submitDocument() {
  // Макет: "отправить документ"
  alert(`Макет: отправка документа «${operationLabels[operationType.value]}` + (scannedItems.value.length ? `» (${scannedItems.value.length} позиций)` : '»') + '. Позже здесь будет вызов API.')
}
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-6">
    <!-- Сводка по текущему документу и последние документы -->
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div class="card p-4">
        <p class="text-sm font-medium text-zinc-500">Текущий документ</p>
        <p class="mt-1 text-2xl font-bold text-zinc-900">{{ scannedItems.length }} поз.</p>
        <p class="mt-0.5 text-sm text-zinc-600">Всего единиц: {{ totalQty }}</p>
      </div>
      <div class="card p-4 sm:col-span-2">
        <p class="text-sm font-medium text-zinc-500">Последние документы по складу</p>
        <ul class="mt-2 space-y-2">
          <li
            v-for="doc in recentDocuments"
            :key="doc.id"
            class="flex items-center justify-between rounded-lg border border-zinc-200/80 bg-zinc-50/50 px-3 py-2 text-sm"
          >
            <span class="font-medium text-zinc-900">#{{ doc.id }} — {{ doc.type }}</span>
            <span class="text-zinc-500">{{ doc.date }}</span>
            <span class="text-zinc-600">{{ doc.positions }} поз. · {{ doc.status }}</span>
          </li>
        </ul>
      </div>
    </div>

    <!-- Выбор операции: три крупные кнопки (удобно для ТСД) -->
    <div class="grid gap-4 sm:grid-cols-3">
      <button
        type="button"
        :class="operationType === 'receipt' ? 'ring-2 ring-accent-500 ring-offset-2 bg-accent-600 text-white' : 'bg-white text-zinc-700 hover:bg-zinc-50 border border-zinc-200'"
        class="flex flex-col items-center gap-2 rounded-2xl p-6 text-center shadow-card transition-all"
        @click="setOperation('receipt')"
      >
        <div
          :class="operationType === 'receipt' ? 'bg-white/20 text-white' : 'bg-accent-100 text-accent-600'"
          class="flex h-14 w-14 items-center justify-center rounded-2xl"
        >
          <svg class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        </div>
        <span class="text-lg font-semibold">Приход</span>
        <span :class="operationType === 'receipt' ? 'text-white/80' : 'text-zinc-500'" class="text-sm">Приёмка на склад</span>
      </button>
      <button
        type="button"
        :class="operationType === 'issue' ? 'ring-2 ring-accent-500 ring-offset-2 bg-accent-600 text-white' : 'bg-white text-zinc-700 hover:bg-zinc-50 border border-zinc-200'"
        class="flex flex-col items-center gap-2 rounded-2xl p-6 text-center shadow-card transition-all"
        @click="setOperation('issue')"
      >
        <div
          :class="operationType === 'issue' ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-600'"
          class="flex h-14 w-14 items-center justify-center rounded-2xl"
        >
          <svg class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 12H4" />
          </svg>
        </div>
        <span class="text-lg font-semibold">Расход</span>
        <span :class="operationType === 'issue' ? 'text-white/80' : 'text-zinc-500'" class="text-sm">Отпуск со склада</span>
      </button>
      <button
        type="button"
        :class="operationType === 'inventory' ? 'ring-2 ring-accent-500 ring-offset-2 bg-accent-600 text-white' : 'bg-white text-zinc-700 hover:bg-zinc-50 border border-zinc-200'"
        class="flex flex-col items-center gap-2 rounded-2xl p-6 text-center shadow-card transition-all"
        @click="setOperation('inventory')"
      >
        <div
          :class="operationType === 'inventory' ? 'bg-white/20 text-white' : 'bg-violet-100 text-violet-600'"
          class="flex h-14 w-14 items-center justify-center rounded-2xl"
        >
          <svg class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        </div>
        <span class="text-lg font-semibold">Инвентаризация</span>
        <span :class="operationType === 'inventory' ? 'text-white/80' : 'text-zinc-500'" class="text-sm">Сверка остатков</span>
      </button>
    </div>

    <!-- Текущая операция и описание -->
    <div class="rounded-2xl border border-zinc-200 bg-white p-4 shadow-card">
      <h2 class="text-lg font-semibold text-zinc-900">{{ operationLabels[operationType] }}</h2>
      <p class="mt-1 text-sm text-zinc-500">{{ operationDescriptions[operationType] }}</p>
    </div>

    <!-- Поле ввода штрихкода (крупное, для ТСД) -->
    <div class="rounded-2xl border border-zinc-200 bg-white p-6 shadow-card">
      <label for="tsd-barcode" class="block text-sm font-medium text-zinc-700">Штрихкод</label>
      <div class="mt-2 flex gap-3">
        <div class="min-w-0 flex-1">
          <input
            id="tsd-barcode"
            v-model="barcodeInput"
            type="text"
            inputmode="numeric"
            placeholder="Отсканируйте или введите штрихкод (8–14 цифр)"
            :class="[
              'min-h-[52px] w-full rounded-xl border-2 px-4 text-lg font-mono placeholder-zinc-400 focus:outline-none focus:ring-2',
              barcodeError
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
            ]"
            autofocus
            @keydown.enter.prevent="onBarcodeSubmit"
            @blur="barcodeError = validateBarcode(barcodeInput)"
            @input="barcodeError = ''"
          />
          <p v-if="barcodeError" class="mt-1 text-sm text-red-600">{{ barcodeError }}</p>
        </div>
        <button
          type="button"
          class="btn-primary min-h-[52px] shrink-0 px-6 text-base"
          @click="onBarcodeSubmit"
        >
          Добавить
        </button>
      </div>
    </div>

    <!-- Список отсканированных позиций -->
    <div class="rounded-2xl border border-zinc-200 bg-white shadow-card">
      <div class="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
        <h3 class="text-base font-semibold text-zinc-900">Позиции ({{ scannedItems.length }})</h3>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn-secondary text-sm"
            :disabled="scannedItems.length === 0"
            @click="clearAll"
          >
            Очистить
          </button>
          <button
            type="button"
            class="btn-primary text-sm"
            :disabled="scannedItems.length === 0"
            @click="submitDocument"
          >
            Отправить
          </button>
        </div>
      </div>
      <div class="max-h-[320px] overflow-y-auto">
        <ul class="divide-y divide-zinc-200">
          <li
            v-for="(item, index) in scannedItems"
            :key="index"
            class="flex items-center gap-4 px-6 py-4 hover:bg-zinc-50/80"
          >
            <div class="min-w-0 flex-1 font-mono text-sm text-zinc-500">{{ item.barcode }}</div>
            <div class="min-w-0 flex-[2] truncate font-medium text-zinc-900">{{ item.name }}</div>
            <div class="flex shrink-0 items-center gap-2">
              <span class="rounded-lg bg-zinc-100 px-2 py-1 text-sm font-medium text-zinc-700">
                {{ item.qty }} {{ item.unit }}
              </span>
              <button
                type="button"
                class="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                title="Удалить"
                @click="removeItem(index)"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </li>
        </ul>
        <div v-if="scannedItems.length === 0" class="px-6 py-12 text-center text-sm text-zinc-500">
          Отсканируйте первый товар
        </div>
      </div>
    </div>
  </div>
</template>
