import { createClient } from '@supabase/supabase-js'
import type { FastifyInstance } from 'fastify'
import { createServer as createHttpServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { demo, env } from '../../../tests/setup-env.ts'
import { readConfig } from '../src/config.ts'
import type { Comparison, Outcome, QueryEvent, Side } from '../src/events.ts'
import { createServer } from '../src/server.ts'

let api: FastifyInstance
let base: string
let token: string

const settings = () => ({ ...process.env, SUPABASE_INTERNAL_URL: undefined, ANTHROPIC_API_KEY: '' })
const listen = async (app: FastifyInstance) => app.listen({ port: 0, host: '127.0.0.1' })
const post = (url: string, path: string, body: unknown, options: { auth?: string, signal?: AbortSignal } = {}) =>
  fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${options.auth ?? token}` },
    body: JSON.stringify(body), signal: options.signal ?? null })

async function query(sql: string) {
  const response = await post(base, '/query', { sql })
  expect(response.status).toBe(200)
  const events = (await response.text()).trim().split('\n').map(line => JSON.parse(line) as QueryEvent)
  return { events, last: events.at(-1)!, rows: events.flatMap(e => e.type === 'rows' ? e.rows : []),
    columns: events.find(e => e.type === 'columns')?.columns }
}

beforeAll(async () => {
  env('KERNEL_TOKEN')
  const { data, error } = await createClient(env('SUPABASE_URL'), env('SUPABASE_PUBLISHABLE_KEY')).auth.signInWithPassword(demo)
  if (error) throw error
  token = data.session.access_token
  api = await createServer(readConfig(settings()), { logger: false })
  base = await listen(api)
})
afterAll(() => api.close())

describe('access', () => {
  it('answers /health without a token, and nothing else', async () => {
    expect((await fetch(`${base}/health`)).status).toBe(200)
    expect((await fetch(`${base}/capabilities`)).status).toBe(401)
    expect((await post(base, '/query', { sql: 'select 1' }, { auth: 'nonsense' })).status).toBe(401)
    expect((await post(base, '/query', { sql: 'select 1' }, { auth: env('SUPABASE_PUBLISHABLE_KEY') })).status).toBe(401)
  })
})

describe('GET /compare calculates in the Jupyter kernel (AC-20, AC-21, AC-22)', () => {
  const compare = (url: string) => fetch(`${url}/compare`, { headers: { authorization: `Bearer ${token}` } })
  const ends = ({ groups }: Outcome) => groups.map(group => group.curve.at(-1)!.slice(1).map(value => Number(value.toFixed(4))))
  let result: Comparison
  beforeAll(async () => {
    const response = await compare(base)
    expect(response.status).toBe(200)
    result = await response.json() as Comparison
  })

  // The Python packages lifelines and scikit-learn give the same numbers for this sample.
  it('gives the Kaplan-Meier shares, their intervals and the log-rank test', () => {
    const { before, leftOut, code } = result
    expect(before.groups.map(group => [group.name, group.people, group.followed])).toEqual([
      ['Celecoxib', 1800, [1800, 1688, 1573, 1438]], ['Diclofenac', 830, [830, 783, 743, 703]]
    ])
    expect(ends(before)).toEqual([[0.1977, 0.18, 0.2169], [0.1497, 0.1271, 0.1759]])
    expect(before.p).toBeCloseTo(0.0042, 4)
    expect(leftOut).toBe(64)
    for (const step of ['propensity', 'match', 'kaplan_meier']) expect(code).toContain(`def ${step}(`)
  })

  it('matches people who were alike, and the gap goes away', () => {
    const { before, after, traits } = result
    expect([traits, before.uneven, after.uneven]).toEqual([50, 5, 0])
    expect(after.groups.map(group => group.people)).toEqual([824, 824])
    expect(ends(after)).toEqual([[0.1495, 0.1269, 0.1758], [0.1508, 0.1281, 0.1771]])
    expect(after.p).toBeCloseTo(0.9129, 4)
    const ulcer = (side: Side) => side.alike.find(row => row.trait === 'Peptic ulcer')!.values.map(value => Number(value.toFixed(3)))
    expect([ulcer(before), ulcer(after)]).toEqual([[0.366, 0.159], [0.154, 0.16]])
  })

  it('shows the opposite gaps that the matched totals average out', () => {
    const { withoutUlcer, withUlcer } = result.after
    expect([withoutUlcer, withUlcer].map(part => part.groups.map(group => group.people))).toEqual([[697, 692], [127, 132]])
    expect([withoutUlcer, withUlcer].map(part => ends(part).map(end => end[0]))).toEqual([[0.0978, 0.1461], [0.4331, 0.1754]])
  })

  it('rests on nobody having bled before the first dose', async () => {
    const { rows } = await query(`select count(*) from cohort e join cohort b on b.subject_id = e.subject_id and b.cohort_definition_id = 3
      where e.cohort_definition_id in (1, 2) and b.cohort_start_date <= e.cohort_start_date`)
    expect(rows).toEqual([[0]])
  })

  it('needs a sign-in, and says when the kernel is down', async () => {
    expect((await fetch(`${base}/compare`)).status).toBe(401)
    const down = await createServer(readConfig({ ...settings(), KERNEL_URL: 'http://127.0.0.1:9' }), { logger: false })
    const response = await compare(await listen(down))
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: 'offline' })
    await down.close()
  })
})

describe('POST /query runs SQL in the Jupyter kernel (AC-8, AC-9, AC-10)', () => {
  it('returns columns, rows and a summary', async () => {
    const { columns, rows, last } = await query('select gender_concept_id, count(*) as people from person group by 1 order by 1')
    expect(columns).toEqual([{ name: 'gender_concept_id', numeric: true }, { name: 'people', numeric: true }])
    expect(rows).toEqual([[8507, 1321], [8532, 1373]])
    expect(last).toMatchObject({ type: 'done', rowCount: 2, truncated: false })
  })

  it('cuts off at 1,000 rows and says so', async () => {
    const { rows, last } = await query('select person_id from condition_occurrence')
    expect(rows).toHaveLength(1000)
    expect(last).toMatchObject({ type: 'done', rowCount: 1000, truncated: true })
  })

  it('does not claim a cut-off at exactly 1,000 rows', async () => {
    const { last } = await query('select * from generate_series(1, 1000)')
    expect(last).toMatchObject({ rowCount: 1000, truncated: false })
  })

  it('reports columns for an empty result', async () => {
    const { columns, last } = await query('select person_id from person where false')
    expect(columns).toEqual([{ name: 'person_id', numeric: true }])
    expect(last).toMatchObject({ type: 'done', rowCount: 0 })
  })

  it('keeps nulls, big numbers, decimals, dates, percent signs and non-English text intact', async () => {
    const { rows } = await query("select null, 9007199254740993, 1.10::numeric, date '2005-03-14', '50% größer', true, array[1,2]")
    expect(rows).toEqual([[null, '9007199254740993', '1.10', '2005-03-14', '50% größer', true, '[1, 2]']])
  })

  it('returns the database message word for word', async () => {
    const { last } = await query('select persn_id from person')
    expect(last).toEqual({ type: 'error', kind: 'sql', message:
      'column "persn_id" does not exist\nLINE 1: select persn_id from person\n               ^\nHINT:  Perhaps you meant to reference the column "person.person_id".' })
  })

  it.each(['delete from person', 'drop table cohort', 'select * from auth.users', "update person set year_of_birth = 1 returning 1"])('refuses: %s', async sql => {
    expect((await query(sql)).last).toMatchObject({ type: 'error', kind: 'blocked' })
    expect((await query('select count(*) from person')).rows).toEqual([[2694]])
  })

  it('runs one statement at a time and treats Python-looking text as SQL', async () => {
    expect((await query('select 1; delete from person')).last).toMatchObject({ type: 'error', kind: 'sql' })
    expect((await query('"); import os; os.system("id") #')).last).toMatchObject({ type: 'error', kind: 'sql' })
  })

  it('applies the caller’s identity, so policies see the signed-in user', async () => {
    const { rows } = await query("select current_user, current_setting('request.jwt.claims')::json ->> 'role'")
    expect(rows).toEqual([['authenticated', 'authenticated']])
  })

  it('sends rows while the query is still running', async () => {
    // Postgres holds rows back until it has 8 KB to send, so each row here is wider than that.
    const started = Date.now()
    const response = await post(base, '/query', { sql: "select i, repeat('x', 9000), pg_sleep(0.3) from generate_series(1, 5) i" })
    let firstRows = 0
    for await (const chunk of response.body!.pipeThrough(new TextDecoderStream())) if (!firstRows && chunk.includes('"rows"')) firstRows = Date.now() - started
    expect(firstRows).toBeGreaterThan(0)
    expect(firstRows).toBeLessThan((Date.now() - started) * 0.7)
  })

  it('stopping the request cancels the statement in Postgres', async () => {
    const marker = `stop_${Date.now()}`
    const admin = new pg.Client({ connectionString: `postgresql://query_reader:${env('QUERY_DB_PASSWORD')}@127.0.0.1:54322/postgres` })
    await admin.connect()
    const running = async () => (await admin.query("select 1 from pg_stat_activity where state = 'active' and pid <> pg_backend_pid() and query like $1", [`%${marker}%`])).rowCount
    const until = async (count: number) => { for (let i = 0; i < 50; i++) { if (await running() === count) return true; await new Promise(r => setTimeout(r, 100)) } return false }
    const stop = new AbortController()
    const request = post(base, '/query', { sql: `select pg_sleep(25) /* ${marker} */` }, { signal: stop.signal }).then(r => r.text()).catch((e: Error) => e.name)
    expect(await until(1)).toBe(true)
    stop.abort()
    expect(await request).toBe('AbortError')
    expect(await until(0)).toBe(true)
    await admin.end()
    expect((await query('select 1')).rows).toEqual([[1]])
  })

  it('says the kernel is offline when the gateway does not answer', async () => {
    const app = await createServer({ ...readConfig(settings()), KERNEL_URL: 'http://127.0.0.1:9' }, { logger: false })
    const response = await post(await listen(app), '/query', { sql: 'select 1' })
    expect(JSON.parse(await response.text())).toMatchObject({ type: 'error', kind: 'offline' })
    await app.close()
  })
})

