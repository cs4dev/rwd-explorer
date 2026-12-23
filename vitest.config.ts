import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'services', include: ['tests/db/**/*.test.ts', 'services/api/test/**/*.test.ts'], testTimeout: 20_000 } },
      { test: { name: 'ui', include: ['packages/**/*.test.{ts,tsx}', 'apps/**/*.test.{ts,tsx}'], environment: 'jsdom',
        env: { SUPABASE_URL: 'http://db.test', SUPABASE_PUBLISHABLE_KEY: 'test', PUBLIC_API_URL: 'http://api.test', PUBLIC_COHORTS_URL: 'http://cohorts.test', PUBLIC_QUERY_URL: 'http://query.test' } } }
    ]
  }
})
