<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  pharmacyId: { type: [String, Number], default: '' },
  pharmacyName: { type: String, default: '' },
})

// Макет: текущая смена и сотрудники на смене
const shiftActive = ref(true)
const shiftStart = ref(new Date(Date.now() - 4 * 3600000).toISOString())
const employeesOnShift = ref([
  { id: 1, name: 'Иванова М.И.', role: 'Провизор', startedAt: new Date(Date.now() - 4 * 3600000).toISOString() },
  { id: 2, name: 'Петров А.С.', role: 'Фармацевт', startedAt: new Date(Date.now() - 2 * 3600000).toISOString() },
])
const availableEmployees = ref([
  { id: 3, name: 'Сидорова Е.В.', role: 'Фармацевт' },
  { id: 4, name: 'Козлов Д.П.', role: 'Провизор' },
])

function startShift() {
  shiftActive.value = true
  shiftStart.value = new Date().toISOString()
  alert('Смена открыта. (Макет — далее API)')
}

function endShift() {
  if (!confirm('Закрыть смену? Все сотрудники будут сняты с учёта.')) return
  shiftActive.value = false
  employeesOnShift.value = []
  alert('Смена закрыта. (Макет — далее API)')
}

function addToShift(emp) {
  employeesOnShift.value.push({
    ...emp,
    startedAt: new Date().toISOString(),
  })
  availableEmployees.value = availableEmployees.value.filter((e) => e.id !== emp.id)
}

function removeFromShift(emp) {
  employeesOnShift.value = employeesOnShift.value.filter((e) => e.id !== emp.id)
  availableEmployees.value.push({ id: emp.id, name: emp.name, role: emp.role })
}
</script>

<template>
  <div class="space-y-6">
    <div class="card p-6">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 class="text-lg font-semibold text-zinc-900">Текущая смена</h3>
          <p class="mt-1 text-sm text-zinc-500">
            {{ shiftActive ? 'Смена открыта' : 'Смена закрыта' }} —
            {{ shiftActive ? new Date(shiftStart).toLocaleString('ru-RU') : '—' }}
          </p>
        </div>
        <div class="flex gap-2">
          <button
            v-if="!shiftActive"
            type="button"
            class="btn-primary"
            @click="startShift"
          >
            Открыть смену
          </button>
          <button
            v-else
            type="button"
            class="btn-secondary border-amber-200 text-amber-700 hover:bg-amber-50"
            @click="endShift"
          >
            Закрыть смену
          </button>
        </div>
      </div>
    </div>

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="card overflow-hidden">
        <div class="border-b border-zinc-200 px-4 py-3 font-semibold text-zinc-900">
          На смене ({{ employeesOnShift.length }})
        </div>
        <ul class="divide-y divide-zinc-200">
          <li
            v-for="emp in employeesOnShift"
            :key="emp.id"
            class="flex items-center justify-between px-4 py-3"
          >
            <div>
              <p class="font-medium text-zinc-900">{{ emp.name }}</p>
              <p class="text-sm text-zinc-500">{{ emp.role }} — с {{ new Date(emp.startedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) }}</p>
            </div>
            <button
              v-if="shiftActive"
              type="button"
              class="rounded-lg px-3 py-1.5 text-sm text-amber-600 hover:bg-amber-50"
              @click="removeFromShift(emp)"
            >
              Снять смену
            </button>
          </li>
        </ul>
        <div v-if="employeesOnShift.length === 0" class="px-4 py-8 text-center text-sm text-zinc-500">
          Нет сотрудников на смене
        </div>
      </div>

      <div class="card overflow-hidden">
        <div class="border-b border-zinc-200 px-4 py-3 font-semibold text-zinc-900">
          Выход на смену
        </div>
        <p class="px-4 py-2 text-sm text-zinc-500">
          Выберите сотрудника для выхода на смену в этой аптеке.
        </p>
        <ul class="divide-y divide-zinc-200">
          <li
            v-for="emp in availableEmployees"
            :key="emp.id"
            class="flex items-center justify-between px-4 py-3"
          >
            <div>
              <p class="font-medium text-zinc-900">{{ emp.name }}</p>
              <p class="text-sm text-zinc-500">{{ emp.role }}</p>
            </div>
            <button
              type="button"
              class="btn-primary text-sm"
              :disabled="!shiftActive"
              @click="addToShift(emp)"
            >
              Выйти на смену
            </button>
          </li>
        </ul>
        <div v-if="availableEmployees.length === 0" class="px-4 py-6 text-center text-sm text-zinc-500">
          Все доступные сотрудники уже на смене или список пуст
        </div>
      </div>
    </div>
  </div>
</template>
