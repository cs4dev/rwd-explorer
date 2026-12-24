import { createClient } from '@supabase/supabase-js'
import { readConfig } from './config.ts'
import type { Db } from './contract.ts'
import type { Database } from './database.types.ts'

export function createDb(): Db {
  const db: Db = createClient<Database>(readConfig('SUPABASE_URL'), readConfig('SUPABASE_PUBLISHABLE_KEY'), {
    global: {
      fetch: async (input, init) => {
        const response = await fetch(input, init)
        // Only data requests: signing out makes an auth request of its own.
        if (response.status === 401 && (input instanceof Request ? input.url : String(input)).includes('/rest/v1/')) void leave(new Headers(init?.headers).get('authorization'))
        return response
      }
    }
  })
  /** Ends a session the server no longer accepts, which brings back the sign-in form. A late answer to an older token must not end a newer session. */
  async function leave(rejected: string | null) {
    const { data } = await db.auth.getSession()
    if (data.session && rejected === `Bearer ${data.session.access_token}`) await db.auth.signOut({ scope: 'local' })
  }
  return db
}
