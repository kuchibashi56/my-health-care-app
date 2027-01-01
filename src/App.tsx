import { useState } from 'react'
import { IconAlert, IconChart, IconGear, IconHome, IconPencil } from './components/Icons'
import { useToast } from './components/Toast'
import { useStore } from './lib/store'
import { Home } from './pages/Home'
import { Record } from './pages/Record'
import { Settings } from './pages/Settings'
import { Trends } from './pages/Trends'
import type { MetricKey } from './types'

type View = 'home' | 'record' | 'trends' | 'settings'

const NAV: { view: View; label: string; icon: (props: { size?: number }) => React.JSX.Element }[] = [
  { view: 'home', label: 'ホーム', icon: IconHome },
  { view: 'record', label: '記録', icon: IconPencil },
  { view: 'trends', label: '推移', icon: IconChart },
  { view: 'settings', label: '設定', icon: IconGear },
]

export function App() {
  const { saveError } = useStore()
  const { show, node: toast } = useToast()

  const [view, setView] = useState<View>('home')
  const [metric, setMetric] = useState<MetricKey>('weight')
  // 日付とタブを変えて「記録」を開き直すときは key を変えて作り直す
  const [recordKey, setRecordKey] = useState(0)
  const [recordDate, setRecordDate] = useState<string | undefined>(undefined)
  const [recordTab, setRecordTab] = useState<'body' | 'sleep'>('body')

  const openRecord = (date: string, tab: 'body' | 'sleep') => {
    setRecordDate(date)
    setRecordTab(tab)
    setRecordKey((k) => k + 1)
    setView('record')
    window.scrollTo({ top: 0 })
  }

  const openTrend = (key: MetricKey) => {
    setMetric(key)
    setView('trends')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="app">
      <main className="app__main">
        {saveError && (
          <div className="banner banner--error" role="alert">
            <span className="banner__icon">
              <IconAlert />
            </span>
            {saveError}
          </div>
        )}

        {view === 'home' && <Home onOpenRecord={openRecord} onOpenTrend={openTrend} />}
        {view === 'record' && (
          <Record key={recordKey} initialDate={recordDate} initialTab={recordTab} onToast={show} />
        )}
        {view === 'trends' && <Trends metric={metric} onMetricChange={setMetric} />}
        {view === 'settings' && <Settings onToast={show} />}
      </main>

      {toast}

      <nav className="nav" aria-label="メインメニュー">
        {NAV.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.view}
              type="button"
              className="nav__item"
              aria-current={view === item.view ? 'page' : undefined}
              onClick={() => {
                if (item.view === 'record' && view !== 'record') {
                  setRecordDate(undefined)
                  setRecordTab('body')
                  setRecordKey((k) => k + 1)
                }
                setView(item.view)
                window.scrollTo({ top: 0 })
              }}
            >
              <Icon />
              {item.label}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
