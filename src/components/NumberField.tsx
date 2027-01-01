import { useEffect, useId, useState } from 'react'

interface Props {
  label: string
  unit: string
  value: number | undefined
  onChange: (value: number | undefined) => void
  step: number
  min: number
  max: number
  placeholder?: string
  hint?: string
  hintIsAuto?: boolean
}

/**
 * 数値 1 項目の入力欄。
 * 入力途中の「7.」のような文字列を弾かないよう、文字列を手元に持っておく。
 */
export function NumberField({
  label,
  unit,
  value,
  onChange,
  step,
  min,
  max,
  placeholder,
  hint,
  hintIsAuto,
}: Props) {
  const id = useId()
  const [text, setText] = useState(value == null ? '' : String(value))

  // 日付を切り替えたときなど、外から値が変わったら追従する
  useEffect(() => {
    setText(value == null ? '' : String(value))
  }, [value])

  const outOfRange = value != null && (value < min || value > max)

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className="field__row">
        <input
          id={id}
          className="input input--number"
          type="text"
          inputMode="decimal"
          enterKeyHint="next"
          autoComplete="off"
          step={step}
          placeholder={placeholder ?? '—'}
          value={text}
          onChange={(e) => {
            const next = e.target.value.replace(/[０-９．]/g, (c) =>
              c === '．' ? '.' : String.fromCharCode(c.charCodeAt(0) - 0xfee0),
            )
            if (next !== '' && !/^\d*\.?\d*$/.test(next)) return
            setText(next)
            if (next === '' || next === '.') onChange(undefined)
            else {
              const parsed = Number(next)
              if (Number.isFinite(parsed)) onChange(parsed)
            }
          }}
          onBlur={() => setText(value == null ? '' : String(value))}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <span className="field__unit">{unit}</span>
      </div>
      {outOfRange && (
        <span className="field__hint" style={{ color: 'var(--critical)' }}>
          {min}〜{max}
          {unit} の範囲から外れています（保存はできます）
        </span>
      )}
      {hint && !outOfRange && (
        <span id={`${id}-hint`} className={hintIsAuto ? 'field__hint field__hint--auto' : 'field__hint'}>
          {hint}
        </span>
      )}
    </div>
  )
}
