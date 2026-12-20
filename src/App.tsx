import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { CalendarCheck2, Flame, Home, MessageSquare, Receipt } from 'lucide-react'
import { DashboardHome } from './components/DashboardHome'
import { MilestoneCelebration, type MilestoneValue } from './components/MilestoneCelebration'
import { Onboarding } from './components/Onboarding'
import { ProfileMenu } from './components/ProfileMenu'
import UserCursor from './components/originkit/ui/usercursor-custom-style'
import { formatINR } from './data/presets'
import { useBuckSaveStore } from './store/useBuckSaveStore'
import type { TabId } from './types'

const ExpensesView = lazy(() =>
  import('./components/ExpensesView').then((m) => ({ default: m.ExpensesView })),
)
const LeaksView = lazy(() =>
  import('./components/LeaksView').then((m) => ({ default: m.LeaksView })),
)
const WeeklyView = lazy(() =>
  import('./components/WeeklyView').then((m) => ({ default: m.WeeklyView })),
)
const CoachView = lazy(() =>
  import('./components/CoachView').then((m) => ({ default: m.CoachView })),
)

const NAV_ITEMS: { id: TabId; label: string; icon: ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'coach', label: 'Coach', icon: MessageSquare },
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'leaks', label: 'Leaks', icon: Flame },
  { id: 'weekly', label: 'Weekly', icon: CalendarCheck2 },
]

