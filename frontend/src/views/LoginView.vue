<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { validateEmail, validatePassword } from '@/utils/validation'

const router = useRouter()
const auth = useAuthStore()
const email = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')
const emailError = ref('')
const passwordError = ref('')

function validateForm() {
  emailError.value = validateEmail(email.value)
  passwordError.value = validatePassword(password.value, 1)
  return !emailError.value && !passwordError.value
}

async function onSubmit() {
  error.value = ''
  emailError.value = ''
  passwordError.value = ''
  if (!validateForm()) return
  loading.value = true
  try {
    auth.login('demo-token', { name: email.value || 'Пользователь' })
    router.push({ name: 'dashboard' })
  } catch (e) {
    error.value = 'Ошибка входа. Проверьте данные.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-gradient-to-br from-zinc-100 via-white to-accent-50/30 px-4 py-12">
    <div class="w-full max-w-md">
      <div class="card p-8 shadow-card-hover ring-1 ring-zinc-200/50">
        <div class="mb-8 flex justify-center">
          <div
            class="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-600 text-white"
            aria-hidden="true"
          >
            <svg class="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517L6 18.089V3a1 1 0 011-1h6a1 1 0 011 1v2a1 1 0 001 1h1a1 1 0 011 1v2.5z"
              />
            </svg>
          </div>
        </div>
        <h1 class="text-center text-2xl font-bold tracking-tight text-zinc-900">
          CRM Аптека
        </h1>
        <p class="mt-2 text-center text-sm text-zinc-500">
          Войдите в информационную систему
        </p>
        <form class="mt-8 space-y-5" @submit.prevent="onSubmit">
          <div>
            <label for="email" class="block text-sm font-medium text-zinc-700">Email</label>
            <input
              id="email"
              v-model="email"
              type="email"
              autocomplete="email"
              placeholder="user@example.com"
              :class="[
                'mt-1.5 block w-full rounded-xl border bg-white px-4 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2',
                emailError
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
              ]"
              @blur="emailError = validateEmail(email)"
              @input="emailError = ''"
            />
            <p v-if="emailError" class="mt-1 text-sm text-red-600">{{ emailError }}</p>
          </div>
          <div>
            <label for="password" class="block text-sm font-medium text-zinc-700">Пароль</label>
            <input
              id="password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              placeholder="••••••••"
              :class="[
                'mt-1.5 block w-full rounded-xl border bg-white px-4 py-2.5 text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2',
                passwordError
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-zinc-300 focus:border-accent-500 focus:ring-accent-500/20',
              ]"
              @blur="passwordError = validatePassword(password, 1)"
              @input="passwordError = ''"
            />
            <p v-if="passwordError" class="mt-1 text-sm text-red-600">{{ passwordError }}</p>
          </div>
          <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
          <button type="submit" class="btn-primary w-full" :disabled="loading">
            {{ loading ? 'Вход...' : 'Войти' }}
          </button>
        </form>
        <p class="mt-6 text-center text-xs text-zinc-400">
          Демо: введите любой email и пароль для входа
        </p>
      </div>
    </div>
  </div>
</template>
