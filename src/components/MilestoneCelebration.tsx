import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Award, Sparkles, Trophy, X } from 'lucide-react'
import { formatINR } from '../data/presets'
import { detectAllLeaks } from '../lib/coachEngine'
import type { ExpenseCategory, UserProfile } from '../types'

export type MilestoneValue = 25 | 50 | 75 | 100

interface Props {
  profile: UserProfile
  milestone: MilestoneValue
  onClose: () => void
}

interface ConfettiParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  rotation: number
  vr: number
  shape: 'rect' | 'circle' | 'diamond'
  life: number
  maxLife: number
  gravity: number
}

const MILESTONE_CONFIG: Record<
  MilestoneValue,
  {
    eyebrow: string
    headline: (firstName: string, goalLabel: string) => string
    subline: (goalLabel: string, remaining: number) => string
    gradient: string
    accent: string
    colors: string[]
    burstCount: number
    waves: number
    cta: string
  }
> = {
  25: {
    eyebrow: 'Quarter locked',
    headline: (name) => `Yo ${name}, 25% done`,
    subline: (goal, rem) => `Momentum is real. ${formatINR(rem)} left till ${goal} hits.`,
    gradient: 'from-[#064e3b] via-[#065f46] to-[#111827]',
    accent: '#4CC38A',
    colors: ['#4CC38A', '#84cc16', '#34d399', '#a7f3d0', '#ffffff'],
    burstCount: 70,
    waves: 1,
    cta: 'Keep stacking',
  },
  50: {
    eyebrow: 'Halfway flex',
    headline: (name) => `Halfway there, ${name}`,
    subline: (goal, rem) => `You already built the habit. Only ${formatINR(rem)} left for ${goal}.`,
    gradient: 'from-[#0c4a6e] via-[#0f766e] to-[#111827]',
    accent: '#38bdf8',
    colors: ['#38bdf8', '#2dd4bf', '#4CC38A', '#a5f3fc', '#fde047', '#ffffff'],
    burstCount: 95,
    waves: 2,
    cta: 'Push past 50%',
  },
  75: {
    eyebrow: 'Final stretch',
    headline: (name) => `Three-quarters locked, ${name}`,
    subline: (goal, rem) => `Finish line in sight — just ${formatINR(rem)} left till ${goal}.`,
    gradient: 'from-[#4c1d95] via-[#7e22ce] to-[#111827]',
    accent: '#c084fc',
    colors: ['#c084fc', '#f472b6', '#fbbf24', '#38bdf8', '#4CC38A', '#ffffff'],
    burstCount: 120,
    waves: 2,
    cta: 'Finish strong',
  },
  100: {
    eyebrow: 'Goal manifested',
    headline: (name, goal) => `${name}, you manifested ${goal}`,
    subline: () => 'Every tiny skip and quiet win stacked up into this moment.',
    gradient: 'from-[#831843] via-[#4c1d95] to-[#064e3b]',
    accent: '#fde047',
    colors: [
      '#fde047',
      '#fb7185',
      '#4CC38A',
      '#38bdf8',
      '#c084fc',
      '#f97316',
      '#a3e635',
      '#ffffff',
    ],
    burstCount: 130,
    waves: 4,
    cta: 'Victory lap',
  },
}

