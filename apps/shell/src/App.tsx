import { addressOf, Brand, chooseTheme, formatNumber, LanguageSelect, Link, Note, sample, SignIn, themes, translator, usePreferences, useSession, type Db, type Language } from '@rwd/shared'
import { useEffect, useState } from 'react'
import { messages } from './messages.ts'
import { RemoteView } from './RemoteView.tsx'
import { match, menu as places, useAddress, type Section } from './routes.ts'
import { UpdateBanner } from './UpdateBanner.tsx'

const icons: Record<Section, string> = {
  cohorts: 'M10 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M1 17a6 6 0 0 1 12 0M13 3a3 3 0 0 1 0 6m1 2q5 1 5 6',
  analyses: 'M2 2v15h16M6 13V9m5 4V5m5 8v-6',
  query: 'M2 4l6 6-6 6m8 0h9'
}

export function App({ db }: { db: Db }) {
  const { language, theme } = usePreferences()
  const session = useSession(db)
  const { address, go } = useAddress()
  const [menu, setMenu] = useState(false)
  const t = translator(messages, language)
  const route = match(address)
  const landing = route.page === 'landing'

  useEffect(() => { if (landing) go('/cohorts', true) }, [landing, go])

  const title = !session ? undefined : route.page === 'remote' ? t(route.section) : route.page === 'not-found' ? t('notFound') : undefined
  if (session === undefined || landing) return null
  if (!session) return <><title>RWD Explorer</title><Welcome db={db} language={language} /></>

  return (
    <div className="shell">
      <title>{title ? `${title} · RWD Explorer` : 'RWD Explorer'}</title>
      <div className="rail">
        <Brand />
        <button className="menu" aria-expanded={menu} aria-controls="more" onClick={() => setMenu(!menu)}>{t('menu')}</button>
        <nav aria-label={t('navigation')}>{places.map(([name, href]) =>
          <Link key={name} href={href} go={() => { setMenu(false); go(href) }} current={route.page === 'remote' && route.section === name}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d={icons[name]} /></svg>{t(name)}
          </Link>)}
        </nav>
        <div id="more" className={menu ? 'more open' : 'more'}>
          <div className="dataset"><b>{t('datasetShort')}</b>{t('people', { count: formatNumber(sample.people, language) })}<br />{t('conditions', { count: String(sample.conditions) })}</div>
          <div className="account">
            <span className="who">{session.user.email}</span>
            <LanguageSelect />
            <fieldset className="theme"><legend>{t('theme')}</legend>
              {themes.map(name => <label key={name}><input type="radio" name="theme" checked={theme === name} onChange={() => chooseTheme(name)} /><span>{t(name)}</span></label>)}
            </fieldset>
            <button onClick={() => { setMenu(false); void db.auth.signOut({ scope: 'local' }) }}>{t('signOut')}</button>
          </div>
        </div>
      </div>
      <div className="content">
        <UpdateBanner language={language} />
        <main className="page">
          {route.page === 'remote'
            ? <RemoteView key={route.name} name={route.name} db={db} language={language} base={route.base} path={route.path} navigate={path => go(addressOf(route.base, path))} />
            : <><h1>{t('notFound')}</h1><Note title={t('notFoundHint')} /><Link href="/cohorts" go={() => go('/cohorts')}>{t('goHome')}</Link></>}
        </main>
      </div>
    </div>
  )
}

function Welcome({ db, language }: { db: Db, language: Language }) {
  const t = translator(messages, language)
  return (
    <div className="welcome">
      <aside><Brand />
        <p>{t('dataset')}<b>{t('people', { count: formatNumber(sample.people, language) })}</b>{t('conditions', { count: String(sample.conditions) })}</p>
        <svg viewBox="0 0 560 320" aria-hidden="true">
          <defs>
            <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="7" fill="white" /></pattern>
            <mask id="wave"><rect width="100%" height="100%" fill="url(#dots)" /></mask>
          </defs>
          <g mask="url(#wave)"><path fill="#426ae2" d="M0 40Q240 330 560 0V320H0Z" /><path fill="#81ded7" d="M0 250Q200 20 560 280V320H0Z" /></g>
        </svg>
      </aside>
      <main><LanguageSelect /><SignIn db={db} language={language} /></main>
    </div>
  )
}
