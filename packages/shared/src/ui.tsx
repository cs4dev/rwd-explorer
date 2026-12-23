import type { MouseEvent, ReactNode } from 'react'
import { isLanguage, languages, translator } from './i18n.tsx'
import { messages } from './messages.ts'
import { chooseLanguage, usePreferences } from './preferences.ts'

/** The product name and slogan are the same in every language. */
const NAME = 'RWD Explorer'
const SLOGAN = 'Real-world data, answered'

export const Brand = () => <strong className="brand"><span>{NAME}<small>{SLOGAN}</small></span></strong>

export function LanguageSelect() {
  const { language } = usePreferences()
  return (
    <select className="lang" aria-label={translator(messages, language)('language')} value={language}
      onChange={event => { if (isLanguage(event.target.value)) chooseLanguage(event.target.value) }}>
      {Object.entries(languages).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
    </select>
  )
}

/** A message with a status icon. "bad" is announced to screen readers at once. */
export function Note({ tone, title, children }: { tone?: 'bad' | 'warn', title: string, children?: ReactNode }) {
  return <div className={`note ${tone ?? ''}`} role={tone === 'bad' ? 'alert' : 'status'}><strong>{title}</strong>{children}</div>
}

/** The full address of a path inside a mounted app: "/cohorts" and "/?a=1" make "/cohorts?a=1". */
export const addressOf = (base: string, path: string) => base ? base + path.replace(/^\/(?=\?|$)/, '') : path

/** A real link, so it can be opened in a new tab, that navigates in place on a plain click. */
export function Link({ href, go, className, current, children }: {
  href: string, go: () => void, className?: string | undefined, current?: boolean, children: ReactNode
}) {
  const click = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    go()
  }
  return <a href={href} className={className} aria-current={current ? 'page' : undefined} onClick={click}>{children}</a>
}
