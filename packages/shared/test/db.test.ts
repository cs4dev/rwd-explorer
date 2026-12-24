import type { Session } from '@supabase/supabase-js'
import { afterEach, expect, it, vi } from 'vitest'
import { createDb } from '../src/db.ts'

afterEach(() => { vi.unstubAllGlobals(); localStorage.clear() })

/** Asks for data with the token "old", which the server answers with this status. */
async function ask(status: number, tokenByThen = 'old') {
  const session = (token: string) => ({ access_token: token, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Date.now() / 1000 + 3600, user: { id: 'u' } }) as Session
  const db = createDb()
  const getSession = vi.spyOn(db.auth, 'getSession').mockResolvedValue({ data: { session: session('old') }, error: null })
  const signOut = vi.spyOn(db.auth, 'signOut').mockResolvedValue({ error: null })
  vi.stubGlobal('fetch', vi.fn((_input: unknown, init?: RequestInit) => {
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer old')
    getSession.mockResolvedValue({ data: { session: session(tokenByThen) }, error: null })
    return Promise.resolve(new Response('{}', { status }))
  }))
  await db.from('cohort_summary').select()
  await new Promise(resolve => setTimeout(resolve))
  return signOut
}

it('signs out when the server rejects the session', async () => {
  expect(await ask(401)).toHaveBeenCalledExactlyOnceWith({ scope: 'local' })
})
it('stays signed in when the server fails for another reason', async () => {
  expect(await ask(403)).not.toHaveBeenCalled()
})
it('keeps a newer session when an older token is rejected late', async () => {
  expect(await ask(401, 'new')).not.toHaveBeenCalled()
})
