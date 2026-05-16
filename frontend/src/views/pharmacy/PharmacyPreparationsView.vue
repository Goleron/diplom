<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  pharmacyId: { type: [String, Number], default: '' },
  pharmacyName: { type: String, default: '' },
})

const searchQuery = ref('')
const preparations = ref([
  { id: 1, name: 'Парацетамол 500мг №20', barcode: '4607011412345', balance: 45, unit: 'уп.', shelf: 'А-12' },
  { id: 2, name: 'Ибупрофен 200мг №20', barcode: '4607011456789', balance: 32, unit: 'уп.', shelf: 'А-15' },
  { id: 3, name: 'Аспирин Кардио 100мг №28', barcode: '4607011490123', balance: 18, unit: 'уп.', shelf: 'Б-03' },
  { id: 4, name: 'Но-шпа 40мг №24', barcode: '4607011500000', balance: 22, unit: 'уп.', shelf: 'Б-07' },
  { id: 5, name: 'Цитрамон П №10', barcode: '4607011511111', balance: 0, unit: 'уп.', shelf: 'А-20' },
])

const filteredPreparations = computed(() => {
  if (!searchQuery.value.trim()) return preparations.value
  const q = searchQuery.value.toLowerCase()
  return preparations.value.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.barcode.includes(q) ||
      (p.shelf && p.shelf.toLowerCase().includes(q))
  )
})
</script>

<template>
  <div class="space-y-6">
    <div class="card p-4">
      <label for="ph-prep-search" class="block text-sm font-medium text-zinc-700">Поиск по препаратам</label>
      <input
        id="ph-prep-search"
        v-model="searchQuery"
        type="search"
        placeholder="Название, штрихкод, полка..."
        class="mt-2 w-full max-w-md rounded-xl border border-zinc-300 px-4 py-2 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
      />
    </div>

    <div class="card overflow-hidden">
      <div class="border-b border-zinc-200 px-4 py-3 font-semibold text-zinc-900">
        Учёт препаратов в аптеке
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[600px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-4 py-3 font-semibold text-zinc-700">Наименование</th>
              <th class="px-4 py-3 font-semibold text-zinc-700">Штрихкод</th>
              <th class="px-4 py-3 font-semibold text-zinc-700">Остаток</th>
              <th class="px-4 py-3 font-semibold text-zinc-700">Ед.</th>
              <th class="px-4 py-3 font-semibold text-zinc-700">Полка</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200">
            <tr
              v-for="p in filteredPreparations"
              :key="p.id"
              class="hover:bg-zinc-50/50"
              :class="p.balance === 0 && 'bg-amber-50/50'"
            >
              <td class="px-4 py-3 font-medium text-zinc-900">{{ p.name }}</td>
              <td class="px-4 py-3 font-mono text-zinc-600">{{ p.barcode }}</td>
              <td class="px-4 py-3 font-semibold" :class="p.balance === 0 ? 'text-amber-700' : 'text-zinc-900'">
                {{ p.balance }}
              </td>
              <td class="px-4 py-3 text-zinc-600">{{ p.unit }}</td>
              <td class="px-4 py-3 text-zinc-600">{{ p.shelf }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="filteredPreparations.length === 0" class="px-4 py-8 text-center text-sm text-zinc-500">
        Нет препаратов по запросу
      </div>
    </div>
  </div>
</template>
