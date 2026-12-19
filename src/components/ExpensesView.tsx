import { useMemo, useState, type FormEvent } from 'react'
import { Plus, Repeat, Trash2 } from 'lucide-react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatINR } from '../data/presets'
import { detectCategory } from '../lib/coachEngine'
import type { ExpenseCategory, Transaction, UserProfile } from '../types'

const SPEND_CATEGORIES: ExpenseCategory[] = [
  'Food & Chai',
  'Delivery',
  'Commute',
  'Subscriptions',
  'Study',
  'Fun',
]

const ALL_CATEGORIES: ExpenseCategory[] = [...SPEND_CATEGORIES, 'Savings']

interface Props {
  profile: UserProfile
  onAddTransactions: (items: Omit<Transaction, 'id' | 'date'>[]) => void
  onUpdateTransaction: (
    txId: string,
    patch: Partial<Pick<Transaction, 'title' | 'amount' | 'category' | 'recurring' | 'note'>>,
  ) => void
  onDeleteTransaction: (txId: string) => void
}

interface ChartDatum {
  category: ExpenseCategory
  short: string
  total: number
  isTop: boolean
}

function SpendTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ payload: ChartDatum }>
}) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="rounded-xl bg-raised border border-hairline-strong px-3 py-2 text-xs shadow-lg">
      <div className="font-medium text-ink">{d.category}</div>
      <div className="font-mono font-semibold tabular-nums text-accent mt-0.5">
        {formatINR(d.total)}
      </div>
    </div>
  )
}

