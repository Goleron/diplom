<script setup>
import { ref, computed } from 'vue'
import { validateBarcode } from '@/utils/validation'

const props = defineProps({
  pharmacyId: { type: [String, Number], default: '' },
  pharmacyName: { type: String, default: '' },
})

// Текущий заказ (корзина)
const cart = ref([])
const barcodeInput = ref('')
const barcodeError = ref('')
const currentOrderId = ref(null)
const ordersHistory = ref([
  { id: 1001, date: new Date().toISOString(), total: 450, status: 'completed', items: 3 },
  { id: 1000, date: new Date(Date.now() - 3600000).toISOString(), total: 1200, status: 'completed', items: 5 },
])

// Макет: справочник товаров по штрихкоду
const productsByBarcode = {
  '4607011412345': { id: 1, name: 'Парацетамол 500мг №20', price: 89, unit: 'уп.' },
  '4607011456789': { id: 2, name: 'Ибупрофен 200мг №20', price: 120, unit: 'уп.' },
  '4607011490123': { id: 3, name: 'Аспирин Кардио 100мг №28', price: 180, unit: 'уп.' },
  '4607011500000': { id: 4, name: 'Но-шпа 40мг №24', price: 250, unit: 'уп.' },
}

const cartTotal = computed(() =>
  cart.value.reduce((sum, item) => sum + item.price * item.qty, 0)
)
const cartCount = computed(() => cart.value.reduce((sum, item) => sum + item.qty, 0))

function addByBarcode() {
  barcodeError.value = validateBarcode(barcodeInput.value)
  if (barcodeError.value) return
  const code = (barcodeInput.value || '').trim()
  const product = productsByBarcode[code]
  if (product) {
    const existing = cart.value.find((p) => p.barcode === code)
    if (existing) existing.qty += 1
    else cart.value.push({ ...product, barcode: code, qty: 1 })
  } else {
    cart.value.push({
      barcode: code,
      name: `Товар ${code.slice(-6)}`,
      price: 0,
      unit: 'шт.',
      qty: 1,
    })
  }
  barcodeInput.value = ''
  barcodeError.value = ''
}

function removeFromCart(index) {
  cart.value.splice(index, 1)
}

function changeQty(index, delta) {
  const item = cart.value[index]
  item.qty = Math.max(0, item.qty + delta)
  if (item.qty <= 0) cart.value.splice(index, 1)
}

function createOrder() {
  if (cart.value.length === 0) return
  const total = cartTotal.value
  const count = cartCount.value
  currentOrderId.value = Math.max(...ordersHistory.value.map((o) => o.id), 1000) + 1
  ordersHistory.value.unshift({
    id: currentOrderId.value,
    date: new Date().toISOString(),
    total,
    status: 'completed',
    items: count,
  })
  cart.value = []
  alert(`Заказ #${currentOrderId.value} создан. Сумма: ${total} ₽. (Макет — далее вызов API)`)
}

function createReceipt() {
  if (cart.value.length === 0) return
  const total = cartTotal.value
  const count = cartCount.value
  const id = Math.max(...ordersHistory.value.map((o) => o.id), 1000) + 1
  ordersHistory.value.unshift({
    id,
    date: new Date().toISOString(),
    total,
    status: 'completed',
    items: count,
  })
  alert(`Чек #${id} сформирован. Сумма: ${total} ₽. (Макет — печать/отправка)`)
  cart.value = []
}

