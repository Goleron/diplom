<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()
const menuOpen = ref(false)

const userName = computed(() => auth.user?.name ?? 'Пользователь')

function logout() {
  auth.logout()
  menuOpen.value = false
  router.push({ name: 'login' })
}

function onDocumentClick(e) {
  if (!e.target.closest('[data-user-menu]')) menuOpen.value = false
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onUnmounted(() => document.removeEventListener('click', onDocumentClick))
</script>

<template>
  <header
    class="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-zinc-200/80 bg-white/80 px-4 backdrop-blur-sm lg:px-8"
  >
    <div class="flex min-w-0 flex-1 items-center gap-4">
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700 lg:hidden"
        aria-label="Открыть меню"
      >
        <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-lg font-semibold text-zinc-900">
          {{ $route.meta.title ?? 'Главная' }}
        </h1>
        <p class="truncate text-sm text-zinc-500">
          {{ new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }) }}
        </p>
      </div>
    </div>
    <div class="relative flex items-center gap-2">
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-100 hover:text-zinc-700"
        aria-label="Уведомления"
      >
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
      </button>
      <button
        type="button"
        data-user-menu
        @click="menuOpen = !menuOpen"
        class="flex items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-accent-500"
        aria-expanded="menuOpen"
        aria-haspopup="true"
      >
        <div
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-100 text-accent-700 font-semibold"
        >
          {{ userName.charAt(0).toUpperCase() }}
        </div>
        <span class="hidden max-w-[120px] truncate text-sm font-medium text-zinc-700 sm:block">
          {{ userName }}
        </span>
        <svg
          class="h-4 w-4 shrink-0 text-zinc-500 transition-transform"
          :class="menuOpen && 'rotate-180'"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <Transition name="dropdown">
        <div
          v-if="menuOpen"
          data-user-menu
          class="absolute right-0 top-full z-50 mt-2 w-48 origin-top-right rounded-xl border border-zinc-200 bg-white py-1 shadow-lg focus:outline-none"
          role="menu"
        >
          <button
            type="button"
            @click="logout"
            class="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
            role="menuitem"
          >
            <svg class="h-4 w-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
            Выйти
          </button>
        </div>
      </Transition>
    </div>
  </header>
</template>

<style scoped>
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.1s ease, transform 0.1s ease;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: scale(0.95);
}
</style>
