import { useMemo, useState, type FormEvent } from 'react'
import { Home, Plus, Trash2, Tv, Wifi } from 'lucide-react'
import { formatBillCycle, formatINR, getBillYearlyCost } from '../data/presets'
import type {
  BillKind,
  BillStatus,
  BillingCycle,
  ChatMessage,
  CustomIntervalUnit,
  SubscriptionItem,
  UserProfile,
} from '../types'

interface Props {
  profile: UserProfile
  onAddSubscription: (item: Omit<SubscriptionItem, 'id' | 'createdAt'>) => void
  onUpdateSubscription: (
    subId: string,
    patch: Partial<Omit<SubscriptionItem, 'id' | 'createdAt'>>,
  ) => void
  onDeleteSubscription: (subId: string) => void
  onAppendMessagesToProfile: (
    profileId: string,
    msgs: Omit<ChatMessage, 'id' | 'timestamp'>[],
  ) => void
}

const KIND_OPTIONS: { id: BillKind; label: string; icon: typeof Tv }[] = [
  { id: 'sub', label: 'Sub', icon: Tv },
  { id: 'internet', label: 'Internet', icon: Wifi },
  { id: 'living', label: 'Living', icon: Home },
]

const STATUS_OPTIONS: { id: BillStatus; label: string }[] = [
  { id: 'keep', label: 'Keep' },
  { id: 'audit', label: 'Maybe drop' },
  { id: 'dropped', label: 'Dropped' },
]

