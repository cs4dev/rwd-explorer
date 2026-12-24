import { readConfig, type Db, type Language } from '@rwd/shared'

export interface Column { name: string, numeric: boolean }
export type Cell = string | number | boolean | null
export type QueryEvent =
  | { type: 'columns', columns: Column[] }
  | { type: 'rows', rows: Cell[][] }
  | { type: 'done', rowCount: number, truncated: boolean, elapsedMs: number }
  | { type: 'error', kind: 'sql' | 'blocked' | 'timeout' | 'offline', message: string }

/** Problems between the browser and the API, as opposed to those the API reports. */
export class ApiProblem extends Error {
  readonly kind: 'unreachable' | 'lost' | 'signedOut'
  constructor(kind: ApiProblem['kind']) { super(kind); this.kind = kind }
}

async function call(db: Db, path: string, body: unknown, signal: AbortSignal): Promise<Response> {
  const { data } = await db.auth.getSession()
  if (!data.session) throw new ApiProblem('signedOut')
  let response: Response
  try {
    response = await fetch(readConfig('PUBLIC_API_URL') + path, {
      method: body === undefined ? 'GET' : 'POST', signal,
      headers: { authorization: `Bearer ${data.session.access_token}`, ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? null : JSON.stringify(body)
    })
  } catch {
    signal.throwIfAborted()
    throw new ApiProblem('unreachable')
  }
  if (response.status === 401) throw new ApiProblem('signedOut')
  return response
}

export async function canAsk(db: Db, signal: AbortSignal): Promise<boolean> {
  const response = await call(db, '/capabilities', undefined, signal)
  if (!response.ok) throw new ApiProblem('unreachable')
  return (await response.json() as { ask: boolean }).ask
}

/** Runs one statement and passes on each event as it arrives. Aborting cancels it in the database. */
export async function runSql(db: Db, sql: string, signal: AbortSignal, onEvent: (event: QueryEvent) => void): Promise<void> {
  const response = await call(db, '/query', { sql }, signal)
  if (!response.ok || !response.body) throw new ApiProblem('unreachable')
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let rest = '', ended = false
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      const lines = (rest + value).split('\n')
      rest = lines.pop()!
      for (const line of lines) {
        const event = JSON.parse(line) as QueryEvent
        ended ||= event.type === 'done' || event.type === 'error'
        onEvent(event)
      }
    }
  } catch { signal.throwIfAborted() }
  if (!ended) throw new ApiProblem('lost')
}

export type Draft =
  | { ok: true, sql: string, explanation: string }
  | { ok: false, reason: 'unanswerable', explanation: string }
  | { ok: false, reason: 'not_configured' | 'key_rejected' | 'rate_limited' | 'ask_limit' | 'ask_failed' }

export async function draftSql(db: Db, question: string, language: Language, signal: AbortSignal): Promise<Draft> {
  const response = await call(db, '/ask', { question, language }, signal)
  const body = await response.json().catch(() => ({})) as { sql?: string, explanation?: string, error?: string }
  if (response.ok && body.sql !== undefined) return { ok: true, sql: body.sql, explanation: body.explanation ?? '' }
  if (body.error === 'unanswerable') return { ok: false, reason: 'unanswerable', explanation: body.explanation ?? '' }
  const known = (['not_configured', 'key_rejected', 'rate_limited', 'ask_limit'] as const).find(reason => reason === body.error)
  return { ok: false, reason: known ?? 'ask_failed' }
}
