import type { Db } from '@rwd/shared'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../src/App.tsx'

type Handler = (body: { sql?: string, question?: string }, signal: AbortSignal) => Response | Promise<Response>
let handlers: Record<string, Handler>
const requests: string[] = []

/** A response whose text arrives in exactly these pieces. "hang" leaves it open. */
function pieces(texts: string[], end: 'close' | 'hang' | 'break' = 'close') {
  return new Response(new ReadableStream({ async start(out) {
    for (const text of texts) { out.enqueue(new TextEncoder().encode(text)); await new Promise(next => setTimeout(next, 5)) }
    if (end === 'close') out.close()
    if (end === 'break') out.error(new TypeError('network'))
  } }))
}
const lines = (...events: unknown[]) => events.map(event => JSON.stringify(event) + '\n').join('')
const columns = { type: 'columns', columns: [{ name: 'n', numeric: true }] }
const done = { type: 'done', rowCount: 1, truncated: false, elapsedMs: 840 }

beforeEach(() => {
  sessionStorage.clear()
  requests.length = 0
  handlers = { '/capabilities': () => Response.json({ ask: true }), '/query': () => pieces([lines(columns, { type: 'rows', rows: [[7]] }, done)]) }
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    const { pathname } = new URL(url)
    requests.push(pathname)
    return handlers[pathname]!(init.body ? JSON.parse(init.body as string) as object : {}, init.signal!)
  })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

function open(session: object | null = { access_token: 'token' }) {
  const db = { auth: { getSession: () => Promise.resolve({ data: { session } }) } } as unknown as Db
  render(<App db={db} language="en" base="/query" path="/" navigate={() => undefined} />)
}
const editor = () => screen.getByRole<HTMLTextAreaElement>('textbox', { name: /^SQL/ })
const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))
const cells = () => screen.queryAllByRole('cell').map(cell => cell.textContent)

it('reads events that arrive split in the middle, including inside a character', async () => {
  const bytes = new TextEncoder().encode(lines(columns, { type: 'rows', rows: [['Ménière'], [null]] }, { ...done, rowCount: 2 }))
  handlers['/query'] = () => new Response(new ReadableStream({ start(out) { for (const byte of bytes) out.enqueue(new Uint8Array([byte])); out.close() } }))
  open()
  await press('Run SQL')
  await screen.findByText('2 rows, in 0.8 s')
  expect(cells()).toEqual(['Ménière', 'null'])
})

it('keeps the rows and says so when the connection breaks', async () => {
  handlers['/query'] = () => pieces([lines(columns, { type: 'rows', rows: [[1]] })], 'break')
  open()
  await press('Run SQL')
  expect((await screen.findByRole('alert')).textContent).toContain('The connection was lost before the query finished.')
  expect(cells()).toEqual(['1'])
})

it('says when a finished-looking answer never said how it ended', async () => {
  handlers['/query'] = () => pieces([lines(columns)])
  open()
  await press('Run SQL')
  expect((await screen.findByRole('alert')).textContent).toContain('The connection was lost')
})

it('Stop aborts the request and keeps what was read', async () => {
  let aborted = false
  handlers['/query'] = (_body, signal) => { signal.addEventListener('abort', () => { aborted = true }); return pieces([lines(columns, { type: 'rows', rows: [[1]] })], 'hang') }
  open()
  await press('Run SQL')
  await screen.findByText(/Rows so far: 1/)
  await press('Stop')
  expect(aborted).toBe(true)
  expect(screen.getByText('Stopped. Rows read: 1.')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('does not send empty SQL', async () => {
  open()
  await userEvent.clear(editor())
  await userEvent.type(editor(), '  {Control>}{Enter}{/Control}')
  expect(requests).not.toContain('/query')
})

it('the shortcut runs the SQL wherever the focus is, but not from the question box', async () => {
  handlers['/query'] = () => pieces([lines(columns, { type: 'rows', rows: [[1]] }, done)])
  open()
  await userEvent.type(screen.getByRole('textbox', { name: 'Ask Claude' }), 'How many?{Meta>}{Enter}{/Meta}')
  expect(requests).not.toContain('/query')
  await userEvent.click(document.body)
  await userEvent.keyboard('{Meta>}{Enter}{/Meta}')
  await screen.findByText('1 row, in 0.8 s')
  expect(requests.filter(path => path === '/query')).toHaveLength(1)
})

it('names an expired sign-in', async () => {
  open(null)
  await press('Run SQL')
  expect((await screen.findByRole('alert')).textContent).toContain('Your sign-in has expired.')
})

it('discarding a second draft goes back to the SQL from before the first', async () => {
  let count = 0
  handlers['/ask'] = () => Response.json({ sql: `select ${++count}`, explanation: `Draft ${count}.` })
  open()
  const before = editor().value
  await userEvent.type(screen.getByRole('textbox', { name: 'Ask Claude' }), 'How many?')
  await press('Draft SQL')
  await screen.findByText(/Draft 1\./)
  await press('Draft again')
  await screen.findByText(/Draft 2\./)
  expect(editor().value).toBe('select 2')
  await press('Discard draft')
  expect(editor().value).toBe(before)
  expect(requests).not.toContain('/query')
})

it.each([
  [422, { error: 'unanswerable', explanation: 'There are no prices here.' }, 'There are no prices here.'],
  [502, { error: 'key_rejected' }, 'The Claude API key was not accepted.'],
  [502, { error: 'rate_limited' }, 'Claude is receiving too many requests.'],
  [429, { error: 'ask_limit' }, 'You have asked as many questions as this site allows in an hour.'],
  [502, { error: 'ask_failed' }, 'Claude did not return a usable draft.']
])('explains a failed draft and leaves the SQL alone (%s %o)', async (status, body, message) => {
  handlers['/ask'] = () => Response.json(body, { status })
  open()
  const before = editor().value
  await userEvent.type(screen.getByRole('textbox', { name: 'Ask Claude' }), 'How many?')
  await press('Draft SQL')
  expect(await screen.findByText(message)).toBeTruthy()
  expect(editor().value).toBe(before)
})
