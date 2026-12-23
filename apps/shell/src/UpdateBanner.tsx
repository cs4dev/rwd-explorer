import { translator, type Language } from '@rwd/shared'
import { useState } from 'react'
import { messages } from './messages.ts'
import { useNewVersion } from './versions.ts'

/** Offers a reload when a newer version was released. It never reloads by itself, because that clears query results. */
export function UpdateBanner({ language, reload = () => location.reload() }: { language: Language, reload?: () => void }) {
  const t = translator(messages, language)
  const found = useNewVersion()
  const [later, setLater] = useState<string>()
  const [only, ...others] = found?.apps ?? []
  const app = !only || only === 'shell' || others.length ? 'RWD Explorer' : t(only)

  // The outer element is always there, so that screen readers announce what appears in it.
  return (
    <div className="updates" role="status">
      {found && found.id !== later && <div className="update">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16.5 8.5A7 7 0 0 0 4 6L2.5 8M2.5 3.5V8H7M3.5 11.5A7 7 0 0 0 16 14l1.5-2M17.5 16.5V12H13" />
        </svg>
        <div><strong>{t('newVersion', { app })}</strong><p>{t('newVersionHint')}</p></div>
        <button className="btn quiet" onClick={() => setLater(found.id)}>{t('later')}</button>
        <button className="btn" onClick={reload}>{t('reload')}</button>
      </div>}
    </div>
  )
}
