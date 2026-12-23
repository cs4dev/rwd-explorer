import { defineConfig } from '@playwright/test'

const app = (name: string, port: number) => ({ command: `npm run preview -w @rwd/${name}`, url: `http://localhost:${port}`, reuseExistingServer: true })

/** Drives the production builds, the API, the kernel and Supabase together. Run npm run build first. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'node_modules/.cache/playwright',
  fullyParallel: true,
  forbidOnly: true,
  workers: 3,
  timeout: 20_000,
  reporter: 'list',
  use: { channel: 'chrome', actionTimeout: 5_000, navigationTimeout: 10_000, baseURL: 'http://localhost:3000', viewport: { width: 1280, height: 800 }, locale: 'en-GB', trace: 'retain-on-failure' },
  // The gate starts the Docker stack first and sets this. Otherwise the local builds are served.
  webServer: process.env.EXPECT_DOCKER ? [] : [
    app('shell', 3000), app('cohorts', 3001), app('query', 3002),
    { command: 'node --env-file=.env services/api/src/main.ts', url: 'http://localhost:3003/health', reuseExistingServer: true }
  ],
  projects: [
    { name: 'sign-in', testMatch: 'sign-in.setup.ts' },
    { name: 'app', testMatch: '*.spec.ts', dependencies: ['sign-in'], use: { storageState: 'node_modules/.cache/rwd-session.json' } }
  ]
})
