import { expect, test, type Page } from '@playwright/test'

/** Serves an entry file with other content, as after a release. */
const release = (page: Page, address: string) => page.route(address, async route => {
  const answer = await route.fetch()
  await route.fulfill({ response: answer, body: `${await answer.text()}\n// released` })
})

test('AC-17: a release of Cohorts is offered, and Reload keeps the filter', async ({ page }) => {
  await page.clock.install()
  await page.goto('/cohorts?condition=260139')
  await expect(page.getByRole('link', { name: 'GI bleed' })).toBeVisible()
  await page.clock.runFor(61_000)
  await expect(page.getByRole('button', { name: 'Reload' })).toHaveCount(0)
  await release(page, '**/localhost:3001/remoteEntry.js*')
  await page.clock.runFor(61_000)
  await expect(page.getByText('A new version of Cohorts is available.')).toBeVisible()
  await page.getByRole('button', { name: 'Reload' }).click()
  await expect(page.getByRole('columnheader', { name: 'People with “Acute bronchitis”' })).toBeVisible()
  await page.clock.runFor(61_000)
  await expect(page.getByRole('button', { name: 'Reload' })).toHaveCount(0)
})

test('AC-17: Later leaves query results alone, and Reload keeps the SQL', async ({ page }) => {
  await page.clock.install()
  await page.goto('/query')
  const sql = page.getByRole('textbox', { name: 'SQL', exact: true })
  await sql.fill('select count(*) as everyone from person')
  await page.getByRole('button', { name: 'Run SQL' }).click()
  await expect(page.getByRole('cell', { name: '2694' })).toBeVisible()
  await release(page, '**/localhost:3000/index.html')
  await page.clock.runFor(61_000)
  await expect(page.getByText('A new version of RWD Explorer is available.')).toBeVisible()
  await page.getByRole('button', { name: 'Later' }).click()
  await page.clock.runFor(61_000)
  await expect(page.getByRole('button', { name: 'Reload' })).toHaveCount(0)
  await expect(page.getByRole('cell', { name: '2694' })).toBeVisible()
  await page.reload()
  await expect(sql).toHaveValue('select count(*) as everyone from person')
})
