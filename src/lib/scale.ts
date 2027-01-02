/** 軸の目盛りを「きりのいい数字」に丸める */
export interface NiceScale {
  min: number
  max: number
  ticks: number[]
}

export interface ScaleOptions {
  /** 目盛りを整数だけにする（小数を表示しない指標用） */
  integerOnly?: boolean
  /** 軸がこれより下に伸びない下限（例: スコアの 0 点） */
  hardMin?: number
  /** 軸がこれより上に伸びない上限（例: スコアの 100 点） */
  hardMax?: number
}

function niceStep(rough: number, integerOnly = false): number {
  const exp = Math.floor(Math.log10(rough))
  const base = Math.pow(10, exp)
  const frac = rough / base
  let nice: number
  if (frac <= 1) nice = 1
  else if (frac <= 2) nice = 2
  else if (frac <= 2.5) nice = integerOnly ? 5 : 2.5
  else if (frac <= 5) nice = 5
  else nice = 10
  const step = nice * base
  return integerOnly ? Math.max(Math.round(step), 1) : step
}

export function niceScale(
  dataMin: number,
  dataMax: number,
  targetTicks = 4,
  options: ScaleOptions = {},
): NiceScale {
  let min = dataMin
  let max = dataMax
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1, ticks: [0, 1] }

  if (min === max) {
    // 値が 1 種類しかないときは上下に少し余白を作る
    const pad = Math.max(Math.abs(min) * 0.05, 0.5)
    min -= pad
    max += pad
  } else {
    const pad = (max - min) * 0.12
    min -= pad
    max += pad
  }

  // 取りうる範囲が決まっている指標（スコアの 0〜100 など）は、そこからはみ出さない
  if (options.hardMin != null) min = Math.max(min, options.hardMin)
  if (options.hardMax != null) max = Math.min(max, options.hardMax)
  if (min >= max) {
    min = options.hardMin ?? min - 1
    max = options.hardMax ?? max + 1
  }

  const step = niceStep((max - min) / targetTicks, options.integerOnly)
  let niceMin = Math.floor(min / step) * step
  let niceMax = Math.ceil(max / step) * step
  if (options.hardMin != null) niceMin = Math.max(niceMin, options.hardMin)
  if (options.hardMax != null) niceMax = Math.min(niceMax, options.hardMax)

  const ticks: number[] = []
  // 浮動小数の誤差で最後の目盛りが落ちないよう step/2 の余裕を持たせる
  for (let v = niceMin; v <= niceMax + step / 2; v += step) {
    ticks.push(Math.round(v * 1e6) / 1e6)
  }
  return { min: niceMin, max: niceMax, ticks }
}

/** 目盛りラベルに必要な小数桁数 */
export function tickDecimals(ticks: number[]): number {
  let decimals = 0
  for (const t of ticks) {
    const s = String(Math.round(t * 1e6) / 1e6)
    const dot = s.indexOf('.')
    if (dot >= 0) decimals = Math.max(decimals, s.length - dot - 1)
  }
  return Math.min(decimals, 2)
}
