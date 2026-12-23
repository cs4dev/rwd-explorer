import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import type { Db } from './contract.ts'

/** undefined while the stored session is being read, null when signed out. */
export function useSession(db: Db): Session | null | undefined {
  const [session, setSession] = useState<Session | null>()
  useEffect(() => {
    // Fires at once with the stored session, then on every sign-in, refresh and sign-out.
    const { data } = db.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [db])
  return session
}
