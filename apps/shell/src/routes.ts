import { useCallback, useEffect, useState } from 'react'
import { remotes, type RemoteName } from './remotes.ts'

export type Route = { page: 'landing' } | { page: 'remote', name: RemoteName, base: string, path: string } | { page: 'not-found' }

/** "/cohorts/3?page=2" belongs to the cohorts app, which sees "/3?page=2". */
export function match(address: string): Route {
  const { pathname, search } = new URL(address, 'http://shell')
  if (pathname === '/') return { page: 'landing' }
  const name = remotes.find(remote => pathname === `/${remote}` || pathname.startsWith(`/${remote}/`))
  if (!name) return { page: 'not-found' }
  return { page: 'remote', name, base: `/${name}`, path: (pathname.slice(name.length + 1) || '/') + search }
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
