import app from './app.js'
import { config } from './config/index.js'

app.listen(config.port, () => {
  console.log(`API Gateway listening on http://localhost:${config.port}`)
  console.log(`  Health: http://localhost:${config.port}/api/v1/health`)
  console.log(`  Logic:  ${config.logicServiceUrl}`)
})
