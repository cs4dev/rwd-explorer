import { expect, test, type Page } from '@playwright/test'

test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true })

/** Anything wider than the window would make the page scroll sideways or shrink. */
const fits = (page: Page) => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - screen.width)).toBeLessThanOrEqual(0)
const small = (page: Page) => page.locator('button:visible, select:visible, input.field:visible, nav a:visible').evaluateAll(all =>
  all.filter(one => one.getBoundingClientRect().height < 43.5).map(one => one.textContent))

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('AC-18: signs in by tapping, after a wrong password too', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('Password').fill('wrong')
    await page.getByRole('button', { name: 'Sign in' }).tap()
    await expect(page.getByRole('alert')).toBeVisible()
    await fits(page)
    expect(await small(page)).toEqual([])
    await page.getByLabel('Password').fill('demo-password')
    await page.getByRole('button', { name: 'Sign in' }).tap()
    await expect(page.getByRole('link', { name: 'GI bleed' })).toBeVisible()
  })
})

for (const width of [320, 390, 899]) {
  test(`AC-18: every page fits a ${width} px window, in German`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 })
    await page.addInitScript(() => localStorage.setItem('rwd-lang', 'de'))
    for (const [path, ready] of [['/cohorts?condition=260139', 'GI bleed'], ['/cohorts?condition=192671', 'GI bleed'], ['/cohorts/3', 'Häufigste Diagnosen'], ['/cohorts/analyses', 'Schmerzmittel im Verlauf'], ['/cohorts/compare', 'So wurde gerechnet'], ['/cohorts/pathways', 'Die übrigen 14 Reihenfolgen'], ['/query', 'SQL ausführen'], ['/nowhere', 'Zu den Kohorten']] as const) {
      await page.goto(path)
      await expect(page.getByText(ready).first()).toBeVisible()
      await fits(page)
      expect(await small(page)).toEqual([])
      expect(await page.locator('nav a').evaluateAll(all => all.filter(one => one.scrollWidth > one.clientWidth).map(one => one.textContent))).toEqual([])
      expect(await page.locator('.field, .sql').evaluateAll(all => all.every(one => parseFloat(getComputedStyle(one).fontSize) >= 16))).toBe(true)
    }
  })
}

test('AC-18: the menu opens, and closes when moving on', async ({ page }) => {
  await page.goto('/cohorts')
  const menu = page.getByRole('button', { name: 'Menu' }), signOut = page.getByRole('button', { name: 'Sign out' })
  await expect(signOut).toBeHidden()
  await menu.tap()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('radio', { name: 'Dark' }).tap()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await fits(page)
  await page.getByRole('link', { name: 'Query' }).tap()
  await expect(signOut).toBeHidden()
  await menu.tap()
  await signOut.tap()
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

test('AC-19: choosing a condition folds the list and shows the counts', async ({ page }) => {
  await page.goto('/cohorts')
  const choices = page.locator('.picker li:visible'), search = page.getByLabel('Condition')
  await search.fill('bronch')
  await page.getByRole('button', { name: 'Acute bronchitis' }).tap()
  await expect(choices).toHaveCount(1)
  await expect(search).toHaveValue('')
  await expect(page.getByRole('columnheader', { name: 'People with “Acute bronchitis”' })).toBeInViewport()
  await search.fill('otitis')
  await expect(choices).toHaveText([/Otitis media/])
})

test('AC-19: a draft and a wide result come into view', async ({ page }) => {
  await page.route('**/localhost:3003/capabilities', route => route.fulfill({ json: { ask: true } }))
  await page.route('**/localhost:3003/ask', route => route.fulfill({ json: { sql: 'select *\nfrom person\norder by person_id\nlimit 30', explanation: 'Lists people. '.repeat(20) } }))
  await page.goto('/query')
  await page.getByRole('button', { name: 'Run SQL' }).tap()
  await expect(page.getByRole('columnheader', { name: 'people' })).toBeInViewport({ ratio: 1 })
  await page.getByLabel('Ask Claude').fill('Who is in it?')
  await page.getByRole('button', { name: 'Draft SQL' }).tap()
  await expect(page.getByText('Drafted by Claude. Not run yet.')).toBeInViewport()
  await page.getByRole('button', { name: 'Run this SQL' }).tap()
  await expect(page.getByText(/^30 rows, in/)).toBeInViewport()
  await expect(page.getByRole('columnheader', { name: 'person_id' })).toBeInViewport()
  const box = page.getByRole('region', { name: 'Results' })
  expect(await box.evaluate(one => one.scrollWidth > one.clientWidth)).toBe(true)
  await fits(page)
})
