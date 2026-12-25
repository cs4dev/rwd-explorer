import { expect, test } from '@playwright/test'

const servers = { cohorts: '**/localhost:3001/**', query: '**/localhost:3002/**' }

test('AC-11: Query works while the Cohorts app is down, and Try again brings it back', async ({ page }) => {
  await page.route(servers.cohorts, route => route.abort())
  await page.goto('/cohorts')
  await expect(page.getByRole('alert')).toContainText('The Cohorts app did not load.')
  await expect(page.getByRole('alert')).toContainText('docker compose up -d cohorts')
  await page.getByRole('link', { name: 'Query' }).click()
  await page.getByRole('button', { name: 'Run SQL' }).click()
  await expect(page.getByText(/^80 rows, in/)).toBeVisible()
  await page.getByRole('link', { name: 'Cohorts' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.unroute(servers.cohorts)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('link', { name: 'GI bleed' })).toBeVisible()
})

test('AC-11: Cohorts works while the Query app is down', async ({ page }) => {
  await page.route(servers.query, route => route.abort())
  await page.goto('/query')
  await expect(page.getByRole('alert')).toContainText('The Query app did not load.')
  await page.getByRole('link', { name: 'Cohorts' }).click()
  await expect(page.getByRole('link', { name: 'GI bleed' })).toBeVisible()
})

test('AC-11: each micro-frontend also runs by itself', async ({ page }) => {
  await page.goto('http://localhost:3001/')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByRole('link', { name: 'GI bleed' }).click()
  await expect(page).toHaveURL('http://localhost:3001/3')
  await page.reload()
  await expect(page.getByText('median age at entry')).toBeVisible()
  await page.goto('http://localhost:3002/')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByRole('button', { name: 'Run SQL' }).click()
  await expect(page.getByText(/^80 rows, in/)).toBeVisible()
})

test('unknown addresses, back button and page titles (RULES R8)', async ({ page }) => {
  await page.goto('/nowhere')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
  await page.getByRole('link', { name: 'Go to cohorts' }).click()
  await expect(page).toHaveTitle('Cohorts · RWD Explorer')
  await page.getByRole('link', { name: 'NSAIDs' }).click()
  await expect(page.getByRole('heading', { name: 'NSAIDs' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('link', { name: 'NSAIDs' })).toBeVisible()
})

test('AC-15: the theme can be chosen and is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/cohorts')
  const html = page.locator('html')
  await expect(html).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('radio', { name: 'Light' }).check()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await page.reload()
  await expect(html).toHaveAttribute('data-theme', 'light')
  await page.getByRole('radio', { name: 'System' }).check()
  await expect(html).toHaveAttribute('data-theme', 'dark')
})

test('AC-16: the language can be chosen, is remembered, and reaches both micro-frontends', async ({ page }) => {
  await page.goto('/cohorts?condition=260139')
  await page.getByLabel('Language').selectOption('de')
  await expect(page.getByRole('heading', { name: 'Kohorten' })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: 'Personen mit „Acute bronchitis“' })).toBeVisible()
  await expect(page.getByRole('row', { name: 'NSAIDs' })).toContainText('2.694')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await page.reload()
  await page.getByRole('link', { name: 'Abfrage' }).click()
  await expect(page.getByRole('button', { name: 'SQL ausführen' })).toBeVisible()
  await page.getByLabel('Sprache').selectOption('es')
  await expect(page.getByRole('button', { name: 'Ejecutar SQL' })).toBeVisible()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible()
})

test('signing out leaves nothing readable', async ({ page }) => {
  await page.goto('/cohorts')
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await page.goto('/cohorts/3')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

test('a session the server rejects leads back to sign-in, and the filter is kept', async ({ page }) => {
  await page.goto('/cohorts?condition=260139')
  await expect(page.getByRole('link', { name: 'GI bleed' })).toBeVisible()
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find(name => name.endsWith('-auth-token'))!
    const session = JSON.parse(localStorage.getItem(key)!) as { access_token: string }
    const [header, payload] = session.access_token.split('.')
    localStorage.setItem(key, JSON.stringify({ ...session, access_token: `${header}.${payload}.${'A'.repeat(86)}` }))
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('columnheader', { name: 'People with “Acute bronchitis”' })).toBeVisible()
})
