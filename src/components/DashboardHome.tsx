import { useState, type FormEvent } from 'react'
import { ArrowRight, Bell, Check, Flame, Pencil, Plus, RefreshCw, Sparkles, X } from 'lucide-react'
import {
  LLA_HABIT_TIPS,
  MOTIVATION_LINES,
  formatINR,
  getIsoWeekKey,
  getWrappedUnlockStatus,
  parseINRInput,
} from '../data/presets'
import { detectAllLeaks, getTimeline } from '../lib/coachEngine'
import type { TabId, UserProfile } from '../types'
import { GoalIcon } from './GoalIcon'
import { HairlineFigure } from './HairlineFigure'
import { WrappedModal } from './WrappedModal'

interface Props {
  profile: UserProfile
  onQuickSave: (amount: number, title?: string) => void
  onUpdateGoal: (
    patch: Partial<Pick<UserProfile, 'goalLabel' | 'goalTarget' | 'weeklySaveTarget'>>,
  ) => void
  onDismissBanner: (weekKey: string) => void
  onGoTab: (tab: TabId) => void
}

export function DashboardHome({
  profile,
  onQuickSave,
  onUpdateGoal,
  onDismissBanner,
  onGoTab,
}: Props) {
  const firstName = profile.name.split(' ')[0] || 'friend'
  const currentWeek = getIsoWeekKey()
  const { unlocked: wrappedUnlocked } = getWrappedUnlockStatus(profile)
  const showReminderBanner =
    wrappedUnlocked &&
    profile.reminders.enabled &&
    profile.reminders.lastCheckInWeek !== currentWeek &&
    profile.reminders.dismissedWeek !== currentWeek

  const { remaining, weeks, pct } = getTimeline(
    profile.goalTarget,
    profile.savedTotal,
    profile.weeklySaveTarget,
  )
  const leaks = detectAllLeaks(profile)

  // Rolling 7-day cashflow (keeps savedTotal vault protected while showing real net impact)
  const [windowStart] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime()
  })
  let savedThisWeek = 0
  let spentThisWeek = 0
  for (const tx of profile.transactions) {
    if (new Date(tx.date).getTime() >= windowStart) {
      if (tx.type === 'save') savedThisWeek += tx.amount
      else spentThisWeek += tx.amount
    }
  }
  const netThisWeek = savedThisWeek - spentThisWeek
  const netRatio =
    profile.weeklySaveTarget > 0
      ? Math.max(0, Math.min(1, netThisWeek / profile.weeklySaveTarget))
      : 0

  const [customAmount, setCustomAmount] = useState('')
  const [customNote, setCustomNote] = useState('')
  const [habitIdx, setHabitIdx] = useState(0)
  const [wrappedOpen, setWrappedOpen] = useState(false)

  const [editingGoal, setEditingGoal] = useState(false)
  const [draftLabel, setDraftLabel] = useState(profile.goalLabel)
  const [draftTarget, setDraftTarget] = useState(String(profile.goalTarget))
  const [draftWeekly, setDraftWeekly] = useState(String(profile.weeklySaveTarget))

  const openEditor = () => {
    setDraftLabel(profile.goalLabel)
    setDraftTarget(String(profile.goalTarget))
    setDraftWeekly(String(profile.weeklySaveTarget))
    setEditingGoal(true)
  }

  const handleSaveGoalEdit = (e: FormEvent) => {
    e.preventDefault()
    const nextLabel = draftLabel.trim() || profile.goalLabel
    const parsedTarget = parseINRInput(draftTarget)
    const parsedWeekly = parseINRInput(draftWeekly)
    const nextTarget = Math.max(500, parsedTarget > 0 ? parsedTarget : profile.goalTarget)
    const nextWeekly = Math.max(100, parsedWeekly > 0 ? parsedWeekly : profile.weeklySaveTarget)
    onUpdateGoal({
      goalLabel: nextLabel,
      goalTarget: nextTarget,
      weeklySaveTarget: nextWeekly,
    })
    setEditingGoal(false)
  }

  const handleCustomSave = (e: FormEvent) => {
    e.preventDefault()
    const amt = parseINRInput(customAmount)
    if (!amt || amt <= 0) return
    onQuickSave(amt, customNote.trim() || 'Custom save')
    setCustomAmount('')
    setCustomNote('')
  }

  const habit = LLA_HABIT_TIPS[habitIdx]
  const motivation = MOTIVATION_LINES[habitIdx % MOTIVATION_LINES.length]
  const recentTx = profile.transactions.slice(0, 4)

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="font-mono text-xs text-ink-muted">{currentWeek}</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-ink truncate">
            Yo {firstName} · {profile.goalLabel}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-ink-muted tabular-nums">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-hairline">
            <span aria-hidden="true">🔥</span>
            <strong className="font-semibold text-ink">{profile.streakDays}d</strong>
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-hairline">
            <span aria-hidden="true">🏃</span>
            <strong className="font-semibold text-ink">{formatINR(profile.weeklySaveTarget)}/wk</strong>
          </span>
          <button
            type="button"
            onClick={() => onGoTab('leaks')}
            className="btn-press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-card border border-hairline hover:border-hairline-strong hover:text-ink cursor-pointer"
          >
            <Flame className={`w-3.5 h-3.5 ${leaks.length > 0 ? 'text-accent' : 'text-ink-muted'}`} strokeWidth={1.75} />
            <strong className="font-semibold text-ink">{leaks.length}</strong>{' '}
            {leaks.length === 1 ? 'leak' : 'leaks'}
          </button>
        </div>
      </div>

      {/* In-App Weekly Reminder Notification (Tap to play StackBucks Wrapped) */}
      {showReminderBanner && (
        <div
          role="region"
          aria-label="Weekly StackBucks Wrapped notification"
          className="rounded-2xl bg-card border border-hairline-strong p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <button
            type="button"
            onClick={() => setWrappedOpen(true)}
            className="flex items-start sm:items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" strokeWidth={1.5} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-ink group-hover:text-accent surface-transition">
                StackBucks Wrapped is ready, {firstName}
              </div>
              <div className="text-xs text-ink-secondary mt-0.5">
                Tap to play your {currentWeek} recap · Target{' '}
                <span className="font-mono font-semibold tabular-nums text-ink">
                  {formatINR(profile.weeklySaveTarget)}/wk
                </span>
              </div>
            </div>
          </button>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className="btn-press col-span-2 sm:col-span-1 h-10 sm:h-9 px-3.5 rounded-xl bg-ink text-canvas text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              Play Wrapped
            </button>
            <button
              type="button"
              onClick={() => onGoTab('weekly')}
              className="btn-press h-10 sm:h-9 px-3.5 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              Run it
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => onDismissBanner(currentWeek)}
              className="btn-press h-10 sm:h-9 px-3.5 rounded-xl bg-raised border border-hairline text-xs font-medium text-ink-secondary hover:text-ink hover:border-hairline-strong flex items-center justify-center cursor-pointer"
            >
              Later
            </button>
          </div>
        </div>
      )}

      {/* Asymmetric 12-col primary workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 cols: Progress Hero + Hairline Vault */}
        <section className="lg:col-span-7 rounded-2xl bg-card border border-hairline p-5 sm:p-6 space-y-4 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-raised border border-hairline flex items-center justify-center text-accent shrink-0">
                <GoalIcon icon={profile.goalIcon} className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-mono text-ink-muted">Stacked so far</div>
                <div className="text-2xl sm:text-3xl font-semibold font-mono tabular-nums text-ink flex flex-wrap items-baseline gap-x-2">
                  <span>{formatINR(profile.savedTotal)}</span>
                  <span className="text-sm font-normal text-ink-muted">
                    / {formatINR(profile.goalTarget)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={editingGoal ? () => setEditingGoal(false) : openEditor}
              className="btn-press h-8 px-3 rounded-lg bg-raised border border-hairline hover:border-hairline-strong text-xs font-medium text-ink-secondary hover:text-ink flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {editingGoal ? (
                <>
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Close
                </>
              ) : (
                <>
                  <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Tweak goal
                </>
              )}
            </button>
          </div>

          {/* Inline Goal & Pace Drawer */}
          {editingGoal && (
            <form
              onSubmit={handleSaveGoalEdit}
              className="p-4 rounded-xl bg-raised border border-hairline-strong space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="min-w-0">
                  <label htmlFor="edit-goal-label" className="block text-[11px] font-mono text-ink-muted mb-1">
                    Goal name
                  </label>
                  <input
                    id="edit-goal-label"
                    type="text"
                    value={draftLabel}
                    onChange={(e) => setDraftLabel(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-card border border-hairline text-xs text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="edit-goal-target" className="block text-[11px] font-mono text-ink-muted mb-1">
                    Target (₹)
                  </label>
                  <input
                    id="edit-goal-target"
                    type="text"
                    inputMode="text"
                    placeholder="28k or 28000"
                    value={draftTarget}
                    onChange={(e) => setDraftTarget(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-card border border-hairline text-xs font-mono tabular-nums text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div className="min-w-0">
                  <label htmlFor="edit-weekly-pace" className="block text-[11px] font-mono text-ink-muted mb-1">
                    Weekly pace (₹)
                  </label>
                  <input
                    id="edit-weekly-pace"
                    type="text"
                    inputMode="text"
                    placeholder="1k or 1000"
                    value={draftWeekly}
                    onChange={(e) => setDraftWeekly(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-card border border-hairline text-xs font-mono tabular-nums text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="btn-press h-8 px-4 rounded-lg bg-accent hover:bg-accent-hover text-canvas text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Save changes
                </button>
              </div>
            </form>
          )}

          {/* Progress Bar */}
          <div className="space-y-2">
            <div
              role="progressbar"
              aria-label="Savings goal progress"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-3 w-full rounded-full bg-raised overflow-hidden border border-hairline"
            >
              <div
                className="h-full w-full bg-accent progress-fill"
                style={{ transform: `scaleX(${pct / 100})` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
              <span className="font-semibold text-accent">{pct}% locked</span>
              <span className="text-ink-secondary">
                {remaining === 0
                  ? 'Manifested'
                  : `${formatINR(remaining)} left · ${weeks} wks at ${formatINR(profile.weeklySaveTarget)}/wk`}
              </span>
            </div>
          </div>

          {/* Rolling 7-day Cashflow */}
          <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-hairline">
            <div className="rounded-xl bg-raised border border-hairline px-3 py-2.5 min-w-0">
              <span className="block font-mono text-[10px] text-ink-muted">Saved 7d</span>
              <span className="block font-mono text-xs sm:text-sm font-semibold tabular-nums text-accent truncate mt-0.5">
                +{formatINR(savedThisWeek)}
              </span>
            </div>
            <div className="rounded-xl bg-raised border border-hairline px-3 py-2.5 min-w-0">
              <span className="block font-mono text-[10px] text-ink-muted">Spent 7d</span>
              <span className="block font-mono text-xs sm:text-sm font-semibold tabular-nums text-ink truncate mt-0.5">
                -{formatINR(spentThisWeek)}
              </span>
            </div>
            <div className="rounded-xl bg-raised border border-hairline px-3 py-2.5 min-w-0">
              <span className="block font-mono text-[10px] text-ink-muted">Net this week</span>
              <span
                className={`block font-mono text-xs sm:text-sm font-semibold tabular-nums truncate mt-0.5 ${
                  netThisWeek >= 0 ? 'text-accent' : 'text-ink'
                }`}
              >
                {netThisWeek >= 0 ? '+' : '-'}
                {formatINR(Math.abs(netThisWeek))}
              </span>
            </div>
          </div>

          {/* Hairline Isometric Vault */}
          <div className="pt-2 border-t border-hairline">
            <HairlineFigure
              figure="savings-pillars"
              progressRatio={netRatio}
              currentValue={netThisWeek}
              targetValue={profile.weeklySaveTarget}
              label="Weekly net vault"
              autoTour={false}
            />
          </div>
        </section>

        {/* Right 5 cols: Quick Save + Habit Pulse + Recent */}
        <div className="lg:col-span-5 space-y-5 min-w-0">
          {/* Quick Save */}
          <section className="rounded-2xl bg-card border border-hairline p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Quick stash</h2>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[100, 250, 500].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => onQuickSave(amt, `Quick save ₹${amt}`)}
                  className="btn-press h-11 rounded-xl bg-raised border border-hairline hover:border-accent text-sm font-mono font-semibold tabular-nums text-ink cursor-pointer"
                >
                  +{formatINR(amt)}
                </button>
              ))}
            </div>

            <form onSubmit={handleCustomSave} className="grid grid-cols-12 sm:flex gap-2">
              <input
                type="text"
                inputMode="text"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
                placeholder="₹ (500 / 2k)"
                aria-label="Custom save amount"
                className="col-span-5 sm:w-28 h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm font-mono tabular-nums text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
              />
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder="Note (e.g. Skipped cab)"
                aria-label="Save note"
                className="col-span-7 sm:flex-1 min-w-0 h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
              />
              <button
                type="submit"
                disabled={parseINRInput(customAmount) <= 0}
                className="btn-press col-span-12 h-11 sm:h-10 px-4 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
              >
                <Plus className="w-4 h-4" strokeWidth={1.5} />
                Log
              </button>
            </form>
          </section>

          {/* Habit Pulse (LLA 9 Habits) */}
          <section className="rounded-2xl bg-card border border-hairline p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-ink-muted">
                Playbook · {habit.num}/9
              </span>
              <button
                type="button"
                onClick={() => setHabitIdx((i) => (i + 1) % LLA_HABIT_TIPS.length)}
                className="btn-press h-7 px-2.5 rounded-lg bg-raised border border-hairline hover:border-hairline-strong text-[11px] font-medium text-ink-secondary hover:text-ink flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
                Next play
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-semibold text-ink">
                Habit {habit.num} · {habit.title}
              </div>
              <p className="text-sm text-ink-secondary leading-relaxed">{habit.line}</p>
              <p className="text-xs font-mono text-accent pt-1">{motivation}</p>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {LLA_HABIT_TIPS.map((item, idx) => (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => setHabitIdx(idx)}
                  aria-label={`Habit ${item.num}: ${item.title}`}
                  className={`btn-press w-7 h-7 rounded-lg text-xs font-mono tabular-nums border cursor-pointer ${
                    idx === habitIdx
                      ? 'bg-ink text-canvas border-ink font-semibold'
                      : 'bg-raised text-ink-muted border-hairline hover:text-ink'
                  }`}
                >
                  {item.num}
                </button>
              ))}
            </div>
          </section>

          {/* Recent Activity Preview */}
          <section className="rounded-2xl bg-card border border-hairline p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">Latest moves</h2>
              <button
                type="button"
                onClick={() => onGoTab('expenses')}
                className="text-xs font-medium text-ink-secondary hover:text-ink surface-transition cursor-pointer"
              >
                See all
              </button>
            </div>

            {recentTx.length === 0 ? (
              <p className="text-xs text-ink-muted py-2">
                No entries yet. Log a quick save or add an expense.
              </p>
            ) : (
              <div className="divide-y divide-hairline">
                {recentTx.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 min-w-0">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-ink truncate">{tx.title}</div>
                      <div className="text-[11px] font-mono text-ink-muted truncate">
                        {tx.category}
                      </div>
                    </div>
                    <div
                      className={`text-xs font-mono font-semibold tabular-nums shrink-0 ${
                        tx.type === 'save' ? 'text-accent' : 'text-ink-secondary'
                      }`}
                    >
                      {tx.type === 'save' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {wrappedOpen && (
        <WrappedModal profile={profile} onClose={() => setWrappedOpen(false)} />
      )}
    </div>
  )
}
