import { loadRemote, registerRemotes } from '@module-federation/runtime'
import { readConfig, type RemoteModule } from '@rwd/shared'
import { watch } from './versions.ts'

export const remotes = ['cohorts', 'query'] as const
export type RemoteName = typeof remotes[number]

const address = { cohorts: 'PUBLIC_COHORTS_URL', query: 'PUBLIC_QUERY_URL' } as const
let attempts = 0

/** Fetches a micro-frontend from its own server, at run time. The shell's build knows nothing about it. */
export async function load(name: RemoteName): Promise<RemoteModule> {
  // A new address on each attempt, because browsers and the runtime both remember a failed one.
  const entry = `${readConfig(address[name])}/remoteEntry.js?attempt=${++attempts}`
  watch(name, entry) // before the app loads, so that a release in between is noticed
  registerRemotes([{ name, entry, type: 'module' }], { force: true })
  const module = await loadRemote<RemoteModule>(`${name}/App`)
  if (!module) throw new Error(`${name} exposes no App`)
  return module
}
