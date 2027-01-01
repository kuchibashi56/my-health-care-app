import { useRef, useState } from 'react'
import { IconDownload, IconTrash, IconUpload } from '../components/Icons'
import { NumberField } from '../components/NumberField'
import { countEntries, downloadCsv, downloadJson, mergeData } from '../lib/backup'
import { calcBmi } from '../lib/calc'
import { useStore } from '../lib/store'
import { DEFAULT_DATA, exportFilename, parseData } from '../lib/storage'
import type { Settings as SettingsType } from '../types'

interface Props {
  onToast: (message: string) => void
}

const THEMES: { value: SettingsType['theme']; label: string }[] = [
  { value: 'system', label: '端末に合わせる' },
  { value: 'light', label: 'ライト' },
  { value: 'dark', label: 'ダーク' },
]

export function Settings({ onToast }: Props) {
  const { data, updateSettings, replaceAll } = useStore()
  const fileRef = useRef<HTMLInputElement>(null)
  const [importError, setImportError] = useState<string | null>(null)

  const total = countEntries(data)

  const handleFile = async (file: File) => {
    setImportError(null)
    try {
      const text = await file.text()
      const incoming = parseData(JSON.parse(text))
      const incomingCount = countEntries(incoming)
      if (incomingCount === 0) {
        setImportError('このファイルには読み取れる記録がありませんでした。')
        return
      }
      const replace = confirm(
        `${incomingCount}日分の記録が見つかりました。\n\n` +
          '「OK」… いまのデータに重ねて取り込む（同じ日付はファイルの値で上書き）\n' +
          '「キャンセル」… 取り込みをやめる',
      )
      if (!replace) return
      replaceAll(mergeData(data, incoming))
      onToast(`${incomingCount}日分を取り込みました`)
    } catch {
      setImportError('ファイルを読み込めませんでした。このアプリで書き出した JSON を選んでください。')
    }
  }

  return (
    <>
      <div className="page-head">
        <h1>設定</h1>
        <span className="page-head__sub">{total}日分の記録</span>
      </div>

      <div className="card">
        <div className="card__head">
          <span className="card__title">からだの情報</span>
        </div>
        <div className="stack">
          <NumberField
            label="身長"
            unit="cm"
            step={0.1}
            min={80}
            max={250}
            value={data.settings.heightCm}
            onChange={(heightCm) => updateSettings({ heightCm })}
            hint="BMI を自動計算するのに使います"
          />
          <NumberField
            label="目標体重"
            unit="kg"
            step={0.1}
            min={20}
            max={250}
            value={data.settings.targetWeight}
            onChange={(targetWeight) => updateSettings({ targetWeight })}
            hint={
              data.settings.targetWeight != null && data.settings.heightCm != null
                ? `このときの BMI は ${calcBmi(data.settings.targetWeight, data.settings.heightCm)}。推移グラフに目標線を引きます。`
                : '推移グラフに目標線を引きます（任意）'
            }
          />
          <NumberField
            label="目標睡眠時間"
            unit="h"
            step={0.5}
            min={3}
            max={14}
            value={data.settings.sleepGoalHours}
            onChange={(sleepGoalHours) => updateSettings({ sleepGoalHours })}
            hint="睡眠グラフに目標線を引きます（任意）"
          />

          <div className="row row--between" style={{ alignItems: 'flex-start', paddingTop: 4 }}>
            <span>
              {/* 読み上げ名に説明文まで含めないよう、label は見出しだけに付ける */}
              <label htmlFor="auto-bmi" style={{ display: 'block', fontWeight: 600, fontSize: 14 }}>
                BMI を自動計算する
              </label>
              <span id="auto-bmi-hint" className="field__hint">
                体重と身長から計算します。手入力した値が優先されます。
              </span>
            </span>
            <input
              id="auto-bmi"
              type="checkbox"
              aria-describedby="auto-bmi-hint"
              checked={data.settings.autoBmi}
              onChange={(e) => updateSettings({ autoBmi: e.target.checked })}
              style={{ width: 22, height: 22, flex: '0 0 auto', marginTop: 3, accentColor: 'var(--series-1)' }}
            />
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card__head">
          <span className="card__title">見た目</span>
        </div>
        <div className="segmented" role="group" aria-label="テーマ">
          {THEMES.map((t) => (
            <button
              key={t.value}
              type="button"
              className="segmented__item"
              aria-pressed={data.settings.theme === t.value}
              onClick={() => updateSettings({ theme: t.value })}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card__head">
          <span className="card__title">バックアップ</span>
        </div>
        <p className="card__note" style={{ margin: '0 0 12px' }}>
          記録はこの端末のブラウザの中だけに保存されています。外部には一切送信されません。
          そのぶん、ブラウザのデータを消したり端末を替えたりすると失われるので、
          ときどき書き出して保管しておくと安心です。
        </p>
        <div className="stack">
          <button
            type="button"
            className="btn btn--block"
            disabled={total === 0}
            onClick={() => {
              downloadJson(data, exportFilename())
              onToast('バックアップを書き出しました')
            }}
          >
            <IconDownload />
            JSON で書き出す（復元用）
          </button>
          <button
            type="button"
            className="btn btn--block"
            disabled={total === 0}
            onClick={() => {
              downloadCsv(data, exportFilename().replace(/\.json$/, '.csv'))
              onToast('CSV を書き出しました')
            }}
          >
            <IconDownload />
            CSV で書き出す（表計算ソフト用）
          </button>
          <button type="button" className="btn btn--block" onClick={() => fileRef.current?.click()}>
            <IconUpload />
            JSON から取り込む
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleFile(file)
              e.target.value = ''
            }}
          />
          {importError && (
            <div className="banner banner--error" style={{ margin: 0 }}>
              {importError}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card__head">
          <span className="card__title">データの削除</span>
        </div>
        <button
          type="button"
          className="btn btn--danger btn--block"
          disabled={total === 0}
          onClick={() => {
            if (!confirm(`${total}日分の記録をすべて削除します。元に戻せません。続けますか？`)) return
            if (!confirm('本当に削除しますか？ 先にバックアップを書き出すことをおすすめします。')) return
            replaceAll(structuredClone(DEFAULT_DATA))
            onToast('すべての記録を削除しました')
          }}
        >
          <IconTrash />
          すべての記録を削除
        </button>
      </div>

      <div className="card">
        <div className="card__head">
          <span className="card__title">ホーム画面に追加する</span>
        </div>
        <p className="card__note" style={{ margin: 0 }}>
          <strong>iPhone</strong>: Safari で開き、下の共有ボタン → 「ホーム画面に追加」。
          <br />
          <strong>Android</strong>: Chrome のメニュー → 「アプリをインストール」。
          <br />
          追加すると、ふつうのアプリのようにアイコンから開けて、電波がなくても使えます。
        </p>
      </div>
    </>
  )
}
