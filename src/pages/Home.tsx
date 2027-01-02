import { useMemo } from 'react'
import { Sparkline } from '../components/Sparkline'
import { IconCheck, IconMoon, IconScale } from '../components/Icons'
import { buildSeries, currentStreak, formatValue, summarize } from '../lib/calc'
import { formatDuration, formatLong, formatShort, sleepDurationHours, todayISO } from '../lib/date'
import { calcSleepScore } from '../lib/sleepScore'
import { useStore } from '../lib/store'
import { METRIC_BY_KEY, type MetricKey } from '../types'

interface Props {
  onOpenRecord: (date: string, tab: 'body' | 'sleep') => void
  onOpenTrend: (metric: MetricKey) => void
}

const TILE_METRICS: MetricKey[] = ['sleepScore', 'bodyFat', 'muscleMass', 'sleepHours']

export function Home({ onOpenRecord, onOpenTrend }: Props) {
  const { data } = useStore()
  const today = todayISO()

  const series = useMemo(() => {
    const out = {} as Record<MetricKey, ReturnType<typeof buildSeries>>
    for (const key of ['weight', ...TILE_METRICS] as MetricKey[]) out[key] = buildSeries(data, key)
    return out
  }, [data])

  const weight = summarize(series.weight)
  const streak = currentStreak(data, today)
  const hasBodyToday = Boolean(data.body[today])
  const hasSleepToday = Boolean(data.sleep[today])

  /** 直近 14 日ぶんの記録（新しい順） */
  const recent = useMemo(() => {
    const dates = [...new Set([...Object.keys(data.body), ...Object.keys(data.sleep)])]
      .sort()
      .reverse()
      .slice(0, 14)
    return dates.map((date) => {
      const body = data.body[date]
      const sleep = data.sleep[date]
      const hours = sleepDurationHours(sleep?.bedTime, sleep?.wakeTime)
      const parts: string[] = []
      if (body?.weight != null) parts.push(`体重 ${body.weight.toFixed(1)}kg`)
      if (body?.bodyFat != null) parts.push(`体脂肪 ${body.bodyFat.toFixed(1)}%`)
      if (hours != null) {
        const score = calcSleepScore(data, date)
        parts.push(`睡眠 ${formatDuration(hours)}${score ? `（${score.total}点）` : ''}`)
      }
      return { date, summary: parts.join(' · ') || '記録あり', memo: body?.memo ?? sleep?.memo }
    })
  }, [data])

  const hasAnyData = Object.keys(data.body).length + Object.keys(data.sleep).length > 0

  return (
    <>
      <div className="page-head">
        <h1>健康手帳</h1>
        <span className="page-head__sub">{formatLong(today)}</span>
      </div>

      {/* 今日やること */}
      <div className="card">
        <div className="card__head">
          <span className="card__title">今日の記録</span>
          {streak > 0 && <span className="card__note">{streak}日連続で記録中</span>}
        </div>
        <div className="stack">
          <button
            type="button"
            className={hasBodyToday ? 'btn btn--block' : 'btn btn--primary btn--block'}
            onClick={() => onOpenRecord(today, 'body')}
          >
            {hasBodyToday ? <IconCheck /> : <IconScale />}
            {hasBodyToday ? '体組成は記録済み（編集する）' : '体組成を記録する'}
          </button>
          <button
            type="button"
            className={hasSleepToday ? 'btn btn--block' : 'btn btn--primary btn--block'}
            onClick={() => onOpenRecord(today, 'sleep')}
          >
            {hasSleepToday ? <IconCheck /> : <IconMoon />}
            {hasSleepToday ? '睡眠は記録済み（編集する）' : '睡眠を記録する'}
          </button>
        </div>
      </div>

      {/* 体重：この画面でいちばん大きい数字 */}
      <div className="card">
        <button
          type="button"
          onClick={() => onOpenTrend('weight')}
          style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }}
        >
          <div className="hero">
            <span className="hero__label">体重</span>
            {weight ? (
              <>
                <span className="hero__value">
                  {formatValue('weight', weight.latest.value)}
                  <span className="hero__unit">kg</span>
                </span>
                <span className="card__note">
                  {formatShort(weight.latest.date)}
                  {weight.delta != null && weight.previous && (
                    <>
                      {' · '}
                      前回比 {weight.delta > 0 ? '+' : ''}
                      {weight.delta.toFixed(1)}kg
                    </>
                  )}
                </span>
              </>
            ) : (
              <span className="hero__value" style={{ fontSize: 26, color: 'var(--text-secondary)' }}>
                未記録
              </span>
            )}
          </div>
          <Sparkline points={series.weight.slice(-30)} />
        </button>
      </div>

      {/* その他の指標 */}
      <div className="tiles" style={{ marginBottom: 14 }}>
        {TILE_METRICS.map((key) => {
          const meta = METRIC_BY_KEY[key]
          const stat = summarize(series[key])
          const delta = stat?.delta ?? null
          let deltaClass = 'tile__delta'
          if (delta != null && delta !== 0 && meta.higherIsBetter != null) {
            const improving = meta.higherIsBetter ? delta > 0 : delta < 0
            deltaClass += improving ? ' tile__delta--good' : ' tile__delta--bad'
          }
          return (
            <button key={key} type="button" className="tile" onClick={() => onOpenTrend(key)}>
              <span className="tile__label">{meta.label}</span>
              {stat ? (
                <>
                  <span className="tile__value">
                    {formatValue(key, stat.latest.value)}
                    {meta.unit && <span className="tile__unit">{meta.unit}</span>}
                  </span>
                  <span className={deltaClass}>
                    {delta == null
                      ? formatShort(stat.latest.date)
                      : delta === 0
                        ? '前回と同じ'
                        : `前回比 ${delta > 0 ? '+' : ''}${delta.toFixed(meta.decimals)}${meta.unit}`}
                  </span>
                </>
              ) : (
                <>
                  <span className="tile__value tile__value--empty">未記録</span>
                  <span className="tile__delta">タップして推移を見る</span>
                </>
              )}
              <Sparkline points={series[key].slice(-20)} height={26} />
            </button>
          )
        })}
      </div>

      {/* 最近の記録 */}
      <div className="card">
        <div className="card__head">
          <span className="card__title">最近の記録</span>
        </div>
        {hasAnyData ? (
          <div>
            {recent.map((item) => (
              <button
                key={item.date}
                type="button"
                className="entry"
                onClick={() => onOpenRecord(item.date, 'body')}
              >
                <span className="entry__date">{formatShort(item.date)}</span>
                <span className="entry__body">{item.summary}</span>
                {item.memo && <span className="entry__memo">{item.memo}</span>}
              </button>
            ))}
          </div>
        ) : (
          <div className="empty">
            <strong style={{ color: 'var(--text)' }}>まだ記録がありません</strong>
            <span>
              まずは今日の体重から入れてみてください。
              <br />
              項目は全部埋めなくても大丈夫です。
            </span>
          </div>
        )}
      </div>
    </>
  )
}
