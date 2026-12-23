import { StrictMode, useEffect, useState, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import './base.css'
import type { RemoteProps } from './contract.ts'
import { createDb } from './db.ts'
import { translator } from './i18n.tsx'
import { messages } from './messages.ts'
import { applyTheme, usePreferences } from './preferences.ts'
import { useSession } from './session.ts'
import { SignIn } from './SignIn.tsx'
import { Brand, LanguageSelect } from './ui.tsx'

const db = createDb()
const here = () => location.pathname + location.search

/** Runs one micro-frontend by itself, at its own address, without the shell. */
function Standalone({ App }: { App: ComponentType<RemoteProps> }) {
  const { language } = usePreferences()
  const session = useSession(db)
  const [path, setPath] = useState(here)
  useEffect(() => {
    const back = () => setPath(here())
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])
  const navigate = (next: string) => { history.pushState(null, '', next); setPath(here()) }

  return <>
    <header className="topbar">
      <Brand /><LanguageSelect />
      {session && <button className="btn quiet" onClick={() => void db.auth.signOut({ scope: 'local' })}>{translator(messages, language)('signOut')}</button>}
    </header>
    <main className="page">
      {session === null && <SignIn db={db} language={language} />}
      {session && <App db={db} language={language} base="" path={path} navigate={navigate} />}
    </main>
  </>
}

export function mountStandalone(App: ComponentType<RemoteProps>) {
  applyTheme()
  createRoot(document.getElementById('root')!).render(<StrictMode><Standalone App={App} /></StrictMode>)
}
