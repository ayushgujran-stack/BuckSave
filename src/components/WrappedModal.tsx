import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Download, Share2, Sparkles, X } from 'lucide-react'
import { formatINR } from '../data/presets'
import { computeWrappedStats, renderWrappedSharePng } from '../lib/wrapped'
import type { UserProfile } from '../types'

interface Props {
  profile: UserProfile
  onClose: () => void
}

interface SlideTheme {
  bg: string
  accent: string
  particles: string[]
}

const SLIDE_THEMES: SlideTheme[] = [
  {
    bg: 'radial-gradient(circle at 80% 20%, rgba(168, 85, 247, 0.65), transparent 55%), radial-gradient(circle at 18% 82%, rgba(56, 189, 248, 0.55), transparent 55%), linear-gradient(155deg, #0b1026 0%, #1d2671 52%, #4c1d95 100%)',
    accent: '#b8f24d',
    particles: ['#b8f24d', '#38bdf8', '#f472b6', '#facc15', '#ffffff'],
  },
  {
    bg: 'radial-gradient(circle at 22% 24%, rgba(184, 242, 77, 0.58), transparent 52%), radial-gradient(circle at 84% 76%, rgba(16, 185, 129, 0.65), transparent 55%), linear-gradient(155deg, #042117 0%, #065f46 54%, #15803d 100%)',
    accent: '#facc15',
    particles: ['#b8f24d', '#facc15', '#4ade80', '#ffffff', '#38bdf8'],
  },
  {
    bg: 'radial-gradient(circle at 78% 22%, rgba(251, 146, 60, 0.65), transparent 54%), radial-gradient(circle at 16% 80%, rgba(244, 63, 94, 0.68), transparent 55%), linear-gradient(155deg, #2b0610 0%, #9f1239 52%, #c2410c 100%)',
    accent: '#fde047',
    particles: ['#fb923c', '#f43f5e', '#fde047', '#fda4af', '#ffffff'],
  },
  {
    bg: 'radial-gradient(circle at 26% 20%, rgba(232, 121, 249, 0.62), transparent 54%), radial-gradient(circle at 80% 80%, rgba(244, 63, 94, 0.6), transparent 54%), linear-gradient(155deg, #1b0529 0%, #701a75 52%, #be123c 100%)',
    accent: '#38bdf8',
    particles: ['#e879f9', '#38bdf8', '#facc15', '#f43f5e', '#ffffff'],
  },
  {
    bg: 'radial-gradient(circle at 20% 18%, rgba(56, 189, 248, 0.58), transparent 54%), radial-gradient(circle at 82% 84%, rgba(76, 195, 138, 0.6), transparent 54%), linear-gradient(155deg, #061822 0%, #164e63 50%, #3b0764 100%)',
    accent: '#b8f24d',
    particles: ['#b8f24d', '#f43f5e', '#facc15', '#38bdf8', '#c084fc', '#ffffff'],
  },
]

const SLIDE_COUNT = 5
const SLIDE_DURATION_MS = 5200

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vRot: number
  color: string
  alpha: number
  shape: 'circle' | 'pill' | 'diamond' | 'ring'
}