export function App() {
  const {
    profiles,
    activeProfile,
    createProfile,
    startDemo,
    switchProfile,
    addTransactions,
    quickSave,
    updateTransaction,
    deleteTransaction,
    appendMessagesToProfile,
    updateGoal,
    updateReminders,
    dismissWeeklyBanner,
    completeWeeklyCheckIn,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    deleteProfile,
  } = useBuckSaveStore()

  const [tab, setTab] = useState<TabId>('home')
  const [celebration, setCelebration] = useState<MilestoneValue | null>(null)
  const prevPctRef = useRef<{ id: string; pct: number } | null>(null)

  const currentPct = activeProfile
    ? Math.min(
        100,
        Math.round((activeProfile.savedTotal / Math.max(1, activeProfile.goalTarget)) * 100),
      )
    : 0

  useEffect(() => {
    if (!activeProfile) {
      prevPctRef.current = null
      return
    }
    const prev = prevPctRef.current
    if (!prev || prev.id !== activeProfile.id) {
      prevPctRef.current = { id: activeProfile.id, pct: currentPct }
      return
    }
    let timer: number | undefined
    if (currentPct > prev.pct) {
      const milestones: MilestoneValue[] = [100, 75, 50, 25]
      const crossed = milestones.find((m) => prev.pct < m && currentPct >= m)
      if (crossed) {
        timer = window.setTimeout(() => {
          setCelebration(crossed)
        }, 0)
      }
    }
    prevPctRef.current = { id: activeProfile.id, pct: currentPct }
    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [activeProfile, currentPct])

  if (!activeProfile) {
    return (
      <Onboarding
        existingProfiles={profiles}
        onSelectProfile={(id) => {
          switchProfile(id)
          setTab('home')
        }}
        onDeleteProfile={deleteProfile}
        onStartDemo={() => {
          startDemo()
          setTab('home')
        }}
        onComplete={(data) => {
          createProfile(data)
          setTab('home')
        }}
      />
    )
  }

  const pct = currentPct
  const firstName = activeProfile.name.trim().split(/\s+/)[0] || activeProfile.name

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col md:flex-row">
      <UserCursor name={firstName} fullScreen desktopOnly labelDurationMs={3500} />
      {celebration !== null && (
        <MilestoneCelebration
          profile={activeProfile}
          milestone={celebration}
          onClose={() => setCelebration(null)}
        />
      )}
      {/* Mobile Top Bar (< 768px) */}
      <header className="md:hidden sticky top-0 z-30 h-14 px-4 pt-[env(safe-area-inset-top)] bg-card/95 backdrop-blur-sm border-b border-hairline flex items-center justify-between gap-3">
        <span className="text-[17px] font-semibold tracking-tight text-ink">StackBucks</span>
        <ProfileMenu
          profiles={profiles}
          activeProfile={activeProfile}
          onSwitch={(id) => {
            switchProfile(id)
            setTab('home')
          }}
          onStartDemo={() => {
            startDemo()
            setTab('home')
          }}
          onDelete={deleteProfile}
          compact
        />
      </header>

      {/* Laptop Left Sidebar (>= 768px) */}
      <aside className="hidden md:flex md:flex-col md:justify-between md:w-60 md:shrink-0 md:sticky md:top-0 md:h-screen bg-card border-r border-hairline p-4">
        <div className="space-y-6">
          <div className="px-1 pt-1">
            <span className="text-[17px] font-semibold tracking-tight text-ink">StackBucks</span>
          </div>

          <ProfileMenu
            profiles={profiles}
            activeProfile={activeProfile}
            onSwitch={(id) => {
              switchProfile(id)
              setTab('home')
            }}
            onStartDemo={() => {
              startDemo()
              setTab('home')
            }}
            onDelete={deleteProfile}
          />

          <nav aria-label="Workspace" className="space-y-1">
            <div className="px-2 pb-1 text-xs font-medium text-ink-muted">Workspace</div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-sm font-medium surface-transition cursor-pointer ${
                    active
                      ? 'bg-raised text-ink border border-hairline-strong'
                      : 'text-ink-secondary hover:text-ink hover:bg-raised/60 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${active ? 'text-accent' : 'text-ink-muted'}`}
                    strokeWidth={1.5}
                  />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        {/* Compact Goal Summary Footer */}
        <div className="rounded-xl bg-raised border border-hairline p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-ink truncate">{activeProfile.goalLabel}</span>
            <span className="text-xs font-mono font-semibold tabular-nums text-accent">{pct}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-card overflow-hidden">
            <div
              className="h-full w-full bg-accent progress-fill"
              style={{ transform: `scaleX(${pct / 100})` }}
            />
          </div>
          <div className="text-[11px] font-mono text-ink-muted tabular-nums">
            {formatINR(activeProfile.savedTotal)} / {formatINR(activeProfile.goalTarget)}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 pt-4 pb-28 md:px-8 md:py-8">
        <div className="max-w-[1120px] mx-auto min-w-0">
          {tab === 'home' && (
            <DashboardHome
              profile={activeProfile}
              onQuickSave={quickSave}
              onUpdateGoal={updateGoal}
              onDismissBanner={dismissWeeklyBanner}
              onGoTab={setTab}
            />
          )}
          <Suspense
            fallback={
              <div className="py-12 text-center font-mono text-xs text-ink-muted">Loading</div>
            }
          >
            {tab === 'expenses' && (
              <ExpensesView
                profile={activeProfile}
                onAddTransactions={addTransactions}
                onUpdateTransaction={updateTransaction}
                onDeleteTransaction={deleteTransaction}
              />
            )}
            {tab === 'leaks' && (
              <LeaksView
                profile={activeProfile}
                onAddTransactions={addTransactions}
                onAppendMessagesToProfile={appendMessagesToProfile}
                onAddSubscription={addSubscription}
                onUpdateSubscription={updateSubscription}
                onDeleteSubscription={deleteSubscription}
                onGoTab={setTab}
              />
            )}
            {tab === 'weekly' && (
              <WeeklyView
                profile={activeProfile}
                onCompleteCheckIn={completeWeeklyCheckIn}
                onUpdateReminders={updateReminders}
              />
            )}
            {tab === 'coach' && (
              <CoachView
                profile={activeProfile}
                onAddTransactions={addTransactions}
                onAppendMessagesToProfile={appendMessagesToProfile}
                onBack={() => setTab('home')}
              />
            )}
          </Suspense>
        </div>
      </main>

      {/* Mobile Bottom Tab Bar (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 min-h-[64px] pb-[env(safe-area-inset-bottom)] bg-card/95 backdrop-blur-sm border-t border-hairline px-2 py-1 grid grid-cols-5 items-center"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl surface-transition cursor-pointer ${
                active ? 'text-ink bg-raised/70' : 'text-ink-muted hover:text-ink-secondary'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] ${active ? 'text-accent' : ''}`}
                strokeWidth={1.6}
              />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

export default App
