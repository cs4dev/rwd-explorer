import { formatNumber, Note, translator, type Language } from '@rwd/shared'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { messages } from './messages.ts'

interface Condition { concept_id: number, concept_name: string }

export function ConditionPicker({ language, conditions, chosen, choose }: {
  language: Language, conditions: Condition[], chosen: number | undefined, choose: (concept: number | undefined) => void
}) {
  const t = translator(messages, language)
  const [search, setSearch] = useState('')
  const list = useRef<HTMLUListElement>(null)
  const term = search.trim().toLowerCase()
  const matches = conditions.filter(row => `${row.concept_name} ${row.concept_id}`.toLowerCase().includes(term))

  // An address with a condition in it can point far down the list.
  useEffect(() => { list.current?.querySelector('[aria-pressed=true]')?.scrollIntoView?.({ block: 'nearest' }) }, [chosen])

  const pick = (concept: number) => { setSearch(''); choose(concept) }
  const enter = (event: KeyboardEvent) => {
    const first = matches[0]
    if (event.key === 'Enter' && term && first) pick(first.concept_id)
  }

  return (
    <section className="panel picker">
      <label>{t('condition')}
        <input className="field" type="search" placeholder={t('searchHint')} value={search} onChange={e => setSearch(e.target.value)} onKeyDown={enter} />
      </label>
      {matches.length
        ? <ul ref={list}>{matches.map(row => <li key={row.concept_id}>
          <button aria-pressed={row.concept_id === chosen} onClick={() => pick(row.concept_id)}>{row.concept_name}<small>{row.concept_id}</small></button>
        </li>)}</ul>
        : <Note title={t('noMatch', { term: search.trim() })}><p>{t('noMatchHint')}</p></Note>}
      {chosen === undefined
        ? <span className="muted">{t('conditionCount', { count: formatNumber(conditions.length, language) })}</span>
        : <button className="btn quiet" onClick={() => choose(undefined)}>{t('clear')}</button>}
    </section>
  )
}
