import { Note, rich, translator, type RemoteProps } from '@rwd/shared'
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react'
import { ApiProblem, canAsk, draftSql, type Draft } from './api.ts'
import { messages } from './messages.ts'
import { bringUp } from './phone.ts'
import { Results } from './Results.tsx'
import styles from './styles.css?inline'
import { useRun } from './useRun.ts'

const SAVED = 'rwd-sql'
const EXAMPLE = `select c.concept_name, count(distinct co.person_id) as people
from condition_occurrence co
join concept c on c.concept_id = co.condition_concept_id
group by c.concept_name
order by people desc`

const saved = () => { try { return sessionStorage.getItem(SAVED) } catch { return null } }

type AskState = { phase: 'idle' | 'busy' } | { phase: 'failed', reason: Exclude<Draft, { ok: true }>['reason'] | ApiProblem['kind'], explanation?: string }

const askFailures = {
  not_configured: ['askOff', 'askOffHint'], key_rejected: ['keyRejected', 'keyRejectedHint'], rate_limited: ['rateLimited', 'rateLimitedHint'],
  ask_limit: ['askLimit', 'askLimitHint'], ask_failed: ['askFailed', 'askFailedHint'], lost: ['askFailed', 'askFailedHint'],
  unreachable: ['unreachable', 'unreachableHint'], signedOut: ['signedOut', 'signedOutHint']
} as const

export default function App({ db, language }: RemoteProps) {
  const t = translator(messages, language)
  const [sql, setSql] = useState(() => saved() ?? EXAMPLE)
  const [question, setQuestion] = useState('')
  const [ask, setAsk] = useState<AskState>({ phase: 'idle' })
  const [available, setAvailable] = useState(true)
  /** Set while the editor holds a draft nobody has run. "before" is what Discard puts back. */
  const [draft, setDraft] = useState<{ explanation: string, before: string }>()
  const { run, start, stop } = useRun(db)
  const asking = useRef<AbortController>(undefined)
  const running = run?.phase === 'running'

  useEffect(() => { try { sessionStorage.setItem(SAVED, sql) } catch { /* the SQL then lasts until the page closes */ } }, [sql])

  const checkAsk = useEffectEvent((signal: AbortSignal) => canAsk(db, signal))
  useEffect(() => {
    const left = new AbortController()
    // If the API is down the box stays usable, and asking or running says what is wrong.
    checkAsk(left.signal).then(setAvailable, () => undefined)
    return () => { left.abort(); asking.current?.abort() }
  }, [])

  function runNow() {
    if (!sql.trim() || running) return
    setDraft(undefined)
    start(sql)
  }

  async function askClaude(event: FormEvent) {
    event.preventDefault()
    if (!question.trim() || ask.phase === 'busy') return
    const control = asking.current = new AbortController()
    setAsk({ phase: 'busy' })
    try {
      const result = await draftSql(db, question, language, control.signal)
      if (control.signal.aborted) return
      if (!result.ok) return setAsk({ phase: 'failed', ...result })
      setAsk({ phase: 'idle' })
      // Only fills the editor. Running stays with the person (SPEC §4.6).
      setDraft({ explanation: result.explanation, before: draft?.before ?? sql })
      setSql(result.sql)
    } catch (error) {
      if (!control.signal.aborted) setAsk({ phase: 'failed', reason: error instanceof ApiProblem ? error.kind : 'ask_failed' })
    }
  }

  function stopAsking() { asking.current?.abort(); setAsk({ phase: 'idle' }) }
  function discard() { if (draft) setSql(draft.before); setDraft(undefined) }
  // Works wherever the focus is, except in the question box, where someone is asking and not running.
  const keys = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey) || (event.target as Element).matches('.ask input')) return
    event.preventDefault()
    runNow()
  })
  useEffect(() => {
    const listen = (event: KeyboardEvent) => keys(event)
    document.addEventListener('keydown', listen)
    return () => document.removeEventListener('keydown', listen)
  }, [])

  const off = !available || (ask.phase === 'failed' && ask.reason === 'not_configured')
  return <>
    <style href="rwd-query" precedence="default">{styles}</style>
    <h1>{t('query')}<span className="tag">{t('readOnly')}</span></h1>

    <form className="panel ask" onSubmit={event => void askClaude(event)}>
      <label>{t('askClaude')}
        <input className="field" maxLength={1000} disabled={off} placeholder={t(off ? 'askNeedsKey' : 'askExample')} value={question} onChange={e => setQuestion(e.target.value)} />
      </label>
      {ask.phase === 'busy'
        ? <button type="button" className="btn quiet" onClick={stopAsking}>{t('stop')}</button>
        : <button className="btn quiet" disabled={off || !question.trim()}>{t(draft ? 'draftAgain' : 'draft')}</button>}
    </form>
    {ask.phase === 'busy' && <p className="muted" role="status">{t('drafting')}</p>}
    {off && <Note title={t('askOff')}><p>{rich(t('askOffHint'))}</p></Note>}
    {!off && ask.phase === 'failed' && (ask.reason === 'unanswerable'
      ? <Note title={t('unanswerable')}><p>{ask.explanation}</p></Note>
      : <Note tone="bad" title={t(askFailures[ask.reason][0])}><p>{rich(t(askFailures[ask.reason][1]))}</p></Note>)}
    {draft && <div className="up" key={draft.explanation} ref={bringUp}><Note tone="warn" title={t('draftReady')}><p>{draft.explanation} {t('draftCheck')}</p></Note></div>}

    <label>{t('sql')}
      <textarea className={`sql ${draft ? 'draft' : ''}`} spellCheck={false} autoCapitalize="off" autoCorrect="off" maxLength={20_000}
        value={sql} onChange={e => setSql(e.target.value)} />
    </label>
    <Results language={language} run={run}>
      {running
        ? <button className="btn quiet" onClick={stop}>{t('stop')}</button>
        : <button className="btn" disabled={!sql.trim()} onClick={runNow}>{t(draft ? 'runDraft' : 'run')}</button>}
      {draft && !running && <button className="btn quiet" onClick={discard}>{t('discard')}</button>}
    </Results>
  </>
}
