import cors from '@fastify/cors'
import Anthropic from '@anthropic-ai/sdk'
import Fastify, { type FastifyReply } from 'fastify'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { PassThrough } from 'node:stream'
import { z } from 'zod'
import { Assistant, languages, type Language } from './ask.ts'
import type { Config } from './config.ts'
import type { Comparison, KernelEvent } from './events.ts'
import { KernelOffline, KernelPool } from './kernel.ts'

const ROW_LIMIT = 1000

const QueryBody = z.object({ sql: z.string().trim().min(1).max(20_000) })
const AskBody = z.object({
  question: z.string().trim().min(1).max(1_000),
  language: z.enum(Object.keys(languages) as [Language, ...Language[]])
})

declare module 'fastify' { interface FastifyRequest { user: { sub: string, role: string, token: string } } }

export async function createServer(config: Config, options: { logger?: boolean, claudeUrl?: string } = {}) {
  const app = Fastify({
    logger: options.logger ?? true,
    trustProxy: (_address, hop) => hop === 0 // the visitor's address comes from the one proxy in front, and only its own entry is believed
  })
  const kernels = new KernelPool(config.KERNEL_URL, config.KERNEL_TOKEN)
  const assistant = config.ANTHROPIC_API_KEY
    ? new Assistant(config.ANTHROPIC_API_KEY, config.CLAUDE_MODEL, options.claudeUrl ? { baseURL: options.claudeUrl } : {})
    : undefined
  const supabase = config.SUPABASE_INTERNAL_URL ?? config.SUPABASE_URL
  const keys = createRemoteJWKSet(new URL('/auth/v1/.well-known/jwks.json', supabase))

  await app.register(cors, { origin: config.ALLOWED_ORIGINS, methods: ['GET', 'POST'] })
  app.addHook('onClose', () => kernels.close())

  app.get('/health', () => ({ ok: true }))

  // eslint-disable-next-line @typescript-eslint/require-await -- Fastify waits for a plugin through its promise
  await app.register(async routes => {
    routes.decorateRequest('user')
    routes.addHook('onRequest', async (request, reply) => {
      const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
      try {
        const { payload } = await jwtVerify(token ?? '', keys, { issuer: `${config.SUPABASE_URL}/auth/v1`, audience: 'authenticated' })
        if (payload.role !== 'authenticated' || !payload.sub) throw new Error('not a user token')
        request.user = { sub: payload.sub, role: 'authenticated', token: token! }
      } catch { return reply.code(401).send({ error: 'unauthorized' }) }
    })

    routes.get('/capabilities', () => ({ ask: Boolean(assistant) }))

    routes.post('/query', (request, reply) => {
      const body = QueryBody.safeParse(request.body)
      if (!body.success) return reply.code(400).send({ error: 'invalid_request' })
      const stopped = whenGone(reply)
      const output = new PassThrough()
      const emit = (event: KernelEvent) => { output.write(JSON.stringify(event) + '\n') }
      const { sub, role } = request.user
      kernels.run({ sql: body.data.sql, limit: ROW_LIMIT, claims: { sub, role } }, emit, stopped)
        .catch((error: unknown) => {
          if (!(error instanceof KernelOffline)) request.log.error({ err: error }, 'query failed')
          else request.log.warn({ reason: error.message }, 'kernel offline')
          emit({ type: 'error', kind: 'offline', message: 'The kernel is not running.' })
        })
        .finally(() => output.end())
      // no-transform and no buffering: rows should reach the browser as they are read.
      return reply.type('application/x-ndjson').header('cache-control', 'no-store, no-transform').header('x-accel-buffering', 'no').send(output)
    })

    routes.get('/compare', async (request, reply) => {
      const { sub, role } = request.user
      let result: Comparison | undefined
      try {
        await kernels.run({ compare: true, claims: { sub, role } }, event => { if (event.type === 'comparison') result = event.result }, whenGone(reply))
      } catch (error) {
        if (!(error instanceof KernelOffline)) throw error
        request.log.warn({ reason: error.message }, 'kernel offline')
      }
      return result ?? reply.code(503).send({ error: 'offline' })
    })

    routes.post('/ask', async (request, reply) => {
      const body = AskBody.safeParse(request.body)
      if (!body.success) return reply.code(400).send({ error: 'invalid_request' })
      if (!assistant) return reply.code(503).send({ error: 'not_configured' })
      if (askedTooOften(request.ip)) return reply.code(429).send({ error: 'ask_limit' })
      try {
        const conditions = await recordedConditions(supabase, request.user.token)
        const result = await assistant.draft(body.data.question, body.data.language, conditions, whenGone(reply))
        if (result.ok) return { sql: result.sql, explanation: result.explanation }
        if (result.reason === 'unanswerable') return reply.code(422).send({ error: 'unanswerable', explanation: result.explanation })
        return reply.code(502).send({ error: 'ask_failed' })
      } catch (error) {
        if (error instanceof Anthropic.APIUserAbortError) return reply.code(499).send()
        // Log the kind of failure, never the question (RULES R11).
        const status = error instanceof Anthropic.APIError ? error.status as number | undefined : undefined
        request.log.error({ kind: error instanceof Error ? error.name : 'unknown', status }, 'ask failed')
        if (error instanceof Anthropic.AuthenticationError) return reply.code(502).send({ error: 'key_rejected' })
        if (error instanceof Anthropic.RateLimitError) return reply.code(502).send({ error: 'rate_limited' })
        return reply.code(502).send({ error: 'ask_failed' })
      }
    })
  })

  const asked = new Map<string, number[]>()
  /** Everyone shares the demo account, so visitors are told apart by address. */
  // ponytail: in memory and per address, so a restart or a new address starts again. The spend limit on the Claude account is the real cap.
  function askedTooOften(visitor: string): boolean {
    if (!config.ASK_LIMIT_PER_HOUR) return false
    const hourAgo = Date.now() - 3_600_000
    for (const [address, times] of asked) if (times.at(-1)! <= hourAgo) asked.delete(address)
    const recent = (asked.get(visitor) ?? []).filter(time => time > hourAgo)
    if (recent.length >= config.ASK_LIMIT_PER_HOUR) return true
    asked.set(visitor, [...recent, Date.now()])
    return false
  }

  let conditionList: string | undefined
  /** The 80 recorded conditions, read once with the caller's own rights. */
  async function recordedConditions(url: string, token: string): Promise<string> {
    if (conditionList) return conditionList
    const response = await fetch(`${url}/rest/v1/condition_summary?select=concept_id,concept_name&order=concept_id`, {
      headers: { authorization: `Bearer ${token}`, apikey: config.SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(10_000)
    })
    if (!response.ok) throw new Error(`condition list: ${response.status}`)
    const rows = await response.json() as { concept_id: number, concept_name: string }[]
    conditionList = rows.map(row => `${row.concept_id} ${row.concept_name}`).join('\n')
    return conditionList
  }

  return app
}

/** Aborts when the browser goes away before the response is complete: Stop, or a closed tab. */
function whenGone(reply: FastifyReply): AbortSignal {
  const controller = new AbortController()
  reply.raw.once('close', () => { if (!reply.raw.writableFinished) controller.abort() })
  return controller.signal
}
