<script setup>
import { ref } from 'vue'
import { validateAmount } from '@/utils/validation'

const props = defineProps({
  pharmacyId: { type: [String, Number], default: '' },
  pharmacyName: { type: String, default: '' },
})

const amount = ref('')
const amountError = ref('')
const comment = ref('')
const encashmentHistory = ref([
  { id: 1, date: new Date(Date.now() - 86400000).toISOString(), amount: 45000, user: 'Иванова М.И.' },
  { id: 2, date: new Date(Date.now() - 2 * 86400000).toISOString(), amount: 52000, user: 'Петров А.С.' },
])

function submitEncashment() {
  amountError.value = validateAmount(amount.value)
  if (amountError.value) return
  const sum = parseFloat(amount.value.replace(/,/, '.'))
  encashmentHistory.value.unshift({
    id: Math.max(...encashmentHistory.value.map((e) => e.id), 0) + 1,
    date: new Date().toISOString(),
    amount: sum,
    user: 'Текущий пользователь',
  })
  amount.value = ''
  amountError.value = ''
  comment.value = ''
  alert(`Инкассация на сумму ${sum.toLocaleString('ru-RU')} ₽ проведена. (Макет — далее API)`)
}
</script>

<template>
  <div class="space-y-6">
    <div class="card p-6 max-w-lg">
      <h3 class="text-lg font-semibold text-zinc-900">Провести инкассацию</h3>
      <p class="mt-1 text-sm text-zinc-500">
        Укажите сумму для сдачи в кассу / инкассации.
      </p>
      <form class="mt-6 space-y-4" @submit.prevent="submitEncashment">
        <div>
          <label for="ph-enc-amount" class="block text-sm font-medium text-zinc-700">Сумма (₽)</label>
          <input
            id="ph-enc-amount"
            v-model="amount"
            type="text"
            inputmode="decimal"
            placeholder="0"
            :class="[
              'mt-1 w-full rounded-xl border px-4 py-2 text-lg focus:outline-none focus:ring-2',
              amountError
                ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
            ]"
            @blur="amountError = validateAmount(amount)"
            @input="amountError = ''"
          />
          <p v-if="amountError" class="mt-1 text-sm text-red-600">{{ amountError }}</p>
        </div>
        <div>
          <label for="ph-enc-comment" class="block text-sm font-medium text-zinc-700">Комментарий (необязательно)</label>
          <input
            id="ph-enc-comment"
            v-model="comment"
            type="text"
            placeholder="Примечание"
            class="mt-1 w-full rounded-xl border border-zinc-300 px-4 py-2 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
          />
        </div>
        <button type="submit" class="btn-primary w-full">
          Провести инкассацию
        </button>
      </form>
    </div>

    <div class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-4 py-3 font-semibold text-zinc-900">
        История инкассаций
      </div>
      <ul class="divide-y divide-zinc-200">
        <li
          v-for="enc in encashmentHistory"
          :key="enc.id"
          class="flex items-center justify-between px-4 py-3 hover:bg-zinc-50/80"
        >
          <div>
            <span class="font-medium text-zinc-900">#{{ enc.id }}</span>
            <span class="ml-2 text-zinc-500">— {{ enc.user }}</span>
            <p class="text-sm text-zinc-500">{{ new Date(enc.date).toLocaleString('ru-RU') }}</p>
          </div>
          <span class="font-semibold text-zinc-900">{{ enc.amount.toLocaleString('ru-RU') }} ₽</span>
        </li>
      </ul>
    </div>
  </div>
</template>
