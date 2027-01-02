import { useState } from 'react'
import { formatDuration } from '../lib/date'
import {
  BED_REGULARITY_MAX,
  DEFAULT_GOAL_HOURS,
  DURATION_MAX,
  MIN_NIGHTS,
  WAKE_FEEL_BONUS,
  WAKE_FEEL_LABEL,
  WINDOW_DAYS,
  formatSd,
  scoreBand,
  type SleepScore,
} from '../lib/sleepScore'

interface Props {
  score: SleepScore
  goalHours: number | undefined
}

function Row({ label, detail, value }: { label: string; detail: string; value: string }) {
  return (
    <div className="score-row">
      <span className="score-row__label">{label}</span>
      <span className="score-row__detail">{detail}</span>
      <span className="score-row__value">{value}</span>
    </div>
  )
}

export function SleepScoreCard({ score, goalHours }: Props) {
  const [showHow, setShowHow] = useState(false)
  const band = scoreBand(score.total)
  const goal = goalHours ?? DEFAULT_GOAL_HOURS

  return (
    <div className="card">
      <div className="card__head">
        <span className="card__title">睡眠スコア</span>
        {score.provisional && (
          <span className="card__note">
            暫定（あと{Math.max(MIN_NIGHTS - score.nights, 1)}晩で規則性も反映）
          </span>
        )}
      </div>

      <div className="score-hero">
        <span className="score-hero__value">
          {score.total}
          <span className="score-hero__unit">/ 100</span>
        </span>
        {/* 色だけに意味を持たせず、評価は必ず文字でも出す */}
        <span className="score-hero__band">{band.label}</span>
      </div>

      <div
        className="meter"
        role="meter"
        aria-valuenow={score.total}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`睡眠スコア ${score.total}点（${band.label}）`}
      >
        <div className="meter__fill" style={{ width: `${band.ratio * 100}%` }} />
      </div>

      <div className="score-table">
        <Row
          label="睡眠時間"
          detail={formatDuration(score.duration.hours)}
          value={
            score.provisional
              ? `${Math.round(score.duration.points * (100 / DURATION_MAX))} / 100`
              : `${score.duration.points} / ${score.duration.max}`
          }
        />
        <Row
          label="就寝の規則性"
          detail={score.bed.sdMinutes == null ? `${MIN_NIGHTS}晩たまると計算` : `ばらつき ${formatSd(score.bed.sdMinutes)}`}
          value={score.bed.sdMinutes == null ? '—' : `${score.bed.points} / ${score.bed.max}`}
        />
        <Row
          label="起床の規則性"
          detail={score.wake.sdMinutes == null ? `${MIN_NIGHTS}晩たまると計算` : `ばらつき ${formatSd(score.wake.sdMinutes)}`}
          value={score.wake.sdMinutes == null ? '—' : `${score.wake.points} / ${score.wake.max}`}
        />
        <Row
          label="寝起き"
          detail={score.feel.value ? WAKE_FEEL_LABEL[score.feel.value] : '未入力'}
          value={score.feel.points === 0 ? '±0' : `${score.feel.points > 0 ? '+' : ''}${score.feel.points}`}
        />
      </div>

      <button
        type="button"
        className="btn btn--quiet btn--block"
        style={{ marginTop: 12 }}
        aria-expanded={showHow}
        onClick={() => setShowHow((v) => !v)}
      >
        {showHow ? '計算方法を閉じる' : '計算方法を見る'}
      </button>

      {showHow && (
        <div className="score-how">
          <p>
            <strong>睡眠時間（{DURATION_MAX}点）</strong>
            <br />
            目標の {goal} 時間に対して、−30分〜+1時間の範囲なら満点。足りない場合は1時間につき20点、
            寝過ぎの場合は1時間につき10点を減点します。
          </p>
          <p>
            <strong>就寝・起床の規則性（各 {BED_REGULARITY_MAX} 点）</strong>
            <br />
            直近 {WINDOW_DAYS} 日の記録から、寝る時刻・起きる時刻のばらつき（標準偏差）を計算します。
            ばらつきが30分以内なら満点、2時間以上で0点です。23:50 と 00:10 が「20分違い」と
            正しく扱われるよう、時刻を円周上の角度として計算しています。
          </p>
          <p>
            <strong>寝起きの良さ（±{WAKE_FEEL_BONUS}点）</strong>
            <br />
            「すっきり」で +{WAKE_FEEL_BONUS}点、「だるい」で −{WAKE_FEEL_BONUS}点。未入力なら増減なしです。
          </p>
          <p className="score-how__note">
            睡眠研究で特に重視されるのは「十分な長さ」と「毎日同じ時刻に寝起きすること」の2点です。
            このスコアはその考え方にならった<strong>自分の習慣を振り返るための目安</strong>であり、
            医学的な診断や評価ではありません。睡眠について心配なことがあれば医療機関にご相談ください。
          </p>
        </div>
      )}
    </div>
  )
}
