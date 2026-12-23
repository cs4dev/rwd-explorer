import { readConfig } from './config.ts'
import { createServer } from './server.ts'

const config = readConfig(process.env)
const app = await createServer(config)
await app.listen({ port: config.API_PORT, host: config.API_HOST })

for (const signal of ['SIGINT', 'SIGTERM'] as const) process.once(signal, () => { void app.close().then(() => process.exit(0)) })