function cancelOrder(order) {
  if (!confirm(`Отменить заказ #${order.id}?`)) return
  const idx = ordersHistory.value.findIndex((o) => o.id === order.id)
  if (idx >= 0) ordersHistory.value.splice(idx, 1)
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-5">
    <!-- Левая колонка: сканер и корзина -->
    <div class="lg:col-span-3 space-y-4">
      <div class="card p-4">
        <label for="ph-cash-barcode" class="block text-sm font-medium text-zinc-700">Штрихкод</label>
        <div class="mt-2 flex gap-2">
          <div class="min-w-0 flex-1">
            <input
              id="ph-cash-barcode"
              v-model="barcodeInput"
              type="text"
              inputmode="numeric"
              placeholder="Отсканируйте или введите штрихкод (8–14 цифр)"
              :class="[
                'min-h-[48px] w-full rounded-xl border px-4 font-mono text-lg focus:outline-none focus:ring-2',
                barcodeError
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
              ]"
              @keydown.enter.prevent="addByBarcode"
              @blur="barcodeError = validateBarcode(barcodeInput)"
              @input="barcodeError = ''"
            />
            <p v-if="barcodeError" class="mt-1 text-sm text-red-600">{{ barcodeError }}</p>
          </div>
          <button type="button" class="btn-primary min-h-[48px] shrink-0 px-6" @click="addByBarcode">
            Добавить
          </button>
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="border-b border-zinc-200 px-4 py-3 font-semibold text-zinc-900">
          Текущая продажа ({{ cartCount }} поз.)
        </div>
        <div class="max-h-[320px] overflow-y-auto">
          <ul class="divide-y divide-zinc-200">
            <li
              v-for="(item, index) in cart"
              :key="index"
              class="flex items-center gap-4 px-4 py-3 hover:bg-zinc-50/80"
            >
              <div class="min-w-0 flex-1 font-mono text-sm text-zinc-500">{{ item.barcode }}</div>
              <div class="min-w-0 flex-[2] truncate text-zinc-900">{{ item.name }}</div>
              <div class="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                  @click="changeQty(index, -1)"
                >
                  −
                </button>
                <span class="w-8 text-center font-medium text-zinc-900">{{ item.qty }}</span>
                <button
                  type="button"
                  class="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100"
                  @click="changeQty(index, 1)"
                >
                  +
                </button>
              </div>
              <div class="w-20 text-right font-medium text-zinc-900">{{ (item.price * item.qty).toFixed(0) }} ₽</div>
              <button
                type="button"
                class="rounded-lg p-2 text-zinc-400 hover:bg-red-50 hover:text-red-600"
                title="Удалить"
                @click="removeFromCart(index)"
              >
                <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </li>
          </ul>
          <div v-if="cart.length === 0" class="px-4 py-8 text-center text-sm text-zinc-500">
            Отсканируйте товар или введите штрихкод
          </div>
        </div>
        <div class="border-t border-zinc-200 px-4 py-3 flex items-center justify-between bg-zinc-50/80">
          <span class="font-semibold text-zinc-900">Итого:</span>
          <span class="text-xl font-bold text-zinc-900">{{ cartTotal.toFixed(0) }} ₽</span>
        </div>
        <div class="flex gap-2 border-t border-zinc-200 p-4">
          <button
            type="button"
            class="btn-primary flex-1"
            :disabled="cart.length === 0"
            @click="createOrder"
          >
            Создать заказ
          </button>
          <button
            type="button"
            class="btn-secondary flex-1"
            :disabled="cart.length === 0"
            @click="createReceipt"
          >
            Сформировать чек
          </button>
        </div>
      </div>
    </div>

    <!-- Правая колонка: последние заказы и отмена -->
    <div class="lg:col-span-2 space-y-4">
      <div class="card overflow-hidden">
        <div class="border-b border-zinc-200 px-4 py-3 font-semibold text-zinc-900">
          Последние заказы / чеки
        </div>
        <ul class="max-h-[400px] divide-y divide-zinc-200 overflow-y-auto">
          <li
            v-for="order in ordersHistory"
            :key="order.id"
            class="flex items-center justify-between gap-4 px-4 py-3 hover:bg-zinc-50/80"
          >
            <div>
              <span class="font-medium text-zinc-900">#{{ order.id }}</span>
              <span class="ml-2 text-sm text-zinc-500">{{ order.items }} поз.</span>
              <p class="text-sm text-zinc-500">
                {{ new Date(order.date).toLocaleString('ru-RU') }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <span class="font-semibold text-zinc-900">{{ order.total }} ₽</span>
              <button
                type="button"
                class="rounded-lg px-2 py-1 text-sm text-amber-600 hover:bg-amber-50"
                title="Отменить заказ"
                @click="cancelOrder(order)"
              >
                Отменить
              </button>
            </div>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
