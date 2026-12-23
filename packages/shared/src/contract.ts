import type { SupabaseClient } from '@supabase/supabase-js'
import type { ComponentType } from 'react'
import type { Database } from './database.types.ts'
import type { Language } from './i18n.tsx'

export type Db = SupabaseClient<Database>

/** Everything the shell gives a micro-frontend. This is the whole contract between them. */
export interface RemoteProps {
  /** Signed-in Supabase client. */
  db: Db
  language: Language
  /** Where the host mounted this app, such as "/cohorts". Empty when it runs by itself. */
  base: string
  /** The rest of the address, always starting with "/", with any query string: "/3?page=2". */
  path: string
  /** Go to another path inside this app. */
  navigate: (path: string) => void
}

/** What each remote exposes as "./App". */
export interface RemoteModule { default: ComponentType<RemoteProps> }
