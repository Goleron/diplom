import express from 'express'
import { internalApiKeyMiddleware } from './middleware/internalAuth.js'
import { decodeUserHeadersMiddleware } from './middleware/decodeUserHeaders.js'
import { requestLogger } from './middleware/requestLogger.js'
import { errorHandler } from './middleware/errorHandler.js'
import routes from './routes/index.js'
import { healthCheck } from './config/database.js'

const app = express()

app.use(express.json())

app.get('/internal/health', async (_req, res) => {
  let db = false
  try {
    db = await healthCheck()
  } catch {
    // db stays false
  }
  res.status(200).json({ status: 'ok', service: 'pharmacy-crm-logic', db })
})

app.use('/internal', internalApiKeyMiddleware, decodeUserHeadersMiddleware, requestLogger, routes)

app.use(errorHandler)

export default app
