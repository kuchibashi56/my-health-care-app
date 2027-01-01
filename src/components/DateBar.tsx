import { addDays, formatLong, todayISO } from '../lib/date'
import { IconChevronLeft, IconChevronRight } from './Icons'

interface Props {
  date: string
  onChange: (date: string) => void
  /** 未来の日付を選べないようにする */
  maxToday?: boolean
}

export function DateBar({ date, onChange, maxToday = true }: Props) {
  const today = todayISO()
  const atMax = maxToday && date >= today
  const label = date === today ? `今日 · ${formatLong(date)}` : formatLong(date)

  return (
    <div className="date-bar">
      <button
        type="button"
        className="date-bar__btn"
        onClick={() => onChange(addDays(date, -1))}
        aria-label="前の日へ"
      >
        <IconChevronLeft />
      </button>

      <div className="date-bar__label">
        <span aria-hidden="true">{label}</span>
        <input
          type="date"
          value={date}
          max={maxToday ? today : undefined}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value)
          }}
          aria-label="日付を選ぶ"
        />
      </div>

      <button
        type="button"
        className="date-bar__btn"
        onClick={() => onChange(addDays(date, 1))}
        disabled={atMax}
        aria-label="次の日へ"
      >
        <IconChevronRight />
      </button>
    </div>
  )
}
