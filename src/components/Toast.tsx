import { useCallback, useEffect, useRef, useState } from 'react'

/** 画面下に数秒だけ出る短いお知らせ */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback((text: string) => {
    setMessage(text)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(null), 2400)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const node = message ? (
    <div className="toast" role="status" aria-live="polite">
      {message}
    </div>
  ) : null

  return { show, node }
}
