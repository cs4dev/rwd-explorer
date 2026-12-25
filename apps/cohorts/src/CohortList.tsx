import { formatNumber, formatPercent, Link, Note, translator, type RemoteProps } from '@rwd/shared'
import { ConditionPicker } from './ConditionPicker.tsx'
import { loadCounts, loadOverview, useLoad } from './data.ts'
import { messages } from './messages.ts'

export function CohortList({ db, language, base, navigate, condition }: RemoteProps & { condition: number | undefined }) {
  const t = translator(messages, language)
  const overview = useLoad('overview', signal => loadOverview(db, signal))
  const counts = useLoad(String(condition), signal => condition === undefined ? Promise.resolve(undefined) : loadCounts(db, condition, signal))

  if (overview.failed || counts.failed) {
    const retry = () => { if (overview.failed) overview.retry(); if (counts.failed) counts.retry() }
    return <><h1>{t('cohorts')}</h1>
      <Note tone="bad" title={t('failed')}><p>{t('failedHint')}</p><button className="btn quiet" onClick={retry}>{t('retry')}</button></Note></>
  }
  if (!overview.data) return <><h1>{t('cohorts')}</h1><p className="muted" role="status">{t('loading')}</p></>

  const { cohorts, conditions } = overview.data
  const chosen = conditions.find(row => row.concept_id === condition)
  const query = condition === undefined ? '' : `?condition=${condition}`

  return <>
    <h1>{t('cohorts')}</h1>
    <div className="browse">
      <ConditionPicker language={language} conditions={conditions} chosen={condition}
        choose={concept => navigate(concept === undefined ? '/' : `/?condition=${concept}`)} />
      <div className="results">
        {condition !== undefined && !chosen && <Note title={t('noMatch', { term: String(condition) })}><p>{t('noMatchHint')}</p></Note>}
        <table className="cohorts" aria-busy={counts.loading}>
          <thead><tr>
            <th scope="col">{t('cohort')}</th>
            <th scope="col" className="num">{t('people')}</th>
            {chosen && <th scope="col" className="num">{t('peopleWith', { condition: chosen.concept_name })}</th>}
          </tr></thead>
          <tbody>{cohorts.map(cohort => {
            const id = cohort.cohort_definition_id
            const people = counts.data?.get(id) ?? 0
            return <tr key={id}>
              <td>
                <Link href={`${base}/${id}${query}`} go={() => navigate(`/${id}${query}`)}>{cohort.cohort_definition_name}</Link>
                <small>{cohort.cohort_definition_description}</small>
              </td>
              <td className="num">{formatNumber(cohort.people, language)}</td>
              {chosen && <td className="num">{counts.loading ? '…' : `${formatNumber(people, language)} (${formatPercent(people, cohort.people, language)})`}</td>}
            </tr>
          })}</tbody>
        </table>
        <section className="panel offer">
          <div><h2>{t('compareTitle')}</h2><p className="muted">{t('compareOffer')}</p></div>
          <button className="btn quiet" onClick={() => navigate(`/compare${query}`)}>{t('compare')}</button>
        </section>
        <section className="panel offer">
          <div><h2>{t('pathwaysTitle')}</h2><p className="muted">{t('pathwaysOffer')}</p></div>
          <button className="btn quiet" onClick={() => navigate(`/pathways${query}`)}>{t('show')}</button>
        </section>
      </div>
    </div>
  </>
}
