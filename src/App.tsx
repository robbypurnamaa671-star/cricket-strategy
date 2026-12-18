import { App as CapApp } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { BookOpen, ClipboardList, House, Target, Users } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef } from 'react'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router'
import { ConfirmHost, Toasts } from './components/ui'
import { popBackHandler } from './lib/back'
import { flushSave, startupRecovery, useData, useSaveFailed } from './lib/store'
import { toast } from './lib/toast'
import { cx } from './lib/util'
import Home from './pages/Home'
import BoardList from './pages/BoardList'
import BoardEditor from './pages/BoardEditor'
import Teams from './pages/Teams'

const TeamDetail = lazy(() => import('./pages/TeamDetail'))
const Plans = lazy(() => import('./pages/Plans'))
const MatchEditor = lazy(() => import('./pages/MatchEditor'))
const BattingEditor = lazy(() => import('./pages/BattingEditor'))
const BowlingEditor = lazy(() => import('./pages/BowlingEditor'))
const OverPlanEditor = lazy(() => import('./pages/OverPlanEditor'))
const ScenarioEditor = lazy(() => import('./pages/ScenarioEditor'))
const Library = lazy(() => import('./pages/Library'))
const LibraryTopic = lazy(() => import('./pages/LibraryTopic'))
const Settings = lazy(() => import('./pages/Settings'))

const TABS = [
  { to: '/', label: 'Home', icon: House, end: true },
  { to: '/board', label: 'Board', icon: Target },
  { to: '/teams', label: 'Teams', icon: Users },
  { to: '/plans', label: 'Plans', icon: ClipboardList },
  { to: '/library', label: 'Library', icon: BookOpen },
]
const ROOTS = new Set(['/', '/board', '/teams', '/plans', '/plans/matches', '/plans/batting', '/plans/bowling', '/plans/scenarios', '/library'])

function useTheme() {
  const { prefs } = useData()
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0a1712' : '#f2f5f1')
      if (Capacitor.isNativePlatform()) SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [prefs.theme])
}

function useAndroidBack() {
  const nav = useNavigate()
  const loc = useLocation()
  const path = useRef(loc.pathname)
  useEffect(() => {
    path.current = loc.pathname
  }, [loc.pathname])
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = CapApp.addListener('backButton', () => {
      if (popBackHandler()) return
      const p = path.current
      if (p === '/') {
        flushSave()
        CapApp.exitApp()
      } else if (ROOTS.has(p)) nav('/', { replace: true })
      else nav(-1)
    })
    const pause = CapApp.addListener('pause', flushSave)
    return () => {
      sub.then((s) => s.remove())
      pause.then((s) => s.remove())
    }
  }, [nav])
}

function BottomNav() {
  const loc = useLocation()
  if (/^\/board\/.+/.test(loc.pathname)) return null
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-3xl">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => cx('flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium', isActive ? 'text-accent' : 'text-muted')}
          >
            {({ isActive }) => (
              <>
                <span className={cx('flex h-7 w-14 items-center justify-center rounded-full transition', isActive && 'bg-accent-soft')}>
                  <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function Shell() {
  useTheme()
  useAndroidBack()
  const saveFailed = useSaveFailed()
  const loc = useLocation()
  useEffect(() => {
    if (startupRecovery === 'backup') toast('Saved data was damaged. Restored the last good copy.', 'error')
    if (startupRecovery === 'reset') toast('Saved data could not be read. Started with example data.', 'error')
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  return (
    <div className="px-safe min-h-full">
      {saveFailed && (
        <div className="pt-safe fixed inset-x-0 top-0 z-40 bg-danger px-4 py-2 text-center text-sm text-white">
          Could not save: device storage is full. Export a backup from Settings.
        </div>
      )}
      <Suspense fallback={<div className="p-8 text-center text-muted">Loading…</div>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/board" element={<BoardList />} />
          <Route path="/board/:id" element={<BoardEditor />} />
          <Route path="/teams" element={<Teams />} />
          <Route path="/teams/:id" element={<TeamDetail />} />
          <Route path="/plans" element={<Navigate to="/plans/matches" replace />} />
          <Route path="/plans/:tab" element={<Plans />} />
          <Route path="/match/:id" element={<MatchEditor />} />
          <Route path="/batting/:id" element={<BattingEditor />} />
          <Route path="/bowling/:id" element={<BowlingEditor />} />
          <Route path="/overs/:id" element={<OverPlanEditor />} />
          <Route path="/scenario/:id" element={<ScenarioEditor />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:topic" element={<LibraryTopic />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <BottomNav />
      <ConfirmHost />
      <Toasts />
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
