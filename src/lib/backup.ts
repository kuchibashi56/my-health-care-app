import type { AppData } from '../types'
import { sleepDurationHours } from './date'
import { calcSleepScore, WAKE_FEEL_LABEL } from './sleepScore'

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // 直後に revoke すると一部ブラウザでダウンロードが中断されるので遅らせる
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

export function downloadJson(data: AppData, filename: string) {
  download(filename, JSON.stringify(data, null, 2), 'application/json')
}

const CSV_HEADER = [
  '日付',
  '体重(kg)',
  'BMI',
  '体脂肪率(%)',
  '筋肉量(kg)',
  '推定骨量(kg)',
  '内臓脂肪レベル',
  '基礎代謝(kcal)',
  '体内年齢(歳)',
  '就寝時間',
  '起床時間',
  '睡眠時間(h)',
  '寝起き',
  '睡眠スコア',
  'メモ',
]

function csvCell(value: unknown): string {
  if (value == null) return ''
  const s = String(value)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function downloadCsv(data: AppData, filename: string) {
  const dates = [...new Set([...Object.keys(data.body), ...Object.keys(data.sleep)])].sort()
  const rows = dates.map((date) => {
    const b = data.body[date]
    const s = data.sleep[date]
    const hours = sleepDurationHours(s?.bedTime, s?.wakeTime)
    const memo = [b?.memo, s?.memo].filter(Boolean).join(' / ')
    return [
      date,
      b?.weight,
      b?.bmi,
      b?.bodyFat,
      b?.muscleMass,
      b?.boneMass,
      b?.visceralFat,
      b?.bmr,
      b?.bodyAge,
      s?.bedTime,
      s?.wakeTime,
      hours,
      s?.wakeFeel ? WAKE_FEEL_LABEL[s.wakeFeel] : undefined,
      calcSleepScore(data, date)?.total,
      memo,
    ].map(csvCell).join(',')
  })
  // Excel が UTF-8 と判定できるよう BOM を付ける
  const csv = '\uFEFF' + [CSV_HEADER.join(','), ...rows].join('\r\n')
  download(filename, csv, 'text/csv;charset=utf-8')
}

/** 取り込んだデータを既存データに重ねる（同じ日付は取り込み側を優先） */
export function mergeData(current: AppData, incoming: AppData): AppData {
  return {
    version: 1,
    body: { ...current.body, ...incoming.body },
    sleep: { ...current.sleep, ...incoming.sleep },
    settings: { ...current.settings, ...incoming.settings },
  }
}

export function countEntries(data: AppData): number {
  return new Set([...Object.keys(data.body), ...Object.keys(data.sleep)]).size
}
