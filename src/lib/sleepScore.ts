import type { AppData, SleepEntry, WakeFeel } from '../types'
import { addDays, sleepDurationHours, timeToMinutes } from './date'

/** 規則性を見る期間（その日を含む直近 n 日） */
export const WINDOW_DAYS = 14
/** 規則性を計算するのに最低限必要な晩の数 */
export const MIN_NIGHTS = 3

export const DURATION_MAX = 50
export const BED_REGULARITY_MAX = 25
export const WAKE_REGULARITY_MAX = 25
/** 寝起きの良さによる補正の幅 */
export const WAKE_FEEL_BONUS = 8

/** 目標睡眠時間が未設定のときに使う値 */
export const DEFAULT_GOAL_HOURS = 7.5

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * 時刻のばらつき（標準偏差・分）。
 *
 * 23:50 と 00:10 は「20分違い」であって「23時間40分違い」ではない。
 * 単純な標準偏差だとこれを取り違えるので、時刻を円周上の角度として扱う
 * 円周統計の標準偏差を使う。
 */
export function circularSdMinutes(minutesOfDay: number[]): number | null {
  if (minutesOfDay.length < 2) return null
  let cos = 0
  let sin = 0
  for (const m of minutesOfDay) {
    const angle = (m / 1440) * 2 * Math.PI
    cos += Math.cos(angle)
    sin += Math.sin(angle)
  }
  cos /= minutesOfDay.length
  sin /= minutesOfDay.length
  const r = Math.sqrt(cos * cos + sin * sin)
  if (r >= 1) return 0
  if (r <= 1e-8) return 360
  const sdRadians = Math.sqrt(-2 * Math.log(r))
  return Math.min((sdRadians * 1440) / (2 * Math.PI), 360)
}

/** 睡眠時間の点数。目標の −30分〜+1時間なら満点。 */
export function durationPoints(hours: number, goalHours: number): number {
  const low = goalHours - 0.5
  const high = goalHours + 1
  if (hours >= low && hours <= high) return DURATION_MAX
  // 足りないほうを重く、寝過ぎは緩やかに減点する
  if (hours < low) return clamp(DURATION_MAX - (low - hours) * 20, 0, DURATION_MAX)
  return clamp(DURATION_MAX - (hours - high) * 10, 0, DURATION_MAX)
}

/** ばらつきの点数。30分以内なら満点、2時間以上で 0 点。 */
export function regularityPoints(sdMinutes: number, max: number): number {
  if (sdMinutes <= 30) return max
  if (sdMinutes >= 120) return 0
  return max * (1 - (sdMinutes - 30) / 90)
}

export function wakeFeelPoints(feel: WakeFeel | undefined): number {
  if (feel === 'refreshed') return WAKE_FEEL_BONUS
  if (feel === 'tired') return -WAKE_FEEL_BONUS
  return 0
}

export interface ScorePart {
  points: number
  max: number
}

export interface SleepScore {
  total: number
  duration: ScorePart & { hours: number }
  bed: ScorePart & { sdMinutes: number | null }
  wake: ScorePart & { sdMinutes: number | null }
  feel: { value: WakeFeel | null; points: number }
  /** 規則性を出すだけの晩数が揃っていない */
  provisional: boolean
  /** 規則性の計算に使った晩の数 */
  nights: number
}

export interface ScoreBand {
  label: string
  /** 0〜1。メーターの塗り幅に使う */
  ratio: number
}

export function scoreBand(total: number): ScoreBand {
  const ratio = clamp(total / 100, 0, 1)
  if (total >= 85) return { label: 'とても良い', ratio }
  if (total >= 70) return { label: '良い', ratio }
  if (total >= 55) return { label: 'ふつう', ratio }
  if (total >= 40) return { label: 'もう少し', ratio }
  return { label: '要改善', ratio }
}

/**
 * ある日の睡眠スコアを出す。
 * 規則性はその日を含む直近 WINDOW_DAYS 日の記録から計算する。
 */
export function calcSleepScore(data: AppData, date: string): SleepScore | null {
  const entry = data.sleep[date]
  if (!entry) return null
  const hours = sleepDurationHours(entry.bedTime, entry.wakeTime)
  if (hours == null) return null

  const goal = data.settings.sleepGoalHours ?? DEFAULT_GOAL_HOURS
  const dPoints = durationPoints(hours, goal)

  // 規則性を見る期間に入る記録を集める
  const from = addDays(date, -(WINDOW_DAYS - 1))
  const window: SleepEntry[] = []
  for (const e of Object.values(data.sleep)) {
    if (e.date >= from && e.date <= date) window.push(e)
  }

  const bedMinutes: number[] = []
  const wakeMinutes: number[] = []
  for (const e of window) {
    // 睡眠時間が出せる（＝両方そろっている）晩だけを対象にする
    if (sleepDurationHours(e.bedTime, e.wakeTime) == null) continue
    const b = timeToMinutes(e.bedTime)
    const w = timeToMinutes(e.wakeTime)
    if (b != null) bedMinutes.push(b)
    if (w != null) wakeMinutes.push(w)
  }

  const nights = Math.min(bedMinutes.length, wakeMinutes.length)
  const enough = nights >= MIN_NIGHTS
  const bedSd = enough ? circularSdMinutes(bedMinutes) : null
  const wakeSd = enough ? circularSdMinutes(wakeMinutes) : null

  const bedPoints = bedSd == null ? 0 : regularityPoints(bedSd, BED_REGULARITY_MAX)
  const wakePoints = wakeSd == null ? 0 : regularityPoints(wakeSd, WAKE_REGULARITY_MAX)
  const feelPoints = wakeFeelPoints(entry.wakeFeel)

  // 規則性がまだ出せないうちは、睡眠時間だけを 100 点満点に引き伸ばして暫定表示する
  const base =
    bedSd == null || wakeSd == null
      ? dPoints * (100 / DURATION_MAX)
      : dPoints + bedPoints + wakePoints

  return {
    total: Math.round(clamp(base + feelPoints, 0, 100)),
    duration: { hours, points: Math.round(dPoints), max: DURATION_MAX },
    bed: { sdMinutes: bedSd, points: Math.round(bedPoints), max: BED_REGULARITY_MAX },
    wake: { sdMinutes: wakeSd, points: Math.round(wakePoints), max: WAKE_REGULARITY_MAX },
    feel: { value: entry.wakeFeel ?? null, points: feelPoints },
    provisional: bedSd == null || wakeSd == null,
    nights,
  }
}

/** '±38分' のような表示に使う */
export function formatSd(sdMinutes: number): string {
  const m = Math.round(sdMinutes)
  if (m < 60) return `±${m}分`
  return `±${Math.floor(m / 60)}時間${m % 60}分`
}

export const WAKE_FEEL_OPTIONS: { value: WakeFeel; label: string }[] = [
  { value: 'refreshed', label: 'すっきり' },
  { value: 'normal', label: 'ふつう' },
  { value: 'tired', label: 'だるい' },
]

export const WAKE_FEEL_LABEL: Record<WakeFeel, string> = {
  refreshed: 'すっきり',
  normal: 'ふつう',
  tired: 'だるい',
}
