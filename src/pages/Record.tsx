import { useMemo, useState } from 'react'
import { DateBar } from '../components/DateBar'
import { IconMoon, IconScale, IconTrash } from '../components/Icons'
import { NumberField } from '../components/NumberField'
import { SleepScoreCard } from '../components/SleepScoreCard'
import { calcBmi } from '../lib/calc'
import { calcSleepScore, WAKE_FEEL_OPTIONS } from '../lib/sleepScore'
import { formatDuration, formatShort, nowHHmm, sleepDurationHours, todayISO } from '../lib/date'
import { useStore } from '../lib/store'
import { BODY_FIELDS, METRIC_BY_KEY, type BodyEntry } from '../types'

type Tab = 'body' | 'sleep'

interface Props {
  initialDate?: string
  initialTab?: Tab
  onToast: (message: string) => void
}

export function Record({ initialDate, initialTab = 'body', onToast }: Props) {
  const { data, upsertBody, upsertSleep, deleteBody, deleteSleep } = useStore()
  const [date, setDate] = useState(initialDate ?? todayISO())
  const [tab, setTab] = useState<Tab>(initialTab)

  const bodyEntry = data.body[date]
  const sleepEntry = data.sleep[date]

  /** この日より前で、いちばん新しい体組成の記録 */
  const previousBody = useMemo<BodyEntry | null>(() => {
    const earlier = Object.keys(data.body)
      .filter((d) => d < date)
      .sort()
    const key = earlier[earlier.length - 1]
    return key ? data.body[key] : null
  }, [data.body, date])

  const autoBmi =
    data.settings.autoBmi && bodyEntry?.weight != null && data.settings.heightCm != null
      ? calcBmi(bodyEntry.weight, data.settings.heightCm)
      : null

  const duration = sleepDurationHours(sleepEntry?.bedTime, sleepEntry?.wakeTime)
  const sleepScore = calcSleepScore(data, date)

  const copyPrevious = () => {
    if (!previousBody) return
    upsertBody(date, {
      weight: previousBody.weight,
      bmi: previousBody.bmi,
      bodyFat: previousBody.bodyFat,
      muscleMass: previousBody.muscleMass,
      boneMass: previousBody.boneMass,
      visceralFat: previousBody.visceralFat,
      bmr: previousBody.bmr,
      bodyAge: previousBody.bodyAge,
    })
    onToast(`${formatShort(previousBody.date)}の値を入れました`)
  }

  return (
    <>
      <div className="page-head">
        <h1>記録</h1>
        <span className="page-head__sub">入力すると自動で保存されます</span>
      </div>

      <DateBar date={date} onChange={setDate} />

      <div className="segmented" style={{ marginBottom: 14 }} role="group" aria-label="記録の種類">
        <button
          type="button"
          className="segmented__item"
          aria-pressed={tab === 'body'}
          onClick={() => setTab('body')}
        >
          体組成
        </button>
        <button
          type="button"
          className="segmented__item"
          aria-pressed={tab === 'sleep'}
          onClick={() => setTab('sleep')}
        >
          睡眠
        </button>
      </div>

      {tab === 'body' ? (
        <>
          <div className="card">
            <div className="card__head">
              <span className="card__title row" style={{ gap: 7 }}>
                <IconScale />
                体組成
              </span>
              {previousBody && !bodyEntry && (
                <button type="button" className="btn btn--quiet" onClick={copyPrevious}>
                  前回の値を入れる
                </button>
              )}
            </div>

            <div className="stack">
              {BODY_FIELDS.map((key) => {
                const meta = METRIC_BY_KEY[key]
                const showAutoHint = key === 'bmi' && bodyEntry?.bmi == null && autoBmi != null
                const prev = previousBody?.[key]
                return (
                  <NumberField
                    key={key}
                    label={meta.label}
                    unit={meta.unit}
                    step={meta.step}
                    min={meta.min}
                    max={meta.max}
                    value={bodyEntry?.[key]}
                    onChange={(value) => upsertBody(date, { [key]: value })}
                    placeholder={showAutoHint ? String(autoBmi) : prev != null ? String(prev) : '—'}
                    hint={
                      showAutoHint
                        ? `身長 ${data.settings.heightCm}cm から自動計算して ${autoBmi} として扱います`
                        : prev != null && bodyEntry?.[key] == null
                          ? `前回（${formatShort(previousBody!.date)}）: ${prev}${meta.unit}`
                          : undefined
                    }
                    hintIsAuto={showAutoHint}
                  />
                )
              })}

              <div className="field">
                <label className="field__label" htmlFor="body-memo">
                  メモ
                </label>
                <textarea
                  id="body-memo"
                  className="input"
                  placeholder="体調や測定条件など（任意）"
                  value={bodyEntry?.memo ?? ''}
                  onChange={(e) => upsertBody(date, { memo: e.target.value })}
                />
              </div>
            </div>
          </div>

          {bodyEntry && (
            <button
              type="button"
              className="btn btn--danger btn--block"
              onClick={() => {
                if (confirm(`${formatShort(date)}の体組成の記録を削除しますか？`)) {
                  deleteBody(date)
                  onToast('削除しました')
                }
              }}
            >
              <IconTrash />
              この日の体組成を削除
            </button>
          )}
        </>
      ) : (
        <>
          <div className="card">
            <div className="card__head">
              <span className="card__title row" style={{ gap: 7 }}>
                <IconMoon />
                睡眠
              </span>
              <span className="card__note">起きた日で記録します</span>
            </div>

            <div className="stack">
              <div className="field">
                <label className="field__label" htmlFor="bed-time">
                  就寝時間
                </label>
                <input
                  id="bed-time"
                  className="input"
                  type="time"
                  value={sleepEntry?.bedTime ?? ''}
                  onChange={(e) => upsertSleep(date, { bedTime: e.target.value || undefined })}
                />
              </div>

              <div className="field">
                <label className="field__label" htmlFor="wake-time">
                  起床時間
                </label>
                <div className="field__row">
                  <input
                    id="wake-time"
                    className="input"
                    type="time"
                    value={sleepEntry?.wakeTime ?? ''}
                    onChange={(e) => upsertSleep(date, { wakeTime: e.target.value || undefined })}
                  />
                  <button
                    type="button"
                    className="btn btn--quiet"
                    onClick={() => upsertSleep(date, { wakeTime: nowHHmm() })}
                  >
                    いま
                  </button>
                </div>
              </div>

              <div
                className="row row--between"
                style={{
                  padding: '12px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--surface-sunken)',
                }}
              >
                <span className="field__label" style={{ margin: 0 }}>
                  睡眠時間
                </span>
                <strong style={{ fontSize: 20, fontVariantNumeric: 'tabular-nums' }}>
                  {duration != null ? formatDuration(duration) : '—'}
                </strong>
              </div>

              <div className="field">
                <span className="field__label" id="wake-feel-label">
                  寝起きの良さ（任意）
                </span>
                <div className="segmented" role="group" aria-labelledby="wake-feel-label">
                  {WAKE_FEEL_OPTIONS.map((option) => {
                    const selected = sleepEntry?.wakeFeel === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        className="segmented__item"
                        aria-pressed={selected}
                        // もう一度押すと取り消せる
                        onClick={() =>
                          upsertSleep(date, { wakeFeel: selected ? undefined : option.value })
                        }
                      >
                        {option.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="field">
                <label className="field__label" htmlFor="sleep-memo">
                  メモ
                </label>
                <textarea
                  id="sleep-memo"
                  className="input"
                  placeholder="寝つき、目覚めの感じなど（任意）"
                  value={sleepEntry?.memo ?? ''}
                  onChange={(e) => upsertSleep(date, { memo: e.target.value })}
                />
              </div>
            </div>
          </div>

          {sleepScore && <SleepScoreCard score={sleepScore} goalHours={data.settings.sleepGoalHours} />}

          {sleepEntry && (
            <button
              type="button"
              className="btn btn--danger btn--block"
              onClick={() => {
                if (confirm(`${formatShort(date)}の睡眠の記録を削除しますか？`)) {
                  deleteSleep(date)
                  onToast('削除しました')
                }
              }}
            >
              <IconTrash />
              この日の睡眠を削除
            </button>
          )}
        </>
      )}
    </>
  )
}
