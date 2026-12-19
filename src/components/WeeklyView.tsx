import { useMemo, useState, type FormEvent } from 'react'
import { Bell, CalendarCheck2, Check, Flame, Sparkles } from 'lucide-react'
import { LLA_HABIT_TIPS, formatINR, getIsoWeekKey, getWrappedUnlockStatus } from '../data/presets'
import { detectAllLeaks } from '../lib/coachEngine'
import type { ReminderSettings, UserProfile } from '../types'
import { WrappedModal } from './WrappedModal'

interface Props {
  profile: UserProfile
  onCompleteCheckIn: (input: {
    weekKey: string
    savedAmount?: number
    habitNum: number
    note?: string
  }) => void
  onUpdateReminders: (patch: Partial<ReminderSettings>) => void
}

const DAYS: ReminderSettings['day'][] = ['Sun', 'Mon', 'Fri', 'Sat']

export function WeeklyView({ profile, onCompleteCheckIn, onUpdateReminders }: Props) {
  const firstName = profile.name.split(' ')[0] || 'friend'
  const currentWeek = getIsoWeekKey()

  const [windowStart] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime()
  })

  const { spentThisWeek, savedThisWeek, skippedThisWeek } = useMemo(() => {
    let spent = 0
    let saved = 0
    let skipped = 0
    for (const tx of profile.transactions) {
      if (new Date(tx.date).getTime() >= windowStart) {
        if (tx.type === 'spend') spent += tx.amount
        else {
          saved += tx.amount
          if (/^skipped\b/i.test(tx.title.trim())) skipped += 1
        }
      }
    }
    return { spentThisWeek: spent, savedThisWeek: saved, skippedThisWeek: skipped }
  }, [profile.transactions, windowStart])

  const leaks = useMemo(() => detectAllLeaks(profile), [profile])
  const weeklyLeakDrain = leaks.reduce((sum, l) => sum + l.weeklyAvg, 0)

  const [extraSaved, setExtraSaved] = useState('')
  const [habitNum, setHabitNum] = useState<number>(2)
  const [note, setNote] = useState('')
  const [justSubmitted, setJustSubmitted] = useState(false)
  const [wrappedOpen, setWrappedOpen] = useState(false)
  const { unlocked: wrappedUnlocked, daysRemaining: wrappedDaysLeft } = getWrappedUnlockStatus(profile)

  const selectedHabit = LLA_HABIT_TIPS.find((h) => h.num === habitNum) || LLA_HABIT_TIPS[0]
  const alreadyCheckedIn = profile.reminders.lastCheckInWeek === currentWeek
  const overCap = spentThisWeek > profile.weeklySpendCap
  const hitSaveTarget = savedThisWeek >= profile.weeklySaveTarget

  const handleSubmitCheckIn = (e: FormEvent) => {
    e.preventDefault()
    const parsedExtra = Number(extraSaved)
    const savedAmount = Number.isFinite(parsedExtra) && parsedExtra > 0 ? parsedExtra : undefined
    onCompleteCheckIn({
      weekKey: currentWeek,
      savedAmount,
      habitNum,
      note,
    })
    setExtraSaved('')
    setNote('')
    setJustSubmitted(true)
  }

  const checkIns = profile.weeklyCheckIns || []

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-ink-muted">Weekly Pulse · {currentWeek}</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-ink">
            Yo {firstName}, weekly check
          </h1>
        </div>
        <div className="flex items-center gap-3">
          {wrappedUnlocked ? (
            <button
              type="button"
              onClick={() => setWrappedOpen(true)}
              className="btn-press h-9 px-3.5 rounded-xl bg-ink text-canvas text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
              Play BuckSave Wrapped
            </button>
          ) : (
            <span
              className="h-9 px-3.5 rounded-xl bg-card border border-hairline text-ink-muted text-xs font-mono flex items-center gap-1.5"
              title="Unlocks after your first 7 days"
            >
              <Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />
              Wrapped in {wrappedDaysLeft}d
            </span>
          )}
        </div>
      </div>

      {/* Rolling 7-day Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div
          className={`rounded-2xl bg-card border p-5 space-y-2 ${
            overCap ? 'border-ink' : 'border-hairline'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-ink-muted">Spent this week (7d)</span>
            <span
              className={`px-2 py-0.5 rounded-md font-mono text-[11px] border ${
                overCap
                  ? 'border-ink text-ink bg-raised'
                  : 'border-hairline text-ink-secondary bg-raised'
              }`}
            >
              {overCap ? 'Over cap' : 'On track'}
            </span>
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-ink">
            {formatINR(spentThisWeek)}
            <span className="text-xs font-normal text-ink-muted ml-2">
              / {formatINR(profile.weeklySpendCap)} cap
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-hairline p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-ink-muted">Saved this week (7d)</span>
            <span
              className={`px-2 py-0.5 rounded-md font-mono text-[11px] ${
                hitSaveTarget
                  ? 'bg-accent-soft text-accent'
                  : 'bg-raised text-ink-secondary border border-hairline'
              }`}
            >
              {hitSaveTarget ? 'Cleared' : 'Grinding'}
            </span>
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-accent">
            {formatINR(savedThisWeek)}
            <span className="text-xs font-normal text-ink-muted ml-2">
              / {formatINR(profile.weeklySaveTarget)} target
            </span>
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-hairline p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-ink-muted flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-ink-muted" strokeWidth={1.5} />
              Active leaks
            </span>
            <span className="px-2 py-0.5 rounded-md font-mono text-[11px] bg-raised text-ink-secondary border border-hairline tabular-nums">
              {skippedThisWeek} skipped
            </span>
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-ink">
            {leaks.length}
            <span className="text-xs font-normal text-ink-muted ml-2">
              · {formatINR(weeklyLeakDrain)}/wk
            </span>
          </div>
        </div>
      </div>

      {/* Main 12-col split: Check-in Form (7) + Reminder Settings (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-card border border-hairline p-5 sm:p-6 space-y-5 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarCheck2 className="w-4 h-4 text-accent" strokeWidth={1.5} />
              <h2 className="text-sm font-semibold text-ink">
                Week {currentWeek} review
              </h2>
            </div>
            {(alreadyCheckedIn || justSubmitted) && (
              <span className="px-2.5 py-1 rounded-lg bg-accent-soft text-accent text-xs font-mono flex items-center gap-1">
                <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                Checked in
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitCheckIn} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-mono text-ink-muted">
                LLA habit focus for next week
              </label>
              <div className="flex flex-wrap gap-1.5">
                {LLA_HABIT_TIPS.map((h) => (
                  <button
                    key={h.num}
                    type="button"
                    onClick={() => setHabitNum(h.num)}
                    className={`btn-press h-8 px-2.5 rounded-lg text-xs font-mono tabular-nums border cursor-pointer ${
                      habitNum === h.num
                        ? 'bg-ink text-canvas border-ink font-semibold'
                        : 'bg-raised text-ink-secondary border-hairline hover:text-ink'
                    }`}
                  >
                    {h.num} · {h.title}
                  </button>
                ))}
              </div>
              <p className="text-xs text-ink-secondary pt-1">{selectedHabit.line}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="weekly-extra-save" className="block text-[11px] font-mono text-ink-muted mb-1">
                  Extra weekly stash (₹, optional)
                </label>
                <input
                  id="weekly-extra-save"
                  type="number"
                  min={0}
                  step={50}
                  value={extraSaved}
                  onChange={(e) => setExtraSaved(e.target.value)}
                  placeholder="e.g. 250"
                  className="w-full h-10 px-3 rounded-xl bg-raised border border-hairline text-sm font-mono tabular-nums text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label htmlFor="weekly-note" className="block text-[11px] font-mono text-ink-muted mb-1">
                  One-line reflection
                </label>
                <input
                  id="weekly-note"
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Skipped late-night orders"
                  className="w-full h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-press w-full sm:w-auto h-11 sm:h-10 px-5 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" strokeWidth={1.5} />
              Lock week {currentWeek}
            </button>
          </form>
        </section>

        {/* Reminder Settings */}
        <section className="lg:col-span-5 rounded-2xl bg-card border border-hairline p-5 sm:p-6 space-y-5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
              <h2 className="text-sm font-semibold text-ink">In-app reminder</h2>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={profile.reminders.enabled}
              onClick={() => onUpdateReminders({ enabled: !profile.reminders.enabled })}
              className={`btn-press h-8 px-3 rounded-lg text-xs font-mono border cursor-pointer ${
                profile.reminders.enabled
                  ? 'bg-accent-soft border-accent text-accent'
                  : 'bg-raised border-hairline text-ink-muted'
              }`}
            >
              {profile.reminders.enabled ? 'Enabled' : 'Paused'}
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <span className="block text-[11px] font-mono text-ink-muted mb-1.5">
                Reminder day
              </span>
              <div className="grid grid-cols-4 gap-2">
                {DAYS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdateReminders({ day: d })}
                    className={`btn-press h-9 rounded-lg text-xs font-mono border cursor-pointer ${
                      profile.reminders.day === d
                        ? 'bg-ink text-canvas border-ink font-semibold'
                        : 'bg-raised text-ink-secondary border-hairline hover:text-ink'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="reminder-time" className="block text-[11px] font-mono text-ink-muted mb-1.5">
                Preferred time
              </label>
              <input
                id="reminder-time"
                type="time"
                value={profile.reminders.time}
                onChange={(e) => onUpdateReminders({ time: e.target.value || '19:00' })}
                className="h-9 px-3 rounded-lg bg-raised border border-hairline text-xs font-mono text-ink focus:outline-none focus:border-ink"
              />
            </div>

            <p className="text-xs text-ink-muted leading-relaxed">
              Your reminder banner appears on Home once each ISO week until you check in or snooze it.
            </p>
          </div>
        </section>
      </div>

      {/* Check-in History */}
      <section className="rounded-2xl bg-card border border-hairline p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Check-in history</h2>
          <span className="text-xs font-mono text-ink-muted tabular-nums">{checkIns.length} logged</span>
        </div>

        {checkIns.length === 0 ? (
          <p className="text-xs text-ink-muted py-3">
            No weekly check-ins saved yet. Complete this week's review above to store it locally.
          </p>
        ) : (
          <div className="divide-y divide-hairline">
            {checkIns.map((ci) => {
              const tip = LLA_HABIT_TIPS.find((h) => h.num === ci.habitNum)
              return (
                <div
                  key={ci.weekKey}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-ink">{ci.weekKey}</span>
                      <span className="text-xs text-ink-secondary truncate">
                        Habit {ci.habitNum} · {tip?.title || 'Focus'}
                      </span>
                    </div>
                    {ci.note && (
                      <p className="text-xs text-ink-muted mt-0.5 truncate">{ci.note}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums shrink-0">
                    <span className="text-ink-secondary">Spent {formatINR(ci.spentThisWeek)}</span>
                    <span className="text-accent font-semibold">Saved {formatINR(ci.savedThisWeek)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {wrappedOpen && (
        <WrappedModal profile={profile} onClose={() => setWrappedOpen(false)} />
      )}
    </div>
  )
}