export function ExpensesView({
  profile,
  onAddTransactions,
  onUpdateTransaction,
  onDeleteTransaction,
}: Props) {
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('Food & Chai')
  const [manualCategory, setManualCategory] = useState(false)
  const [recurring, setRecurring] = useState(true)

  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'All'>('All')
  const [recurringOnly, setRecurringOnly] = useState(false)

  const handleTitleChange = (val: string) => {
    setTitle(val)
    if (!manualCategory && val.trim()) {
      setCategory(detectCategory(val))
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    const amt = Math.round(Number(amount))
    if (!cleanTitle || !Number.isFinite(amt) || amt <= 0) return

    onAddTransactions([
      {
        title: cleanTitle,
        amount: amt,
        category,
        type: category === 'Savings' ? 'save' : 'spend',
        recurring: category === 'Savings' ? false : recurring,
      },
    ])
    setTitle('')
    setAmount('')
    setManualCategory(false)
    setCategory('Food & Chai')
  }

  const spendTransactions = useMemo(
    () => profile.transactions.filter((t) => t.type === 'spend'),
    [profile.transactions],
  )

  const totalSpend = useMemo(
    () => spendTransactions.reduce((s, t) => s + t.amount, 0),
    [spendTransactions],
  )

  const chartData = useMemo<ChartDatum[]>(() => {
    const totals = new Map<ExpenseCategory, number>()
    for (const c of SPEND_CATEGORIES) totals.set(c, 0)
    for (const t of spendTransactions) {
      totals.set(t.category, (totals.get(t.category) || 0) + t.amount)
    }
    const maxVal = Math.max(0, ...Array.from(totals.values()))
    const shortNames: Record<ExpenseCategory, string> = {
      'Food & Chai': 'Chai',
      Delivery: 'Deliv',
      Commute: 'Ride',
      Subscriptions: 'Subs',
      Study: 'Study',
      Fun: 'Fun',
      Savings: 'Save',
    }
    return SPEND_CATEGORIES.map((cat) => {
      const total = totals.get(cat) || 0
      return {
        category: cat,
        short: shortNames[cat],
        total,
        isTop: maxVal > 0 && total === maxVal,
      }
    })
  }, [spendTransactions])

  const filteredTransactions = useMemo(() => {
    return profile.transactions.filter((t) => {
      if (filterCategory !== 'All' && t.category !== filterCategory) return false
      if (recurringOnly && !t.recurring) return false
      return true
    })
  }, [profile.transactions, filterCategory, recurringOnly])

  return (
    <div className="space-y-6 animate-rise">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-ink-muted">Ledger</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-ink">
            Where it went
          </h1>
        </div>
        <div className="text-xs font-mono text-ink-muted tabular-nums">
          Total logged spend <strong className="font-semibold text-ink">{formatINR(totalSpend)}</strong>
        </div>
      </div>

      {/* Add Expense Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-card border border-hairline p-4 sm:p-5 space-y-3"
      >
        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 sm:gap-3">
          <div className="col-span-2 sm:col-span-5 min-w-0">
            <label htmlFor="exp-title" className="block text-[11px] font-mono text-ink-muted mb-1">
              Expense
            </label>
            <input
              id="exp-title"
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Cold coffee, Auto, Spotify"
              className="w-full h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
            />
          </div>
          <div className="col-span-1 sm:col-span-2 min-w-0">
            <label htmlFor="exp-amount" className="block text-[11px] font-mono text-ink-muted mb-1">
              Amount (₹)
            </label>
            <input
              id="exp-amount"
              type="number"
              min={1}
              step={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="140"
              className="w-full h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm font-mono tabular-nums text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
            />
          </div>
          <div className="col-span-1 sm:col-span-3 min-w-0">
            <label htmlFor="exp-category" className="block text-[11px] font-mono text-ink-muted mb-1">
              Category
            </label>
            <select
              id="exp-category"
              value={category}
              onChange={(e) => {
                setManualCategory(true)
                setCategory(e.target.value as ExpenseCategory)
              }}
              className="w-full h-11 sm:h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink focus:outline-none focus:border-ink cursor-pointer"
            >
              {SPEND_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={!title.trim() || !amount || Number(amount) <= 0}
              className="btn-press w-full h-11 sm:h-10 px-4 rounded-xl bg-ink text-canvas text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} />
              Log it
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setRecurring((r) => !r)}
            aria-pressed={recurring}
            className={`btn-press h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
              recurring
                ? 'bg-accent-soft border-accent text-accent'
                : 'bg-raised border-hairline text-ink-secondary hover:text-ink'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" strokeWidth={1.5} />
            Repeat leak
          </button>
          {title.trim() && !manualCategory && (
            <span className="text-[11px] font-mono text-ink-muted">
              Auto-suggested: <span className="text-ink">{category}</span>
            </span>
          )}
        </div>
      </form>

      {/* Full-width Spend Split Chart */}
      <section className="rounded-2xl bg-card border border-hairline p-5 flex flex-col justify-between min-w-0">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-sm font-semibold text-ink">Spend split</h2>
          <span className="text-xs font-mono text-ink-muted">Loudest leak highlighted</span>
        </div>

        {spendTransactions.length === 0 ? (
          <div className="h-[220px] rounded-xl bg-raised border border-hairline flex flex-col items-center justify-center text-center px-4">
            <p className="text-sm font-medium text-ink">Clean slate so far</p>
            <p className="text-xs text-ink-muted mt-1">
              Drop a coffee, auto, or sub above.
            </p>
          </div>
        ) : (
          <div className="w-full h-[220px] min-w-0">
            <ResponsiveContainer width="100%" height={220} minWidth={0}>
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <XAxis
                  dataKey="short"
                  interval={0}
                  padding={{ left: 6, right: 6 }}
                  tick={{ fill: '#8a8a93', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: 'rgba(250,250,250,0.08)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8a8a93', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))}
                />
                <Tooltip content={<SpendTooltip />} cursor={{ fill: 'rgba(250,250,250,0.04)' }} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]} maxBarSize={52}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={entry.isTop ? '#4cc38a' : '#3f3f46'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Filters & Categorized Ledger */}
      <section className="rounded-2xl bg-card border border-hairline p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...ALL_CATEGORIES] as const).map((cat) => {
              const active = filterCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCategory(cat)}
                  className={`btn-press h-8 px-2.5 sm:px-3 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-raised text-ink-secondary border-hairline hover:text-ink'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setRecurringOnly((v) => !v)}
            aria-pressed={recurringOnly}
            className={`btn-press self-start sm:self-auto h-9 sm:h-8 px-3 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0 ${
              recurringOnly
                ? 'bg-accent-soft border-accent text-accent'
                : 'bg-raised border-hairline text-ink-secondary hover:text-ink'
            }`}
          >
            <Repeat className="w-3.5 h-3.5" strokeWidth={1.5} />
            Recurring only
          </button>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="text-sm text-ink-muted py-6 text-center">
            No transactions match the current filter.
          </p>
        ) : (
          <div className="divide-y divide-hairline">
            {filteredTransactions.map((tx) => {
              const dateLabel = new Date(tx.date).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
              })
              return (
                <div
                  key={tx.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-medium text-ink truncate">{tx.title}</span>
                      {tx.recurring && (
                        <span className="px-1.5 py-0.5 rounded bg-raised border border-hairline font-mono text-[10px] text-ink-secondary shrink-0">
                          Recurring
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-ink-muted mt-0.5">
                      {dateLabel}
                      {tx.note ? ` · ${tx.note}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    {tx.type === 'spend' ? (
                      <select
                        aria-label={`Category for ${tx.title}`}
                        value={tx.category}
                        onChange={(e) =>
                          onUpdateTransaction(tx.id, {
                            category: e.target.value as ExpenseCategory,
                          })
                        }
                        className="h-8 px-2.5 rounded-lg bg-raised border border-hairline text-xs text-ink-secondary hover:text-ink focus:outline-none focus:border-ink cursor-pointer"
                      >
                        {SPEND_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="h-8 px-2.5 rounded-lg bg-accent-soft text-accent text-xs font-mono flex items-center">
                        Savings
                      </span>
                    )}

                    {tx.type === 'spend' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateTransaction(tx.id, { recurring: !tx.recurring })
                        }
                        aria-label={`Toggle recurring for ${tx.title}`}
                        aria-pressed={Boolean(tx.recurring)}
                        className={`btn-press h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                          tx.recurring
                            ? 'bg-raised border-hairline-strong text-ink'
                            : 'bg-card border-hairline text-ink-muted hover:text-ink'
                        }`}
                      >
                        <Repeat className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    )}

                    <span
                      className={`w-20 text-right text-sm font-mono font-semibold tabular-nums ${
                        tx.type === 'save' ? 'text-accent' : 'text-ink'
                      }`}
                    >
                      {tx.type === 'save' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx.id)}
                      aria-label={`Delete ${tx.title}`}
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
      </section>
    </div>
  )
}
