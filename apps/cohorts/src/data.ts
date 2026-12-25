import { readConfig, type Db } from '@rwd/shared'
import { useEffect, useEffectEvent, useState } from 'react'

// Every count here is worked out in the database (RULES R5). This file only asks for it.

export const PAGE_SIZE = 25
const TIMEOUT_MS = 10_000

export async function loadOverview(db: Db, signal: AbortSignal) {
  const [cohorts, conditions] = await Promise.all([
    db.from('cohort_summary').select().order('cohort_definition_id').abortSignal(signal).throwOnError(),
    db.from('condition_summary').select().order('concept_name').abortSignal(signal).throwOnError()
  ])
  return { cohorts: cohorts.data, conditions: conditions.data }
}

/** People per cohort who ever had the condition. A cohort with none is not in the map. */
export async function loadCounts(db: Db, concept: number, signal: AbortSignal) {
  const { data } = await db.rpc('cohort_condition_counts', { concept }).abortSignal(signal).throwOnError()
  return new Map(data.map(row => [row.cohort_definition_id, row.people]))
}

/** Null when there is no such cohort. */
export async function loadCohort(db: Db, cohort: number, signal: AbortSignal) {
  const [summary, profile, top] = await Promise.all([
    db.from('cohort_summary').select().eq('cohort_definition_id', cohort).abortSignal(signal).maybeSingle().throwOnError(),
    db.rpc('cohort_profile', { cohort }).abortSignal(signal).throwOnError(),
    db.rpc('cohort_top_conditions', { cohort }).abortSignal(signal).throwOnError()
  ])
  const facts = profile.data[0]
  return summary.data && facts ? { ...summary.data, ...facts, top: top.data } : null
}

export async function loadPeople(db: Db, cohort: number, page: number, signal: AbortSignal) {
  const from = (page - 1) * PAGE_SIZE
  const { data } = await db.from('cohort_person').select().eq('cohort_definition_id', cohort)
    .order('person_id').range(from, from + PAGE_SIZE - 1).abortSignal(signal).throwOnError()
  return data
}

export async function loadConditionInCohort(db: Db, cohort: number, concept: number, signal: AbortSignal) {
  const [condition, counts] = await Promise.all([
    db.from('condition_summary').select().eq('concept_id', concept).abortSignal(signal).maybeSingle().throwOnError(),
    loadCounts(db, concept, signal)
  ])
  return condition.data && { name: condition.data.concept_name, people: counts.get(cohort) ?? 0 }
}

/** Each order in which people started the painkillers, most common first. */
export async function loadPathways(db: Db, signal: AbortSignal) {
  const { data } = await db.from('drug_pathway').select().order('people', { ascending: false }).order('drugs').abortSignal(signal).throwOnError()
  return data.map(row => ({ drugs: row.drugs ?? [], people: row.people }))
}

/** Day, share of people who had the event by then, and the low and high end of its 95% interval. */
export type Point = [day: number, share: number, low: number, high: number]
export interface Outcome {
  groups: { name: string, people: number, followed: number[], curve: Point[] }[]
  p: number
}
/** One view of the two drugs. A trait is "female", "age" or a condition's name. */
export interface Side extends Outcome {
  uneven: number
  alike: { trait: string, values: number[] }[]
  withoutUlcer: Outcome
  withUlcer: Outcome
}
export interface Comparison {
  days: number[]
  before: Side
  after: Side
  traits: number
  leftOut: number
  elapsedMs: number
  code: string
}

/** Comes from the API, because it is worked out in Python and not in the database. */
export async function loadComparison(db: Db, signal: AbortSignal) {
  const { data } = await db.auth.getSession()
  const response = await fetch(`${readConfig('PUBLIC_API_URL')}/compare`, { signal, headers: { authorization: `Bearer ${data.session?.access_token}` } })
  if (!response.ok) throw new Error(`compare: ${response.status}`)
  return await response.json() as Comparison
}

/** Loads again when the key changes, and keeps showing the last data until the new data is there. */
export function useLoad<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ run: string, data?: T }>()
  const run = `${attempt} ${key}`
  const start = useEffectEvent(load)
  useEffect(() => {
    const left = new AbortController()
    const settle = (next: { run: string, data?: T }) => { if (!left.signal.aborted) setResult(next) }
    start(AbortSignal.any([left.signal, AbortSignal.timeout(TIMEOUT_MS)])).then(data => settle({ run, data }), () => settle({ run }))
    return () => left.abort()
  }, [run])
  const settled = result?.run === run
  return { data: result?.data, loading: !settled, failed: settled && !('data' in result), retry: () => setAttempt(attempt + 1) }
}
