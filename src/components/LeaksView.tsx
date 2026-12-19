import { ArrowUpRight, Flame, Plus } from 'lucide-react'
import { formatINR } from '../data/presets'
import { detectAllLeaks, getDaysShaved, getTimeline } from '../lib/coachEngine'
import type { ChatMessage, DetectedLeak, SubscriptionItem, TabId, Transaction, UserProfile } from '../types'
import { SubscriptionsPanel } from './SubscriptionsPanel'

interface Props {
  profile: UserProfile
  onAddTransactions: (items: Omit<Transaction, 'id' | 'date'>[]) => void
  onAppendMessagesToProfile: (
    profileId: string,
    msgs: Omit<ChatMessage, 'id' | 'timestamp'>[],
  ) => void
  onAddSubscription: (item: Omit<SubscriptionItem, 'id' | 'createdAt'>) => void
  onUpdateSubscription: (
    subId: string,
    patch: Partial<Omit<SubscriptionItem, 'id' | 'createdAt'>>,
  ) => void
  onDeleteSubscription: (subId: string) => void
  onGoTab: (tab: TabId) => void
}

export function LeaksView({
  profile,
  onAddTransactions,
  onAppendMessagesToProfile,
  onAddSubscription,
  onUpdateSubscription,
  onDeleteSubscription,
  onGoTab,
}: Props) {
  const leaks = detectAllLeaks(profile)
  const totalYearly = leaks.reduce((sum, l) => sum + l.yearlyCost, 0)
  const totalWeekly = leaks.reduce((sum, l) => sum + l.weeklyAvg, 0)
  const totalSkipped = leaks.reduce((sum, l) => sum + (l.skippedCount || 0), 0)

  const handleLogSkip = (leak: DetectedLeak) => {
    const firstName = profile.name.split(' ')[0] || 'bro'
    onAddTransactions([
      {
        title: `Skipped ${leak.title}`,
        amount: leak.unitAmount,
        category: 'Savings',
        type: 'save',
        note: leak.habitRef,
      },
    ])

    const nextSaved = profile.savedTotal + leak.unitAmount
    const { pct } = getTimeline(profile.goalTarget, nextSaved, profile.weeklySaveTarget)
    const days = getDaysShaved(leak.unitAmount, profile.weeklySaveTarget)
    const timeLabel = days >= 1 ? `${days.toFixed(1)} days` : `${Math.max(1, Math.round(days * 24))} hrs`

    onAppendMessagesToProfile(profile.id, [
      {
        role: 'coach',
        text: `W move, ${firstName}. Skipped ${leak.title} and stashed ${formatINR(leak.unitAmount)} — pulled ${profile.goalLabel} ${timeLabel} closer (${pct}% locked).`,
        tag: leak.habitRef,
        amount: leak.unitAmount,
        kind: 'save',
      },
    ])
  }

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-ink-muted">Leak Radar</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-ink">
            Lowkey drains that add up
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onGoTab('expenses')}
          className="btn-press h-9 px-3.5 rounded-xl bg-raised border border-hairline hover:border-hairline-strong text-xs font-medium text-ink flex items-center gap-1.5 cursor-pointer"
        >
          Log spend
          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-card border border-hairline p-5">
          <div className="text-xs font-mono text-ink-muted">Detected leaks</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
            {leaks.length}
          </div>
          <div className="text-xs text-ink-secondary mt-1">
            {totalSkipped > 0 ? `${totalSkipped} skipped so far` : 'Repeat spends or subs'}
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-hairline p-5">
          <div className="text-xs font-mono text-ink-muted">Weekly drain</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
            {formatINR(totalWeekly)}/wk
          </div>
          <div className="text-xs text-ink-secondary mt-1">Recoverable cash</div>
        </div>

        <div className="rounded-2xl bg-card border border-hairline p-5">
          <div className="text-xs font-mono text-ink-muted">Annualized impact</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-accent mt-1">
            {formatINR(totalYearly)}/yr
          </div>
          <div className="text-xs text-ink-secondary mt-1">
            vs {formatINR(profile.goalTarget)} goal
          </div>
        </div>
      </div>

      {/* Leak Cards */}
      {leaks.length === 0 ? (
        <div className="rounded-2xl bg-card border border-hairline p-8 text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-raised border border-hairline flex items-center justify-center mx-auto text-ink-muted">
            <Flame className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="text-sm font-semibold text-ink">Clean slate, no leaks yet</div>
          <p className="text-xs text-ink-secondary max-w-md mx-auto">
            Mark a spend as a repeat leak, add a subscription, or log the same spend twice and it shows up here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {leaks.map((leak, idx) => (
            <article
              key={leak.id}
              className={`rounded-2xl bg-card border p-5 flex flex-col justify-between gap-4 min-w-0 ${
                idx === 0 ? 'border-hairline-strong' : 'border-hairline'
              }`}
            >
              <div className="space-y-3 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <h2 className="text-base font-semibold text-ink leading-snug">{leak.title}</h2>
                      <span className="px-2 py-0.5 rounded-md bg-raised border border-hairline font-mono text-[11px] text-ink-secondary shrink-0">
                        {leak.habitRef}
                      </span>
                    </div>
                    <div className="text-xs font-mono text-ink-muted mt-0.5">
                      {leak.source === 'sub' ? 'Active bill' : `${leak.count}x logged`} · {leak.category} · avg {formatINR(leak.unitAmount)}
                      {(leak.skippedCount || 0) > 0 && (
                        <span className="text-accent font-semibold">
                          {' '}· Skipped {leak.skippedCount}x
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-base font-semibold font-mono tabular-nums text-ink">
                      {formatINR(leak.yearlyCost)}/yr
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-ink-muted">
                      {leak.pctOfGoal}% of goal
                    </div>
                  </div>
                </div>

                <p className="text-xs text-ink-secondary leading-relaxed border-t border-hairline pt-3">
                  Better move: <span className="text-ink">{leak.swapTip}</span>
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                <span className="text-xs font-mono text-ink-muted tabular-nums">
                  {formatINR(leak.weeklyAvg)}/wk average
                </span>
                <button
                  type="button"
                  onClick={() => handleLogSkip(leak)}
                  className="btn-press w-full sm:w-auto h-10 sm:h-9 px-3.5 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Skipped it (+{formatINR(leak.unitAmount)})
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <SubscriptionsPanel
        profile={profile}
        onAddSubscription={onAddSubscription}
        onUpdateSubscription={onUpdateSubscription}
        onDeleteSubscription={onDeleteSubscription}
        onAppendMessagesToProfile={onAppendMessagesToProfile}
      />
    </div>
  )
}
