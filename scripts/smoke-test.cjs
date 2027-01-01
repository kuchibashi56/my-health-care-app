/*
 * ブラウザを自動操作して、主な機能がひととおり動くか確かめるスクリプト。
 *
 *   npm run build
 *   npx vite preview --port 4173     # 別のターミナルで動かしておく
 *   node scripts/smoke-test.cjs
 *
 * 初回だけ Playwright の用意が必要:
 *   npm i -D playwright && npx playwright install chromium
 */
(async () => {
const { chromium, devices } = require('playwright')
const assert = require('node:assert')
const browser = await chromium.launch()
const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'ja-JP' })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
const base = 'http://localhost:4173/my-health-care-app/'
await page.goto(base)

// 1. 設定で身長を入れる
await page.getByRole('button', { name: '設定', exact: true }).click()
await page.getByLabel('身長', { exact: true }).fill('172')
await page.getByLabel('目標体重', { exact: true }).fill('66')

// 2. 体組成を入力
await page.getByRole('button', { name: '記録', exact: true }).click()
await page.getByLabel('体重', { exact: true }).fill('70.2')
await page.getByLabel('体脂肪率', { exact: true }).fill('19.8')
await page.getByLabel('基礎代謝', { exact: true }).fill('1520')
// BMI は自動計算のヒントが出ているはず
const hint = await page.locator('.field__hint--auto').textContent()
assert.ok(hint.includes('23.7'), 'BMI 自動計算: ' + hint)

// 3. 睡眠（日をまたぐ）
await page.getByRole('button', { name: '睡眠', exact: true }).click()
await page.getByLabel('就寝時間', { exact: true }).fill('23:30')
await page.getByLabel('起床時間', { exact: true }).fill('07:00')
await page.waitForTimeout(200)
const dur = await page.locator('strong', { hasText: '時間' }).first().textContent()
assert.strictEqual(dur.trim(), '7時間30分', '睡眠時間: ' + dur)

// 4. リロードしても残る
await page.reload()
await page.waitForTimeout(400)
const heroText = await page.locator('.hero__value').first().textContent()
assert.ok(heroText.includes('70.2'), 'ホームの体重: ' + heroText)

// 5. 推移グラフに点が出る（BMI は自動計算ぶんも載る）
await page.getByRole('button', { name: '推移', exact: true }).click()
await page.getByRole('button', { name: 'BMI', exact: true }).click()
await page.waitForTimeout(300)
await page.getByRole('button', { name: '開く' }).click()
const cell = await page.locator('table.data tbody tr td').nth(1).textContent()
assert.strictEqual(cell.trim(), '23.7', 'BMI 表の値: ' + cell)

// 6. 2日前に記録 → 1日前に移動すると「前回の値を入れる」が出る
await page.getByRole('button', { name: '記録', exact: true }).click()
assert.ok(await page.getByRole('button', { name: '次の日へ' }).isDisabled(), '未来日は選べない')
await page.getByRole('button', { name: '前の日へ' }).click()
await page.getByRole('button', { name: '前の日へ' }).click()
await page.getByLabel('体重', { exact: true }).fill('71.0')
await page.waitForTimeout(200)
await page.getByRole('button', { name: '次の日へ' }).click()
await page.waitForTimeout(300)
await page.getByRole('button', { name: '前回の値を入れる' }).click()
await page.waitForTimeout(300)
const w = await page.getByLabel('体重', { exact: true }).inputValue()
assert.strictEqual(w, '71', '前回値コピー: ' + w)

// 7. 全角数字を半角に直して受け付ける
await page.getByLabel('体重', { exact: true }).fill('')
await page.getByLabel('体重', { exact: true }).pressSequentially('６９．４')
await page.waitForTimeout(200)
assert.strictEqual(await page.getByLabel('体重', { exact: true }).inputValue(), '69.4', '全角入力の変換')

// 8. 削除
page.once('dialog', d => d.accept())
await page.getByRole('button', { name: 'この日の体組成を削除' }).click()
await page.waitForTimeout(300)
assert.strictEqual(await page.getByLabel('体重', { exact: true }).inputValue(), '', '削除後は空')

// 9. CSV / JSON の書き出しが実際にダウンロードされる
await page.getByRole('button', { name: '設定', exact: true }).click()
for (const [name, ext] of [['JSON で書き出す（復元用）', '.json'], ['CSV で書き出す（表計算ソフト用）', '.csv']]) {
  const [dl] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name }).click(),
  ])
  assert.ok(dl.suggestedFilename().endsWith(ext), '書き出しファイル名: ' + dl.suggestedFilename())
}

console.log('page errors:', errors)
assert.strictEqual(errors.length, 0, 'JS エラーあり')
console.log('✅ 全テスト通過')
await browser.close()
})();
