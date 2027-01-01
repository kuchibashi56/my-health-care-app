import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { AppData, BodyEntry, Settings, SleepEntry } from '../types'
import { isBodyEntryEmpty, isSleepEntryEmpty } from './calc'
import { loadData, saveData } from './storage'

interface StoreValue {
  data: AppData
  saveError: string | null
  dismissSaveError: () => void
  upsertBody: (date: string, patch: Partial<Omit<BodyEntry, 'date' | 'updatedAt'>>) => void
  deleteBody: (date: string) => void
  upsertSleep: (date: string, patch: Partial<Omit<SleepEntry, 'date' | 'updatedAt'>>) => void
  deleteSleep: (date: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  replaceAll: (data: AppData) => void
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadData())
  const [saveError, setSaveError] = useState<string | null>(null)
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    const result = saveData(data)
    setSaveError(result.ok ? null : result.error)
  }, [data])

  // テーマを <html data-theme> に反映する
  useEffect(() => {
    const root = document.documentElement
    if (data.settings.theme === 'system') root.removeAttribute('data-theme')
    else root.setAttribute('data-theme', data.settings.theme)
  }, [data.settings.theme])

  const upsertBody = useCallback<StoreValue['upsertBody']>((date, patch) => {
    setData((prev) => {
      const current = prev.body[date]
      const merged: BodyEntry = {
        ...(current ?? { date, updatedAt: '' }),
        ...patch,
        date,
        updatedAt: new Date().toISOString(),
      }
      const body = { ...prev.body }
      // 全項目が空になったら行ごと消す（空レコードが溜まらないように）
      if (isBodyEntryEmpty(merged)) delete body[date]
      else body[date] = merged
      return { ...prev, body }
    })
  }, [])

  const deleteBody = useCallback<StoreValue['deleteBody']>((date) => {
    setData((prev) => {
      const body = { ...prev.body }
      delete body[date]
      return { ...prev, body }
    })
  }, [])

  const upsertSleep = useCallback<StoreValue['upsertSleep']>((date, patch) => {
    setData((prev) => {
      const current = prev.sleep[date]
      const merged: SleepEntry = {
        ...(current ?? { date, updatedAt: '' }),
        ...patch,
        date,
        updatedAt: new Date().toISOString(),
      }
      const sleep = { ...prev.sleep }
      if (isSleepEntryEmpty(merged)) delete sleep[date]
      else sleep[date] = merged
      return { ...prev, sleep }
    })
  }, [])

  const deleteSleep = useCallback<StoreValue['deleteSleep']>((date) => {
    setData((prev) => {
      const sleep = { ...prev.sleep }
      delete sleep[date]
      return { ...prev, sleep }
    })
  }, [])

  const updateSettings = useCallback<StoreValue['updateSettings']>((patch) => {
    setData((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
  }, [])

  const replaceAll = useCallback<StoreValue['replaceAll']>((next) => {
    setData(next)
  }, [])

  const value = useMemo<StoreValue>(
    () => ({
      data,
      saveError,
      dismissSaveError: () => setSaveError(null),
      upsertBody,
      deleteBody,
      upsertSleep,
      deleteSleep,
      updateSettings,
      replaceAll,
    }),
    [data, saveError, upsertBody, deleteBody, upsertSleep, deleteSleep, updateSettings, replaceAll],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore は StoreProvider の内側で使ってください')
  return ctx
}
