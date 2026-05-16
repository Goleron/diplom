import app from './app.js'
import { config } from './config/index.js'
import { healthCheck } from './config/database.js'

async function main() {
  const ok = await healthCheck()
  if (!ok) {
    console.error('Database health check failed. Exiting.')
    process.exit(1)
  }
  app.listen(config.port, () => {
    console.log(`REST API listening on http://localhost:${config.port} (env: ${config.nodeEnv})`)
    console.log(`  Health: http://localhost:${config.port}/api/v1/health`)
    console.log(`  Auth:   POST http://localhost:${config.port}/api/v1/auth/login`)
  })
}

main().catch((err) => {
  console.error('Startup error:', err)
  process.exit(1)
})
