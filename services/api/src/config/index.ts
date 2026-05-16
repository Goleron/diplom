import 'dotenv/config'

const isDev = (process.env.NODE_ENV ?? 'development') === 'development'

function env(key: string, devDefault?: string): string {
  const value = process.env[key]
  if (value) return value
  if (isDev && devDefault !== undefined) return devDefault
  throw new Error(`Missing required env variable: ${key}`)
}

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  logicServiceUrl: (process.env.LOGIC_SERVICE_URL ?? 'http://127.0.0.1:3001').replace(/\/$/, ''),
  internalApiKey: env('INTERNAL_API_KEY', 'dev-internal-key'),
  jwt: {
    secret: env('JWT_SECRET', 'dev-secret-change-in-production-min-32'),
    expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
  },
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173').split(',').map((s) => s.trim()),
} as const
