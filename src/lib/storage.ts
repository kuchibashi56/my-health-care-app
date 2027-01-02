import type { AppData, BodyEntry, SleepEntry, WakeFeel } from '../types'

const STORAGE_KEY = 'kenko-techo:v1'

export const DEFAULT_DATA: AppData = {
  version: 1,
  body: {},
  sleep: {},
  settings: {
    autoBmi: true,
    theme: 'system',
  },
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() !== '' ? v : undefined
}

function wakeFeel(v: unknown): WakeFeel | undefined {
  return v === 'refreshed' || v === 'normal' || v === 'tired' ? v : undefined
}

/**
 * 外から来た JSON を信用せず、形を確かめながら読み込む。
 * バックアップの取り込みでも同じ関数を通す。
 */
export function parseData(raw: unknown): AppData {
  const data: AppData = {
    version: 1,
    body: {},
    sleep: {},
    settings: { ...DEFAULT_DATA.settings },
  }
  if (typeof raw !== 'object' || raw === null) return data
  const obj = raw as Record<string, unknown>

  if (typeof obj.body === 'object' && obj.body !== null) {
    for (const [key, value] of Object.entries(obj.body as Record<string, unknown>)) {
      if (!ISO_DATE.test(key) || typeof value !== 'object' || value === null) continue
      const v = value as Record<string, unknown>
      const entry: BodyEntry = {
        date: key,
        weight: num(v.weight),
        bmi: num(v.bmi),
        bodyFat: num(v.bodyFat),
        muscleMass: num(v.muscleMass),
        boneMass: num(v.boneMass),
        visceralFat: num(v.visceralFat),
        bmr: num(v.bmr),
        bodyAge: num(v.bodyAge),
        memo: str(v.memo),
        updatedAt: str(v.updatedAt) ?? new Date().toISOString(),
      }
      data.body[key] = entry
    }
  }

  if (typeof obj.sleep === 'object' && obj.sleep !== null) {
    for (const [key, value] of Object.entries(obj.sleep as Record<string, unknown>)) {
      if (!ISO_DATE.test(key) || typeof value !== 'object' || value === null) continue
      const v = value as Record<string, unknown>
      const entry: SleepEntry = {
        date: key,
        bedTime: str(v.bedTime),
        wakeTime: str(v.wakeTime),
        wakeFeel: wakeFeel(v.wakeFeel),
        memo: str(v.memo),
        updatedAt: str(v.updatedAt) ?? new Date().toISOString(),
      }
      data.sleep[key] = entry
    }
  }

  if (typeof obj.settings === 'object' && obj.settings !== null) {
    const s = obj.settings as Record<string, unknown>
    data.settings = {
      heightCm: num(s.heightCm),
      targetWeight: num(s.targetWeight),
      sleepGoalHours: num(s.sleepGoalHours),
      autoBmi: typeof s.autoBmi === 'boolean' ? s.autoBmi : true,
      theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system',
    }
  }

  return data
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_DATA)
    return parseData(JSON.parse(raw))
  } catch (err) {
    console.error('保存データの読み込みに失敗しました', err)
    return structuredClone(DEFAULT_DATA)
  }
}

export function saveData(data: AppData): { ok: true } | { ok: false; error: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return { ok: true }
  } catch (err) {
    console.error('保存に失敗しました', err)
    const name = err instanceof Error ? err.name : ''
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      return { ok: false, error: '端末の保存容量がいっぱいです。設定画面からバックアップを取ってください。' }
    }
    return { ok: false, error: '保存できませんでした。ブラウザのプライベートモードでは保存できないことがあります。' }
  }
}

export function exportFilename(): string {
  const d = new Date()
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `kenko-techo-backup-${stamp}.json`
}
