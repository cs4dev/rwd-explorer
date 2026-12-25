import { expect, test, type Page } from '@playwright/test'
import pg from 'pg'
import { env } from '../setup-env.ts'

const cells = (page: Page) => page.locator('table tbody tr').evaluateAll(rows =>
  rows.map(row => [...row.children].map((cell, i) => i ? cell.textContent : cell.querySelector('a')!.textContent)))

test('AC-2: lists the six cohorts with their sizes', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('table tbody tr')).toHaveCount(6)
  expect(await cells(page)).toEqual([['Celecoxib', '1,844'], ['Diclofenac', '850'], ['GI bleed', '479'], ['NSAIDs', '2,694'], ['Ibuprofen', '1,451'], ['Naproxen', '959']])
})

test('AC-5: counts for a condition equal direct SQL', async ({ page }) => {
  const db = new pg.Client({ connectionString: `postgresql://query_reader:${env('QUERY_DB_PASSWORD')}@127.0.0.1:54322/postgres` })
  await db.connect()
  await db.query('set role authenticated')
  await db.query("select set_config('request.jwt.claims', '{\"role\":\"authenticated\"}', false)")
  await page.goto('/cohorts')
  for (const [name, concept] of [['Otitis media', 372328], ['Pneumonia', 255848]] as const) {
    const { rows } = await db.query<{ name: string, share: string }>(`
      select d.cohort_definition_name as name, count(distinct o.person_id)::text || '/' || count(distinct c.subject_id) as share
      from cohort_definition d join cohort c using (cohort_definition_id)
      left join condition_occurrence o on o.person_id = c.subject_id and o.condition_concept_id = $1
      group by d.cohort_definition_id, 1 order by d.cohort_definition_id`, [concept])
    await page.getByLabel('Condition').fill(name.toLowerCase())
    await page.getByLabel('Condition').press('Enter')
    await expect(page).toHaveURL(`/cohorts?condition=${concept}`)
    await expect(page.getByRole('columnheader', { name: `People with “${name}”` })).toBeVisible()
    const expected = rows.map(row => {
      const [part, whole] = row.share.split('/').map(Number) as [number, number]
      return [row.name, whole.toLocaleString('en'), `${part.toLocaleString('en')} (${Math.round(100 * part / whole)}%)`]
    })
    await expect.poll(() => cells(page)).toEqual(expected)
  }
  await db.end()
  await page.getByRole('button', { name: 'Clear condition' }).click()
  await expect(page.getByRole('columnheader')).toHaveCount(2)
})

test('AC-6: a cohort shows its profile, and its people page by page', async ({ page }) => {
  await page.goto('/cohorts?condition=260139')
  await page.getByRole('link', { name: 'GI bleed' }).click()
  await expect(page).toHaveURL('/cohorts/3?condition=260139')
  await expect(page.locator('.facts')).toHaveText('479people51%female38median age at entry')
  await expect(page.getByText('people with “Acute bronchitis”: 454')).toBeVisible()
  await expect(page.getByText('People 1 to 25 of 479')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Previous' })).toBeDisabled()
  const people = page.getByRole('table').nth(1).locator('tbody tr')
  await expect(people).toHaveCount(25)
  const first = await people.first().textContent()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('People 26 to 50 of 479')).toBeVisible()
  await expect.poll(() => people.first().textContent()).not.toBe(first)
  await page.goto('/cohorts/3?page=20')
  await expect(people).toHaveCount(4)
  await expect(page.getByRole('button', { name: 'Next' })).toBeDisabled()
  await page.goto('/cohorts/99')
  await expect(page.getByText('This cohort does not exist.')).toBeVisible()
})

test('AC-7: "no such condition" and "could not load" are different messages', async ({ page }) => {
  await page.goto('/cohorts?condition=372328')
  await page.getByLabel('Condition').fill('migraine')
  await expect(page.getByText('No recorded condition matches “migraine”.')).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await page.route('**/rest/v1/**', route => route.fulfill({ status: 500, json: { message: 'down' } }))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Cohorts could not be loaded.')
  await page.unroute('**/rest/v1/**')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('columnheader', { name: 'People with “Otitis media”' })).toBeVisible()
})
