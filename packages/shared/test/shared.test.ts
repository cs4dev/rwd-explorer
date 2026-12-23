import { afterEach, describe, expect, it, vi } from 'vitest'
import { messages as cohorts } from '../../../apps/cohorts/src/messages.ts'
import { messages as query } from '../../../apps/query/src/messages.ts'
import { messages as shell } from '../../../apps/shell/src/messages.ts'
import { addressOf, formatNumber, formatPercent, translator } from '../src/index.ts'
import { messages as shared } from '../src/messages.ts'

describe('messages (AC-16, RULES R7)', () => {
  // A missing key is already a type error. These catch what types cannot.
  const variables = (text: string) => (text.match(/\{\w+\}|`[^`]+`/g) ?? []).sort()
  it.each(Object.entries({ shared, shell, cohorts, query }))('%s: every language keeps the same values and commands, and none is empty', (_app, messages) => {
    const { en, ...others } = messages as Record<string, Record<string, string>>
    for (const [language, translated] of Object.entries(others)) {
      expect(Object.keys(translated)).toEqual(Object.keys(en!))
      for (const [key, english] of Object.entries(en!)) {
        expect(translated[key]?.trim(), `${language}.${key}`).toBeTruthy()
        expect(variables(translated[key]!), `${language}.${key}`).toEqual(variables(english))
      }
    }
  })

  it('fills in values', () => {
    expect(translator(cohorts, 'de')('range', { from: '1', to: '25', total: '479' })).toBe('Personen 1 bis 25 von 479')
  })
})

it('formats numbers the way each language writes them', () => {
  expect([formatNumber(2694, 'en'), formatNumber(2694, 'de'), formatNumber(2694, 'es')]).toEqual(['2,694', '2.694', '2694'])
  expect(formatNumber(0.84, 'de', 1)).toBe('0,8')
  expect([formatPercent(454, 479, 'en'), formatPercent(454, 479, 'de')]).toEqual(['95%', '95\u00a0%'])
  expect(formatPercent(0, 0, 'en')).toBe('0%')
})

it('joins a base and a path without a stray slash', () => {
  expect([addressOf('/cohorts', '/'), addressOf('/cohorts', '/?a=1'), addressOf('/cohorts', '/3'), addressOf('', '/?a=1'), addressOf('', '/')])
    .toEqual(['/cohorts', '/cohorts?a=1', '/cohorts/3', '/?a=1', '/'])
})

describe('preferences', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); localStorage.clear() })
  const load = async (languages: string[]) => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined }))
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
    return import('../src/preferences.ts')
  }
  it('starts from the browser language and the system theme', async () => {
    (await load(['fr-FR', 'es-ES', 'en'])).applyTheme()
    expect(document.documentElement.lang).toBe('es')
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
  it('falls back to English, and still works when storage is blocked', async () => {
    vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') }, clear() {} })
    const { applyTheme, chooseTheme } = await load(['fr'])
    applyTheme()
    expect(document.documentElement.lang).toBe('en')
    chooseTheme('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
