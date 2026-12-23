import { useSyncExternalStore } from 'react'
import { isLanguage, type Language } from './i18n.tsx'

export const themes = ['light', 'dark', 'system'] as const
export type Theme = typeof themes[number]
interface Preferences { language: Language, theme: Theme }

const LANGUAGE = 'rwd-lang', THEME = 'rwd-theme'
const listeners = new Set<() => void>()
let current: Preferences | undefined

// Storage can be blocked by the browser. The choice then lasts until the page closes.
function stored(key: string) { try { return localStorage.getItem(key) } catch { return null } }
function store(key: string, value: string) { try { localStorage.setItem(key, value) } catch { /* see above */ } }

function read(): Preferences {
  if (current) return current
  const language = [stored(LANGUAGE), ...navigator.languages.map(tag => tag.slice(0, 2))].find(isLanguage) ?? 'en'
  const theme = themes.find(name => name === stored(THEME)) ?? 'system'
  return current = { language, theme }
}

function change(next: Partial<Preferences>) {
  current = { ...read(), ...next }
  apply()
  listeners.forEach(listener => listener())
}

const systemDark = () => matchMedia('(prefers-color-scheme: dark)')

function apply() {
  const { language, theme } = read()
  document.documentElement.lang = language
  document.documentElement.dataset.theme = theme === 'system' ? (systemDark().matches ? 'dark' : 'light') : theme
}

/** Call once, before the first render. */
export function applyTheme() {
  systemDark().addEventListener('change', apply)
  apply()
}

export const chooseLanguage = (language: Language) => { store(LANGUAGE, language); change({ language }) }
export const chooseTheme = (theme: Theme) => { store(THEME, theme); change({ theme }) }

export const usePreferences = (): Preferences =>
  useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener) }, read)
