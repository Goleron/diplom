<script setup>
import { ref, computed } from 'vue'
import { validateRequired, validatePhoneRu } from '@/utils/validation'

// Макет: моковые данные для отрисовки
const mockPharmacies = ref([
  { id: 1, name: 'Аптека №1 Центральная', address: 'ул. Ленина, 15', city: 'Москва', phone: '+7 (495) 123-45-67', status: 'active', workingHours: '08:00–22:00' },
  { id: 2, name: 'Аптека №2 Южная', address: 'пр. Мира, 88', city: 'Москва', phone: '+7 (495) 234-56-78', status: 'active', workingHours: '09:00–21:00' },
  { id: 3, name: 'Аптека №3 Складская', address: 'ул. Складская, 2', city: 'Москва', phone: '+7 (495) 345-67-89', status: 'active', workingHours: '08:00–20:00' },
  { id: 4, name: 'Аптека №4 Закрыта', address: 'ул. Старая, 5', city: 'Подольск', phone: '+7 (496) 111-22-33', status: 'inactive', workingHours: '—' },
])

const searchQuery = ref('')
const statusFilter = ref('all') // all | active | inactive
const viewMode = ref('table') // table | cards
const showAddForm = ref(false)

// Форма добавления/редактирования (макет)
const form = ref({
  name: '',
  address: '',
  city: '',
  phone: '',
  status: 'active',
  workingHours: '08:00–22:00',
})

// Ошибки валидации формы аптеки
const formErrors = ref({ name: '', phone: '' })

const filteredPharmacies = computed(() => {
  let list = mockPharmacies.value
  if (statusFilter.value === 'active') list = list.filter((p) => p.status === 'active')
  if (statusFilter.value === 'inactive') list = list.filter((p) => p.status === 'inactive')
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase()
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q)
    )
  }
  return list
})

function openAdd() {
  form.value = { name: '', address: '', city: '', phone: '', status: 'active', workingHours: '08:00–22:00' }
  formErrors.value = { name: '', phone: '' }
  showAddForm.value = true
}

function closeAddForm() {
  showAddForm.value = false
}

function validatePharmacyForm() {
  formErrors.value = {
    name: validateRequired(form.value.name, 'Название'),
    phone: validatePhoneRu(form.value.phone),
  }
  return !formErrors.value.name && !formErrors.value.phone
}

function savePharmacy() {
  if (!validatePharmacyForm()) return
  // Макет: добавляем или обновляем в списке
  if (form.value.id) {
    const idx = mockPharmacies.value.findIndex((p) => p.id === form.value.id)
    if (idx >= 0) mockPharmacies.value[idx] = { ...form.value }
  } else {
    const nextId = Math.max(...mockPharmacies.value.map((p) => p.id), 0) + 1
    mockPharmacies.value.push({ id: nextId, ...form.value })
  }
  closeAddForm()
}

function editPharmacy(pharmacy) {
  form.value = { ...pharmacy }
  formErrors.value = { name: '', phone: '' }
  showAddForm.value = true
}
</script>

