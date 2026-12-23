import { AuthApiError } from '@supabase/supabase-js'
import { useState, type FormEvent } from 'react'
import type { Db } from './contract.ts'
import { rich, translator, type Language } from './i18n.tsx'
import { messages } from './messages.ts'
import { Note } from './ui.tsx'

/** Public on purpose: a read-only account for a synthetic dataset. */
const DEMO = { email: 'demo@rwd-explorer.local', password: 'demo-password' }

/** On success the session changes, and the page that shows this form replaces it. */
export function SignIn({ db, language }: { db: Db, language: Language }) {
  const t = translator(messages, language)
  const [email, setEmail] = useState(DEMO.email)
  const [password, setPassword] = useState(DEMO.password)
  const [state, setState] = useState<'ready' | 'busy' | 'wrong' | 'failed'>('ready')

  async function submit(event: FormEvent) {
    event.preventDefault()
    setState('busy')
    const { error } = await db.auth.signInWithPassword({ email, password })
    if (error) setState(error instanceof AuthApiError && error.status < 500 ? 'wrong' : 'failed')
  }

  return (
    <form className="center" onSubmit={event => void submit(event)}>
      <div><h1>{t('signIn')}</h1><p className="muted">{t('useDemo')}</p></div>
      {state === 'wrong' && <Note tone="bad" title={t('wrongPassword')} />}
      {state === 'failed' && <Note tone="bad" title={t('signInFailed')}><p>{rich(t('signInFailedHint'))}</p></Note>}
      <label>{t('email')}<input className="field" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>{t('password')}<input className="field" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="btn" disabled={state === 'busy'}>{t(state === 'busy' ? 'signingIn' : 'signIn')}</button>
      <p className="muted">{t('demoPassword')} <code>{DEMO.password}</code></p>
    </form>
  )
}
