import { createClient } from '@supabase/supabase-js'
import type { Database } from '@rwd/shared'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import App from '../src/App.tsx'

const answers: Record<string, unknown> = {
  cohort_summary: [{ cohort_definition_id: 1, cohort_definition_name: 'Alpha', cohort_definition_description: 'First', people: 1200 },
    { cohort_definition_id: 2, cohort_definition_name: 'Beta', cohort_definition_description: 'Second', people: 8 }],
  condition_summary: [{ concept_id: 10, concept_name: 'Asthma', people: 5 }, { concept_id: 20, concept_name: 'Gout', people: 3 }],
  cohort_condition_counts: [{ cohort_definition_id: 1, people: 303 }]
}

/** The real Supabase client with a fake network, so requests are built and parsed as in the app. */
function setup(path: string, language: 'en' | 'de' = 'en') {
  let down = false
  const db = createClient<Database>('http://db.test', 'test', { auth: { persistSession: false }, global: { fetch: input => {
    const name = new URL(input as string).pathname.split('/').pop()!
    return Promise.resolve(down ? new Response('{"message":"down"}', { status: 400 }) : Response.json(answers[name]))
  } } })
  const navigate = vi.fn<(path: string) => void>()
  const view = (at: string) => <App db={db} language={language} base="/cohorts" path={at} navigate={navigate} />
  const { rerender } = render(view(path))
  return { navigate, show: (at: string) => rerender(view(at)), setDown: (value: boolean) => { down = value } }
}
afterEach(cleanup)

it('shows zero for a cohort with nobody who had the condition', async () => {
  setup('/?condition=10')
  expect((await screen.findByRole('row', { name: /Alpha/ })).textContent).toContain('303 (25%)')
  expect(screen.getByRole('row', { name: /Beta/ }).textContent).toContain('0 (0%)')
})

it('finds a condition by name or id, and says when none matches', async () => {
  const { navigate } = setup('/')
  const search = await screen.findByRole('searchbox')
  await userEvent.type(search, '20{Enter}')
  expect(navigate).toHaveBeenLastCalledWith('/?condition=20')
  await userEvent.clear(search)
  await userEvent.type(search, 'migraine{Enter}')
  expect(navigate).toHaveBeenCalledTimes(1)
  expect(screen.getByText('No recorded condition matches “migraine”.')).toBeTruthy()
})

it('keeps the filter when opening a cohort', async () => {
  const { navigate } = setup('/?condition=10')
  const link = await screen.findByRole('link', { name: 'Alpha' })
  expect(link.getAttribute('href')).toBe('/cohorts/1?condition=10')
  await userEvent.click(link)
  expect(navigate).toHaveBeenCalledWith('/1?condition=10')
})

it('says so when the address names a condition that is not recorded', async () => {
  setup('/?condition=999')
  expect(await screen.findByText('No recorded condition matches “999”.')).toBeTruthy()
  expect(screen.getAllByRole('columnheader')).toHaveLength(2)
})

it('offers a retry after a failure, and recovers', async () => {
  const { show, setDown } = setup('/')
  await screen.findByText('Alpha')
  setDown(true)
  show('/?condition=10')
  expect((await screen.findByRole('alert')).textContent).toContain('Cohorts could not be loaded.')
  setDown(false)
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await waitFor(() => expect(screen.getByRole('row', { name: /Alpha/ }).textContent).toContain('303 (25%)'))
})

it('is written in the chosen language', async () => {
  setup('/?condition=10', 'de')
  expect((await screen.findByRole('row', { name: /Alpha/ })).textContent).toContain('1.200303 (25\u00a0%)')
  expect(screen.getByRole('columnheader', { name: 'Personen mit „Asthma“' })).toBeTruthy()
})