function ParticleCanvas({ slideIndex }: { slideIndex: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const themeRef = useRef(SLIDE_THEMES[slideIndex])
  const particlesRef = useRef<Particle[]>([])

  useEffect(() => {
    themeRef.current = SLIDE_THEMES[slideIndex]
    const canvas = canvasRef.current
    if (!canvas) return
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    const palette = themeRef.current.particles
    const shapes: Particle['shape'][] = ['circle', 'pill', 'diamond', 'ring']

    // Burst fresh particles outward from the center on every slide switch
    const burst: Particle[] = []
    for (let i = 0; i < 36; i++) {
      const angle = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.25
      const speed = 1.6 + Math.random() * 4.4
      burst.push({
        x: w * 0.5,
        y: h * 0.48,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8,
        size: 5 + Math.random() * 11,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.14,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 0.72 + Math.random() * 0.28,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      })
    }

    const existing = particlesRef.current
      .slice(-34)
      .map((p) => ({ ...p, color: palette[Math.floor(Math.random() * palette.length)] }))
    particlesRef.current = [...existing, ...burst]
  }, [slideIndex])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    let rafId = 0
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    // Seed ambient floating particles
    const shapes: Particle['shape'][] = ['circle', 'pill', 'diamond', 'ring']
    const init = () => {
      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      const palette = themeRef.current.particles
      particlesRef.current = Array.from({ length: 44 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.9,
        vy: -0.35 - Math.random() * 0.9,
        size: 4 + Math.random() * 10,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.06,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 0.3 + Math.random() * 0.5,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
      }))
    }
    init()

    const drawParticle = (p: Particle) => {
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.globalAlpha = p.alpha
      ctx.fillStyle = p.color
      ctx.strokeStyle = p.color
      ctx.lineWidth = 2

      if (p.shape === 'circle') {
        ctx.beginPath()
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2)
        ctx.fill()
      } else if (p.shape === 'ring') {
        ctx.beginPath()
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2)
        ctx.stroke()
      } else if (p.shape === 'pill') {
        const w = p.size * 1.9
        const h = p.size * 0.55
        ctx.beginPath()
        ctx.roundRect(-w / 2, -h / 2, w, h, h / 2)
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.moveTo(0, -p.size * 0.85)
        ctx.lineTo(p.size * 0.65, 0)
        ctx.lineTo(0, p.size * 0.85)
        ctx.lineTo(-p.size * 0.65, 0)
        ctx.closePath()
        ctx.fill()
      }
      ctx.restore()
    }

    const renderFrame = () => {
      const w = canvas.clientWidth || window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      ctx.clearRect(0, 0, w, h)

      const list = particlesRef.current
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]
        if (!prefersReduced) {
          p.x += p.vx
          p.y += p.vy
          p.rot += p.vRot
          // Gently damp high burst velocities back to ambient drift
          if (Math.hypot(p.vx, p.vy) > 1.35) {
            p.vx *= 0.965
            p.vy *= 0.965
          }
          // Wrap edges for continuous ambient motion
          if (p.y < -30) p.y = h + 20
          if (p.y > h + 30) p.y = -20
          if (p.x < -30) p.x = w + 20
          if (p.x > w + 30) p.x = -20
        }
        drawParticle(p)
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderFrame)
      }
    }

    renderFrame()
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  )
}

