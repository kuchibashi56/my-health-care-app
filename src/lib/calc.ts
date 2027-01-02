import type { AppData, BodyEntry, MetricKey, SleepEntry } from '../types'
import { METRIC_BY_KEY } from '../types'
import { sleepDurationHours } from './date'
import { calcSleepScore } from './sleepScore'

/** 身長 cm と体重 kg から BMI */
export function calcBmi(weightKg: number, heightCm: number): number | null {
  if (!(weightKg > 0) || !(heightCm > 0)) return null
  const h = heightCm / 100
  return Math.round((weightKg / (h * h)) * 10) / 10
}

/** 表示用の BMI。手入力があればそれを、なければ身長から計算。 */
export function effectiveBmi(entry: BodyEntry | undefined, data: AppData): number | null {
  if (!entry) return null
  if (entry.bmi != null) return entry.bmi
  if (!data.settings.autoBmi) return null
  if (entry.weight == null || data.settings.heightCm == null) return null
  return calcBmi(entry.weight, data.settings.heightCm)
}

export interface SeriesPoint {
  date: string
  value: number
}

/** 指標ごとの時系列（日付昇順、値のある日だけ） */
export function buildSeries(data: AppData, key: MetricKey): SeriesPoint[] {
  const points: SeriesPoint[] = []
  if (key === 'sleepHours') {
    for (const entry of Object.values(data.sleep)) {
      const hours = sleepDurationHours(entry.bedTime, entry.wakeTime)
      if (hours != null) points.push({ date: entry.date, value: hours })
    }
  } else if (key === 'sleepScore') {
    for (const entry of Object.values(data.sleep)) {
      const score = calcSleepScore(data, entry.date)
      if (score != null) points.push({ date: entry.date, value: score.total })
    }
  } else if (key === 'bmi') {
    for (const entry of Object.values(data.body)) {
      const bmi = effectiveBmi(entry, data)
      if (bmi != null) points.push({ date: entry.date, value: bmi })
    }
  } else {
    for (const entry of Object.values(data.body)) {
      const v = entry[key]
      if (typeof v === 'number' && Number.isFinite(v)) points.push({ date: entry.date, value: v })
    }
  }
  points.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
  return points
}

export function formatValue(key: MetricKey, value: number): string {
  const meta = METRIC_BY_KEY[key]
  return value.toFixed(meta.decimals)
}

export function formatWithUnit(key: MetricKey, value: number): string {
  const meta = METRIC_BY_KEY[key]
  return meta.unit ? `${formatValue(key, value)}${meta.unit}` : formatValue(key, value)
}

/** 直近の値と、その 1 つ前からの差分 */
export interface LatestSummary {
  latest: SeriesPoint
  previous: SeriesPoint | null
  delta: number | null
}

export function summarize(points: SeriesPoint[]): LatestSummary | null {
  if (points.length === 0) return null
  const latest = points[points.length - 1]
  const previous = points.length > 1 ? points[points.length - 2] : null
  return {
    latest,
    previous,
    delta: previous ? Math.round((latest.value - previous.value) * 1000) / 1000 : null,
  }
}

export function average(points: SeriesPoint[]): number | null {
  if (points.length === 0) return null
  return points.reduce((sum, p) => sum + p.value, 0) / points.length
}

/** 記録のある日が続いている日数（今日 or 昨日が起点） */
export function currentStreak(data: AppData, todayIso: string): number {
  const dates = new Set([...Object.keys(data.body), ...Object.keys(data.sleep)])
  if (dates.size === 0) return 0
  const d = new Date(todayIso.slice(0, 4) + '-' + todayIso.slice(5, 7) + '-' + todayIso.slice(8, 10))
  const iso = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
  if (!dates.has(iso(d))) {
    d.setDate(d.getDate() - 1)
    if (!dates.has(iso(d))) return 0
  }
  let streak = 0
  while (dates.has(iso(d))) {
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}

/** 体組成エントリが実質空かどうか */
export function isBodyEntryEmpty(entry: Partial<BodyEntry>): boolean {
  return (
    entry.weight == null &&
    entry.bmi == null &&
    entry.bodyFat == null &&
    entry.muscleMass == null &&
    entry.boneMass == null &&
    entry.visceralFat == null &&
    entry.bmr == null &&
    entry.bodyAge == null &&
    !entry.memo?.trim()
  )
}

export function isSleepEntryEmpty(entry: Partial<SleepEntry>): boolean {
  return !entry.bedTime && !entry.wakeTime && !entry.wakeFeel && !entry.memo?.trim()
}
