import type { Db, RemoteModule } from '@rwd/shared'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { RemoteView } from '../src/RemoteView.tsx'
import { match } from '../src/routes.ts'

afterEach(cleanup)

it('gives each micro-frontend its own part of the address', () => {
  expect(match('/')).toEqual({ page: 'landing' })
  expect(match('/cohorts')).toEqual({ page: 'remote', name: 'cohorts', section: 'cohorts', base: '/cohorts', path: '/' })
  expect(match('/cohorts/3?page=2')).toEqual({ page: 'remote', name: 'cohorts', section: 'cohorts', base: '/cohorts', path: '/3?page=2' })
  expect(match('/cohorts/compare')).toEqual({ page: 'remote', name: 'cohorts', section: 'analyses', base: '/cohorts', path: '/compare' })
  expect(match('/cohortsx')).toEqual({ page: 'not-found' })
  expect(match('/nowhere')).toEqual({ page: 'not-found' })
})

const props = { db: {} as Db, language: 'en', base: '/query', path: '/', navigate: () => undefined } as const

it('contains a micro-frontend that does not load, then one that crashes', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined) // React reports the crash this test causes
  let broken = true
  const module: RemoteModule = { default: () => { if (broken) throw new Error('boom'); return <p>Working</p> } }
  const load = vi.fn<() => Promise<RemoteModule>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(module)
  render(<RemoteView {...props} name="query" load={load} />)
  expect((await screen.findByRole('alert')).textContent).toContain('The Query app did not load.')
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('The Query app ran into a problem.')).toBeTruthy()
  broken = false
  await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('Working')).toBeTruthy()
})