<template>
  <div class="space-y-6">
    <!-- Шапка -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-xl font-semibold text-zinc-900">Аптеки</h2>
        <p class="mt-1 text-sm text-zinc-500">Управление точками продаж и филиалами</p>
      </div>
      <button type="button" class="btn-primary shrink-0" @click="openAdd">
        <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
        Добавить аптеку
      </button>
    </div>

    <!-- Панель поиска и фильтров -->
    <div class="card overflow-hidden">
      <div class="flex flex-col gap-4 border-b border-zinc-200/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-1 flex-wrap items-center gap-3">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Поиск по названию, адресу, городу..."
            class="w-full min-w-[200px] max-w-sm rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm placeholder-zinc-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
          />
          <div class="flex gap-1 rounded-lg bg-zinc-100 p-1">
            <button
              type="button"
              :class="statusFilter === 'all' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
              class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              @click="statusFilter = 'all'"
            >
              Все
            </button>
            <button
              type="button"
              :class="statusFilter === 'active' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
              class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              @click="statusFilter = 'active'"
            >
              Активные
            </button>
            <button
              type="button"
              :class="statusFilter === 'inactive' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
              class="rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
              @click="statusFilter = 'inactive'"
            >
              Неактивные
            </button>
          </div>
        </div>
        <div class="flex gap-1 rounded-lg bg-zinc-100 p-1">
          <button
            type="button"
            :class="viewMode === 'table' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
            class="rounded-md p-2 text-sm transition-colors"
            title="Таблица"
            @click="viewMode = 'table'"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
          </button>
          <button
            type="button"
            :class="viewMode === 'cards' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600 hover:text-zinc-900'"
            class="rounded-md p-2 text-sm transition-colors"
            title="Карточки"
            @click="viewMode = 'cards'"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6z" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Вид: таблица -->
      <div v-if="viewMode === 'table'" class="overflow-x-auto">
        <table class="w-full min-w-[640px] text-left text-sm">
          <thead class="border-b border-zinc-200 bg-zinc-50/80">
            <tr>
              <th class="px-6 py-3 font-semibold text-zinc-700">Название</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Адрес</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Город</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Телефон</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Режим</th>
              <th class="px-6 py-3 font-semibold text-zinc-700">Статус</th>
              <th class="px-6 py-3 font-semibold text-zinc-700 text-right">Действия</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-zinc-200/80">
            <tr
              v-for="pharmacy in filteredPharmacies"
              :key="pharmacy.id"
              class="hover:bg-zinc-50/50 transition-colors"
            >
              <td class="px-6 py-4 font-medium text-zinc-900">{{ pharmacy.name }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ pharmacy.address }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ pharmacy.city }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ pharmacy.phone }}</td>
              <td class="px-6 py-4 text-zinc-600">{{ pharmacy.workingHours }}</td>
              <td class="px-6 py-4">
                <span
                  :class="pharmacy.status === 'active' ? 'bg-accent-100 text-accent-700' : 'bg-zinc-100 text-zinc-600'"
                  class="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                >
                  {{ pharmacy.status === 'active' ? 'Работает' : 'Закрыта' }}
                </span>
              </td>
              <td class="px-6 py-4 text-right">
                <div class="flex justify-end gap-2">
                  <button
                    type="button"
                    class="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                    title="Редактировать"
                    @click="editPharmacy(pharmacy)"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <router-link
                    :to="{ name: 'pharmacy-cash', params: { id: pharmacy.id } }"
                    class="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                    title="Открыть рабочее место"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </router-link>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-if="filteredPharmacies.length === 0" class="px-6 py-12 text-center text-sm text-zinc-500">
          Нет аптек по заданным фильтрам.
        </div>
      </div>

      <!-- Вид: карточки -->
      <div v-if="viewMode === 'cards'" class="p-6">
        <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div
            v-for="pharmacy in filteredPharmacies"
            :key="pharmacy.id"
            class="rounded-xl border border-zinc-200/80 bg-white p-5 shadow-card transition-shadow hover:shadow-card-hover"
          >
            <div class="flex items-start justify-between">
              <div class="min-w-0 flex-1">
                <h3 class="truncate font-semibold text-zinc-900">{{ pharmacy.name }}</h3>
                <p class="mt-1 text-sm text-zinc-500">{{ pharmacy.address }}, {{ pharmacy.city }}</p>
                <p class="mt-1 text-sm text-zinc-600">{{ pharmacy.phone }}</p>
                <p class="mt-1 text-xs text-zinc-400">{{ pharmacy.workingHours }}</p>
              </div>
              <span
                :class="pharmacy.status === 'active' ? 'bg-accent-100 text-accent-700' : 'bg-zinc-100 text-zinc-600'"
                class="shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium"
              >
                {{ pharmacy.status === 'active' ? 'Работает' : 'Закрыта' }}
              </span>
            </div>
            <div class="mt-4 flex gap-2">
              <button type="button" class="btn-secondary flex-1 text-sm" @click="editPharmacy(pharmacy)">
                Редактировать
              </button>
              <router-link
                :to="{ name: 'pharmacy-cash', params: { id: pharmacy.id } }"
                class="btn-primary flex-1 text-center text-sm"
              >
                Открыть рабочее место
              </router-link>
            </div>
          </div>
        </div>
        <div v-if="filteredPharmacies.length === 0" class="py-12 text-center text-sm text-zinc-500">
          Нет аптек по заданным фильтрам.
        </div>
      </div>
    </div>

    <!-- Макет формы: добавление/редактирование аптеки -->
    <Teleport to="body">
      <Transition name="modal">
        <div
          v-if="showAddForm"
          class="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/50 p-4"
          @click.self="closeAddForm"
        >
          <div class="card w-full max-w-lg p-6 shadow-xl" role="dialog" aria-modal="true" aria-labelledby="form-title">
            <div class="flex items-center justify-between border-b border-zinc-200 pb-4">
              <h3 id="form-title" class="text-lg font-semibold text-zinc-900">
                {{ form.id ? 'Редактировать аптеку' : 'Новая аптека' }}
              </h3>
              <button
                type="button"
                class="rounded-lg p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label="Закрыть"
                @click="closeAddForm"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form class="mt-4 space-y-4" @submit.prevent="savePharmacy">
              <div>
                <label for="ph-name" class="block text-sm font-medium text-zinc-700">Название</label>
                <input
                  id="ph-name"
                  v-model="form.name"
                  type="text"
                  required
                  placeholder="Аптека №1"
                  :class="[
                    'mt-1 w-full rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2',
                    formErrors.name
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
                  ]"
                  @blur="formErrors.name = validateRequired(form.name, 'Название')"
                  @input="formErrors.name = ''"
                />
                <p v-if="formErrors.name" class="mt-1 text-sm text-red-600">{{ formErrors.name }}</p>
              </div>
              <div>
                <label for="ph-address" class="block text-sm font-medium text-zinc-700">Адрес</label>
                <input
                  id="ph-address"
                  v-model="form.address"
                  type="text"
                  placeholder="ул. Ленина, 15"
                  class="mt-1 w-full rounded-xl border border-zinc-300 px-4 py-2 text-sm focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label for="ph-city" class="block text-sm font-medium text-zinc-700">Город</label>
                  <input
                    id="ph-city"
                    v-model="form.city"
                    type="text"
                    placeholder="Москва"
                    class="mt-1 w-full rounded-xl border border-zinc-300 px-4 py-2 text-sm focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                  />
                </div>
                <div>
                  <label for="ph-phone" class="block text-sm font-medium text-zinc-700">Телефон</label>
                  <input
                    id="ph-phone"
                    v-model="form.phone"
                    type="tel"
                    placeholder="+7 (495) 123-45-67"
                    :class="[
                      'mt-1 w-full rounded-xl border px-4 py-2 text-sm focus:outline-none focus:ring-2',
                      formErrors.phone
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                        : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
                    ]"
                    @blur="formErrors.phone = validatePhoneRu(form.phone)"
                    @input="formErrors.phone = ''"
                  />
                  <p v-if="formErrors.phone" class="mt-1 text-sm text-red-600">{{ formErrors.phone }}</p>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label for="ph-hours" class="block text-sm font-medium text-zinc-700">Режим работы</label>
                  <input
                    id="ph-hours"
                    v-model="form.workingHours"
                    type="text"
                    placeholder="08:00–22:00"
                    class="mt-1 w-full rounded-xl border border-zinc-300 px-4 py-2 text-sm focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                  />
                </div>
                <div>
                  <label class="block text-sm font-medium text-zinc-700">Статус</label>
                  <select
                    v-model="form.status"
                    class="mt-1 w-full rounded-xl border border-zinc-300 px-4 py-2 text-sm focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20"
                  >
                    <option value="active">Работает</option>
                    <option value="inactive">Закрыта</option>
                  </select>
                </div>
              </div>
              <div class="flex justify-end gap-3 border-t border-zinc-200 pt-4">
                <button type="button" class="btn-secondary" @click="closeAddForm">Отмена</button>
                <button type="submit" class="btn-primary">Сохранить</button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-active .card,
.modal-leave-active .card {
  transition: transform 0.2s ease;
}
.modal-enter-from .card,
.modal-leave-to .card {
  transform: scale(0.95);
}
</style>
