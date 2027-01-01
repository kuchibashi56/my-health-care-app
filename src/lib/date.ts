const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土']

/** Date -> 'YYYY-MM-DD'（ローカルタイム基準。toISOString は UTC なので使わない） */
export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 'YYYY-MM-DD' -> Date（ローカルの 00:00） */
export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDays(iso: string, days: number): string {
  const d = fromISODate(iso)
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

/** '12/31(水)' */
export function formatShort(iso: string): string {
  const d = fromISODate(iso)
  return `${d.getMonth() + 1}/${d.getDate()}(${WEEKDAYS[d.getDay()]})`
}

/** '2026年12月31日(水)' */
export function formatLong(iso: string): string {
  const d = fromISODate(iso)
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日(${WEEKDAYS[d.getDay()]})`
}

/** '12/31' */
export function formatTick(iso: string): string {
  const d = fromISODate(iso)
  return `${d.getMonth() + 1}/${d.getDate()}`
}

export function daysBetween(fromIso: string, toIso: string): number {
  const ms = fromISODate(toIso).getTime() - fromISODate(fromIso).getTime()
  return Math.round(ms / 86_400_000)
}

/** 'HH:mm' -> 0:00 からの分。不正な値は null。 */
export function timeToMinutes(hhmm: string | undefined): number | null {
  if (!hhmm) return null
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

/**
 * 就寝〜起床の睡眠時間（時間, 小数）。
 * 起床が就寝以前なら日付をまたいだものとして 24 時間足す。
 */
export function sleepDurationHours(
  bedTime: string | undefined,
  wakeTime: string | undefined,
): number | null {
  const bed = timeToMinutes(bedTime)
  const wake = timeToMinutes(wakeTime)
  if (bed === null || wake === null) return null
  let diff = wake - bed
  if (diff <= 0) diff += 24 * 60
  return Math.round((diff / 60) * 100) / 100
}

/** 1.5 -> '1時間30分' */
export function formatDuration(hours: number): string {
  const total = Math.round(hours * 60)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m}分`
  if (m === 0) return `${h}時間`
  return `${h}時間${m}分`
}

/** 現在時刻を 'HH:mm' で */
export function nowHHmm(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}
