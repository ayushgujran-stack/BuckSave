import { useState } from 'react'
import { ArrowLeft, ArrowRight, MessageSquare, Trash2 } from 'lucide-react'
import { GOAL_PRESETS, estimateGoalCost, formatINR } from '../data/presets'
import type { GoalPreset, UserProfile } from '../types'
import { GoalIcon } from './GoalIcon'
import { HairlineFigure } from './HairlineFigure'

interface Props {
  existingProfiles: UserProfile[]
  onSelectProfile: (id: string) => void
  onDeleteProfile: (id: string) => void
  onStartDemo: () => void
  onComplete: (data: {
    name: string
    goalLabel: string
    goalId: string
    goalIcon: GoalPreset['icon']
    goalTarget: number
    weeklyWasteEstimate: number
    weeklySaveTarget: number
  }) => void
}

export function Onboarding({
  existingProfiles,
  onSelectProfile,
  onDeleteProfile,
  onStartDemo,
  onComplete,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [name, setName] = useState('')
  const [selectedGoal, setSelectedGoal] = useState<GoalPreset>(GOAL_PRESETS[0])
  const [goalMode, setGoalMode] = useState<'preset' | 'custom'>('preset')
  const [customText, setCustomText] = useState('')
  const [goalTarget, setGoalTarget] = useState(GOAL_PRESETS[0].estimatedCost)
  const [targetDraft, setTargetDraft] = useState(String(GOAL_PRESETS[0].estimatedCost))
  const [weeklyWaste, setWeeklyWaste] = useState(800)

  const trimmedName = name.trim()
  const firstName = trimmedName.split(' ')[0] || 'friend'
  const customPreview = customText.trim() ? estimateGoalCost(customText) : null
  const isCustomActive = goalMode === 'custom' && Boolean(customText.trim())

  const goalLabel = isCustomActive && customPreview ? customPreview.label : selectedGoal.label
  const goalIcon: GoalPreset['icon'] = isCustomActive ? 'sparkles' : selectedGoal.icon

  const weeksToGoal = Math.ceil(goalTarget / Math.max(100, weeklyWaste))
  const monthsToGoal = (weeksToGoal / 4.33).toFixed(1)
  const dailyEquivalent = Math.round(weeklyWaste / 7)
  const previewRatio = Math.min(1, Math.max(0.08, (weeklyWaste * 4) / Math.max(500, goalTarget)))

  const handlePickPreset = (preset: GoalPreset) => {
    setGoalMode('preset')
    setSelectedGoal(preset)
    setGoalTarget(preset.estimatedCost)
    setTargetDraft(String(preset.estimatedCost))
    setWeeklyWaste(Math.max(300, Math.min(3500, preset.defaultWeeklySave)))
  }

  const handleCustomChange = (val: string) => {
    setCustomText(val)
    if (val.trim()) {
      setGoalMode('custom')
    } else {
      setGoalMode('preset')
    }
  }

  const manifestCustomAndAdvance = () => {
    if (!customText.trim()) return
    const est = estimateGoalCost(customText)
    setGoalMode('custom')
    setGoalTarget(est.cost)
    setTargetDraft(String(est.cost))
    setStep(3)
  }

  const handleStep2Next = () => {
    if (goalMode === 'custom' && customText.trim()) {
      manifestCustomAndAdvance()
      return
    }
    setGoalTarget(selectedGoal.estimatedCost)
    setTargetDraft(String(selectedGoal.estimatedCost))
    setStep(3)
  }

  const commitTargetDraft = () => {
    const parsed = Number(targetDraft)
    const clamped = Number.isFinite(parsed) ? Math.max(500, Math.round(parsed)) : 500
    setGoalTarget(clamped)
    setTargetDraft(String(clamped))
  }

  const handleFinish = () => {
    const parsed = Number(targetDraft)
    const finalTarget = Number.isFinite(parsed) ? Math.max(500, Math.round(parsed)) : goalTarget
    onComplete({
      name: trimmedName || 'Alex',
      goalLabel,
      goalId: isCustomActive ? 'custom' : selectedGoal.id,
      goalIcon,
      goalTarget: finalTarget,
      weeklyWasteEstimate: weeklyWaste,
      weeklySaveTarget: weeklyWaste,
    })
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-between px-4 py-6 sm:px-6 sm:py-8 md:px-12">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between gap-4">
        <span className="text-[17px] font-semibold tracking-tight text-ink">BuckSave</span>

        <div className="flex items-center gap-2" aria-label={`Step ${step} of 3`}>
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full surface-transition ${
                step === n ? 'w-7 bg-ink' : step > n ? 'w-3 bg-accent' : 'w-3 bg-hairline-strong'
              }`}
            />
          ))}
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto my-8 md:my-10 animate-rise min-w-0" key={step}>
        {step === 1 && (
          <div className="space-y-8">
            <div className="space-y-3">
              <p className="font-mono text-xs text-ink-muted">01 / Setup</p>
              <h1 className="text-4xl md:text-6xl font-semibold tracking-[-0.03em] leading-[1.04] text-ink">
                Spend less.
                <br />
                Manifest more.
              </h1>
            </div>

            <div className="space-y-3 max-w-md">
              <label htmlFor="onboarding-name" className="block text-sm font-medium text-ink-secondary">
                What do we call you
              </label>
              <input
                id="onboarding-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && trimmedName && setStep(2)}
                placeholder="Your first name"
                autoFocus
                className="w-full h-14 px-5 rounded-xl bg-card border border-hairline-strong text-lg font-medium text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!trimmedName}
                onClick={() => setStep(2)}
                className="btn-press h-12 px-6 rounded-xl bg-ink text-canvas text-[15px] font-medium flex items-center gap-2 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                Continue
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={onStartDemo}
                className="btn-press h-12 px-5 rounded-xl bg-raised border border-hairline text-[15px] font-medium text-ink hover:border-hairline-strong cursor-pointer"
              >
                Try demo
              </button>
            </div>

            {existingProfiles.length > 0 && (
              <div className="pt-6 border-t border-hairline space-y-3">
                <p className="text-xs font-mono text-ink-muted">Saved on this device</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                  {existingProfiles.map((p) => {
                    const pct = Math.min(100, Math.round((p.savedTotal / Math.max(1, p.goalTarget)) * 100))
                    return (
                      <div
                        key={p.id}
                        className="group flex items-center justify-between p-3.5 rounded-xl bg-card border border-hairline hover:border-hairline-strong surface-transition min-w-0"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectProfile(p.id)}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="text-sm font-semibold text-ink truncate">{p.name}</div>
                          <div className="text-xs font-mono text-ink-muted tabular-nums mt-0.5 truncate">
                            {p.goalLabel} · {pct}%
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProfile(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-raised surface-transition cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8">
            <div className="space-y-2">
              <p className="font-mono text-xs text-ink-muted">02 / Goal</p>
              <h2 className="text-3xl md:text-5xl font-semibold tracking-[-0.025em] leading-[1.08] text-ink">
                For {firstName},
                <br />
                pick what you are saving for
              </h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {GOAL_PRESETS.map((preset) => {
                const active = goalMode === 'preset' && selectedGoal.id === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePickPreset(preset)}
                    className={`btn-press p-4 sm:p-5 rounded-2xl border text-left flex flex-col justify-between min-h-[124px] cursor-pointer min-w-0 ${
                      active
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-card text-ink border-hairline hover:border-hairline-strong'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        active ? 'bg-accent text-canvas' : 'bg-raised text-ink-secondary'
                      }`}
                    >
                      <GoalIcon icon={preset.icon} className="w-4 h-4" />
                    </div>
                    <div className="mt-4 min-w-0">
                      <div className="text-[15px] sm:text-[16px] font-semibold tracking-tight truncate">
                        {preset.label}
                      </div>
                      <div
                        className={`text-xs font-mono tabular-nums mt-0.5 ${
                          active ? 'text-canvas/70' : 'text-ink-muted'
                        }`}
                      >
                        {formatINR(preset.estimatedCost)}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="space-y-2">
              <div className="p-2 rounded-2xl bg-card border border-hairline focus-within:border-hairline-strong flex items-center gap-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-raised flex items-center justify-center shrink-0 text-ink-muted">
                  <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <input
                  type="text"
                  value={customText}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && manifestCustomAndAdvance()}
                  placeholder="Or describe your goal — e.g. Sneakers 8k, Bali trip 45k"
                  aria-label="Custom goal description"
                  className="flex-1 min-w-0 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
                />
                {customText.trim() && (
                  <button
                    type="button"
                    onClick={manifestCustomAndAdvance}
                    className="btn-press h-9 px-4 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-xs font-medium cursor-pointer shrink-0"
                  >
                    Use goal
                  </button>
                )}
              </div>

              {customPreview && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-raised border border-hairline text-xs">
                  <span className="text-ink-secondary">
                    Parsed goal: <span className="font-semibold text-ink">{customPreview.label}</span>
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-accent">
                    Est {formatINR(customPreview.cost)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-press h-12 px-4 rounded-xl bg-raised border border-hairline text-ink hover:border-hairline-strong cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={handleStep2Next}
                className="btn-press h-12 px-6 rounded-xl bg-ink text-canvas text-[15px] font-medium flex items-center gap-2 cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <div className="space-y-2">
              <p className="font-mono text-xs text-ink-muted">03 / Reality Check</p>
              <h2 className="text-3xl md:text-5xl font-semibold tracking-[-0.025em] leading-[1.08] text-ink">
                Weekly spend leak, {firstName}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 space-y-5 min-w-0">
                <div className="p-5 sm:p-6 rounded-2xl bg-card border border-hairline space-y-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-sm font-medium text-ink-secondary">
                      Weekly spending / leak
                    </span>
                    <span className="text-3xl md:text-4xl font-semibold font-mono tabular-nums text-ink">
                      {formatINR(weeklyWaste)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={4000}
                    step={50}
                    value={weeklyWaste}
                    onChange={(e) => setWeeklyWaste(Number(e.target.value))}
                    aria-label="Weekly spending estimate"
                    className="w-full accent-[var(--color-accent)] h-2 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between font-mono text-[11px] text-ink-muted tabular-nums">
                    <span>₹200</span>
                    <span>₹2,000</span>
                    <span>₹4,000</span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-2xl bg-card border border-hairline-strong space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center shrink-0">
                        <GoalIcon icon={goalIcon} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-mono text-ink-muted">Manifesting</div>
                        <div className="text-lg font-semibold text-ink truncate">{goalLabel}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <label htmlFor="goal-target-input" className="block text-xs font-mono text-ink-muted">
                        Target (₹)
                      </label>
                      <input
                        id="goal-target-input"
                        type="number"
                        min={500}
                        step={500}
                        value={targetDraft}
                        onChange={(e) => {
                          setTargetDraft(e.target.value)
                          const n = Number(e.target.value)
                          if (Number.isFinite(n) && n >= 500) {
                            setGoalTarget(Math.round(n))
                          }
                        }}
                        onBlur={commitTargetDraft}
                        className="w-32 bg-transparent text-right text-lg font-mono font-semibold tabular-nums text-ink border-b border-hairline-strong focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-hairline">
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-ink-muted">Estimated cost</div>
                      <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-ink mt-1 truncate">
                        {formatINR(goalTarget)}
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-ink-muted">Time to goal</div>
                      <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-accent mt-1">
                        {weeksToGoal} wks
                      </div>
                      <div className="text-[11px] font-mono text-ink-muted tabular-nums">
                        {monthsToGoal} mos
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-mono text-ink-muted">Daily pace</div>
                      <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-ink mt-1">
                        {formatINR(dailyEquivalent)}
                      </div>
                      <div className="text-[11px] font-mono text-ink-muted">per day</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-card border border-hairline p-4 flex flex-col justify-between min-w-0">
                <HairlineFigure
                  figure="savings-pillars"
                  progressRatio={previewRatio}
                  label="Goal vault"
                  autoTour={false}
                />
                <div className="pt-3 border-t border-hairline flex items-center justify-between text-xs font-mono text-ink-muted tabular-nums">
                  <span>4-wk runway</span>
                  <span className="text-ink">{formatINR(weeklyWaste * 4)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-press h-12 px-4 rounded-xl bg-raised border border-hairline text-ink hover:border-hairline-strong cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="btn-press h-12 px-6 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-[15px] font-medium flex items-center gap-2 cursor-pointer"
              >
                Start {goalLabel}
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-4xl w-full mx-auto flex items-center justify-between text-xs font-mono text-ink-muted">
        <span>Saved locally</span>
        <span>9 habits · zero clutter</span>
      </footer>
    </div>
  )
}
