import { useMemo, useRef } from 'react'
import type { SeriesPoint } from '../lib/calc'
import { useElementWidth } from '../lib/useElementWidth'

interface Props {
  points: SeriesPoint[]
  height?: number
}

/** 統計タイルに添える小さな折れ線。軸も数値も持たない。 */
export function Sparkline({ points, height = 34 }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const width = useElementWidth(ref, 140)

  const path = useMemo(() => {
    if (points.length < 2) return null
    const values = points.map((p) => p.value)
    const min = Math.min(...values)
    const max = Math.max(...values)
    const span = max - min || 1
    const padY = 5
    const h = height - padY * 2
    const step = (width - 8) / (points.length - 1)
    const coords = points.map((p, i) => ({
      x: 4 + i * step,
      y: padY + (1 - (p.value - min) / span) * h,
    }))
    return {
      d: coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' '),
      last: coords[coords.length - 1],
    }
  }, [points, width, height])

  return (
    <div ref={ref} aria-hidden="true">
      {path && (
        <svg className="spark" width={width} height={height}>
          <path
            d={path.d}
            fill="none"
            stroke="var(--series-1)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={path.last.x} cy={path.last.y} r={2.5} fill="var(--series-1)" />
        </svg>
      )}
    </div>
  )
}
