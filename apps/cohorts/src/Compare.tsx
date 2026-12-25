import { addressOf, formatNumber, formatShare, Link, Note, rich, translator, type RemoteProps } from '@rwd/shared'
import { Chart, Key, shareOn } from './Chart.tsx'
import { loadComparison, useLoad } from './data.ts'
import { messages } from './messages.ts'

/** GI bleeds after two drugs. Python works it out in the kernel (SPEC §4.8). */
export function Compare({ db, language, base, navigate, condition }: RemoteProps & { condition: number | undefined }) {
  const t = translator(messages, language)
  const { data, loading, failed, retry } = useLoad('compare', signal => loadComparison(db, signal))
  const list = condition === undefined ? '/' : `/?condition=${condition}`
  const head = <>
    <Link href={addressOf(base, list)} go={() => navigate(list)}>{t('allCohorts')}</Link>
    <div><h1>{t('compareTitle')}</h1><p className="muted">{t('compareIntro')}</p></div>
  </>

  if (failed) return <>{head}<Note tone="bad" title={t('compareFailed')}><p>{rich(t('compareFailedHint'))}</p>
    <button className="btn quiet" onClick={retry}>{t('retry')}</button></Note></>
  if (loading || !data) return <>{head}<p className="muted" role="status">{t('calculating')}</p></>

  const percent = (share: number) => formatShare(share, language)
  const count = (value: number) => formatNumber(value, language)
  const end = data.days.at(-1)!
  return <>
    {head}
    <div className="panel facts pair">
      {data.groups.map((group, i) => {
        const [, share, low, high] = shareOn(group.curve, end)
        return <div key={group.name}><Key index={i}>{group.name}</Key><b>{percent(share)}</b>
          <span>{t('interval', { low: percent(low), high: percent(high) })}</span><span>{t('countPeople', { count: count(group.people) })}</span></div>
      })}
      <div><span>{t('logRank')}</span><b>{data.p < 0.001 ? `p < ${formatNumber(0.001, language, 3)}` : `p = ${formatNumber(data.p, language, 3)}`}</b>
        <span>{t(data.p < 0.05 ? 'notChance' : 'maybeChance')}</span></div>
    </div>
    <Note tone="warn" title={t('caution')}><p>{t('cautionHint')}</p></Note>
    <figure className="panel chart">
      <figcaption><strong>{t('chartTitle')}</strong><span className="muted">{t('chartHint')}</span></figcaption>
      <Chart language={language} comparison={data} />
    </figure>
    <table className="steps">
      <thead><tr><th scope="col">{t('daysSince')}</th>{data.days.map(day => <th key={day} scope="col" className="num">{day}</th>)}</tr></thead>
      <tbody>{data.groups.map((group, i) => <tr key={group.name}>
        <td><Key index={i}>{group.name}</Key><small>{t('hadBleed')}</small><small>{t('followed')}</small></td>
        {data.days.map((day, j) => <td key={day} className="num">{percent(shareOn(group.curve, day)[1])}<small>{count(group.followed[j]!)}</small></td>)}
      </tr>)}</tbody>
    </table>
    <details className="how">
      <summary>{t('how')}</summary>
      <p>{t('howMethod', { count: count(data.leftOut) })}</p>
      <p>{t('howKernel', { ms: count(data.elapsedMs) })}</p>
      <pre className="panel" tabIndex={0}>{data.code}</pre>
    </details>
  </>
}