export function SubscriptionsPanel({
  profile,
  onAddSubscription,
  onUpdateSubscription,
  onDeleteSubscription,
  onAppendMessagesToProfile,
}: Props) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [kind, setKind] = useState<BillKind>('sub')
  const [cycle, setCycle] = useState<BillingCycle>('monthly')
  const [customEvery, setCustomEvery] = useState('3')
  const [customUnit, setCustomUnit] = useState<CustomIntervalUnit>('months')
  const [note, setNote] = useState('')
  const [kindFilter, setKindFilter] = useState<BillKind | 'all'>('all')

  const subs = useMemo(() => profile.subscriptions || [], [profile.subscriptions])

  const { activeMonthly, activeYearly, auditCount } = useMemo(() => {
    let yearly = 0
    let audit = 0
    for (const s of subs) {
      if (s.status !== 'dropped') {
        yearly += getBillYearlyCost(s)
      }
      if (s.status === 'audit') audit += 1
    }
    return {
      activeMonthly: Math.round(yearly / 12),
      activeYearly: yearly,
      auditCount: audit,
    }
  }, [subs])

  const filteredSubs = useMemo(
    () => (kindFilter === 'all' ? subs : subs.filter((s) => s.kind === kindFilter)),
    [subs, kindFilter],
  )

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cleanName = name.trim()
    const amt = Math.round(Number(amount))
    if (!cleanName || !Number.isFinite(amt) || amt <= 0) return

    onAddSubscription({
      name: cleanName,
      amount: amt,
      kind,
      cycle,
      ...(cycle === 'custom'
        ? {
            customEvery: Math.max(1, Math.round(Number(customEvery) || 1)),
            customUnit,
          }
        : {}),
      status: 'keep',
      note: note.trim() || undefined,
    })

    setName('')
    setAmount('')
    setNote('')
  }

  const handleStatusChange = (item: SubscriptionItem, nextStatus: BillStatus) => {
    onUpdateSubscription(item.id, { status: nextStatus })
    if (nextStatus === 'dropped' && item.status !== 'dropped') {
      const firstName = profile.name.split(' ')[0] || 'bro'
      const savedYr = getBillYearlyCost(item)
      onAppendMessagesToProfile(profile.id, [
        {
          role: 'coach',
          text: `Big W, ${firstName}. Dropped ${item.name} — that frees up ${formatINR(savedYr)}/yr for ${profile.goalLabel}.`,
          tag: 'Habit 3',
          amount: savedYr,
          kind: 'save',
        },
      ])
    }
  }

  return (
    <section className="space-y-4 pt-2 border-t border-hairline">
      {/* Header + Totals */}
      <div className="flex flex-wrap items-end justify-between gap-3 pt-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-ink-muted">Subs & Bills</p>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-ink">
            Every recurring bill in one place
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-ink-muted tabular-nums">
          <span>
            Active <strong className="font-semibold text-ink">{formatINR(activeMonthly)}/mo</strong>
          </span>
          <span>
            Yearly <strong className="font-semibold text-ink">{formatINR(activeYearly)}</strong>
          </span>
          {auditCount > 0 && (
            <span className="text-accent font-semibold">{auditCount} to review</span>
          )}
        </div>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-card border border-hairline p-4 sm:p-5 space-y-3"
      >
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 sm:gap-3">
          <div className="col-span-2 sm:col-span-4 min-w-0">
            <label htmlFor="sub-name" className="block text-[11px] font-mono text-ink-muted mb-1">
              Name
            </label>
            <input
              id="sub-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Netflix, WiFi, Hostel PG"
              className="w-full h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
            />
          </div>

          <div className="col-span-1 sm:col-span-2 min-w-0">
            <label htmlFor="sub-amount" className="block text-[11px] font-mono text-ink-muted mb-1">
              Amount (₹)
            </label>
            <input
              id="sub-amount"
              type="number"
              min={1}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="199"
              className="w-full h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm font-mono tabular-nums text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
            />
          </div>

          <div className="col-span-1 sm:col-span-2 min-w-0">
            <label htmlFor="sub-kind" className="block text-[11px] font-mono text-ink-muted mb-1">
              Type
            </label>
            <select
              id="sub-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as BillKind)}
              className="w-full h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink focus:outline-none focus:border-ink cursor-pointer"
            >
              {KIND_OPTIONS.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 sm:col-span-2 min-w-0">
            <label htmlFor="sub-cycle" className="block text-[11px] font-mono text-ink-muted mb-1">
              Cycle
            </label>
            <select
              id="sub-cycle"
              value={cycle}
              onChange={(e) => setCycle(e.target.value as BillingCycle)}
              className="w-full h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink focus:outline-none focus:border-ink cursor-pointer"
            >
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div className="col-span-2 sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={!name.trim() || !amount || Number(amount) <= 0}
              className="btn-press w-full h-11 sm:h-10 px-4 rounded-xl bg-ink text-canvas text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Add bill
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          {cycle === 'custom' && (
            <div className="sm:col-span-5 flex items-center gap-2">
              <span className="text-xs font-mono text-ink-muted shrink-0">Every</span>
              <input
                type="number"
                min={1}
                max={365}
                value={customEvery}
                onChange={(e) => setCustomEvery(e.target.value)}
                aria-label="Custom billing interval"
                className="w-20 h-9 px-3 rounded-lg bg-raised border border-hairline text-xs font-mono tabular-nums text-ink focus:outline-none focus:border-ink"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as CustomIntervalUnit)}
                aria-label="Custom billing unit"
                className="h-9 px-3 rounded-lg bg-raised border border-hairline text-xs text-ink focus:outline-none focus:border-ink cursor-pointer"
              >
                <option value="days">days</option>
                <option value="weeks">weeks</option>
                <option value="months">months</option>
              </select>
            </div>
          )}

          <div className={cycle === 'custom' ? 'sm:col-span-7' : 'sm:col-span-12'}>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note (e.g. split with roommate, barely use it)"
              aria-label="Bill note"
              className="w-full h-9 px-3 rounded-lg bg-raised border border-hairline text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
            />
          </div>
        </div>
      </form>

      {/* Filter Pills + List */}
      <div className="rounded-2xl bg-card border border-hairline p-4 sm:p-5 space-y-4">
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-1.5 pb-0.5">
          <button
            type="button"
            onClick={() => setKindFilter('all')}
            className={`btn-press h-9 sm:h-8 px-3 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap shrink-0 ${
              kindFilter === 'all'
                ? 'bg-ink text-canvas border-ink'
                : 'bg-raised text-ink-secondary border-hairline hover:text-ink'
            }`}
          >
            All ({subs.length})
          </button>
          {KIND_OPTIONS.map((k) => {
            const Icon = k.icon
            const active = kindFilter === k.id
            return (
              <button
                key={k.id}
                type="button"
                onClick={() => setKindFilter(k.id)}
                className={`btn-press h-9 sm:h-8 px-3 rounded-lg text-xs font-medium border flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-ink text-canvas border-ink'
                    : 'bg-raised text-ink-secondary border-hairline hover:text-ink'
                }`}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.5} />
                {k.label}
              </button>
            )
          })}
        </div>

        {filteredSubs.length === 0 ? (
          <p className="text-xs text-ink-muted py-5 text-center">
            No bills listed here yet. Add your WiFi, PG rent, or streaming apps above.
          </p>
        ) : (
          <div className="divide-y divide-hairline">
            {filteredSubs.map((item) => {
              const Icon = KIND_OPTIONS.find((k) => k.id === item.kind)?.icon || Tv
              const yearlyCost = getBillYearlyCost(item)
              const dropped = item.status === 'dropped'
              return (
                <div
                  key={item.id}
                  className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-w-0 ${
                    dropped ? 'opacity-55' : ''
                  }`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-raised border border-hairline flex items-center justify-center text-ink-secondary shrink-0">
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-sm font-medium truncate ${
                            dropped ? 'line-through text-ink-muted' : 'text-ink'
                          }`}
                        >
                          {item.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-raised border border-hairline font-mono text-[10px] text-ink-secondary shrink-0">
                          {formatBillCycle(item)}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-ink-muted tabular-nums mt-0.5 truncate">
                        {formatINR(item.amount)} · {formatINR(yearlyCost)}/yr
                        {item.note ? ` · ${item.note}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <select
                      aria-label={`Status for ${item.name}`}
                      value={item.status}
                      onChange={(e) => handleStatusChange(item, e.target.value as BillStatus)}
                      className={`h-8 px-2.5 rounded-lg border text-xs font-medium cursor-pointer focus:outline-none ${
                        item.status === 'audit'
                          ? 'bg-accent-soft border-accent text-accent'
                          : 'bg-raised border-hairline text-ink-secondary hover:text-ink'
                      }`}
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => onDeleteSubscription(item.id)}
                      aria-label={`Delete ${item.name}`}
                      className="btn-press h-8 w-8 rounded-lg text-ink-muted hover:text-ink hover:bg-raised flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
