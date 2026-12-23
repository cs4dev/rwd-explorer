import type { Db } from '@rwd/shared'
import { useEffect, useRef, useState } from 'react'
import { ApiProblem, runSql, type Cell, type Column, type QueryEvent } from './api.ts'

export type Failure = { kind: Extract<QueryEvent, { type: 'error' }>['kind'] | ApiProblem['kind'], message: string }

export interface Run {
  phase: 'running' | 'done' | 'stopped' | 'failed'
  startedAt: number
  columns: Column[]
  rows: Cell[][]
  elapsedMs?: number
  truncated?: boolean
  failure?: Failure
}

function after(run: Run, event: QueryEvent): Run {
  switch (event.type) {
    case 'columns': return { ...run, columns: event.columns }
    case 'rows': return { ...run, rows: [...run.rows, ...event.rows] }
    case 'done': return { ...run, phase: 'done', elapsedMs: event.elapsedMs, truncated: event.truncated }
    case 'error': return { ...run, phase: 'failed', failure: event }
  }
}

/** One query at a time. Leaving the page stops it, in the database too. */
export function useRun(db: Db) {
  const [run, setRun] = useState<Run>()
  const active = useRef<AbortController>(undefined)
  useEffect(() => () => active.current?.abort(), [])

  function start(sql: string) {
    active.current?.abort()
    const control = active.current = new AbortController()
    // A run that was stopped or replaced must not write over what came after it.
    const update = (change: (run: Run) => Run) => { if (!control.signal.aborted) setRun(now => now && change(now)) }
    setRun({ phase: 'running', startedAt: Date.now(), columns: [], rows: [] })
    runSql(db, sql, control.signal, event => update(now => after(now, event))).catch((error: unknown) => {
      const kind = error instanceof ApiProblem ? error.kind : 'lost'
      update(now => ({ ...now, phase: 'failed', failure: { kind, message: '' } }))
    })
  }

  function stop() {
    active.current?.abort()
    setRun(now => now?.phase === 'running' ? { ...now, phase: 'stopped' } : now)
  }

  return { run, start, stop }
}
