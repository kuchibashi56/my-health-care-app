/** 軸の目盛りを「きりのいい数字」に丸める */
export interface NiceScale {
  min: number
  max: number
  ticks: number[]
}

function niceStep(rough: number): number {
  const exp = Math.floor(Math.log10(rough))
  const base = Math.pow(10, exp)
  const frac = rough / base
  let nice: number
  if (frac <= 1) nice = 1
  else if (frac <= 2) nice = 2
  else if (frac <= 2.5) nice = 2.5
  else if (frac <= 5) nice = 5
  else nice = 10
  return nice * base
}

export function niceScale(dataMin: number, dataMax: number, targetTicks = 4): NiceScale {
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

  const step = niceStep((max - min) / targetTicks)
  const niceMin = Math.floor(min / step) * step
  const niceMax = Math.ceil(max / step) * step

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
