import { useEffect, useState } from 'react'
import type { RemoteName } from './remotes.ts'

export type AppName = 'shell' | RemoteName
export interface NewVersion { apps: AppName[], id: string }

interface WatchedApp {
  name: AppName
  /** The entry file. It names the app's other files. */
  url: string
  /** Its content when this page loaded the app. */
  running?: string
  /** Its content when the server was last asked. */
  latest?: string
}

const EVERY = 60_000
const watched = new Map<AppName, WatchedApp>()
const hasNewVersion = (app: WatchedApp) => app.latest !== app.running

/**
 * Notices releases of an app this page is running. A build names files after their content, so a different
 * entry file is a different version. Nobody keeps a version number.
 */
export function watch(name: AppName, url: string) {
  if (import.meta.env.MODE === 'development') return // every save would count as a release
  const app = { name, url }
  watched.set(name, app)
  void askServer(app)
}

async function askServer(app: WatchedApp) {
  try {
    const answer = await fetch(app.url, { cache: 'no-cache', signal: AbortSignal.timeout(10_000) })
    if (!answer.ok) return
    app.latest = await answer.text()
    app.running ??= app.latest
  } catch { /* a server that does not answer has not released anything */ }
}

async function check(): Promise<NewVersion | undefined> {
  const apps = [...watched.values()]
  await Promise.all(apps.map(askServer))
  const released = apps.filter(hasNewVersion)
  return released.length ? { apps: released.map(app => app.name), id: released.map(app => app.latest).join() } : undefined
}

/** The newest release this page is not running yet. Asks every minute while the tab is visible, and on coming back to it. */
export function useNewVersion() {
  const [found, setFound] = useState<NewVersion>()
  useEffect(() => {
    let left = false
    const ask = async () => {
      if (document.visibilityState !== 'visible') return
      const next = await check()
      if (!left) setFound(before => before?.id === next?.id ? before : next)
    }
    const timer = setInterval(() => void ask(), EVERY)
    const back = () => void ask()
    document.addEventListener('visibilitychange', back)
    return () => { left = true; clearInterval(timer); document.removeEventListener('visibilitychange', back) }
  }, [])
  return found
}
