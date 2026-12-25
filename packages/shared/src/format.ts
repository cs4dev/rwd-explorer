import type { Language } from './i18n.tsx'

const cache = new Map<string, Intl.NumberFormat>()

function formatter(language: Language, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = language + JSON.stringify(options)
  let found = cache.get(key)
  if (!found) cache.set(key, found = new Intl.NumberFormat(language, options))
  return found
}

export const formatNumber = (value: number, language: Language, decimals = 0) =>
  formatter(language, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value)

/** Whole percent, as SPEC §4.2 defines it. */
export const formatPercent = (part: number, whole: number, language: Language) =>
  formatter(language, { style: 'percent', maximumFractionDigits: 0 }).format(whole ? Math.round(100 * part / whole) / 100 : 0)

/** Percent with one decimal, for estimates. */
export const formatShare = (share: number, language: Language) =>
  formatter(language, { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(share)
