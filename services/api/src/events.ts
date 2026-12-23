export interface Column { name: string, numeric: boolean }
export type Cell = string | number | boolean | null

/** One line of the POST /query response (SPEC §5). */
export type QueryEvent =
  | { type: 'columns', columns: Column[] }
  | { type: 'rows', rows: Cell[][] }
  | { type: 'done', rowCount: number, truncated: boolean, elapsedMs: number }
  | { type: 'error', kind: 'sql' | 'blocked' | 'timeout' | 'offline', message: string }
