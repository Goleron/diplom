const API_URL = import.meta.env.VITE_API_URL ?? ''

function getToken(): string | null {
  return localStorage.getItem('token')
}

export async function api<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>),
  }
  if (token) headers['Authorization'] = `Bearer ${token}`

  const url = API_URL ? `${API_URL}/api/v1${path}` : `/api/v1${path}`
  let res: Response
  try {
    res = await fetch(url, { ...options, headers })
  } catch (err) {
    const msg =
      err instanceof TypeError && (err.message === 'Failed to fetch' || err.message.includes('fetch'))
        ? 'Не удалось подключиться к серверу. Запустите API (порт 3000) и Logic (порт 3001), затем обновите страницу.'
        : err instanceof Error
          ? err.message
          : 'Ошибка сети'
    throw new Error(msg)
  }
  const text = await res.text()
  let data: Record<string, unknown> = {}
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>
    } catch {
      data = { error: text || res.statusText }
    }
  }
  if (!res.ok) {
    const msg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : typeof data.message === 'string' && data.message.trim()
          ? data.message
          : res.statusText
    throw new Error(msg)
  }
  return data as T
}

export function setToken(token: string) {
  localStorage.setItem('token', token)
}

export function clearToken() {
  localStorage.removeItem('token')
}

export interface LoginResponse {
  token: string
  user: { id: number; email: string; fullName: string; roleId: number; roleSlug: string }
}
