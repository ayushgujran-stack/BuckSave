import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, MessageSquare, Trash2 } from 'lucide-react'
import { GOAL_PRESETS, estimateGoalCost, formatINR } from '../data/presets'
import type { GoalPreset, UserProfile } from '../types'
import { GoalIcon } from './GoalIcon'

interface OnboardingPayload {
  name: string
  goalLabel: string
  goalId: string
  goalIcon: GoalPreset['icon']
  goalTarget: number
  weeklyWasteEstimate: number
  weeklySaveTarget: number
}

interface Props {
  existingProfiles: UserProfile[]
  onSelectProfile: (id: string) => void
  onDeleteProfile: (id: string) => void
  onStartDemo: () => void
  onComplete: (data: OnboardingPayload) => void
}

export function Onboarding({
  existingProfiles,
  onSelectProfile,
  onDeleteProfile,
  onStartDemo,
  onComplete,
}: Props) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
  const [name, setName] = useState('')
  const [selectedGoal, setSelectedGoal] = useState<GoalPreset>(GOAL_PRESETS[0])
  const [goalMode, setGoalMode] = useState<'preset' | 'custom'>('preset')
  const [customText, setCustomText] = useState('')
  const [goalTarget, setGoalTarget] = useState(GOAL_PRESETS[0].estimatedCost)
  const [targetDraft, setTargetDraft] = useState(String(GOAL_PRESETS[0].estimatedCost))
  const [weeklyWaste, setWeeklyWaste] = useState(800)

  const [displayWeeks, setDisplayWeeks] = useState(0)
  const [revealWeeks, setRevealWeeks] = useState(0)
  const [showRevealCaption, setShowRevealCaption] = useState(false)
  const [leavingReveal, setLeavingReveal] = useState(false)
  const pendingPayloadRef = useRef<OnboardingPayload | null>(null)
  const completedRef = useRef(false)
  const leaveTimerRef = useRef<number | null>(null)

  const trimmedName = name.trim()
  const firstName = trimmedName.split(' ')[0] || 'friend'
  const customPreview = customText.trim() ? estimateGoalCost(customText) : null
  const isCustomActive = goalMode === 'custom' && Boolean(customText.trim())

  const goalLabel = isCustomActive && customPreview ? customPreview.label : selectedGoal.label
  const goalIcon: GoalPreset['icon'] = isCustomActive ? 'sparkles' : selectedGoal.icon

  const finishOnboarding = useCallback(() => {
    if (completedRef.current) return
    const payload = pendingPayloadRef.current
    if (!payload) return
    completedRef.current = true
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      onComplete(payload)
      return
    }
    setLeavingReveal(true)
    leaveTimerRef.current = window.setTimeout(() => {
      onComplete(payload)
    }, 480)
  }, [onComplete])

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (step !== 4) return

    const target = revealWeeks
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let rafId = 0
    if (prefersReduced) {
      rafId = requestAnimationFrame(() => setDisplayWeeks(target))
    } else {
      const duration = 1100
      const start = performance.now()
      const tick = (now: number) => {
        const elapsed = now - start
        const progress = Math.min(1, elapsed / duration)
        const eased = 1 - Math.pow(1 - progress, 3)
        setDisplayWeeks(Math.round(eased * target))
        if (progress < 1) {
          rafId = requestAnimationFrame(tick)
        }
      }
      rafId = requestAnimationFrame(tick)
    }

    const captionTimer = window.setTimeout(() => {
      setShowRevealCaption(true)
    }, prefersReduced ? 100 : 1150)

    const timerId = window.setTimeout(() => {
      finishOnboarding()
    }, 3000)

    return () => {
      cancelAnimationFrame(rafId)
      window.clearTimeout(captionTimer)
      window.clearTimeout(timerId)
    }
  }, [step, revealWeeks, finishOnboarding])

  const handlePickPreset = (preset: GoalPreset) => {
    setGoalMode('preset')
    setSelectedGoal(preset)
    setGoalTarget(preset.estimatedCost)
    setTargetDraft(String(preset.estimatedCost))
    setWeeklyWaste(Math.max(300, Math.min(3500, preset.defaultWeeklySave)))
  }

  const handleCustomChange = (val: string) => {
    setCustomText(val)
    setGoalMode(val.trim() ? 'custom' : 'preset')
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

  const handleStartReveal = () => {
    const parsed = Number(targetDraft)
    const finalTarget = Number.isFinite(parsed) ? Math.max(500, Math.round(parsed)) : goalTarget
    const computedWeeks = Math.max(1, Math.ceil(finalTarget / Math.max(100, weeklyWaste)))
    completedRef.current = false
    pendingPayloadRef.current = {
      name: trimmedName || 'Alex',
      goalLabel,
      goalId: isCustomActive ? 'custom' : selectedGoal.id,
      goalIcon,
      goalTarget: finalTarget,
      weeklyWasteEstimate: weeklyWaste,
      weeklySaveTarget: weeklyWaste,
    }
    setGoalTarget(finalTarget)
    setRevealWeeks(computedWeeks)
    setDisplayWeeks(0)
    setShowRevealCaption(false)
    setLeavingReveal(false)
    setStep(4)
  }

  if (step === 4) {
    return (
      <div
        role="button"
        tabIndex={0}
        onClick={finishOnboarding}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            finishOnboarding()
          }
        }}
        aria-label={`Estimated ${revealWeeks} weeks till your ${goalLabel} hits. Tap to continue.`}
        className="min-h-dvh bg-canvas flex flex-col items-center justify-center px-6 cursor-pointer select-none"
      >
        <div
          style={{
            opacity: leavingReveal ? 0 : 1,
            transform: leavingReveal ? 'translateY(-18px) scale(0.96)' : 'translateY(0) scale(1)',
            transition:
              'opacity 460ms cubic-bezier(0.22, 1, 0.36, 1), transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="flex flex-col items-center text-center will-change-transform"
        >
          <div
            style={{
              transform: showRevealCaption ? 'translateY(-14px)' : 'translateY(10px)',
              transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="flex flex-col items-center"
          >
            <div className="text-7xl sm:text-8xl md:text-[112px] font-semibold font-mono tabular-nums tracking-[-0.04em] leading-none text-ink">
              {displayWeeks}
            </div>
            <div className="mt-3 text-sm sm:text-base font-medium tracking-wide text-ink-secondary">
              {revealWeeks === 1 ? 'week' : 'weeks'}
            </div>
          </div>

          <p
            style={{
              opacity: showRevealCaption ? 1 : 0,
              transform: showRevealCaption ? 'translateY(0)' : 'translateY(12px)',
              transition:
                'opacity 460ms cubic-bezier(0.22, 1, 0.36, 1), transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="mt-1 text-base sm:text-lg font-medium text-ink-muted"
          >
            {revealWeeks <= 4 ? (
              <>
                till your <span className="font-semibold text-ink">{goalLabel}</span> drops
              </>
            ) : (
              <>
                till your <span className="font-semibold text-ink">{goalLabel}</span> hits
              </>
            )}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-canvas flex flex-col px-4 py-5 sm:px-6 sm:py-8 md:px-12 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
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

      <main className="flex-1 flex flex-col justify-center max-w-4xl w-full mx-auto my-8 md:my-10 animate-rise min-w-0" key={step}>
        {step === 1 && (
          <div className="space-y-8">
            <div className="space-y-3">
              <p className="font-mono text-xs text-ink-muted">01</p>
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
                placeholder="First name"
                autoFocus
                className="w-full h-14 px-5 rounded-xl bg-card border border-hairline-strong text-lg font-medium text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!trimmedName}
                onClick={() => setStep(2)}
                className="btn-press h-12 px-5 sm:px-6 rounded-xl bg-ink text-canvas text-[15px] font-medium flex items-center justify-center gap-2 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
              >
                Continue
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={onStartDemo}
                className="btn-press h-12 px-5 rounded-xl bg-raised border border-hairline text-[15px] font-medium text-ink hover:border-hairline-strong cursor-pointer flex items-center justify-center"
              >
                Peep demo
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
              <p className="font-mono text-xs text-ink-muted">02</p>
              <h2 className="text-3xl md:text-5xl font-semibold tracking-[-0.025em] leading-[1.08] text-ink">
                Yo {firstName},
                <br />
                what&apos;s the flex
              </h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
              {GOAL_PRESETS.map((preset) => {
                const active = goalMode === 'preset' && selectedGoal.id === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePickPreset(preset)}
                    className={`btn-press p-4 sm:p-6 rounded-2xl border text-center flex flex-col items-center justify-center gap-3 sm:gap-4 min-h-[116px] sm:min-h-[156px] cursor-pointer min-w-0 ${
                      active
                        ? 'bg-ink text-canvas border-ink'
                        : 'bg-card text-ink border-hairline hover:border-hairline-strong'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                        active ? 'bg-accent text-canvas' : 'bg-raised text-ink-secondary'
                      }`}
                    >
                      <GoalIcon icon={preset.icon} className="w-6 h-6" />
                    </div>
                    <div className="text-[15px] sm:text-[17px] font-semibold tracking-tight truncate max-w-full">
                      {preset.label}
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="p-2 rounded-2xl bg-card border border-hairline focus-within:border-hairline-strong flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-raised flex items-center justify-center shrink-0 text-ink-muted">
                <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <input
                type="text"
                value={customText}
                onChange={(e) => handleCustomChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && manifestCustomAndAdvance()}
                placeholder="Or drop your own goal"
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

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="btn-press h-12 w-12 sm:w-auto sm:px-4 rounded-xl bg-raised border border-hairline text-ink hover:border-hairline-strong cursor-pointer flex items-center justify-center shrink-0"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={handleStep2Next}
                className="btn-press flex-1 sm:flex-none h-12 px-6 rounded-xl bg-ink text-canvas text-[15px] font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                Next
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8 max-w-2xl">
            <div className="space-y-2">
              <p className="font-mono text-xs text-ink-muted">03</p>
              <h2 className="text-3xl md:text-5xl font-semibold tracking-[-0.025em] leading-[1.08] text-ink">
                Real talk, {firstName}.
                <br />
                Weekly burn?
              </h2>
            </div>

            <div className="space-y-4">
              <div className="p-5 sm:p-6 rounded-2xl bg-card border border-hairline space-y-5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm font-medium text-ink-secondary">
                    Gone every week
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

              <div className="p-5 sm:p-6 rounded-2xl bg-card border border-hairline-strong flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-ink-muted">Estimated cost</div>
                  <div className="text-3xl md:text-4xl font-semibold font-mono tabular-nums text-ink">
                    {formatINR(goalTarget)}
                  </div>
                </div>
                <div className="text-right">
                  <label htmlFor="goal-target-input" className="block text-xs font-mono text-ink-muted">
                    Adjust (₹)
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
                    className="w-32 mt-1 bg-transparent text-right text-lg font-mono font-semibold tabular-nums text-ink border-b border-hairline-strong focus:outline-none focus:border-accent"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="btn-press h-12 w-12 sm:w-auto sm:px-4 rounded-xl bg-raised border border-hairline text-ink hover:border-hairline-strong cursor-pointer flex items-center justify-center shrink-0"
                aria-label="Back"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={handleStartReveal}
                className="btn-press flex-1 sm:flex-none h-12 px-6 rounded-xl bg-accent hover:bg-accent-hover text-canvas text-[15px] font-medium flex items-center justify-center gap-2 cursor-pointer"
              >
                Lock in {goalLabel}
                <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
