import { Note, rich, translator, type RemoteModule, type RemoteProps } from '@rwd/shared'
import { Component, useEffect, useState, type ReactNode } from 'react'
import { messages } from './messages.ts'
import { load as loadFromServer, type RemoteName } from './remotes.ts'

const loaded = new Map<RemoteName, RemoteModule>()

/** Shows one micro-frontend, and keeps its failures to itself so the shell and the other app carry on. */
export function RemoteView({ name, load = loadFromServer, ...props }: RemoteProps & { name: RemoteName, load?: typeof loadFromServer }) {
  const t = translator(messages, props.language)
  const [attempt, setAttempt] = useState(0)
  const [module, setModule] = useState(() => loaded.get(name))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (module) return
    let left = false
    load(name).then(next => { loaded.set(name, next); if (!left) setModule(next) }, () => { if (!left) setFailed(true) })
    return () => { left = true }
  }, [name, load, module, attempt])

  const retry = () => { setFailed(false); setAttempt(attempt + 1) }
  const problem = (title: string, hint: string, again: () => void) => <>
    <h1>{t(name)}</h1>
    <Note tone="bad" title={title}><p>{rich(hint)}</p><button className="btn quiet" onClick={again}>{t('retry')}</button></Note>
  </>

  if (failed) return problem(t(`${name}Down`), t(`${name}DownHint`), retry)
  if (!module) return <p className="muted" role="status">{t('loading')}</p>
  const App = module.default
  return <Boundary fallback={again => problem(t(`${name}Crashed`), t('crashedHint'), again)}><App {...props} /></Boundary>
}

class Boundary extends Component<{ fallback: (again: () => void) => ReactNode, children: ReactNode }, { crashed: boolean }> {
  override state = { crashed: false }
  static getDerivedStateFromError() { return { crashed: true } }
  override render() { return this.state.crashed ? this.props.fallback(() => this.setState({ crashed: false })) : this.props.children }
}
