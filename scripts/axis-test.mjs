import assert from 'node:assert'
import { niceScale } from '../src/lib/scale.ts'

// スコア: 100 を超えず、目盛りは整数
const score = niceScale(92, 100, 4, { integerOnly: true, hardMin: 0, hardMax: 100 })
console.log('スコア(92〜100):', score.ticks.join(', '))
assert.ok(Math.max(...score.ticks) <= 100, '100点を超える目盛りがある')
assert.ok(score.ticks.every(t => Number.isInteger(t)), '整数でない目盛りがある')

// 体重: 小数の目盛りが使える（従来どおり）
const weight = niceScale(65.9, 69.4, 4, { integerOnly: false })
console.log('体重(65.9〜69.4):', weight.ticks.join(', '))
assert.ok(weight.ticks.length >= 3 && weight.ticks.length <= 8)
assert.ok(Math.min(...weight.ticks) <= 65.9 && Math.max(...weight.ticks) >= 69.4, 'データが軸に収まっていない')

// 体脂肪率: 下限 0 を下回らない
const fat = niceScale(0.4, 2.0, 4, { integerOnly: false, hardMin: 0 })
console.log('体脂肪率(0.4〜2.0):', fat.ticks.join(', '))
assert.ok(Math.min(...fat.ticks) >= 0, 'マイナスの目盛りがある')

// 値が1種類だけ
const flat = niceScale(68.2, 68.2, 4, { integerOnly: false })
console.log('1点だけ(68.2)  :', flat.ticks.join(', '))
assert.ok(flat.ticks.length >= 2 && flat.min < 68.2 && flat.max > 68.2, '1点のときに軸がつぶれる')

// スコアが満点ばかりでも軸が壊れない
const perfect = niceScale(100, 100, 4, { integerOnly: true, hardMin: 0, hardMax: 100 })
console.log('満点だけ(100)  :', perfect.ticks.join(', '))
assert.ok(perfect.ticks.length >= 2, '満点だけのときに目盛りが出ない')
assert.ok(Math.max(...perfect.ticks) <= 100)

// 睡眠時間: 0未満にならない
const sleep = niceScale(5.2, 8.9, 4, { integerOnly: false, hardMin: 0 })
console.log('睡眠時間       :', sleep.ticks.join(', '))
assert.ok(Math.min(...sleep.ticks) >= 0)

console.log('\n✅ 軸の目盛り、全テスト通過')
