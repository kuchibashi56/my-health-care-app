import { useMemo, useState } from 'react'
import { LineChart } from '../components/LineChart'
import { average, buildSeries, formatValue, summarize } from '../lib/calc'
import { addDays, formatShort, todayISO } from '../lib/date'
import { useStore } from '../lib/store'
import { METRICS, METRIC_BY_KEY, type MetricKey } from '../types'

type Range = 30 | 90 | 365 | 0

const RANGES: { value: Range; label: string }[] = [
  { value: 30, label: '30日' },
  { value: 90, label: '3か月' },
  { value: 365, label: '1年' },
  { value: 0, label: '全期間' },
]

interface Props {
  metric: MetricKey
  onMetricChange: (metric: MetricKey) => void
}

export function Trends({ metric, onMetricChange }: Props) {
  const { data } = useStore()
  const [range, setRange] = useState<Range>(90)
  const [showTable, setShowTable] = useState(false)

  const meta = METRIC_BY_KEY[metric]

  const points = useMemo(() => {
    const all = buildSeries(data, metric)
    if (range === 0) return all
    const from = addDays(todayISO(), -range)
    return all.filter((p) => p.date >= from)
  }, [data, metric, range])

  const stat = summarize(points)
  const avg = average(points)
  const min = points.length ? Math.min(...points.map((p) => p.value)) : null
  const max = points.length ? Math.max(...points.map((p) => p.value)) : null

  const referenceLine =
    metric === 'weight' && data.settings.targetWeight != null
      ? { value: data.settings.targetWeight, label: `目標 ${data.settings.targetWeight}kg` }
      : metric === 'sleepHours' && data.settings.sleepGoalHours != null
        ? { value: data.settings.sleepGoalHours, label: `目標 ${data.settings.sleepGoalHours}h` }
        : null

  return (
    <>
      <div className="page-head">
        <h1>推移</h1>
        <span className="page-head__sub">{points.length}件</span>
      </div>

      {/* 絞り込みは 1 列にまとめ、下のグラフと表の両方に効かせる */}
      <div className="segmented" style={{ marginBottom: 10 }} role="group" aria-label="期間">
        {RANGES.map((r) => (
          <button
            key={r.value}
            type="button"
            className="segmented__item"
            aria-pressed={range === r.value}
            onClick={() => setRange(r.value)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="chips" role="group" aria-label="指標">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            className="chip"
            aria-pressed={metric === m.key}
            onClick={() => onMetricChange(m.key)}
          >
            {m.short}
          </button>
        ))}
      </div>

      <div className="card">
        <div className="card__head">
          <span className="card__title">
            {meta.label}
            {meta.unit && <span className="card__note">（{meta.unit}）</span>}
          </span>
          {stat && (
            <span className="card__note">
              最新 {formatValue(metric, stat.latest.value)}
              {meta.unit} · {formatShort(stat.latest.date)}
            </span>
          )}
        </div>

        <LineChart points={points} metric={meta} referenceLine={referenceLine} height={230} />
      </div>

      {points.length > 0 && (
        <div className="tiles" style={{ marginBottom: 14 }}>
          <div className="tile" style={{ cursor: 'default' }}>
            <span className="tile__label">平均</span>
            <span className="tile__value">
              {formatValue(metric, avg!)}
              {meta.unit && <span className="tile__unit">{meta.unit}</span>}
            </span>
          </div>
          <div className="tile" style={{ cursor: 'default' }}>
            <span className="tile__label">変化（期間内）</span>
            <span className="tile__value">
              {points.length > 1
                ? `${points[points.length - 1].value - points[0].value > 0 ? '+' : ''}${(
                    points[points.length - 1].value - points[0].value
                  ).toFixed(meta.decimals)}`
                : '—'}
              {points.length > 1 && meta.unit && <span className="tile__unit">{meta.unit}</span>}
            </span>
          </div>
          <div className="tile" style={{ cursor: 'default' }}>
            <span className="tile__label">最小</span>
            <span className="tile__value">
              {formatValue(metric, min!)}
              {meta.unit && <span className="tile__unit">{meta.unit}</span>}
            </span>
          </div>
          <div className="tile" style={{ cursor: 'default' }}>
            <span className="tile__label">最大</span>
            <span className="tile__value">
              {formatValue(metric, max!)}
              {meta.unit && <span className="tile__unit">{meta.unit}</span>}
            </span>
          </div>
        </div>
      )}

      {/* 表ビュー：グラフが読めない状況でも全部の数値に届くようにする */}
      <div className="card">
        <div className="card__head">
          <span className="card__title">表で見る</span>
          <button
            type="button"
            className="btn btn--quiet"
            aria-expanded={showTable}
            onClick={() => setShowTable((v) => !v)}
          >
            {showTable ? '閉じる' : '開く'}
          </button>
        </div>

        {showTable &&
          (points.length > 0 ? (
            <div className="table-wrap" style={{ maxHeight: 360, overflowY: 'auto' }}>
              <table className="data">
                <caption className="sr-only">
                  {meta.label}の記録一覧（新しい順）
                </caption>
                <thead>
                  <tr>
                    <th scope="col">日付</th>
                    <th scope="col">
                      {meta.label}
                      {meta.unit && `（${meta.unit}）`}
                    </th>
                    <th scope="col">前回比</th>
                  </tr>
                </thead>
                <tbody>
                  {[...points].reverse().map((p, i, arr) => {
                    const prev = arr[i + 1]
                    const delta = prev ? p.value - prev.value : null
                    return (
                      <tr key={p.date}>
                        <td>{formatShort(p.date)}</td>
                        <td>{formatValue(metric, p.value)}</td>
                        <td>
                          {delta == null
                            ? '—'
                            : `${delta > 0 ? '+' : ''}${delta.toFixed(meta.decimals)}`}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">この期間の記録はありません</div>
          ))}
      </div>
    </>
  )
}
