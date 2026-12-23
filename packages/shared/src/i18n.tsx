import type { ReactNode } from 'react'

export const languages = { en: 'English', de: 'Deutsch', es: 'Español' } as const
export type Language = keyof typeof languages
export const isLanguage = (value: unknown): value is Language => typeof value === 'string' && Object.hasOwn(languages, value)

/** Every language must have every key, or the type check fails (RULES R7). */
export function defineMessages<const E extends Record<string, string>>(
  messages: { en: E } & Record<Exclude<Language, 'en'>, { [K in keyof E]: string }>
): Record<Language, { [K in keyof E]: string }> { return messages }

/** t('rows', { count: '80' }) fills "{count}" in the message. */
export function translator<M extends Record<string, string>>(messages: Record<Language, M>, language: Language) {
  return (key: keyof M & string, values: Record<string, string> = {}): string =>
    messages[language][key]!.replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole)
}

/** Shows `text in backticks` as code. */
export const rich = (text: string): ReactNode =>
  text.split('`').map((part, index) => index % 2 ? <code key={index}>{part}</code> : part)
