<script setup>
import { ref } from 'vue'
import { validateBarcode } from '@/utils/validation'

const props = defineProps({
  pharmacyId: { type: [String, Number], default: '' },
  pharmacyName: { type: String, default: '' },
})

const barcodeInput = ref('')
const barcodeError = ref('')
const scannedItems = ref([
  { barcode: '4607011412345', name: 'Парацетамол 500мг №20', factQty: 18, systemQty: 20 },
  { barcode: '4607011456789', name: 'Ибупрофен 200мг №20', factQty: 15, systemQty: 15 },
])

function addScan() {
  barcodeError.value = validateBarcode(barcodeInput.value)
  if (barcodeError.value) return
  const code = barcodeInput.value.trim()
  scannedItems.value.push({
    barcode: code,
    name: `Товар ${code.slice(-6)}`,
    factQty: 1,
    systemQty: 0,
  })
  barcodeInput.value = ''
  barcodeError.value = ''
}

function removeItem(index) {
  scannedItems.value.splice(index, 1)
}

function submitInventory() {
  alert('Инвентаризация отправлена. (Макет — далее API для сверки остатков)')
  scannedItems.value = []
}
</script>

<template>
  <div class="space-y-6">
    <div class="card p-4">
      <label for="ph-inv-barcode" class="block text-sm font-medium text-zinc-700">Штрихкод для инвентаризации</label>
      <div class="mt-2 flex gap-2">
        <div class="min-w-0 flex-1">
          <input
            id="ph-inv-barcode"
            v-model="barcodeInput"
            type="text"
            inputmode="numeric"
            placeholder="Отсканируйте препарат (8–14 цифр)"
            :class="[
              'min-h-[48px] w-full rounded-xl border px-4 font-mono focus:outline-none focus:ring-2',
              barcodeError
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
            ]"
            @keydown.enter.prevent="addScan"
            @blur="barcodeError = validateBarcode(barcodeInput)"
            @input="barcodeError = ''"
          />
          <p v-if="barcodeError" class="mt-1 text-sm text-red-600">{{ barcodeError }}</p>
        </div>
        <button type="button" class="btn-primary min-h-[48px] shrink-0 px-6" @click="addScan">
          Добавить
        </button>
      </div>
    </div>

    <div class="card overflow-hidden">
      <div class="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
        <span class="font-semibold text-zinc-900">Позиции ({{ scannedItems.length }})</span>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn-secondary text-sm"
            :disabled="scannedItems.length === 0"
            @click="scannedItems = []"
          >
            Очистить
          </button>
          <button
            type="button"
            class="btn-primary text-sm"
            :disabled="scannedItems.length === 0"
            @click="submitInventory"
          >
            Провести инвентаризацию
          </button>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[500px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-4 py-3 font-semibold text-zinc-700">Штрихкод</th>
              <th class="px-4 py-3 font-semibold text-zinc-700">Наименование</th>
              <th class="px-4 py-3 font-semibold text-zinc-700">Факт</th>
              <th class="px-4 py-3 font-semibold text-zinc-700">В системе</th>
              <th class="px-4 py-3 font-semibold text-zinc-700 text-right">Действия</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr v-for="(item, index) in scannedItems" :key="index" class="hover:bg-zinc-50/50">
              <td class="px-4 py-3 font-mono text-zinc-600">{{ item.barcode }}</td>
              <td class="px-4 py-3 text-zinc-900">{{ item.name }}</td>
              <td class="px-4 py-3 font-medium text-zinc-900">{{ item.factQty }}</td>
              <td class="px-4 py-3 text-zinc-600">{{ item.systemQty }}</td>
              <td class="px-4 py-3 text-right">
                <button
                  type="button"
                  class="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                  @click="removeItem(index)"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="scannedItems.length === 0" class="px-4 py-8 text-center text-sm text-zinc-500">
        Отсканируйте препараты для сверки остатков
      </div>
    </div>
  </div>
</template>