function buildVictorySummary(profile: UserProfile): {
  note: string
  goodHighlight: string
  badHighlight: string
  saveCount: number
} {
  const firstName = profile.name.trim().split(/\s+/)[0] || 'friend'
  const saves = profile.transactions.filter((t) => t.type === 'save')
  const spends = profile.transactions.filter((t) => t.type === 'spend')

  // Find biggest win (largest save or top skipped item)
  let topSaveLabel = ''
  if (saves.length > 0) {
    const bestSave = [...saves].sort((a, b) => b.amount - a.amount)[0]
    const clean = bestSave.title.trim()
    topSaveLabel = /^skipped\s+/i.test(clean)
      ? clean.replace(/^skipped\s+/i, 'skipping ').toLowerCase()
      : clean.toLowerCase() === 'quick save'
      ? `logging ${saves.length} smart ${saves.length === 1 ? 'save' : 'saves'}`
      : `stashing ${formatINR(bestSave.amount)} via ${clean.toLowerCase()}`
  } else {
    topSaveLabel = 'staying locked in on your goal'
  }

  // Find biggest obstacle / spend category navigated
  const leaks = detectAllLeaks(profile)
  const catTotals = new Map<ExpenseCategory, number>()
  for (const tx of spends) {
    catTotals.set(tx.category, (catTotals.get(tx.category) || 0) + tx.amount)
  }
  const topCat = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1])[0]

  let badLabel = 'impulse spends along the way'
  if (leaks.length > 0) {
    badLabel = `recurring ${leaks[0].title.toLowerCase()} leaks`
  } else if (topCat) {
    badLabel = `${topCat[0]} spends (${formatINR(topCat[1])})`
  }

  const streakPart =
    profile.streakDays >= 2 ? ` on a ${profile.streakDays}d streak` : ''

  const note = `Yo ${firstName}, you pulled off ${profile.goalLabel} by ${topSaveLabel}${streakPart}, while surviving ${badLabel} without losing sight of the win.`

  return {
    note,
    goodHighlight: topSaveLabel.charAt(0).toUpperCase() + topSaveLabel.slice(1),
    badHighlight: badLabel.charAt(0).toUpperCase() + badLabel.slice(1),
    saveCount: saves.length,
  }
}

