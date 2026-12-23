import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Tests use the same .env as the app. They fail, not skip, when it is missing.
const file = fileURLToPath(new URL('../.env', import.meta.url))
if (existsSync(file)) process.loadEnvFile(file)

export function env(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set. Run: npm run setup`)
  return value
}

export const demo = { email: 'demo@rwd-explorer.local', password: 'demo-password' }
