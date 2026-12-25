export interface Column { name: string, numeric: boolean }
export type Cell = string | number | boolean | null

/** One line of the POST /query response (SPEC §5). */
export type QueryEvent =
  | { type: 'columns', columns: Column[] }
  | { type: 'rows', rows: Cell[][] }
  | { type: 'done', rowCount: number, truncated: boolean, elapsedMs: number }
  | { type: 'error', kind: 'sql' | 'blocked' | 'timeout' | 'offline', message: string }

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
/** The GET /compare response (SPEC §5). */
export interface Comparison {
  days: number[]
  before: Side
  after: Side
  traits: number
  leftOut: number
  elapsedMs: number
  code: string
}

/** What the kernel publishes. */
export type KernelEvent = QueryEvent | { type: 'comparison', result: Comparison }
