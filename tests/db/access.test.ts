import { createClient } from '@supabase/supabase-js'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { Database } from '../../packages/shared/src/database.types.ts'
import { sample } from '../../packages/shared/src/sample.ts'
import { demo, env } from '../setup-env.ts'

const connect = () => createClient<Database>(env('SUPABASE_URL'), env('SUPABASE_PUBLISHABLE_KEY'), { auth: { persistSession: false } })
const signedOut = connect()
const signedIn = connect()
const tables = ['person', 'observation_period', 'visit_occurrence', 'condition_occurrence', 'observation',
  'drug_exposure', 'drug_era', 'concept', 'cohort_definition', 'cohort'] as const

beforeAll(async () => {
  const { error } = await signedIn.auth.signInWithPassword(demo)
  if (error) throw error
})

describe('sample data (AC-1, AC-2)', () => {
  it('has 2,694 people and 80 recorded conditions', async () => {
    const people = await signedIn.from('person').select('*', { count: 'exact', head: true })
    expect(people.count).toBe(2694)
    expect(sample).toEqual({ people: 2694, conditions: 80 })
    const conditions = await signedIn.from('condition_summary').select('*', { count: 'exact', head: true })
    expect(conditions.count).toBe(80)
  })

  it('builds the six cohorts', async () => {
    const { data } = await signedIn.from('cohort_summary').select().order('cohort_definition_id')
    expect(data?.map(c => [c.cohort_definition_name, c.people])).toEqual([
      ['Celecoxib', 1844], ['Diclofenac', 850], ['GI bleed', 479], ['NSAIDs', 2694], ['Ibuprofen', 1451], ['Naproxen', 959]])
  })

  it('AC-23: gives every person one order of painkillers', async () => {
    expect((await signedOut.from('drug_pathway').select()).data ?? []).toEqual([])
    const { data } = await signedIn.from('drug_pathway').select().order('people', { ascending: false })
    expect(data).toHaveLength(22)
    expect(data!.slice(0, 3).map(row => [row.drugs, row.people])).toEqual([[['Celecoxib'], 552], [['Ibuprofen', 'Celecoxib'], 370], [['Celecoxib', 'Ibuprofen'], 257]])
    expect(data!.reduce((sum, row) => sum + row.people, 0)).toBe(sample.people)
  })
})

describe('row-level security over the Supabase API (AC-3)', () => {
  it.each(tables)('%s: signed out reads nothing, signed in reads', async table => {
    const out = await signedOut.from(table).select('*').limit(1)
    expect(out.data ?? []).toEqual([])
    const inside = await signedIn.from(table).select('*').limit(1)
    expect(inside.error).toBeNull()
    expect(inside.data).toHaveLength(1)
  })

  it('refuses insert, update and delete, even signed in', async () => {
    const insert = await signedIn.from('concept').insert({ concept_id: 1, concept_name: 'x', domain_id: 'x', vocabulary_id: 'x',
      concept_class_id: 'x', concept_code: 'x', valid_start_date: '2000-01-01', valid_end_date: '2000-01-01' })
    const update = await signedIn.from('person').update({ year_of_birth: 1900 }).eq('person_id', 6)
    const remove = await signedIn.from('person').delete().eq('person_id', 6)
    expect([insert, update, remove].map(r => r.error?.code)).toEqual(['42501', '42501', '42501'])
  })

  it('refuses self-service sign-up', async () => {
    const { error } = await connect().auth.signUp({ email: 'someone@example.com', password: 'long-enough-password' })
    expect(error?.code).toBe('signup_disabled')
  })
})

describe('query_reader, the login the kernel uses (AC-3)', () => {
  const url = new URL(env('SUPABASE_URL'))
  const client = new pg.Client({ host: url.hostname, port: 54322, database: 'postgres', user: 'query_reader', password: env('QUERY_DB_PASSWORD') })
  beforeAll(() => client.connect())
  afterAll(() => client.end())
  const code = (sql: string) => client.query(sql).then(() => 'ok', (e: { code: string }) => e.code)

  it('reads nothing until it switches to authenticated', async () => {
    expect(await code('select 1 from person limit 1')).toBe('42501')
    await client.query('set role authenticated')
    expect(await code('select 1 from person limit 1')).toBe('ok')
  })

  it('cannot write, even after turning read-only off', async () => {
    expect(await code('delete from person')).toBe('25006')
    await client.query('set default_transaction_read_only = off')
    for (const sql of ['delete from person', "update person set year_of_birth = 1", 'truncate cohort', 'drop table cohort',
      'create table public.x (a int)', 'call build_cohorts()']) expect(await code(sql), sql).toBe('42501')
  })

  it('cannot see accounts or raise its own rights', async () => {
    expect(await code('select * from auth.users')).toBe('42501')
    expect(await code('set role postgres')).toBe('42501')
    expect(await code('set role service_role')).toBe('42501')
    expect(await code("select pg_read_file('/etc/passwd')")).toBe('42501')
  })
})

it('every table in public has row-level security', async () => {
  const client = new pg.Client({ host: new URL(env('SUPABASE_URL')).hostname, port: 54322, database: 'postgres', user: 'query_reader', password: env('QUERY_DB_PASSWORD') })
  await client.connect()
  const { rows } = await client.query("select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity")
  await client.end()
  expect(rows).toEqual([])
})
