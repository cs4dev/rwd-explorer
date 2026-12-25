import { formatNumber, Note, rich, translator, type Language } from '@rwd/shared'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Cell } from './api.ts'
import { messages } from './messages.ts'
import { bringUp } from './phone.ts'
import type { Failure, Run } from './useRun.ts'

/** The run button, what is happening, any problem, and the table. */
export function Results({ language, run, children }: { language: Language, run: Run | undefined, children: ReactNode }) {
  const t = translator(messages, language)
  const row = useRef<HTMLDivElement>(null)
  // Once per run, when there is something to see.
  const answered = run && (run.rows.length > 0 || run.phase !== 'running') ? run.startedAt : undefined
  useEffect(() => { if (answered) bringUp(row.current) }, [answered])
  return <>
    <div className="row up" ref={row}>{children}
      <span role="status">{run ? <Summary language={language} run={run} /> : <span className="muted keys">{t('shortcut')}</span>}</span>
    </div>
    {!run && <p className="muted">{t('resultsHere')}</p>}
    {run?.failure && <Problem language={language} failure={run.failure} />}
    {run?.truncated && <Note tone="warn" title={t('cutOff', { count: formatNumber(run.rows.length, language) })}><p>{t('cutOffHint')}</p></Note>}
    {run && run.columns.length > 0 && <div className="panel scroll" tabIndex={0} role="region" aria-label={t('results')}>
      <table>
        <thead><tr>{run.columns.map((column, i) => <th key={i} scope="col" className={column.numeric ? 'num' : undefined}>{column.name}</th>)}</tr></thead>
        <tbody>{run.rows.map((row, i) => <tr key={i}>
          {row.map((cell, j) => <td key={j} className={run.columns[j]?.numeric ? 'num' : undefined}>{show(cell)}</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
  </>
}

const SQL_NULL = 'null'

/** Values are shown as the database returned them. */
const show = (cell: Cell): ReactNode => cell === null ? <span className="muted">{SQL_NULL}</span> : String(cell)

function Summary({ language, run }: { language: Language, run: Run }) {
  const t = translator(messages, language)
  const count = formatNumber(run.rows.length, language)
  if (run.phase === 'running') return <><Clock language={language} since={run.startedAt} /> {run.rows.length ? t('soFar', { count }) : t('waiting')}</>
  if (run.phase === 'stopped') return t('stopped', { count })
  if (run.phase === 'failed') return null
  const seconds = formatNumber((run.elapsedMs ?? 0) / 1000, language, 1)
  if (run.truncated) return t('firstRows', { count, seconds })
  return t(run.rows.length === 0 ? 'noRows' : run.rows.length === 1 ? 'oneRow' : 'rows', { count, seconds })
}

function Clock({ language, since }: { language: Language, since: number }) {
  const [now, setNow] = useState(since)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(timer)
  }, [])
  // Hidden from screen readers, which would otherwise read it out ten times a second.
  return <span aria-hidden="true">{translator(messages, language)('running', { seconds: formatNumber(Math.max(0, now - since) / 1000, language, 1) })}</span>
}

function Problem({ language, failure }: { language: Language, failure: Failure }) {
  const t = translator(messages, language)
  switch (failure.kind) {
    case 'sql': return <Note tone="bad" title={t('sqlError')}><pre>{failure.message}</pre></Note>
    case 'blocked': return <Note tone="bad" title={t('blocked')}><pre>{failure.message}</pre></Note>
    default: return <Note tone="bad" title={t(failure.kind)}><p>{rich(t(`${failure.kind}Hint`))}</p></Note>
  }
}
