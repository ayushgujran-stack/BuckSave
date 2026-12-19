import { useState } from 'react'
import { ArrowLeft, ArrowRight, MessageSquare, Trash2 } from 'lucide-react'
import { GOAL_PRESETS, estimateGoalCost, formatINR } from '../data/presets'
import { GoalPreset, UserProfile } from '../types'
import { GoalIcon } from './GoalIcon'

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
  const [customText, setCustomText] = useState('')
  const [isCustom, setIsCustom] = useState(false)
  const [goalTarget, setGoalTarget] = useState(GOAL_PRESETS[0].estimatedCost)
  const [weeklyWaste, setWeeklyWaste] = useState(800)

  const goalLabel = isCustom ? estimateGoalCost(customText).label : selectedGoal.label
  const goalIcon: GoalPreset['icon'] = isCustom ? 'sparkles' : selectedGoal.icon

  const weeksToGoal = Math.ceil(goalTarget / Math.max(100, weeklyWaste))
  const monthsToGoal = (weeksToGoal / 4.33).toFixed(1)
  const dailyEquivalent = Math.round(weeklyWaste / 7)

  const handlePickPreset = (preset: GoalPreset) => {
    setSelectedGoal(preset)
    setIsCustom(false)
    setGoalTarget(preset.estimatedCost)
    setWeeklyWaste(Math.max(300, Math.min(3500, preset.defaultWeeklySave)))
  }

  const handleUseCustom = () => {
    if (!customText.trim()) return
    const est = estimateGoalCost(customText)
    setIsCustom(true)
    setGoalTarget(est.cost)
    setStep(3)
  }

  const handleFinish = () => {
    onComplete({
      name: name.trim() || 'Alex',
      goalLabel,
      goalId: isCustom ? 'custom' : selectedGoal.id,
      goalIcon,
      goalTarget,
      weeklyWasteEstimate: weeklyWaste,
      weeklySaveTarget: weeklyWaste,
    })
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-between px-6 py-8 md:px-12">
      {/* Top minimal wordmark */}
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-ink flex items-center justify-center">
            <div className="w-2.5 h-2.5 rounded-full bg-accent" />
          </div>
          <span className="text-[17px] font-semibold tracking-tight text-ink">BuckSave</span>
        </div>

        {/* Step dots */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className={`h-1.5 rounded-full transition-colors ${
                step === n ? 'w-7 bg-ink' : step > n ? 'w-3 bg-accent' : 'w-3 bg-hairline-strong'
              }`}
            />
          ))}
        </div>
      </header>

      {/* Main canvas */}
      <main className="max-w-3xl w-full mx-auto my-10 animate-rise" key={step}>
        {step === 1 && (
          <div className="space-y-8">
            <div className="space-y-3">
              <p className="font-mono text-xs text-ink-muted tracking-wide">01 / Setup</p>
              <h1 className="text-4xl md:text-6xl font-semibold tracking-[-0.03em] leading-[1.04] text-ink">
                Spend less.
                <br />
                Manifest more.
              </h1>
            </div>

            <div className="space-y-3 max-w-md">
              <label className="block text-sm font-medium text-ink-secondary">
                What do we call you
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && name.trim() && setStep(2)}
                placeholder="Your first name"
                autoFocus
                className="w-full h-14 px-5 rounded-xl bg-card border border-hairline-strong text-xl font-medium text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!name.trim()}
                onClick={() => setStep(2)}
                className="btn-press h-12 px-6 rounded-xl bg-ink text-card text-[15px] font-medium flex items-center gap-2 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                Continue
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={onStartDemo}
                className="btn-press h-12 px-5 rounded-xl bg-raised border border-hairline text-[15px] font-medium text-ink cursor-pointer"
              >
                Try demo
              </button>
            </div>

            {/* Saved local profiles (zero-friction return login) */}
            {existingProfiles.length > 0 && (
              <div className="pt-6 border-t border-hairline space-y-3">
                <p className="text-xs font-mono text-ink-muted">Saved on this device</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                  {existingProfiles.map((p) => {
                    const pct = Math.min(100, Math.round((p.savedTotal / Math.max(1, p.goalTarget)) * 100))
                    return (
                      <div
                        key={p.id}
                        className="group flex items-center justify-between p-3.5 rounded-xl bg-card border border-hairline hover:border-hairline-strong transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectProfile(p.id)}
                          className="flex-1 text-left cursor-pointer"
                        >
                          <div className="text-sm font-semibold text-ink">{p.name}</div>
                          <div className="text-xs font-mono text-ink-muted tabular-nums mt-0.5">
                            {p.goalLabel} · {pct}%
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProfile(p.id)}
                          aria-label={`Remove ${p.name}`}
                          className="p-1.5 rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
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
                Hey {name.trim().split(' ')[0]},
                <br />
                pick your flex.
              </h2>
            </div>

            {/* 6 Bold Shape Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {GOAL_PRESETS.map((preset) => {
                const active = !isCustom && selectedGoal.id === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePickPreset(preset)}
                    className={`btn-press p-5 rounded-2xl border text-left flex flex-col justify-between min-h-[128px] cursor-pointer ${
                      active
                        ? 'bg-ink text-card border-ink'
                        : 'bg-card text-ink border-hairline hover:border-hairline-strong'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        active ? 'bg-accent text-card' : 'bg-raised text-ink-secondary'
                      }`}
                    >
                      <GoalIcon icon={preset.icon} className="w-4 h-4" />
                    </div>
                    <div className="mt-4">
                      <div className="text-[16px] font-semibold tracking-tight">{preset.label}</div>
                      <div
                        className={`text-xs font-mono tabular-nums mt-0.5 ${
                          active ? 'text-card/70' : 'text-ink-muted'
                        }`}
                      >
                        {formatINR(preset.estimatedCost)}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Custom goal chat bar */}
            <div className="p-2 rounded-2xl bg-card border border-hairline flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-raised flex items-center justify-center shrink-0 text-ink-muted">
                <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleUseCustom()}
                placeholder="Or type yours — e.g. Sneakers 8k"
                className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              {customText.trim() && (
                <button
                  type="button"
                  onClick={handleUseCustom}
                  className="btn-press h-9 px-4 rounded-xl bg-accent text-card text-xs font-medium cursor-pointer"
                >
                  Use goal
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-press h-12 px-4 rounded-xl bg-raised border border-hairline text-ink cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="btn-press h-12 px-6 rounded-xl bg-ink text-card text-[15px] font-medium flex items-center gap-2 cursor-pointer"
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
                Weekly leak?
              </h2>
            </div>

            {/* Slider input */}
            <div className="p-6 rounded-2xl bg-card border border-hairline space-y-5">
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-sm font-medium text-ink-secondary">
                  Random spends / week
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
                className="w-full accent-[#147a53] h-2 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between font-mono text-[11px] text-ink-muted tabular-nums">
                <span>₹200</span>
                <span>₹2,000</span>
                <span>₹4,000</span>
              </div>
            </div>

            {/* Live Manifestation Estimate Card */}
            <div className="p-6 rounded-2xl bg-ink text-card space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center">
                    <GoalIcon icon={goalIcon} className="w-5 h-5 text-card" />
                  </div>
                  <div>
                    <div className="text-xs font-mono text-card/60">Manifesting</div>
                    <div className="text-lg font-semibold">{goalLabel}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono text-card/60">Target</div>
                  <input
                    type="number"
                    min={500}
                    step={500}
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(Math.max(500, Number(e.target.value) || 500))}
                    className="w-28 bg-transparent text-right text-lg font-mono font-semibold tabular-nums text-card border-b border-card/25 focus:outline-none focus:border-accent"
                  />
                </div>
              </div>

              {/* Bold ETA figures */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-card/10">
                <div>
                  <div className="text-xs font-mono text-card/60">Time</div>
                  <div className="text-2xl md:text-3xl font-semibold font-mono tabular-nums mt-1">
                    {weeksToGoal}w
                  </div>
                </div>
                <div>
                  <div className="text-xs font-mono text-card/60">Months</div>
                  <div className="text-2xl md:text-3xl font-semibold font-mono tabular-nums mt-1">
                    {monthsToGoal}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-mono text-card/60">Daily</div>
                  <div className="text-2xl md:text-3xl font-semibold font-mono tabular-nums mt-1">
                    {formatINR(dailyEquivalent)}
                  </div>
                </div>
              </div>

              {/* Shape timeline bar */}
              <div className="space-y-2">
                <div className="grid grid-cols-10 gap-1.5">
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-2.5 rounded-sm ${i === 0 ? 'bg-accent' : 'bg-card/15'}`}
                    />
                  ))}
                </div>
                <div className="flex justify-between font-mono text-[11px] text-card/60">
                  <span>Start</span>
                  <span>{formatINR(dailyEquivalent)}/day adds up fast</span>
                  <span>Done</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-press h-12 px-4 rounded-xl bg-raised border border-hairline text-ink cursor-pointer"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={handleFinish}
                className="btn-press h-12 px-6 rounded-xl bg-accent hover:bg-accent-hover text-card text-[15px] font-medium flex items-center gap-2 cursor-pointer"
              >
                Start {goalLabel}
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className="max-w-3xl w-full mx-auto flex items-center justify-between text-xs font-mono text-ink-muted">
        <span>Saved locally</span>
        <span>9 habits · zero clutter</span>
      </footer>
    </div>
  )
}
