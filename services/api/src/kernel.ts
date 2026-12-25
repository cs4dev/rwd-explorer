import { randomUUID } from 'node:crypto'
import { WebSocket } from 'ws'
import type { KernelEvent } from './events.ts'

const MIME = 'application/vnd.rwd.event+json'
const START_TIMEOUT_MS = 20_000
/** Postgres ends a statement at 30 s. This is the backstop if the kernel itself hangs. */
const RUN_TIMEOUT_MS = 40_000
const INTERRUPT_GRACE_MS = 5_000

interface Claims { sub: string, role: string }
/** The two things the kernel does. Only the first takes anything from the user. */
type Job = { sql: string, limit: number, claims: Claims } | { compare: true, claims: Claims }

/** The payload is base64, so nothing the user typed can become Python (RULES R6). */
const program = (job: Job, payload: string) => 'sql' in job
  ? `import rwd_query; rwd_query.run("${payload}")`
  : `import rwd_compare; rwd_compare.run("${payload}")`

interface KernelMessage {
  channel: string
  header: { msg_type: string }
  parent_header: { msg_id?: string }
  content: { execution_state?: string, data?: Record<string, unknown>, ename?: string }
}

export class KernelOffline extends Error {}

/** One Jupyter kernel, reached over the Kernel Gateway's HTTP and WebSocket API. */
class Kernel {
  readonly id: string
  private gateway: Gateway
  private socket: WebSocket

  private constructor(gateway: Gateway, id: string, socket: WebSocket) {
    this.gateway = gateway
    this.id = id
    this.socket = socket
  }

  static async start(gateway: Gateway): Promise<Kernel> {
    const { id } = await gateway.request<{ id: string }>('POST', '/api/kernels', { name: 'python3' })
    const socket = new WebSocket(`${gateway.url.replace(/^http/, 'ws')}/api/kernels/${id}/channels`, {
      headers: gateway.headers, handshakeTimeout: START_TIMEOUT_MS
    })
    await new Promise<void>((resolve, reject) => {
      socket.once('open', resolve)
      socket.once('error', e => reject(new KernelOffline(e.message)))
    })
    socket.on('error', () => socket.terminate())
    return new Kernel(gateway, id, socket)
  }

  get alive() { return this.socket.readyState === WebSocket.OPEN }

  /** Runs one job. Resolves when the kernel is idle again, false if it had to be abandoned. */
  run(job: Job, emit: (event: KernelEvent) => void, signal: AbortSignal): Promise<boolean> {
    const id = randomUUID()
    const payload = Buffer.from(JSON.stringify(job)).toString('base64')
    return new Promise(resolve => {
      let ended = false
      let grace: NodeJS.Timeout | undefined
      const finish = (reusable: boolean) => {
        clearTimeout(limit)
        clearTimeout(grace)
        this.socket.off('message', onMessage)
        this.socket.off('close', onClose)
        signal.removeEventListener('abort', onAbort)
        resolve(reusable)
      }
      const relay = (event: KernelEvent) => {
        if (ended || signal.aborted) return
        ended = event.type !== 'columns' && event.type !== 'rows'
        emit(event)
      }
      const offline = () => relay({ type: 'error', kind: 'offline', message: 'The kernel stopped before the query finished.' })
      const onClose = () => { offline(); finish(false) }
      const onMessage = (raw: Buffer) => {
        const message = JSON.parse(raw.toString()) as KernelMessage
        if (message.parent_header.msg_id !== id || message.channel !== 'iopub') return
        if (message.header.msg_type === 'display_data') {
          const event = message.content.data?.[MIME]
          if (event) relay(event as KernelEvent)
        } else if (message.header.msg_type === 'status' && message.content.execution_state === 'idle') {
          offline() // Only reaches the browser if the run ended without saying how.
          finish(true)
        }
      }
      // KeyboardInterrupt in the kernel makes psycopg cancel the statement in Postgres.
      const interrupt = () => {
        this.gateway.request('POST', `/api/kernels/${this.id}/interrupt`).catch(() => undefined)
        grace ??= setTimeout(() => finish(false), INTERRUPT_GRACE_MS)
      }
      const onAbort = () => interrupt()
      const limit = setTimeout(() => {
        relay({ type: 'error', kind: 'timeout', message: 'The query took too long.' })
        interrupt()
      }, RUN_TIMEOUT_MS)

      this.socket.on('message', onMessage)
      this.socket.on('close', onClose)
      signal.addEventListener('abort', onAbort)
      this.socket.send(JSON.stringify({
        channel: 'shell',
        header: { msg_id: id, msg_type: 'execute_request', username: 'api', session: id, date: new Date().toISOString(), version: '5.3' },
        parent_header: {}, metadata: {}, buffers: [],
        content: { code: program(job, payload), silent: false, store_history: false, user_expressions: {}, allow_stdin: false, stop_on_error: false }
      }))
      if (signal.aborted) interrupt()
    })
  }

  async stop() {
    this.socket.terminate()
    await this.gateway.request('DELETE', `/api/kernels/${this.id}`).catch(() => undefined)
  }
}

class Gateway {
  readonly url: string
  readonly headers: Record<string, string>

  constructor(url: string, token: string) {
    this.url = url
    this.headers = { authorization: `token ${token}` }
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response
    try {
      response = await fetch(this.url + path, {
        method, headers: { ...this.headers, 'content-type': 'application/json' },
        body: body === undefined ? null : JSON.stringify(body), signal: AbortSignal.timeout(START_TIMEOUT_MS)
      })
    } catch (cause) { throw new KernelOffline('The kernel gateway did not answer.', { cause }) }
    if (!response.ok) throw new KernelOffline(`The kernel gateway answered ${response.status}.`)
    return (response.status === 204 ? undefined : await response.json()) as T
  }
}

/** A few warm kernels, one query at a time in each. Later queries wait for a free one. */
export class KernelPool {
  private gateway: Gateway
  private idle: Kernel[] = []
  private busy = 0
  private waiting: (() => void)[] = []
  private size: number

  constructor(url: string, token: string, size = 3) {
    this.gateway = new Gateway(url, token)
    this.size = size
  }

  async run(job: Job, emit: (event: KernelEvent) => void, signal: AbortSignal): Promise<void> {
    while (this.busy >= this.size) await new Promise<void>(resolve => this.waiting.push(resolve))
    this.busy++
    try {
      if (signal.aborted) return
      const kernel = await this.take()
      const reusable = await kernel.run(job, emit, signal)
      if (reusable && kernel.alive) this.idle.push(kernel)
      else await kernel.stop()
    } finally {
      this.busy--
      this.waiting.shift()?.()
    }
  }

  private async take(): Promise<Kernel> {
    // The gateway may have restarted or culled a kernel, so skip any that have gone.
    for (let kernel = this.idle.pop(); kernel; kernel = this.idle.pop()) if (kernel.alive) return kernel
    return Kernel.start(this.gateway)
  }

  async close() { await Promise.all(this.idle.splice(0).map(kernel => kernel.stop())) }
}
