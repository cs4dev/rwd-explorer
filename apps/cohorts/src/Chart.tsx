import { formatPercent, formatShare, translator, type Language } from '@rwd/shared'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import type { Outcome, Point } from './data.ts'
import { messages } from './messages.ts'

export const colors = ['var(--one)', 'var(--two)', 'var(--three)', 'var(--four)']
const LEFT = 42, RIGHT = 84, TOP = 8, BOTTOM = 26, TIP = 190, LINE = 17

export const Key = ({ index, children }: { index: number, children: ReactNode }) => <span className="key"><i style={{ background: colors[index] }} />{children}</span>

/** The curve is flat between bleeds, so a day has the value of the last bleed up to it. */
export const shareOn = (curve: Point[], day: number): Point => curve.findLast(point => point[0] <= day) ?? [0, 0, 0, 0]

/** The width a drawing gets on this screen, zero until it is known. */
export function useWidth() {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  return [box, width] as const
}

/** Steps with their confidence bands. Hover, tap or the arrow keys read out a day. The table below has the same numbers. */
export function Chart({ language, days, groups, highest }: { language: Language, days: number[], groups: Outcome['groups'], highest: number }) {
  const t = translator(messages, language)
  const [box, width] = useWidth()
  const [day, setDay] = useState<number>()

  const height = width < 500 ? 250 : 320
  const end = days.at(-1)!
  const ticks = Math.max(1, Math.ceil(highest * 20))
  const x = (at: number) => LEFT + (width - LEFT - RIGHT) * at / end
  const y = (share: number) => TOP + (height - TOP - BOTTOM) * (1 - share * 20 / ticks)
  const steps = (curve: Point[], value: 1 | 2 | 3) =>
    curve.map((point, i) => i ? `H${x(point[0])}V${y(point[value])}` : `M${x(point[0])},${y(point[value])}`).join('') + `H${x(end)}`
  const under = (curve: Point[]) => `V${y(curve.at(-1)![2])}` +
    curve.toReversed().map((point, i, back) => `H${x(point[0])}${i + 1 < back.length ? `V${y(back[i + 1]![2])}` : ''}`).join('') + 'Z'

  // The names beside the lines move apart when the lines end close together.
  const ends = groups.map(group => y(shareOn(group.curve, end)[1]))
  const [first = 0, second = 0] = ends, middle = (first + second) / 2
  const names = Math.abs(first - second) < LINE ? [middle + (first <= second ? -LINE : LINE) / 2, middle + (first <= second ? LINE : -LINE) / 2] : ends

  const show = (at: number) => setDay(Math.max(0, Math.min(end, Math.round(at))))
  const point = (event: PointerEvent<SVGSVGElement>) =>
    show((event.clientX - event.currentTarget.getBoundingClientRect().left - LEFT) / (width - LEFT - RIGHT) * end)
  const keys = (event: KeyboardEvent) => {
    const by = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    event.preventDefault()
    show((day ?? end) + by)
  }
  const beside = day === undefined ? 0 : x(day) + 12 + TIP > width ? x(day) - 12 - TIP : x(day) + 12

  return <div className="plot" ref={box}>
    {width > 0 && <svg height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t('chartTitle')} tabIndex={0}
      onPointerDown={point} onPointerMove={point} onPointerLeave={event => { if (event.pointerType === 'mouse') setDay(undefined) }}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) show(day ?? end) }} onBlur={() => setDay(undefined)} onKeyDown={keys}>
      {Array.from({ length: ticks + 1 }, (_, i) => <g key={i}>
        <path className="grid" d={`M${LEFT},${y(i / 20)}H${width - RIGHT}`} />
        <text x={LEFT - 8} y={y(i / 20) + 4} textAnchor="end">{formatPercent(i, 20, language)}</text>
      </g>)}
      {days.map(at => <text key={at} x={x(at)} y={height - 6} textAnchor="middle">{at}</text>)}
      {groups.map((group, i) => <path key={group.name} fill={colors[i]} opacity=".13" d={steps(group.curve, 3) + under(group.curve)} />)}
      {groups.map((group, i) => <g key={group.name}>
        <path className="line" stroke={colors[i]} d={steps(group.curve, 1)} />
        <text className="name" x={x(end) + 8} y={names[i]! + 4}>{group.name}</text>
      </g>)}
      {day !== undefined && <path className="hair" d={`M${x(day)},${TOP}V${height - BOTTOM}`} />}
    </svg>}
    <div role="status">{day !== undefined && <div className="tip" style={{ width: TIP, left: Math.max(0, beside) }}>
      <strong>{t('day', { day: String(day) })}</strong>
      {groups.map((group, i) => <div key={group.name}><Key index={i}>{group.name}</Key><span>{formatShare(shareOn(group.curve, day)[1], language)}</span></div>)}
    </div>}</div>
  </div>
}
