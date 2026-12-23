import { createClient } from '@supabase/supabase-js'
import { readConfig } from './config.ts'
import type { Db } from './contract.ts'
import type { Database } from './database.types.ts'

export const createDb = (): Db => createClient<Database>(readConfig('SUPABASE_URL'), readConfig('SUPABASE_PUBLISHABLE_KEY'))
