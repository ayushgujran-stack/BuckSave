import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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

// Strictly monochrome + StackBucks accent green (#4CC38A)
const PALETTE = ['#4CC38A', '#4CC38A', '#86efac', '#ffffff', '#e4e4e7', '#71717a']

const MILESTONE_CONFIG: Record<
  MilestoneValue,
  {
    label: (goalLabel: string) => string
    burstCount: number
    waves: number
    cta: string
  }
> = {
  25: {
    label: () => 'Quarter locked',
    burstCount: 55,
    waves: 1,
    cta: 'Keep going',
  },
  50: {
    label: () => 'Halfway there',
    burstCount: 75,
    waves: 2,
    cta: 'Keep going',
  },
  75: {
    label: () => 'Almost there',
    burstCount: 95,
    waves: 2,
    cta: 'Keep going',
  },
  100: {
    label: (goal) => `${goal} manifested`,
    burstCount: 115,
    waves: 4,
    cta: 'Done',
  },
}

function buildVictoryNote(profile: UserProfile): string {
  const firstName = profile.name.trim().split(/\s+/)[0] || 'friend'
  const saves = profile.transactions.filter((t) => t.type === 'save')
  const spends = profile.transactions.filter((t) => t.type === 'spend')

  let goodPart = 'staying locked in on your goal'
  if (saves.length > 0) {
    const bestSave = [...saves].sort((a, b) => b.amount - a.amount)[0]
    const clean = bestSave.title.trim()
    goodPart = /^skipped\s+/i.test(clean)
      ? clean.replace(/^skipped\s+/i, 'skipping ').toLowerCase()
      : clean.toLowerCase() === 'quick save'
      ? `logging ${saves.length} smart ${saves.length === 1 ? 'save' : 'saves'}`
      : `stashing ${formatINR(bestSave.amount)} via ${clean.toLowerCase()}`
  }

  const leaks = detectAllLeaks(profile)
  const catTotals = new Map<ExpenseCategory, number>()
  for (const tx of spends) {
    catTotals.set(tx.category, (catTotals.get(tx.category) || 0) + tx.amount)
  }
  const topCat = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1])[0]

  let badPart = 'impulse spends along the way'
  if (leaks.length > 0) {
    badPart = `recurring ${leaks[0].title.toLowerCase()} leaks`
  } else if (topCat) {
    badPart = `${topCat[0]} spends (${formatINR(topCat[1])})`
  }

  const streakPart = profile.streakDays >= 2 ? ` on a ${profile.streakDays}d streak` : ''
  return `Yo ${firstName}, you pulled off ${profile.goalLabel} by ${goodPart}${streakPart}, while navigating ${badPart} without losing sight of the win.`
}

