import { z } from 'zod'

const optional = z.string().trim().transform(v => v || undefined).optional()

const schema = z.object({
  API_PORT: z.coerce.number().default(3003),
  API_HOST: z.string().default('127.0.0.1'),
  /** Where browsers reach Supabase. It is also the issuer in every access token. */
  SUPABASE_URL: z.url(),
  /** Where this service reaches Supabase, when that differs (inside Docker). */
  SUPABASE_INTERNAL_URL: z.url().optional(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
  KERNEL_URL: z.url().default('http://127.0.0.1:8888'),
  KERNEL_TOKEN: z.string().min(1),
  ALLOWED_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001,http://localhost:3002').transform(v => v.split(',')),
  ANTHROPIC_API_KEY: optional,
  /** Questions one visitor may send to Claude in an hour. No limit when unset. */
  ASK_LIMIT_PER_HOUR: optional.pipe(z.coerce.number<string | undefined>().int().positive().optional()),
  CLAUDE_MODEL: z.string().default('claude-opus-5-6')
})

export type Config = z.infer<typeof schema>

export function readConfig(environment: NodeJS.ProcessEnv): Config {
  const result = schema.safeParse(environment)
  if (!result.success) throw new Error(`Configuration problem. Run npm run setup.\n${z.prettifyError(result.error)}`)
  return result.data
}
