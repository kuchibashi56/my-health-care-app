import assert from 'node:assert'
import { circularSdMinutes, durationPoints, regularityPoints, calcSleepScore } from '../src/lib/sleepScore.ts'

// --- 円周統計：日をまたぐ時刻を正しく扱えるか ---
// 23:50 (1430分) と 00:10 (10分) は 20 分違い。単純な標準偏差なら約 710 分になってしまう。
const sd = circularSdMinutes([1430, 10])
console.log('23:50 と 00:10 のばらつき:', sd.toFixed(1), '分')
assert.ok(sd < 15, `日またぎが正しく扱えていない: ${sd}`)

// 同じ時刻ばかりならばらつきゼロ
assert.strictEqual(circularSdMinutes([1380, 1380, 1380]), 0)

// 昼の時刻でも同様（23:00と1:00 → 2時間差）
const sd2 = circularSdMinutes([1380, 60])
console.log('23:00 と 01:00 のばらつき:', sd2.toFixed(1), '分')
assert.ok(sd2 > 50 && sd2 < 75, `2時間差の扱いがおかしい: ${sd2}`)

// --- 睡眠時間の点数 ---
assert.strictEqual(durationPoints(7.5, 7.5), 50, '目標ちょうどは満点')
assert.strictEqual(durationPoints(7.0, 7.5), 50, '30分少ないまでは満点')
assert.strictEqual(durationPoints(8.5, 7.5), 50, '1時間多いまでは満点')
assert.strictEqual(durationPoints(6.0, 7.5), 30, '1時間不足で20点減')
assert.strictEqual(durationPoints(3.0, 7.5), 0, '大幅不足で0点（マイナスにしない）')
assert.strictEqual(durationPoints(9.5, 7.5), 40, '寝過ぎは緩やかに減点')
console.log('睡眠時間の点数: OK')

// --- 規則性の点数 ---
assert.strictEqual(regularityPoints(20, 25), 25, '30分以内は満点')
assert.strictEqual(regularityPoints(120, 25), 0, '2時間以上は0点')
assert.strictEqual(regularityPoints(75, 25), 12.5, '中間は線形')
console.log('規則性の点数: OK')

// --- 総合スコア ---
const mk = (days) => {
  const sleep = {}
  for (const [date, bedTime, wakeTime, wakeFeel] of days) {
    sleep[date] = { date, bedTime, wakeTime, wakeFeel, updatedAt: '' }
  }
  return { version: 1, body: {}, sleep, settings: { autoBmi: true, theme: 'system', sleepGoalHours: 7.5 } }
}

// 規則正しく 7.5 時間ずつ → ほぼ満点
const good = mk([
  ['2027-01-01', '23:00', '06:30'],
  ['2026-12-31', '23:10', '06:40'],
  ['2026-12-30', '22:55', '06:25'],
  ['2026-12-29', '23:05', '06:35'],
])
const s1 = calcSleepScore(good, '2027-01-01')
console.log('規則正しい生活:', s1.total, '点', JSON.stringify({d: s1.duration.points, b: s1.bed.points, w: s1.wake.points}))
assert.ok(s1.total >= 95, '規則正しいのに低い: ' + s1.total)
assert.strictEqual(s1.provisional, false)

// ばらばら＆短い → 低い
const bad = mk([
  ['2027-01-01', '02:30', '06:00'],
  ['2026-12-31', '22:00', '05:00'],
  ['2026-12-30', '01:00', '09:30'],
  ['2026-12-29', '23:30', '04:30'],
])
const s2 = calcSleepScore(bad, '2027-01-01')
console.log('不規則で短い  :', s2.total, '点', JSON.stringify({d: s2.duration.points, b: s2.bed.points, w: s2.wake.points}))
assert.ok(s2.total < 55, '不規則なのに高い: ' + s2.total)

// 寝起きの補正
const feelGood = mk([['2027-01-01','23:00','06:30','refreshed'],['2026-12-31','23:00','06:30'],['2026-12-30','23:00','06:30']])
const feelBad  = mk([['2027-01-01','23:00','06:30','tired'],    ['2026-12-31','23:00','06:30'],['2026-12-30','23:00','06:30']])
console.log('寝起き補正    : すっきり', calcSleepScore(feelGood,'2027-01-01').total, '/ だるい', calcSleepScore(feelBad,'2027-01-01').total)
assert.strictEqual(calcSleepScore(feelGood, '2027-01-01').total, 100, '上限100を超えない')
assert.strictEqual(calcSleepScore(feelBad, '2027-01-01').total, 92)

// 記録が少ないときは暫定扱い
const few = mk([['2027-01-01', '23:00', '06:30']])
const s3 = calcSleepScore(few, '2027-01-01')
console.log('1晩だけ       :', s3.total, '点 / 暫定 =', s3.provisional)
assert.strictEqual(s3.provisional, true)
assert.strictEqual(s3.total, 100, '暫定でも100点満点に換算される')

// 記録が無い日は null
assert.strictEqual(calcSleepScore(few, '2026-01-01'), null)
// 片方しか入っていない日も null
const half = mk([['2027-01-01', '23:00', undefined]])
assert.strictEqual(calcSleepScore(half, '2027-01-01'), null)

console.log('\n✅ 睡眠スコアのロジック、全テスト通過')
