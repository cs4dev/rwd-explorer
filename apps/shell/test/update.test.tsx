import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { UpdateBanner } from '../src/UpdateBanner.tsx'
import { watch } from '../src/versions.ts'

/** What each server has now. A missing one does not answer. */
let served: Record<string, string>
const minute = () => act(() => vi.advanceTimersByTimeAsync(60_000))
const banner = () => screen.getByRole('status').textContent

beforeEach(() => {
  vi.useFakeTimers()
  served = { '/shell': 'shell 1', '/cohorts': 'cohorts 1', '/query': 'query 1' }
  vi.stubGlobal('fetch', vi.fn((url: string) => url in served ? Promise.resolve(new Response(served[url])) : Promise.reject(new TypeError('offline'))))
  watch('shell', '/shell')
  watch('cohorts', '/cohorts')
  watch('query', '/query')
})
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

it('AC-17: names the app that was released, and Reload reloads', async () => {
  const reload = vi.fn()
  render(<UpdateBanner language="en" reload={reload} />)
  await minute()
  expect(banner()).toBe('')
  served['/cohorts'] = 'cohorts 2'
  await minute()
  expect(banner()).toContain('A new version of Cohorts is available.')
  expect(reload).not.toHaveBeenCalled()
  screen.getByRole('button', { name: 'Reload' }).click()
  expect(reload).toHaveBeenCalledOnce()
})

it('AC-17: Later hides it until the next release', async () => {
  render(<UpdateBanner language="en" />)
  served['/query'] = 'query 2'
  await minute()
  act(() => screen.getByRole('button', { name: 'Later' }).click())
  await minute()
  expect(banner()).toBe('')
  served['/query'] = 'query 3'
  await minute()
  expect(banner()).toContain('A new version of Query is available.')
})

it('AC-17: names the product when the shell or several apps were released', async () => {
  render(<UpdateBanner language="de" />)
  served['/shell'] = 'shell 2'
  await minute()
  expect(banner()).toContain('Eine neue Version von „RWD Explorer“ ist verfügbar.')
  served = { ...served, '/shell': 'shell 1', '/cohorts': 'cohorts 2', '/query': 'query 2' }
  await minute()
  expect(banner()).toContain('„RWD Explorer“')
})

it('AC-17: an outage is not a new version, and a release taken back removes the banner', async () => {
  render(<UpdateBanner language="en" />)
  delete served['/cohorts']
  await minute()
  expect(banner()).toBe('')
  served['/cohorts'] = 'cohorts 2'
  await minute()
  delete served['/cohorts']
  await minute()
  expect(banner()).toContain('Cohorts')
  served['/cohorts'] = 'cohorts 1'
  await minute()
  expect(banner()).toBe('')
})

it('AC-17: asks nothing while the tab is hidden, and asks at once on coming back', async () => {
  const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  render(<UpdateBanner language="en" />)
  await act(() => vi.advanceTimersByTimeAsync(0))
  served['/cohorts'] = 'cohorts 2'
  vi.mocked(fetch).mockClear()
  await minute()
  expect(fetch).not.toHaveBeenCalled()
  visibility.mockReturnValue('visible')
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(0) })
  expect(banner()).toContain('Cohorts')
})
