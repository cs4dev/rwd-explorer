import { addressOf, formatNumber, formatPercent, formatShare, Link, Note, translator, type RemoteProps } from '@rwd/shared'
import { useState, type PointerEvent } from 'react'
import { colors, Key, useWidth } from './Chart.tsx'
import { loadPathways, useLoad } from './data.ts'
import { messages } from './messages.ts'

type Pathway = Awaited<ReturnType<typeof loadPathways>>[number]
const COMMON = 8
const HEIGHT = 460, TOP = 26, BOTTOM = 18, GAP = 28, BAR = 10, TIP = 130

const sum = (pathways: Pathway[]) => pathways.reduce((total, pathway) => total + pathway.people, 0)

/** The order in which people started four painkillers. The database works it out (SPEC §4.9). */
export function Pathways({ db, language, base, navigate, condition }: RemoteProps & { condition: number | undefined }) {
  const t = translator(messages, language)
  const { data, failed, retry } = useLoad('pathways', signal => loadPathways(db, signal))
  const list = condition === undefined ? '/' : `/?condition=${condition}`
  const head = <>
    <Link href={addressOf(base, list)} go={() => navigate(list)}>{t('allCohorts')}</Link>
    <div><h1>{t('pathwaysTitle')}</h1><p className="muted">{t('pathwaysIntro')}</p></div>
  </>
  if (failed) return <>{head}<Note tone="bad" title={t('pathwaysFailed')}><p>{t('pathwaysFailedHint')}</p>
    <button className="btn quiet" onClick={retry}>{t('retry')}</button></Note></>
  if (!data) return <>{head}<p className="muted" role="status">{t('loading')}</p></>

  const total = sum(data)
  // A drug keeps its color wherever it appears.
  const drugs = [...new Set(data.flatMap(pathway => pathway.drugs))].sort()
  const table = (pathways: Pathway[]) => <table className="orders">
    <thead><tr><th scope="col">{t('order')}</th><th scope="col" className="num">{t('people')}</th><th scope="col" className="num">{t('share')}</th></tr></thead>
    <tbody>{pathways.map(({ drugs: order, people }) => <tr key={order.join()}>
      <td>{order.map(drug => <Key key={drug} index={drugs.indexOf(drug)}>{drug}</Key>)}</td>
      <td className="num">{formatNumber(people, language)}</td><td className="num">{formatShare(people / total, language)}</td>
    </tr>)}</tbody>
  </table>

  return <>
    {head}
    <div className="panel facts pair">{(['startedOne', 'startedTwo', 'startedThree'] as const).map((label, i) => {
      const people = sum(data.filter(pathway => pathway.drugs.length === i + 1))
      return <div key={label}><span>{t(label)}</span><b>{formatPercent(people, total, language)}</b><span>{t('countPeople', { count: formatNumber(people, language) })}</span></div>
    })}</div>
    <figure className="panel chart">
      <figcaption><strong>{t('flowTitle')}</strong><span className="muted">{t('flowHint')}</span></figcaption>
      <Flow language={language} pathways={data} drugs={drugs} />
    </figure>
    <Note tone="warn" title={t('orderCaution')}><p>{t('orderHint')}</p></Note>
    {table(data.slice(0, COMMON))}
    {data.length > COMMON && <details className="how"><summary>{t('otherOrders', { count: String(data.length - COMMON) })}</summary>{table(data.slice(COMMON))}</details>}
  </>
}

/** A bar per drug and step, and a band per move from one drug to the next. The table below has the same numbers. */
function Flow({ language, pathways, drugs }: { language: RemoteProps['language'], pathways: Pathway[], drugs: string[] }) {
  const t = translator(messages, language)
  const [box, width] = useWidth()
  const [lit, setLit] = useState<{ band: number, x: number, y: number }>()

  const steps = [0, 1, 2]
  const scale = (HEIGHT - TOP - BOTTOM - (drugs.length - 1) * GAP) / sum(pathways)
  const x = (step: number) => step * (width - BAR - (width < 500 ? 80 : 110)) / 2
  const bars = steps.flatMap(step => {
    let top = TOP
    return drugs.map((drug, color) => {
      const people = sum(pathways.filter(pathway => pathway.drugs[step] === drug))
      const bar = { step, drug, color, people, top, out: top, in: top }
      top += people * scale + GAP
      return bar
    })
  })
  const bands = steps.slice(1).flatMap(step => drugs.flatMap(from => drugs.map(to => {
    const people = sum(pathways.filter(pathway => pathway.drugs[step - 1] === from && pathway.drugs[step] === to))
    const start = bars.find(bar => bar.step === step - 1 && bar.drug === from)!, end = bars.find(bar => bar.step === step && bar.drug === to)!
    const band = { from: start, to: end, people, y1: start.out, y2: end.in }
    start.out += people * scale
    end.in += people * scale
    return band
  }))).filter(band => band.people > 0)

  const point = (event: PointerEvent<SVGSVGElement>) => {
    const band = (event.target as Element).getAttribute('data-band'), edge = event.currentTarget.getBoundingClientRect()
    setLit(band === null ? undefined : { band: Number(band), x: event.clientX - edge.left, y: event.clientY - edge.top })
  }
  const shown = lit && bands[lit.band]
  return <div className="flow" ref={box}>
    {width > 0 && <svg height={HEIGHT} viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={t('flowTitle')} className={lit ? 'on' : undefined}
      onPointerDown={point} onPointerMove={point} onPointerLeave={event => { if (event.pointerType === 'mouse') setLit(undefined) }}>
      {(['first', 'second', 'third'] as const).map((label, step) => <text key={label} x={x(step)} y={13}>{t(label)}</text>)}
      {bands.map(({ from, to, people, y1, y2 }, i) => {
        const left = x(from.step) + BAR + 2, right = x(to.step) - 2, middle = (left + right) / 2, tall = people * scale
        return <path key={i} data-band={i} className={i === lit?.band ? 'band lit' : 'band'} fill={colors[from.color]}
          d={`M${left},${y1}C${middle},${y1} ${middle},${y2} ${right},${y2}v${tall}C${middle},${y2 + tall} ${middle},${y1 + tall} ${left},${y1 + tall}Z`} />
      })}
      {bars.map(({ step, drug, color, people, top }) => {
        const tall = people * scale, middle = top + tall / 2, beside = x(step) + BAR + 6
        return <g key={`${step} ${drug}`}>
          <rect x={x(step)} y={top} width={BAR} height={tall} rx={2} fill={colors[color]} />
          <text className="name" x={beside} y={middle - 1}>{drug}</text><text className="count" x={beside} y={middle + 14}>{formatNumber(people, language)}</text>
        </g>
      })}
    </svg>}
    <div role="status">{shown && <div className="tip" style={{ width: TIP, left: Math.max(0, Math.min(width - TIP, lit.x + 14)), top: Math.max(0, lit.y - 90) }}>
      {[shown.from, shown.to].map(bar => <Key key={bar.step} index={bar.color}>{bar.drug}</Key>)}
      <strong>{t('countPeople', { count: formatNumber(shown.people, language) })}</strong>
    </div>}</div>
  </div>
}
