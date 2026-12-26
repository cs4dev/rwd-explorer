import { useCallback, useEffect, useState } from 'react'
import { remotes, type RemoteName } from './remotes.ts'

/** The menu, in order. The cohorts app has two places in it. */
export const menu = [['cohorts', '/cohorts'], ['analyses', '/cohorts/analyses'], ['query', '/query']] as const
export type Section = typeof menu[number][0]

export type Route = { page: 'landing' } | { page: 'remote', name: RemoteName, section: Section, base: string, path: string } | { page: 'not-found' }

/** "/cohorts/3?page=2" belongs to the cohorts app, which sees "/3?page=2". */
export function match(address: string): Route {
  const { pathname, search } = new URL(address, 'http://shell')
  if (pathname === '/') return { page: 'landing' }
  const name = remotes.find(remote => pathname === `/${remote}` || pathname.startsWith(`/${remote}/`))
  if (!name) return { page: 'not-found' }
  const path = pathname.slice(name.length + 1) || '/'
  const section = name === 'cohorts' && /^\/(analyses|compare|pathways)$/.test(path) ? 'analyses' : name
  return { page: 'remote', name, section, base: `/${name}`, path: path + search }
}

const here = () => location.pathname + location.search

export function useAddress() {
  const [address, setAddress] = useState(here)
  useEffect(() => {
    const back = () => setAddress(here())
    addEventListener('popstate', back)
    return () => removeEventListener('popstate', back)
  }, [])
  const go = useCallback((to: string, replace = false) => {
    history[replace ? 'replaceState' : 'pushState'](null, '', to)
    // Changing a filter or page keeps the scroll position. A new page starts at the top.
    if (new URL(to, location.href).pathname !== new URL(address, location.href).pathname) scrollTo(0, 0)
    setAddress(here())
  }, [address])
  return { address, go }
}
