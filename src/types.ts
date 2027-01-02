/** 体組成計から読み取る 1 日分の記録。すべて任意項目。 */
export interface BodyEntry {
  /** YYYY-MM-DD（測定日） */
  date: string
  /** 体重 kg */
  weight?: number
  /** BMI（未入力なら身長から自動計算） */
  bmi?: number
  /** 体脂肪率 % */
  bodyFat?: number
  /** 筋肉量 kg */
  muscleMass?: number
  /** 推定骨量 kg */
  boneMass?: number
  /** 内臓脂肪レベル */
  visceralFat?: number
  /** 基礎代謝 kcal */
  bmr?: number
  /** 体内年齢 歳 */
  bodyAge?: number
  memo?: string
  updatedAt: string
}

/** 朝起きたときの感じ。任意入力で、睡眠スコアの補正に使う。 */
export type WakeFeel = 'refreshed' | 'normal' | 'tired'

/** 睡眠 1 回分。date は「起きた日」で持つ。 */
export interface SleepEntry {
  /** YYYY-MM-DD（起床日） */
  date: string
  /** 就寝時刻 HH:mm（前日夜でも当日未明でもよい） */
  bedTime?: string
  /** 起床時刻 HH:mm */
  wakeTime?: string
  /** 寝起きの良さ（任意） */
  wakeFeel?: WakeFeel
  memo?: string
  updatedAt: string
}

export interface Settings {
  /** 身長 cm（BMI の自動計算に使う） */
  heightCm?: number
  /** 目標体重 kg（グラフに目標線を引く） */
  targetWeight?: number
  /** 目標睡眠時間 h */
  sleepGoalHours?: number
  /** BMI を身長から自動計算するか */
  autoBmi: boolean
  theme: 'system' | 'light' | 'dark'
}

export interface AppData {
  version: 1
  /** key は YYYY-MM-DD */
  body: Record<string, BodyEntry>
  /** key は YYYY-MM-DD（起床日） */
  sleep: Record<string, SleepEntry>
  settings: Settings
}

/** BodyEntry に数値として入っている指標だけ */
export type BodyMetricKey =
  | 'weight'
  | 'bmi'
  | 'bodyFat'
  | 'muscleMass'
  | 'boneMass'
  | 'visceralFat'
  | 'bmr'
  | 'bodyAge'

export type MetricKey =
  | 'weight'
  | 'bmi'
  | 'bodyFat'
  | 'muscleMass'
  | 'boneMass'
  | 'visceralFat'
  | 'bmr'
  | 'bodyAge'
  | 'sleepHours'
  | 'sleepScore'

export interface MetricMeta {
  key: MetricKey
  label: string
  short: string
  unit: string
  decimals: number
  step: number
  /** 入力フォームでの現実的な範囲（はみ出しても保存はできる） */
  min: number
  max: number
  /** 値が増えるのが良いことか。null は良し悪しを判定しない。 */
  higherIsBetter: boolean | null
  source: 'body' | 'sleep'
}

export const METRICS: MetricMeta[] = [
  { key: 'weight', label: '体重', short: '体重', unit: 'kg', decimals: 1, step: 0.1, min: 20, max: 250, higherIsBetter: null, source: 'body' },
  { key: 'bmi', label: 'BMI', short: 'BMI', unit: '', decimals: 1, step: 0.1, min: 8, max: 70, higherIsBetter: null, source: 'body' },
  { key: 'bodyFat', label: '体脂肪率', short: '体脂肪', unit: '%', decimals: 1, step: 0.1, min: 1, max: 70, higherIsBetter: false, source: 'body' },
  { key: 'muscleMass', label: '筋肉量', short: '筋肉量', unit: 'kg', decimals: 1, step: 0.1, min: 10, max: 150, higherIsBetter: true, source: 'body' },
  { key: 'boneMass', label: '推定骨量', short: '骨量', unit: 'kg', decimals: 1, step: 0.1, min: 0.5, max: 10, higherIsBetter: null, source: 'body' },
  { key: 'visceralFat', label: '内臓脂肪レベル', short: '内臓脂肪', unit: '', decimals: 1, step: 0.5, min: 0.5, max: 60, higherIsBetter: false, source: 'body' },
  { key: 'bmr', label: '基礎代謝', short: '基礎代謝', unit: 'kcal', decimals: 0, step: 1, min: 500, max: 4000, higherIsBetter: null, source: 'body' },
  { key: 'bodyAge', label: '体内年齢', short: '体内年齢', unit: '歳', decimals: 0, step: 1, min: 5, max: 120, higherIsBetter: false, source: 'body' },
  { key: 'sleepHours', label: '睡眠時間', short: '睡眠', unit: 'h', decimals: 1, step: 0.1, min: 0, max: 24, higherIsBetter: null, source: 'sleep' },
  { key: 'sleepScore', label: '睡眠スコア', short: 'スコア', unit: '点', decimals: 0, step: 1, min: 0, max: 100, higherIsBetter: true, source: 'sleep' },
]

export const METRIC_BY_KEY: Record<MetricKey, MetricMeta> = Object.fromEntries(
  METRICS.map((m) => [m.key, m]),
) as Record<MetricKey, MetricMeta>

/** 体組成の入力フォームに並べる順番（体重計の表示順に合わせている） */
export const BODY_FIELDS: BodyMetricKey[] = [
  'weight',
  'bmi',
  'bodyFat',
  'muscleMass',
  'boneMass',
  'visceralFat',
  'bmr',
  'bodyAge',
]
