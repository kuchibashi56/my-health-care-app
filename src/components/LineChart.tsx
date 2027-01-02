import { useMemo, useRef, useState } from 'react'
import type { SeriesPoint } from '../lib/calc'
import { formatValue } from '../lib/calc'
import { formatShort, formatTick, fromISODate } from '../lib/date'
import { niceScale, tickDecimals } from '../lib/scale'
import { useElementWidth } from '../lib/useElementWidth'
import type { MetricMeta } from '../types'

interface ReferenceLine {
  value: number
  label: string
}

interface Props {
  points: SeriesPoint[]
  metric: MetricMeta
  referenceLine?: ReferenceLine | null
  height?: number
}

const PAD_TOP = 18
const PAD_BOTTOM = 26
const PAD_LEFT = 42
const PAD_RIGHT = 52

export function LineChart({ points, metric, referenceLine = null, height = 220 }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const width = useElementWidth(wrapRef)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const geometry = useMemo(() => {
    if (points.length === 0) return null

    const values = points.map((p) => p.value)
    if (referenceLine) values.push(referenceLine.value)
    const scale = niceScale(Math.min(...values), Math.max(...values), 4, {
      integerOnly: metric.decimals === 0,
      hardMin: metric.min <= 0 ? metric.min : undefined,
      hardMax: metric.key === 'sleepScore' ? metric.max : undefined,
    })
    const decimals = Math.max(tickDecimals(scale.ticks), 0)

    const times = points.map((p) => fromISODate(p.date).getTime())
    const tMin = times[0]
    const tMax = times[times.length - 1]
    const span = tMax - tMin

    const plotW = Math.max(width - PAD_LEFT - PAD_RIGHT, 10)
    const plotH = Math.max(height - PAD_TOP - PAD_BOTTOM, 10)

    // 1 点しかない / 全部同じ日のときは中央に置く
    const x = (i: number) => (span === 0 ? PAD_LEFT + plotW / 2 : PAD_LEFT + ((times[i] - tMin) / span) * plotW)
    const y = (v: number) => PAD_TOP + (1 - (v - scale.min) / (scale.max - scale.min)) * plotH

    const coords = points.map((p, i) => ({ x: x(i), y: y(p.value), point: p }))
    const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(2)} ${c.y.toFixed(2)}`).join(' ')
    const baselineY = PAD_TOP + plotH
    const area =
      coords.length > 1
        ? `${line} L${coords[coords.length - 1].x.toFixed(2)} ${baselineY} L${coords[0].x.toFixed(2)} ${baselineY} Z`
        : null

    return { scale, decimals, coords, line, area, plotW, plotH, baselineY, y }
  }, [points, referenceLine, width, height])

  if (points.length === 0) {
    return (
      <div className="chart" ref={wrapRef}>
        <div className="chart__empty">
          まだ{metric.label}のデータがありません。
          <br />
          「記録」タブから入力するとここにグラフが出ます。
        </div>
      </div>
    )
  }

  const g = geometry!
  const last = g.coords[g.coords.length - 1]
  const active = activeIndex != null ? g.coords[activeIndex] : null

  /** ポインタの x 座標から最も近い点を選ぶ */
  const handlePointer = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - rect.left
    let nearest = 0
    let best = Infinity
    for (let i = 0; i < g.coords.length; i += 1) {
      const d = Math.abs(g.coords[i].x - px)
      if (d < best) {
        best = d
        nearest = i
      }
    }
    setActiveIndex(nearest)
  }

  // x 軸ラベルは最大 4 本まで間引き、最後のラベルと近すぎるものは落とす（重なり防止）
  const tickStep = Math.max(1, Math.ceil(g.coords.length / 4))
  const lastX = g.coords[g.coords.length - 1].x
  const xTicks = g.coords
    .map((c, i) => ({ c, i }))
    .filter(({ i }) => i % tickStep === 0 || i === g.coords.length - 1)
    .filter(({ c, i }) => i === g.coords.length - 1 || lastX - c.x >= 46)

  return (
    <div className="chart" ref={wrapRef}>
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`${metric.label}の推移グラフ。${points.length}件のデータ。最新 ${formatValue(metric.key, last.point.value)}${metric.unit}。詳しい数値はこの下の「表で見る」から確認できます。`}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setActiveIndex(null)}
        onPointerCancel={() => setActiveIndex(null)}
      >
        {/* 横罫線（1px・実線・控えめ） */}
        {g.scale.ticks.map((t) => {
          const ty = g.y(t)
          return (
            <g key={t}>
              <line
                x1={PAD_LEFT}
                x2={width - PAD_RIGHT}
                y1={ty}
                y2={ty}
                stroke="var(--grid)"
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text
                x={PAD_LEFT - 8}
                y={ty}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={11}
                fill="var(--text-secondary)"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {t.toFixed(g.decimals)}
              </text>
            </g>
          )
        })}

        {/* 目標線（1.5px 破線・テキスト色） */}
        {referenceLine && (
          <g>
            <line
              x1={PAD_LEFT}
              x2={width - PAD_RIGHT}
              y1={g.y(referenceLine.value)}
              y2={g.y(referenceLine.value)}
              stroke="var(--text-secondary)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text
              x={width - PAD_RIGHT + 4}
              y={g.y(referenceLine.value)}
              dominantBaseline="middle"
              fontSize={10.5}
              fill="var(--text-secondary)"
            >
              {referenceLine.label}
            </text>
          </g>
        )}

        {/* 面（series 色の 10%） */}
        {g.area && <path d={g.area} fill="var(--series-1-soft)" />}

        {/* 折れ線（2px・丸端） */}
        {g.coords.length > 1 && (
          <path
            d={g.line}
            fill="none"
            stroke="var(--series-1)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* x 軸ラベル */}
        {xTicks.map(({ c, i }) => (
          <text
            key={i}
            x={Math.min(Math.max(c.x, PAD_LEFT + 10), width - PAD_RIGHT - 10)}
            y={height - 8}
            textAnchor="middle"
            fontSize={11}
            fill="var(--text-secondary)"
          >
            {formatTick(c.point.date)}
          </text>
        ))}

        {/* クロスヘア */}
        {active && (
          <line
            x1={active.x}
            x2={active.x}
            y1={PAD_TOP}
            y2={g.baselineY}
            stroke="var(--baseline)"
            strokeWidth={1}
            shapeRendering="crispEdges"
          />
        )}

        {/* 末尾の点（2px の背景色リング付き） */}
        <circle cx={last.x} cy={last.y} r={4} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />

        {/* 選択中の点 */}
        {active && active !== last && (
          <circle cx={active.x} cy={active.y} r={4} fill="var(--series-1)" stroke="var(--surface)" strokeWidth={2} />
        )}

        {/* 末尾だけ直接ラベル（テキスト色で） */}
        <text
          x={Math.min(last.x + 9, width - 3)}
          y={last.y}
          dominantBaseline="middle"
          textAnchor={last.x + 9 + 34 > width ? 'end' : 'start'}
          fontSize={12}
          fontWeight={650}
          fill="var(--text)"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {formatValue(metric.key, last.point.value)}
        </text>
      </svg>

      {active && (
        <div
          className="chart__tooltip"
          style={{
            left: Math.min(Math.max(active.x, 56), width - 56),
            top: Math.max(active.y - 12, 8),
          }}
        >
          <div className="chart__tooltip-date">{formatShort(active.point.date)}</div>
          <div className="chart__tooltip-value">
            <span className="chart__swatch" />
            {formatValue(metric.key, active.point.value)}
            {metric.unit}
          </div>
        </div>
      )}
    </div>
  )
}
