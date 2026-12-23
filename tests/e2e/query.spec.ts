import { expect, test, type Page } from '@playwright/test'
import pg from 'pg'
import { env } from '../setup-env.ts'

const editor = (page: Page) => page.getByRole('textbox', { name: 'SQL', exact: true })
async function run(page: Page, sql: string) {
  await page.goto('/query')
  await editor(page).fill(sql)
  await page.getByRole('button', { name: 'Run SQL' }).click()
}

test('AC-8 and AC-9: runs with the keyboard and states rows and time', async ({ page }) => {
  await page.goto('/query')
  await editor(page).fill('select gender_concept_id, count(*) as people from person group by 1 order by 1')
  await editor(page).press('ControlOrMeta+Enter')
  await expect(page.getByText(/^2 rows, in \d+\.\d s$/)).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveText(['85071321', '85321373'])
})

test('AC-8: rows appear while it runs, and Stop cancels it in the database', async ({ page }) => {
  const marker = `e2e_${Date.now()}`
  const db = new pg.Client({ connectionString: `postgresql://query_reader:${env('QUERY_DB_PASSWORD')}@127.0.0.1:54322/postgres` })
  await db.connect()
  const active = async () => (await db.query("select 1 from pg_stat_activity where state = 'active' and pid <> pg_backend_pid() and query like $1", [`%${marker}%`])).rowCount
  await run(page, `select i, repeat('x', 9000), pg_sleep(0.3) /* ${marker} */ from generate_series(1, 80) i`)
  await expect(page.getByText(/Rows so far: \d/)).toBeVisible()
  expect(await page.locator('tbody tr').count()).toBeGreaterThan(0)
  expect(await active()).toBe(1)
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText(/^Stopped\. Rows read: \d+\.$/)).toBeVisible()
  await expect.poll(active).toBe(0)
  await db.end()
})

test('AC-9: says when a result is cut off', async ({ page }) => {
  await run(page, 'select person_id, condition_start_date from condition_occurrence')
  await expect(page.getByText('This result was cut off at 1,000 rows.')).toBeVisible()
  await expect(page.getByText(/^First 1,000 rows, in/)).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(1000)
})

test('AC-10: a mistake shows the database message and keeps the SQL', async ({ page }) => {
  await run(page, 'select persn_id from person')
  await expect(page.getByRole('alert')).toContainText('The database rejected this query.')
  await expect(page.getByRole('alert')).toContainText('column "persn_id" does not exist')
  await expect(editor(page)).toHaveValue('select persn_id from person')
  await page.reload()
  await expect(editor(page)).toHaveValue('select persn_id from person')
})

test('AC-10: a write is refused by the database', async ({ page }) => {
  await run(page, 'delete from person where person_id = 6')
  await expect(page.getByRole('alert')).toContainText('Queries can only read data. Nothing was changed.')
  await run(page, 'select count(*) from person where person_id = 6')
  await expect(page.locator('tbody td')).toHaveText('1')
})

test('AC-10: a kernel or API that is down is named, and the SQL is kept', async ({ page }) => {
  await page.route('**/localhost:3003/query', route => route.fulfill({ contentType: 'application/x-ndjson', body: '{"type":"error","kind":"offline","message":""}\n' }))
  await run(page, 'select 1')
  await expect(page.getByRole('alert')).toContainText('docker compose up -d kernel')
  await page.route('**/localhost:3003/query', route => route.abort())
  await page.getByRole('button', { name: 'Run SQL' }).click()
  await expect(page.getByRole('alert')).toContainText('docker compose up -d api')
  await expect(editor(page)).toHaveValue('select 1')
})

test('AC-12: a draft is explained, marked as not run, and runs only on request', async ({ page }) => {
  const runs: string[] = []
  page.on('request', request => { if (request.url().endsWith(':3003/query')) runs.push(request.postDataJSON().sql) })
  await page.route('**/localhost:3003/capabilities', route => route.fulfill({ json: { ask: true } }))
  await page.route('**/localhost:3003/ask', route => route.fulfill({ json: { sql: 'select count(*) as people from person', explanation: 'Counts everyone.' } }))
  await page.goto('/query')
  await editor(page).fill('select 42')
  await page.getByLabel('Ask Claude').fill('How many people are there?')
  await page.getByRole('button', { name: 'Draft SQL' }).click()
  await expect(page.getByText('Drafted by Claude. Not run yet.')).toBeVisible()
  await expect(page.getByText('Counts everyone.')).toBeVisible()
  await expect(editor(page)).toHaveValue('select count(*) as people from person')
  await page.getByRole('button', { name: 'Discard draft' }).click()
  await expect(editor(page)).toHaveValue('select 42')

  await page.getByRole('button', { name: 'Draft SQL' }).click()
  await expect(page.getByRole('button', { name: 'Run this SQL' })).toBeVisible()
  expect(runs).toEqual([])
  await page.getByRole('button', { name: 'Run this SQL' }).click()
  await expect(page.locator('tbody td')).toHaveText('2694')
  await expect(page.getByText('Not run yet')).toHaveCount(0)
  expect(runs).toEqual(['select count(*) as people from person'])
})

test('AC-13: without a Claude key the helper says what it needs and SQL still runs', async ({ page }) => {
  await page.route('**/localhost:3003/capabilities', route => route.fulfill({ json: { ask: false } }))
  await run(page, 'select 1 as one')
  await expect(page.getByText('Drafting SQL from a question is not set up.')).toBeVisible()
  await expect(page.getByLabel('Ask Claude')).toBeDisabled()
  await expect(page.getByText(/^1 row, in/)).toBeVisible()
})