export function MilestoneCelebration({ profile, milestone, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const cfg = MILESTONE_CONFIG[milestone]
  const isFullGoal = milestone === 100
  const victoryNote = useMemo(() => buildVictoryNote(profile), [profile])

  const [blurred, setBlurred] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [closing, setClosing] = useState(false)
  const closingRef = useRef(false)
  const closeTimerRef = useRef<number | null>(null)

  const handleClose = useCallback(() => {
    if (closingRef.current) return
    closingRef.current = true
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      onClose()
      return
    }
    setClosing(true)
    setRevealed(false)
    setBlurred(false)
    closeTimerRef.current = window.setTimeout(onClose, 300)
  }, [onClose])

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
      if (e.key === 'Escape') handleClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleClose])

  // Choreographed sequence: blur backdrop first (350ms), then confetti + text reveal
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let rafId = 0
    let revealTimer = 0
    let resizeHandler: (() => void) | null = null
    const waveTimers: number[] = []

    const blurRaf = requestAnimationFrame(() => {
      setBlurred(true)
    })

    const startConfetti = () => {
      if (prefersReduced) return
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
      resizeHandler = resize
      window.addEventListener('resize', resize)

      const particles: ConfettiParticle[] = []
      const shapes: ConfettiParticle['shape'][] = ['rect', 'circle', 'diamond']

      const spawnBurst = (cx: number, cy: number, count: number, spread = 1) => {
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2
          const speed = (2.8 + Math.random() * (isFullGoal ? 9.5 : 7.5)) * spread
          particles.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - (isFullGoal ? 3.8 : 2.8),
            size: 3.5 + Math.random() * (isFullGoal ? 5.5 : 4),
            color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
            rotation: Math.random() * Math.PI * 2,
            vr: (Math.random() - 0.5) * 0.24,
            shape: shapes[Math.floor(Math.random() * shapes.length)],
            life: 0,
            maxLife: 110 + Math.random() * (isFullGoal ? 85 : 45),
            gravity: 0.13 + Math.random() * 0.07,
          })
        }
      }

      if (isFullGoal) {
        spawnBurst(width * 0.26, height * 0.38, Math.round(cfg.burstCount * 0.55), 1.05)
        spawnBurst(width * 0.74, height * 0.38, Math.round(cfg.burstCount * 0.55), 1.05)
        spawnBurst(width * 0.5, height * 0.28, Math.round(cfg.burstCount * 0.65), 1.1)
      } else {
        spawnBurst(width * 0.5, height * 0.4, cfg.burstCount, 1.0)
      }

      for (let w = 1; w < cfg.waves; w++) {
        waveTimers.push(
          window.setTimeout(() => {
            const rx = width * (0.22 + Math.random() * 0.56)
            const ry = height * (0.2 + Math.random() * 0.26)
            spawnBurst(rx, ry, Math.round(cfg.burstCount * 0.6), 1.0)
          }, w * 650),
        )
      }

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

          const fade = Math.max(0, 1 - Math.max(0, p.life - p.maxLife * 0.62) / (p.maxLife * 0.38))
          ctx.save()
          ctx.globalAlpha = fade
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rotation)
          ctx.fillStyle = p.color

          if (p.shape === 'rect') {
            ctx.fillRect(-p.size * 0.65, -p.size * 0.28, p.size * 1.3, p.size * 0.56)
          } else if (p.shape === 'diamond') {
            ctx.beginPath()
            ctx.moveTo(0, -p.size * 0.65)
            ctx.lineTo(p.size * 0.5, 0)
            ctx.lineTo(0, p.size * 0.65)
            ctx.lineTo(-p.size * 0.5, 0)
            ctx.closePath()
            ctx.fill()
          } else {
            ctx.beginPath()
            ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.restore()
        }
        if (particles.length > 0) {
          rafId = requestAnimationFrame(tick)
        }
      }
      rafId = requestAnimationFrame(tick)
    }

    revealTimer = window.setTimeout(
      () => {
        setRevealed(true)
        startConfetti()
      },
      prefersReduced ? 20 : 350,
    )

    return () => {
      cancelAnimationFrame(blurRaf)
      cancelAnimationFrame(rafId)
      window.clearTimeout(revealTimer)
      waveTimers.forEach((t) => window.clearTimeout(t))
      if (resizeHandler) window.removeEventListener('resize', resizeHandler)
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current)
    }
  }, [cfg.burstCount, cfg.waves, isFullGoal])

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${milestone}% milestone`}
      onClick={handleClose}
      style={{
        backgroundColor: blurred ? 'rgba(9, 9, 11, 0.72)' : 'rgba(9, 9, 11, 0)',
        backdropFilter: blurred ? 'blur(14px)' : 'blur(0px)',
        WebkitBackdropFilter: blurred ? 'blur(14px)' : 'blur(0px)',
        transition:
          'background-color 350ms cubic-bezier(0.22, 1, 0.36, 1), backdrop-filter 350ms cubic-bezier(0.22, 1, 0.36, 1), -webkit-backdrop-filter 350ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className="fixed inset-0 z-50 h-dvh w-full max-w-full overscroll-none flex items-center justify-center p-6 cursor-pointer select-none"
    >
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-0"
        aria-hidden="true"
      />

      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          opacity: revealed && !closing ? 1 : 0,
          transform: revealed && !closing ? 'translateY(0) scale(1)' : 'translateY(16px) scale(0.97)',
          transition:
            'opacity 460ms cubic-bezier(0.22, 1, 0.36, 1), transform 500ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`relative z-10 w-full ${
          isFullGoal ? 'max-w-lg' : 'max-w-sm'
        } text-center flex flex-col items-center gap-4 will-change-transform`}
      >
        <div
          className={`font-mono font-semibold tabular-nums tracking-[-0.05em] leading-none text-white ${
            isFullGoal ? 'text-7xl sm:text-8xl md:text-[108px]' : 'text-7xl sm:text-8xl'
          }`}
        >
          {milestone}
          <span className="text-accent">%</span>
        </div>

        <p className="text-lg sm:text-2xl font-medium tracking-tight text-white/95">
          {cfg.label(profile.goalLabel)}
        </p>

        {isFullGoal && (
          <p className="text-sm sm:text-base leading-relaxed text-zinc-300 max-w-md pt-1">
            {victoryNote}
          </p>
        )}

        <button
          type="button"
          onClick={handleClose}
          className="btn-press mt-3 h-10 px-6 rounded-full bg-accent hover:bg-accent-hover text-canvas text-xs font-semibold tracking-wide cursor-pointer transition-colors"
        >
          {cfg.cta}
        </button>
      </div>
    </div>,
    document.body,
  )
}