export function MilestoneCelebration({ profile, milestone, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cfg = MILESTONE_CONFIG[milestone]
  const firstName = profile.name.trim().split(/\s+/)[0] || 'friend'
  const remaining = Math.max(0, profile.goalTarget - profile.savedTotal)
  const isFullGoal = milestone === 100

  const victory = useMemo(() => buildVictorySummary(profile), [profile])

  // Lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // Keyboard Escape to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // 60fps canvas confetti burst engine
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const particles: ConfettiParticle[] = []
    const shapes: ConfettiParticle['shape'][] = ['rect', 'circle', 'diamond']

    const spawnBurst = (cx: number, cy: number, count: number, spread = 1) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = (3 + Math.random() * (isFullGoal ? 10 : 8)) * spread
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (isFullGoal ? 4.2 : 3.2),
          size: 4 + Math.random() * (isFullGoal ? 6 : 4.5),
          color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
          rotation: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 0.28,
          shape: shapes[Math.floor(Math.random() * shapes.length)],
          life: 0,
          maxLife: 110 + Math.random() * (isFullGoal ? 90 : 50),
          gravity: 0.14 + Math.random() * 0.08,
        })
      }
    }

    // Wave 1 immediate burst
    if (isFullGoal) {
      spawnBurst(width * 0.25, height * 0.35, Math.round(cfg.burstCount * 0.55), 1.05)
      spawnBurst(width * 0.75, height * 0.35, Math.round(cfg.burstCount * 0.55), 1.05)
      spawnBurst(width * 0.5, height * 0.25, Math.round(cfg.burstCount * 0.7), 1.15)
    } else {
      spawnBurst(width * 0.5, height * 0.38, cfg.burstCount, 1.0)
    }

    const timers: number[] = []
    for (let w = 1; w < cfg.waves; w++) {
      timers.push(
        window.setTimeout(() => {
          const rx = width * (0.2 + Math.random() * 0.6)
          const ry = height * (0.18 + Math.random() * 0.28)
          spawnBurst(rx, ry, Math.round(cfg.burstCount * 0.65), 1.0)
        }, w * 650),
      )
    }

    let rafId = 0
    const tick = () => {
      ctx.clearRect(0, 0, width, height)

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.life += 1
        if (p.life >= p.maxLife || p.y > height + 40) {
          particles.splice(i, 1)
          continue
        }
        p.vx *= 0.99
        p.vy += p.gravity
        p.x += p.vx
        p.y += p.vy
        p.rotation += p.vr

        const fade = Math.max(0, 1 - Math.max(0, p.life - p.maxLife * 0.65) / (p.maxLife * 0.35))
        ctx.save()
        ctx.globalAlpha = fade
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.fillStyle = p.color

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7)
        } else if (p.shape === 'diamond') {
          ctx.beginPath()
          ctx.moveTo(0, -p.size * 0.7)
          ctx.lineTo(p.size * 0.55, 0)
          ctx.lineTo(0, p.size * 0.7)
          ctx.lineTo(-p.size * 0.55, 0)
          ctx.closePath()
          ctx.fill()
        } else {
          ctx.beginPath()
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [cfg.burstCount, cfg.colors, cfg.waves, isFullGoal])

  const Icon = isFullGoal ? Trophy : milestone === 75 ? Award : Sparkles

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${milestone}% milestone celebration`}
      className="fixed inset-0 z-50 h-dvh w-full max-w-full overscroll-none bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative z-10 w-full ${
          isFullGoal ? 'max-w-lg' : 'max-w-sm'
        } rounded-3xl bg-gradient-to-br ${cfg.gradient} border border-white/20 p-6 sm:p-8 shadow-2xl text-center space-y-5 animate-rise`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration"
          className="absolute top-4 right-4 h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" strokeWidth={2} />
        </button>

        {/* Emblem */}
        <div
          className={`mx-auto flex items-center justify-center rounded-2xl border border-white/25 bg-white/10 ${
            isFullGoal ? 'w-16 h-16' : 'w-14 h-14'
          }`}
          style={{ boxShadow: `0 0 36px ${cfg.accent}55` }}
        >
          <Icon
            className={isFullGoal ? 'w-8 h-8' : 'w-7 h-7'}
            style={{ color: cfg.accent }}
            strokeWidth={1.8}
          />
        </div>

        {/* Big Milestone Number */}
        <div className="space-y-1.5">
          <p
            className="font-mono text-xs uppercase tracking-[0.18em] font-semibold"
            style={{ color: cfg.accent }}
          >
            {cfg.eyebrow}
          </p>
          <div
            className={`font-mono font-bold tabular-nums text-white leading-none ${
              isFullGoal ? 'text-6xl sm:text-7xl' : 'text-5xl sm:text-6xl'
            }`}
          >
            {milestone}%
          </div>
          <h2
            className={`font-semibold tracking-tight text-white pt-1 ${
              isFullGoal ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
            }`}
          >
            {cfg.headline(firstName, profile.goalLabel)}
          </h2>
          <p className="text-sm text-white/80 leading-relaxed">
            {cfg.subline(profile.goalLabel, remaining)}
          </p>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${milestone}%`,
              backgroundColor: cfg.accent,
            }}
          />
        </div>

        {/* 100% Personalized One-Sentence Victory Note */}
        {isFullGoal && (
          <div className="rounded-2xl bg-black/30 border border-white/15 p-4 text-left space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-white/60">
              Victory note
            </p>
            <p className="text-sm sm:text-[15px] leading-relaxed text-white font-medium">
              {victory.note}
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
                <span className="block font-mono text-[10px] text-emerald-300">Best move</span>
                <span className="text-xs text-white/90 line-clamp-2">{victory.goodHighlight}</span>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 p-2.5">
                <span className="block font-mono text-[10px] text-rose-300">Survived</span>
                <span className="text-xs text-white/90 line-clamp-2">{victory.badHighlight}</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-mono text-white/75 pt-1 border-t border-white/10">
              <span>{formatINR(profile.savedTotal)} stacked</span>
              <span>{victory.saveCount} smart {victory.saveCount === 1 ? 'save' : 'saves'}</span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="btn-press w-full h-12 rounded-2xl bg-white text-black text-sm font-semibold cursor-pointer hover:bg-white/90 transition-colors"
        >
          {cfg.cta}
        </button>
      </div>
    </div>,
    document.body,
  )
}