export function WrappedModal({ profile, onClose }: Props) {
  const stats = useMemo(() => computeWrappedStats(profile), [profile])
  const [slide, setSlide] = useState(0)
  const [progress, setProgress] = useState(0)
  const [paused, setPaused] = useState(false)
  const [displaySaved, setDisplaySaved] = useState(0)
  const [shareNote, setShareNote] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const progressRef = useRef(0)

  const theme = SLIDE_THEMES[slide]

  const goNext = useCallback(() => {
    progressRef.current = 0
    setProgress(0)
    setSlide((s) => (s < SLIDE_COUNT - 1 ? s + 1 : s))
  }, [])

  const goPrev = useCallback(() => {
    progressRef.current = 0
    setProgress(0)
    setSlide((s) => (s > 0 ? s - 1 : 0))
  }, [])

  // Auto-advance progress bar per slide
  useEffect(() => {
    if (paused || slide === SLIDE_COUNT - 1) return
    const start = performance.now()
    const baseProgress = progressRef.current
    let rafId = 0

    const tick = (now: number) => {
      const elapsed = now - start
      const next = Math.min(1, baseProgress + elapsed / SLIDE_DURATION_MS)
      progressRef.current = next
      setProgress(next)
      if (next >= 1) {
        progressRef.current = 0
        setProgress(0)
        setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1))
        return
      }
      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [slide, paused])

  // Counting-up rupees on Slide 1 (Total Stacked)
  useEffect(() => {
    if (slide !== 1) return
    const target = stats.savedThisWeek
    const start = performance.now()
    let rafId = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplaySaved(Math.round(target * eased))
      if (t < 1) rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [slide, stats.savedThisWeek])

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') goNext()
      if (e.key === 'ArrowLeft') goPrev()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goNext, goPrev, onClose])

  const downloadBlob = (blob: Blob) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `stackbucks-wrapped-${stats.weekKey}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1500)
  }

  const handleShare = async () => {
    if (sharing) return
    setSharing(true)
    setShareNote(null)
    try {
      const blob = await renderWrappedSharePng(stats)
      if (!blob) {
        setShareNote('Could not generate card.')
        return
      }
      const file = new File([blob], `stackbucks-wrapped-${stats.weekKey}.png`, { type: 'image/png' })
      if (
        typeof navigator !== 'undefined' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] }) &&
        typeof navigator.share === 'function'
      ) {
        await navigator.share({
          files: [file],
          title: 'StackBucks Wrapped',
          text:
            stats.remaining === 0
              ? `I manifested ${stats.goalLabel} with StackBucks.`
              : `Stacked ${formatINR(stats.savedThisWeek)} this week — only ${stats.weeksLeft} wks away from ${stats.goalLabel}.`,
        })
        setShareNote('Ready to post on Stories')
      } else {
        downloadBlob(blob)
        setShareNote('Saved 9:16 PNG for Instagram Stories')
      }
    } catch {
      setShareNote('Share cancelled')
    } finally {
      setSharing(false)
    }
  }

  const handleDownload = async () => {
    if (sharing) return
    setSharing(true)
    try {
      const blob = await renderWrappedSharePng(stats)
      if (blob) {
        downloadBlob(blob)
        setShareNote('Downloaded 1080×1920 Story card')
      }
    } finally {
      setSharing(false)
    }
  }

  // Lock background page scroll while Wrapped is open (prevents mobile rubber-band / overflow)
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="StackBucks Wrapped"
      className="fixed inset-0 z-50 h-dvh w-full max-w-full flex items-center justify-center overflow-hidden overscroll-none select-none text-white touch-pan-y"
      style={{
        background: theme.bg,
        transition: 'background 580ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      onPointerDown={() => setPaused(true)}
      onPointerUp={() => setPaused(false)}
      onPointerLeave={() => setPaused(false)}
    >
      {/* Dynamic Particle Layer */}
      <ParticleCanvas slideIndex={slide} />

      {/* Decorative drifting glow rings */}
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-35 pointer-events-none"
        style={{ backgroundColor: theme.accent, transition: 'background-color 580ms ease' }}
      />

      {/* Story Container (portrait framed on laptop, exact fit on mobile) */}
      <div className="relative z-10 w-full max-w-[440px] h-full sm:h-[92vh] sm:max-h-[820px] sm:rounded-[32px] sm:border sm:border-white/15 sm:shadow-2xl flex flex-col justify-between px-5 sm:px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-7 overflow-hidden backdrop-blur-[2px] min-w-0">
        {/* Top Progress Bars + Header */}
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: SLIDE_COUNT }).map((_, i) => (
              <div key={i} className="h-1 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full rounded-full bg-white origin-left"
                  style={{
                    transform: `scaleX(${i < slide ? 1 : i === slide ? progress : 0})`,
                    transition: i === slide ? 'none' : 'transform 220ms ease',
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4" style={{ color: theme.accent }} strokeWidth={1.75} />
              <span className="text-sm font-semibold tracking-tight">StackBucks Wrapped</span>
              <span className="font-mono text-[11px] text-white/65">{stats.weekKey}</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onClose()
              }}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label="Close StackBucks Wrapped"
              className="btn-press h-8 w-8 rounded-full bg-black/30 border border-white/20 flex items-center justify-center text-white hover:bg-black/50 cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Center Slide Stage */}
        <div
          key={slide}
          className="flex-1 flex flex-col justify-center py-6 animate-rise relative z-20"
        >
          {slide === 0 && (
            <div className="space-y-4 min-w-0">
              <span
                className="inline-block font-mono text-xs font-semibold px-3 py-1 rounded-full bg-black/30 border border-white/20"
                style={{ color: theme.accent }}
              >
                Weekly Drop
              </span>
              <h2 className="text-[clamp(2rem,9.5vw,3rem)] font-bold tracking-[-0.03em] leading-[1.06] break-words">
                Yo {stats.firstName},
                <br />
                your money moved.
              </h2>
              <p className="text-sm sm:text-base text-white/80 max-w-xs">
                Five quick slides on what you saved, what leaked, and how close {stats.goalLabel} really is.
              </p>
            </div>
          )}

          {slide === 1 && (
            <div className="space-y-4 min-w-0">
              <span
                className="inline-block font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: theme.accent }}
              >
                Total stacked
              </span>
              <div className="text-[clamp(2.75rem,13vw,4.5rem)] font-bold font-mono tabular-nums tracking-[-0.04em] leading-none break-all">
                {formatINR(displaySaved)}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <span
                  className="px-3 py-1 rounded-full text-xs font-mono font-semibold text-black"
                  style={{ backgroundColor: theme.accent }}
                >
                  {stats.hitSaveTarget ? 'Cleared target' : 'Grinding'}
                </span>
                <span className="text-sm text-white/80 font-mono tabular-nums">
                  vs {formatINR(stats.weeklySaveTarget)}/wk goal
                </span>
              </div>
            </div>
          )}

          {slide === 2 && (
            <div className="space-y-5">
              <span
                className="inline-block font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: theme.accent }}
              >
                Loudest leak
              </span>
              {stats.topLeak ? (
                <>
                  <h2 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.06]">
                    {stats.topLeak.title}
                  </h2>
                  <div className="rounded-2xl bg-black/30 border border-white/20 p-5 space-y-1">
                    <div className="font-mono text-xs text-white/70">If you keep that pace</div>
                    <div
                      className="text-4xl font-bold font-mono tabular-nums"
                      style={{ color: theme.accent }}
                    >
                      {formatINR(stats.topLeak.yearlyCost)}/yr
                    </div>
                  </div>
                  <p className="text-sm text-white/85">
                    Cut half and send it straight to {stats.goalLabel}.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.06]">
                    Zero repeats.
                  </h2>
                  <p className="text-base text-white/85">
                    No sneaky micro-leaks showed up this week. Clean energy.
                  </p>
                </>
              )}
            </div>
          )}

          {slide === 3 && (
            <div className="space-y-5">
              <span
                className="inline-block font-mono text-xs font-semibold px-3 py-1 rounded-full bg-black/30 border border-white/20"
                style={{ color: theme.accent }}
              >
                {stats.personaTag}
              </span>
              <h2 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.04]">
                {stats.personaTitle}
              </h2>
              <p className="text-base text-white/85">{stats.personaLine}</p>
              <div className="pt-2 flex items-center gap-3">
                <div className="rounded-2xl bg-black/30 border border-white/20 px-4 py-3 font-mono text-lg font-bold tabular-nums">
                  🔥 {stats.streakDays}d
                </div>
                <div className="rounded-2xl bg-black/30 border border-white/20 px-4 py-3 font-mono text-lg font-bold tabular-nums">
                  {stats.pctFunded}% locked
                </div>
              </div>
            </div>
          )}

          {slide === 4 && (
            <div className="space-y-4 min-w-0">
              <span
                className="inline-block font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: theme.accent }}
              >
                Share card
              </span>
              <div className="rounded-3xl bg-black/35 border border-white/25 p-5 sm:p-6 space-y-3.5 min-w-0">
                <div className="text-xs font-mono text-white/70 truncate">{stats.weekKey} · {stats.firstName}</div>
                <div className="text-[clamp(2.5rem,12vw,3.75rem)] font-bold font-mono tabular-nums tracking-[-0.04em] leading-none">
                  {stats.remaining === 0 ? 'Done' : `${stats.weeksLeft} wks`}
                </div>
                <div className="text-base sm:text-lg font-semibold text-white/90 break-words">
                  {stats.remaining === 0
                    ? `${stats.goalLabel} manifested`
                    : `away from ${stats.goalLabel}`}
                </div>
                <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full origin-left"
                    style={{
                      backgroundColor: theme.accent,
                      transform: `scaleX(${Math.max(0.04, stats.pctFunded / 100)})`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs font-mono text-white/75 tabular-nums pt-1">
                  <span>Saved {formatINR(stats.savedThisWeek)}/wk</span>
                  <span>{stats.personaTitle}</span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleShare()
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  disabled={sharing}
                  className="btn-press flex-1 h-12 rounded-2xl text-black font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Share2 className="w-4 h-4" strokeWidth={2} />
                  {sharing ? 'Rendering' : 'Share to Story'}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    void handleDownload()
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  disabled={sharing}
                  aria-label="Download Story PNG"
                  className="btn-press h-12 w-12 rounded-2xl bg-black/35 border border-white/25 text-white flex items-center justify-center cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {shareNote && (
                <p className="text-center font-mono text-xs text-white/85">{shareNote}</p>
              )}
            </div>
          )}
        </div>

        {/* Bottom Prev / Next Controls */}
        <div className="relative z-20 flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              goPrev()
            }}
            onPointerDown={(e) => e.stopPropagation()}
            disabled={slide === 0}
            aria-label="Previous slide"
            className="btn-press h-10 w-10 rounded-full bg-black/30 border border-white/20 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
          </button>

          <span className="font-mono text-xs text-white/70 tabular-nums">
            {slide + 1} / {SLIDE_COUNT}
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (slide === SLIDE_COUNT - 1) onClose()
              else goNext()
            }}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label={slide === SLIDE_COUNT - 1 ? 'Done' : 'Next slide'}
            className="btn-press h-10 px-4 rounded-full bg-white text-black text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            {slide === SLIDE_COUNT - 1 ? 'Done' : 'Next'}
            {slide < SLIDE_COUNT - 1 && <ChevronRight className="w-4 h-4" strokeWidth={2} />}
          </button>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : null
}
