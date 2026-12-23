import { addressOf, formatNumber, formatPercent, Link, Note, translator, type RemoteProps } from '@rwd/shared'
import { loadCohort, loadConditionInCohort, loadPeople, PAGE_SIZE, useLoad } from './data.ts'
import { messages } from './messages.ts'

/** OMOP concept ids for recorded sex. */
const FEMALE = 8532, MALE = 8507

export function CohortDetail({ db, language, base, navigate, cohort, condition, page }: RemoteProps & {
  cohort: number, condition: number | undefined, page: number
}) {
  const t = translator(messages, language)
  const details = useLoad('details', signal => loadCohort(db, cohort, signal))
  const people = useLoad(String(page), signal => loadPeople(db, cohort, page, signal))
  const filter = useLoad(String(condition), signal => condition === undefined ? Promise.resolve(null) : loadConditionInCohort(db, cohort, condition, signal))

  const list = condition === undefined ? '/' : `/?condition=${condition}`
  const back = <Link href={addressOf(base, list)} go={() => navigate(list)}>{t('allCohorts')}</Link>
  const parts = [details, people, filter]

  if (parts.some(part => part.failed)) {
    return <>{back}<Note tone="bad" title={t('failed')}><p>{t('failedHint')}</p>
      <button className="btn quiet" onClick={() => parts.filter(part => part.failed).forEach(part => part.retry())}>{t('retry')}</button></Note></>
  }
  if (details.data === null) return <>{back}<Note title={t('noCohort')}><p>{t('noCohortHint')}</p></Note></>
  if (!details.data) return <>{back}<p className="muted" role="status">{t('loading')}</p></>

  const data = details.data
  const number = (value: number) => formatNumber(value, language, Number.isInteger(value) ? 0 : 1)
  const last = Math.max(1, Math.ceil(data.people / PAGE_SIZE))
  const turn = (to: number) => navigate(`/${cohort}?${new URLSearchParams({ ...(condition === undefined ? {} : { condition: String(condition) }), page: String(to) })}`)

  return <>
    {back}
    <div>
      <h1>{data.cohort_definition_name}</h1>
      <p className="muted">{data.cohort_definition_description} · {t('cohortId')} <span className="mono">{cohort}</span>
        {filter.data && <> · {t('countWith', { count: number(filter.data.people), condition: filter.data.name })}</>}</p>
    </div>
    <div className="panel facts">
      <div><b>{number(data.people)}</b>{t('peopleLabel')}</div>
      <div><b>{formatPercent(data.female, data.people, language)}</b>{t('femaleLabel')}</div>
      <div><b>{number(data.median_age_at_entry)}</b>{t('medianAge')}</div>
    </div>
    <div className="two">
      <section>
        <h2>{t('commonConditions')}</h2>
        <table>
          <thead><tr><th scope="col">{t('condition')}</th><th scope="col" className="num">{t('people')}</th></tr></thead>
          <tbody>{data.top.map(row => <tr key={row.concept_id}>
            <td>{row.concept_name}<div className="meter"><i style={{ width: `${100 * row.people / data.people}%` }} /></div></td>
            <td className="num">{number(row.people)}</td>
          </tr>)}</tbody>
        </table>
      </section>
      <section>
        <h2>{t('people')}</h2>
        <table aria-busy={people.loading}>
          <thead><tr><th scope="col">{t('personId')}</th><th scope="col">{t('sex')}</th><th scope="col" className="num">{t('birthYear')}</th><th scope="col">{t('entered')}</th></tr></thead>
          <tbody>{people.data?.map(row => <tr key={row.person_id}>
            <td className="mono">{row.person_id}</td>
            <td>{t(row.gender_concept_id === FEMALE ? 'female' : row.gender_concept_id === MALE ? 'male' : 'unknown')}</td>
            <td className="num">{row.year_of_birth}</td>
            <td>{row.cohort_start_date}</td>
          </tr>)}</tbody>
        </table>
        <div className="row pages">
          <span className="muted">{page <= last && t('range', { from: number((page - 1) * PAGE_SIZE + 1), to: number(Math.min(page * PAGE_SIZE, data.people)), total: number(data.people) })}</span>
          <button className="btn quiet push" disabled={page <= 1} onClick={() => turn(Math.min(page - 1, last))}>{t('previous')}</button>
          <button className="btn quiet" disabled={page >= last} onClick={() => turn(page + 1)}>{t('next')}</button>
        </div>
      </section>
    </div>
  </>
}
