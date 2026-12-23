import { expect, test } from '@playwright/test'

test('AC-4: a wrong password is explained and kept, the demo account signs in', async ({ page, context }) => {
  await page.goto('/')
  const password = page.getByLabel('Password')
  await expect(page.getByLabel('Email')).toHaveValue('demo@rwd-explorer.local')
  await password.fill('wrong')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.')
  await expect(password).toHaveValue('wrong')

  await password.fill('demo-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL('/cohorts')
  await expect(page.getByRole('heading', { name: 'Cohorts' })).toBeVisible()
  await context.storageState({ path: 'node_modules/.cache/rwd-session.json' })
})