describe('POST /ask (AC-12, AC-13)', () => {
  it('says so when no key is configured', async () => {
    expect(await (await fetch(`${base}/capabilities`, { headers: { authorization: `Bearer ${token}` } })).json()).toEqual({ ask: false })
    expect((await post(base, '/ask', { question: 'How many people?', language: 'en' })).status).toBe(503)
  })

  describe('with a stand-in for the Claude API', () => {
    let claude: Server
    let app: FastifyInstance
    let url: string
    let reply: { status: number, body: unknown }
    const sent: { model: string, system: { text: string }[], messages: { content: string }[] }[] = []
    const message = (text: string, stop_reason = 'end_turn') => ({ status: 200, body: { id: 'msg_1', type: 'message', role: 'assistant', model: 'claude-opus-5-6',
      content: [{ type: 'text', text }], stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } })

    beforeAll(async () => {
      claude = createHttpServer((request, response) => {
        let body = ''
        request.on('data', d => { body += d }).on('end', () => {
          sent.push(JSON.parse(body))
          response.writeHead(reply.status, { 'content-type': 'application/json' }).end(JSON.stringify(reply.body))
        })
      })
      await new Promise<void>(resolve => claude.listen(0, '127.0.0.1', resolve))
      app = await createServer({ ...readConfig(settings()), ANTHROPIC_API_KEY: 'test-key' },
        { logger: false, claudeUrl: `http://127.0.0.1:${(claude.address() as AddressInfo).port}` })
      url = await listen(app)
    })
    afterAll(async () => { await app.close(); claude.close() })
    const ask = (question = 'How many people had acute bronchitis?') => post(url, '/ask', { question, language: 'de' })

    it('returns the draft and explanation, and grounds the prompt in the real conditions', async () => {
      reply = message(JSON.stringify({ answerable: true, sql: 'select 1;', explanation: 'Zählt.' }))
      const response = await ask()
      expect(await response.json()).toEqual({ sql: 'select 1', explanation: 'Zählt.' })
      expect(sent.at(-1)!.model).toBe('claude-opus-5-6')
      expect(sent.at(-1)!.system[0]!.text).toContain('260139 Acute bronchitis')
      expect(sent.at(-1)!.messages[0]!.content).toContain('German')
    })

    it('passes on why a question cannot be answered', async () => {
      reply = message(JSON.stringify({ answerable: false, sql: '', explanation: 'Keine Laborwerte.' }))
      const response = await ask('What is the weather?')
      expect(response.status).toBe(422)
      expect(await response.json()).toEqual({ error: 'unanswerable', explanation: 'Keine Laborwerte.' })
    })

    it.each([['a refusal', () => message('', 'refusal')], ['a cut-off reply', () => message('{"sql": "sel', 'max_tokens')],
      ['a reply that is not the agreed shape', () => message('hello')]])('never returns a draft from %s', async (_name, make) => {
      reply = make()
      const response = await ask()
      expect(response.status).toBe(502)
      expect(await response.json()).toEqual({ error: 'ask_failed' })
    })

    it('limits questions per visitor and hour, going by the address the proxy adds', async () => {
      reply = message(JSON.stringify({ answerable: true, sql: 'select 1', explanation: '' }))
      const limited = await createServer({ ...readConfig({ ...settings(), ASK_LIMIT_PER_HOUR: '2' }), ANTHROPIC_API_KEY: 'test-key' },
        { logger: false, claudeUrl: `http://127.0.0.1:${(claude.address() as AddressInfo).port}` })
      const from = async (address: string) => {
        const response = await limited.inject({ method: 'POST', url: '/ask', headers: { authorization: `Bearer ${token}`, 'x-forwarded-for': address }, payload: { question: 'How many?', language: 'en' } })
        return response.statusCode
      }
      const before = sent.length
      expect([await from('192.0.2.1'), await from('192.0.2.1'), await from('192.0.2.1')]).toEqual([200, 200, 429])
      expect(await from('198.51.100.9, 192.0.2.1'), 'an address the visitor made up').toBe(429)
      expect(await from('192.0.2.2')).toBe(200)
      expect(sent.length - before).toBe(3)
      await limited.close()
    })

    it('tells a rejected key apart from other failures', async () => {
      reply = { status: 401, body: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' } } }
      expect(await (await ask()).json()).toEqual({ error: 'key_rejected' })
    })
  })
})
