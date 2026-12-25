import { addressOf, formatNumber, formatPercent, formatShare, Link, Note, rich, translator, type RemoteProps } from '@rwd/shared'
import { useState } from 'react'
import { Chart, Key, shareOn } from './Chart.tsx'
import { loadComparison, useLoad } from './data.ts'
import { messages } from './messages.ts'

/** GI bleeds after two drugs, before and after matching the two groups. Python works it out in the kernel (SPEC §4.8). */
export function Compare({ db, language, base, navigate, condition }: RemoteProps & { condition: number | undefined }) {
  const t = translator(messages, language)
  const { data, loading, failed, retry } = useLoad('compare', signal => loadComparison(db, signal))
  const [matched, setMatched] = useState(false)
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
  const chance = (p: number) => p < 0.001 ? `p < ${formatNumber(0.001, language, 3)}` : `p = ${formatNumber(p, language, 3)}`
  const end = data.days.at(-1)!
  const side = matched ? data.after : data.before
  // Both views share one scale, so switching shows the lines move and not the axis.
  const highest = Math.max(...[data.before, data.after].flatMap(({ groups }) => groups.map(group => shareOn(group.curve, end)[3])))
  const traits = String(data.traits)
  const names = side.groups.map(group => <th key={group.name} scope="col" className="num">{group.name}</th>)
  return <>
    {head}
    <div className="matching">
      <fieldset className="switch"><legend>{t('matching')}</legend>{[false, true].map(after => <label key={String(after)}>
        <input type="radio" name="matching" checked={matched === after} onChange={() => setMatched(after)} /><span>{t(after ? 'after' : 'before')}</span>
      </label>)}</fieldset>
      <p className="muted">{matched ? t('whoAfter', { count: count(side.groups[0]!.people) }) : t('whoBefore')}</p>
    </div>
    <div className="panel facts pair">
      {side.groups.map((group, i) => {
        const [, share, low, high] = shareOn(group.curve, end)
        return <div key={group.name}><Key index={i}>{group.name}</Key><b>{percent(share)}</b>
          <span>{t('interval', { low: percent(low), high: percent(high) })}</span><span>{t('countPeople', { count: count(group.people) })}</span></div>
      })}
      <div><span>{t('logRank')}</span><b>{chance(side.p)}</b><span>{t(side.p < 0.05 ? 'notChance' : 'maybeChance')}</span></div>
    </div>
    <Note tone="warn" title={t('caution')}><p>{t(matched ? 'cautionAfter' : 'cautionBefore')}</p></Note>
    <figure className="panel chart">
      <figcaption><strong>{t('chartTitle')}</strong><span className="muted">{t('chartHint')}</span></figcaption>
      <Chart language={language} days={data.days} groups={side.groups} highest={highest} />
    </figure>
    <table className="steps">
      <thead><tr><th scope="col">{t('daysSince')}</th>{data.days.map(day => <th key={day} scope="col" className="num">{day}</th>)}</tr></thead>
      <tbody>{side.groups.map((group, i) => <tr key={group.name}>
        <td><Key index={i}>{group.name}</Key><small>{t('hadBleed')}</small><small>{t('followed')}</small></td>
        {data.days.map((day, j) => <td key={day} className="num">{percent(shareOn(group.curve, day)[1])}<small>{count(group.followed[j]!)}</small></td>)}
      </tr>)}</tbody>
    </table>
    <div className="halves">
      <section className="panel half">
        <h2>{t('alikeTitle')}</h2>
        <p className="muted">{side.uneven ? t('unevenSome', { uneven: String(side.uneven), traits }) : t('unevenNone', { traits })}</p>
        <table>
          <thead><tr><th scope="col">{t('beforeDose')}</th>{names}</tr></thead>
          <tbody>{side.alike.map(({ trait, values }) => <tr key={trait}>
            <td>{trait === 'female' ? t('female') : trait === 'age' ? t('medianAgeShort') : trait}</td>
            {values.map((value, i) => <td key={i} className="num">{trait === 'age' ? count(value) : formatPercent(value, 1, language)}</td>)}
          </tr>)}</tbody>
        </table>
      </section>
      <section className="panel half">
        <h2>{t('ulcerTitle')}</h2>
        <p className="muted">{t('ulcerHint')}</p>
        <table>
          <thead><tr><th scope="col">{t('bleedBy')}</th>{names}</tr></thead>
          <tbody>{(['withoutUlcer', 'withUlcer'] as const).map(part => <tr key={part}>
            <td>{t(part === 'withUlcer' ? 'ulcer' : 'noUlcer')}<small>{chance(side[part].p)}</small></td>
            {side[part].groups.map(group => <td key={group.name} className="num">{percent(shareOn(group.curve, end)[1])}<small>{t('countPeople', { count: count(group.people) })}</small></td>)}
          </tr>)}</tbody>
        </table>
        <p className="muted small">{t('ulcerNote')}</p>
      </section>
    </div>
    <details className="how">
      <summary>{t('how')}</summary>
      <p>{t('howMethod', { count: count(data.leftOut) })}</p>
      <p>{t('howMatching', { count: String(data.traits - 3) })}</p>
      <p>{t('howKernel', { ms: count(data.elapsedMs) })}</p>
      <pre className="panel" tabIndex={0}>{data.code}</pre>
    </details>
  </>
}
