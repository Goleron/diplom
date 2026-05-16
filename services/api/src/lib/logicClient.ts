import { config } from '../config/index.js'

export async function callLogic<T>(
  method: string,
  path: string,
  options?: {
    body?: unknown
    headers?: Record<string, string>
    userId?: number
    userEmail?: string
    userName?: string
    userRoleId?: number
    userRoleSlug?: string
  }
): Promise<{ status: number; data: T }> {
  const url = `${config.logicServiceUrl}/internal${path}`
  if (!config.logicServiceUrl.startsWith('http')) {
    throw new Error('LOGIC_SERVICE_URL must be http:// or https://')
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Internal-Api-Key': config.internalApiKey,
    ...options?.headers,
  }
  if (options?.userId) {
    headers['X-User-Id'] = String(options.userId)
    headers['X-User-Email'] = Buffer.from((options.userEmail ?? ''), 'utf8').toString('base64')
    headers['X-User-Name'] = Buffer.from((options.userName ?? ''), 'utf8').toString('base64')
    headers['X-User-Role-Id'] = String(options.userRoleId ?? 0)
    headers['X-User-Role-Slug'] = options.userRoleSlug ?? ''
  }
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)
  const init: RequestInit = {
    method,
    headers,
    signal: controller.signal,
  }
  if (options?.body && method !== 'GET') {
    init.body = JSON.stringify(options.body)
  }
  let res: Response
  try {
    res = await fetch(url, init)
  } catch (err) {
    clearTimeout(timeoutId)
    console.error('[API] Logic fetch failed:', url, err instanceof Error ? err.message : err)
    throw err
  }
  clearTimeout(timeoutId)
  const text = await res.text()
  let data: T
  try {
    data = text ? (JSON.parse(text) as T) : ({} as T)
  } catch {
    data = { error: text || res.statusText } as T
  }
  if (res.status >= 400) {
    const d =
      data != null && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : {}
    if (typeof d.error !== 'string' || !d.error.trim()) {
      const fallback =
        typeof d.message === 'string' && d.message.trim()
          ? String(d.message)
          : text?.trim()?.slice(0, 300) || res.statusText || 'Ошибка сервиса'
      data = { ...d, error: fallback } as T
    }
  }
  return { status: res.status, data }
}
