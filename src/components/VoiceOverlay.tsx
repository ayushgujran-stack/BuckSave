import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUp, Keyboard, Mic, MicOff, X } from 'lucide-react'

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  resultIndex?: number
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives?: number
  onresult: ((e: SpeechRecognitionEventLike) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onstart: (() => void) | null
  onsoundstart: (() => void) | null
  onspeechstart: (() => void) | null
  onspeechend: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
}

interface Props {
  onClose: () => void
  onCommitTranscript: (text: string) => void
}

type VoiceStatus = 'listening' | 'paused' | 'unsupported' | 'denied' | 'error'

export function VoiceOverlay({ onClose, onCommitTranscript }: Props) {
  const [transcript, setTranscript] = useState('')
  const [status, setStatus] = useState<VoiceStatus>('listening')
  const [errorNote, setErrorNote] = useState<string | null>(null)
  const [level, setLevel] = useState(0) // 0..1 smoothed voice amplitude
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [showTyping, setShowTyping] = useState(false)
  const [typedText, setTypedText] = useState('')

  const committedRef = useRef('')
  const transcriptRef = useRef('')
  const smoothLevelRef = useRef(0)
  const pulsePhaseRef = useRef(0)
  const speakingRef = useRef(false)
  const finalSentRef = useRef(false)
  const shouldKeepListeningRef = useRef(true)

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const rafRef = useRef(0)
  const restartTimerRef = useRef(0)

  const stopAudioVisuals = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close().catch(() => undefined)
    }
    audioCtxRef.current = null
  }, [])

  const stopEverything = useCallback(() => {
    shouldKeepListeningRef.current = false
    if (restartTimerRef.current) {
      window.clearTimeout(restartTimerRef.current)
      restartTimerRef.current = 0
    }
    stopAudioVisuals()
    try {
      recognitionRef.current?.abort()
    } catch {
      // ignore
    }
    recognitionRef.current = null
  }, [stopAudioVisuals])

  const commitText = useCallback(
    (raw: string) => {
      if (finalSentRef.current) return
      const clean = raw.trim()
      if (!clean) return
      finalSentRef.current = true
      stopEverything()
      onCommitTranscript(clean)
    },
    [onCommitTranscript, stopEverything],
  )

  const handleSend = useCallback(() => {
    const clean = (showTyping ? typedText : transcriptRef.current).trim()
    if (clean) {
      commitText(clean)
    } else {
      stopEverything()
      onClose()
    }
  }, [commitText, onClose, showTyping, stopEverything, typedText])

  const handleCancel = useCallback(() => {
    finalSentRef.current = true
    stopEverything()
    onClose()
  }, [onClose, stopEverything])

  const startDesktopAudioAnalyser = useCallback(async () => {
    // On mobile (iOS Safari / Android Chrome), holding getUserMedia alongside SpeechRecognition
    // locks the hardware mic and breaks transcription — only attach analyser on desktop.
    if (isMobileBrowser() || !navigator.mediaDevices?.getUserMedia) return
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!shouldKeepListeningRef.current) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      streamRef.current = stream
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return

      const ctx = new AudioCtx()
      audioCtxRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.82
      source.connect(analyser)

      const timeData = new Uint8Array(analyser.fftSize)
      const tick = () => {
        if (!shouldKeepListeningRef.current) return
        analyser.getByteTimeDomainData(timeData)
        let sumSq = 0
        for (let i = 0; i < timeData.length; i++) {
          const norm = (timeData[i] - 128) / 128
          sumSq += norm * norm
        }
        const rms = Math.sqrt(sumSq / timeData.length)
        const raw = Math.min(1, Math.max(0, (rms - 0.012) * 5.2))
        const factor = raw > smoothLevelRef.current ? 0.34 : 0.14
        smoothLevelRef.current += (raw - smoothLevelRef.current) * factor
        setLevel(smoothLevelRef.current)
        setIsSpeaking(smoothLevelRef.current > 0.08)
        rafRef.current = requestAnimationFrame(tick)
      }
      rafRef.current = requestAnimationFrame(tick)
    } catch {
      // Desktop mic analyser is optional; SpeechRecognition still drives the overlay.
    }
  }, [])

  const startMobileOrbPulse = useCallback(() => {
    const tick = () => {
      if (!shouldKeepListeningRef.current) return
      pulsePhaseRef.current += speakingRef.current ? 0.18 : 0.045
      const target = speakingRef.current
        ? 0.45 + Math.sin(pulsePhaseRef.current) * 0.32 + Math.sin(pulsePhaseRef.current * 2.1) * 0.12
        : 0.08 + (Math.sin(pulsePhaseRef.current) + 1) * 0.05
      smoothLevelRef.current += (target - smoothLevelRef.current) * 0.2
      setLevel(Math.max(0, Math.min(1, smoothLevelRef.current)))
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [])

  const startRecognition = useCallback(() => {
    const SpeechCtor = getSpeechCtor()
    if (!SpeechCtor) {
      setStatus('unsupported')
      setErrorNote('Voice input is not supported in this browser — type below instead.')
      setShowTyping(true)
      return
    }

    try {
      const mobile = isMobileBrowser()
      const recognition = new SpeechCtor()
      recognition.lang = 'en-IN'
      // Mobile Chrome/Safari are far more reliable with continuous = false + manual restart
      recognition.continuous = !mobile
      recognition.interimResults = true
      recognition.maxAlternatives = 1

      recognition.onstart = () => {
        if (!shouldKeepListeningRef.current) return
        setStatus('listening')
        setErrorNote(null)
      }

      recognition.onsoundstart = () => {
        speakingRef.current = true
        setIsSpeaking(true)
      }

      recognition.onspeechstart = () => {
        speakingRef.current = true
        setIsSpeaking(true)
      }

      recognition.onspeechend = () => {
        speakingRef.current = false
        setIsSpeaking(false)
      }

      recognition.onresult = (event) => {
        let interim = ''
        let finalChunk = ''
        const startIdx = typeof event.resultIndex === 'number' ? event.resultIndex : 0

        for (let i = startIdx; i < event.results.length; i++) {
          const res = event.results[i]
          const text = res[0]?.transcript || ''
          if (res.isFinal) finalChunk += `${text} `
          else interim += text
        }

        if (finalChunk.trim()) {
          committedRef.current = `${committedRef.current} ${finalChunk.trim()}`.trim()
        }

        const combined = `${committedRef.current} ${interim.trim()}`.trim()
        transcriptRef.current = combined
        setTranscript(combined)
        speakingRef.current = Boolean(interim.trim())
        setIsSpeaking(Boolean(interim.trim()))
      }

      recognition.onerror = (event) => {
        const code = event.error || ''
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          shouldKeepListeningRef.current = false
          setStatus('denied')
          setErrorNote('Mic blocked — allow mic in browser settings or type below.')
          setShowTyping(true)
          return
        }
        if (code === 'audio-capture') {
          shouldKeepListeningRef.current = false
          setStatus('error')
          setErrorNote('Mic not available right now — type below instead.')
          setShowTyping(true)
          return
        }
        if (code === 'network') {
          shouldKeepListeningRef.current = false
          setStatus('error')
          setErrorNote('Speech service unavailable — type below instead.')
          setShowTyping(true)
          return
        }
        if (code === 'no-speech') {
          setIsSpeaking(false)
          speakingRef.current = false
        }
      }

      recognition.onend = () => {
        speakingRef.current = false
        setIsSpeaking(false)
        if (!shouldKeepListeningRef.current || finalSentRef.current) return

        // On mobile (continuous = false), smoothly pause once user finishes speaking a phrase
        // so they can review/send OR tap the orb to keep speaking without looping errors.
        if (mobile) {
          if (transcriptRef.current.trim()) {
            setStatus('paused')
          } else {
            restartTimerRef.current = window.setTimeout(() => {
              if (!shouldKeepListeningRef.current || finalSentRef.current) return
              try {
                recognition.start()
              } catch {
                setStatus('paused')
              }
            }, 250)
          }
        }
      }

      recognitionRef.current = recognition
      // Start SpeechRecognition immediately in the user-gesture turn
      recognition.start()

      if (mobile) {
        startMobileOrbPulse()
      } else {
        void startDesktopAudioAnalyser()
      }
    } catch {
      setStatus('error')
      setErrorNote('Could not start mic — type below instead.')
      setShowTyping(true)
    }
  }, [startDesktopAudioAnalyser, startMobileOrbPulse])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    shouldKeepListeningRef.current = true
    const t = window.setTimeout(() => startRecognition(), 0)

    return () => {
      document.body.style.overflow = prevOverflow
      window.clearTimeout(t)
      stopEverything()
    }
  }, [startRecognition, stopEverything])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleCancel])

  const handleRetryMic = () => {
    stopEverything()
    finalSentRef.current = false
    shouldKeepListeningRef.current = true
    setShowTyping(false)
    setErrorNote(null)
    setStatus('listening')
    startRecognition()
  }

  const handleTypedSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (typedText.trim()) commitText(typedText)
  }

  const orbDisabled = status === 'unsupported' || status === 'denied' || status === 'error'
  const orbScale = orbDisabled ? 1 : 1 + level * 0.36
  const ringScale = orbDisabled ? 1 : 1 + level * 0.62
  const ringOpacity = Math.min(0.45, 0.08 + level * 0.36)

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live voice input"
      className="fixed inset-0 z-50 h-dvh w-full max-w-full bg-canvas flex flex-col items-center justify-between px-5 sm:px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] overflow-hidden overscroll-none animate-rise"
    >
      {/* Minimal status line */}
      <div className="font-mono text-xs text-ink-muted tracking-wide">
        {status === 'unsupported'
          ? 'Voice unavailable'
          : status === 'denied'
          ? 'Mic blocked'
          : status === 'error'
          ? 'Mic issue'
          : status === 'paused'
          ? 'Tap orb to add more'
          : isSpeaking
          ? 'Hearing you'
          : 'Listening'}
      </div>

      {/* Live text above + growing/shrinking monochrome circle */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-md gap-8 sm:gap-12 min-h-0">
        <div className="min-h-[4.5rem] max-h-[32vh] overflow-y-auto flex items-end justify-center text-center px-2 w-full">
          {errorNote ? (
            <p className="text-base sm:text-lg font-medium text-ink-secondary">{errorNote}</p>
          ) : transcript ? (
            <p className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] leading-snug text-ink break-words">
              {transcript}
            </p>
          ) : (
            <p className="text-base sm:text-lg font-medium text-ink-muted">
              Speak naturally — e.g. &ldquo;140 cold coffee&rdquo;
            </p>
          )}
        </div>

        {/* Breathing Reactive Orb (tap to retry/resume) */}
        <button
          type="button"
          onClick={handleRetryMic}
          aria-label={orbDisabled ? 'Retry microphone' : 'Resume listening'}
          className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center cursor-pointer shrink-0"
        >
          {!orbDisabled && (
            <div
              aria-hidden="true"
              className="absolute w-32 h-32 sm:w-36 sm:h-36 rounded-full border border-ink pointer-events-none"
              style={{
                transform: `scale(${ringScale.toFixed(3)})`,
                opacity: ringOpacity,
                transition: 'transform 60ms linear, opacity 90ms linear',
              }}
            />
          )}

          <div
            className={`relative w-32 h-32 sm:w-36 sm:h-36 rounded-full flex items-center justify-center ${
              orbDisabled ? 'bg-card border border-hairline-strong' : 'bg-ink'
            }`}
            style={{
              transform: `scale(${orbScale.toFixed(3)})`,
              transition: 'transform 55ms linear',
            }}
          >
            {orbDisabled ? (
              <MicOff className="w-7 h-7 text-ink-muted" strokeWidth={1.5} />
            ) : status === 'paused' ? (
              <Mic className="w-7 h-7 text-canvas" strokeWidth={1.75} />
            ) : (
              <div
                aria-hidden="true"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border"
                style={{
                  borderColor: isSpeaking ? 'rgba(76, 195, 138, 0.78)' : 'rgba(9, 9, 11, 0.16)',
                  transform: `scale(${(0.92 + level * 0.25).toFixed(3)})`,
                  transition: 'transform 70ms linear, border-color 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            )}
          </div>
        </button>

        {/* Always-available text input fallback */}
        {showTyping && (
          <form onSubmit={handleTypedSubmit} className="w-full flex items-center gap-2">
            <input
              type="text"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder='Type "140 cold coffee" or "saved 250"'
              autoFocus
              className="flex-1 min-w-0 h-12 px-4 rounded-xl bg-card border border-hairline-strong text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
            />
            <button
              type="submit"
              disabled={!typedText.trim()}
              aria-label="Send typed message"
              className="btn-press h-12 w-12 rounded-xl bg-accent hover:bg-accent-hover text-canvas flex items-center justify-center disabled:opacity-35 cursor-pointer shrink-0"
            >
              <ArrowUp className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </form>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center gap-4 pt-2">
        <button
          type="button"
          onClick={handleCancel}
          aria-label="Cancel voice input"
          className="btn-press h-14 w-14 rounded-full bg-raised border border-hairline-strong text-ink hover:bg-card flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={() => setShowTyping((v) => !v)}
          aria-label={showTyping ? 'Hide keyboard input' : 'Type instead'}
          className={`btn-press h-14 w-14 rounded-full border flex items-center justify-center cursor-pointer ${
            showTyping
              ? 'bg-ink text-canvas border-ink'
              : 'bg-raised border-hairline-strong text-ink-secondary hover:text-ink'
          }`}
        >
          <Keyboard className="w-5 h-5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleSend}
          disabled={!(showTyping ? typedText : transcript).trim()}
          aria-label="Send voice message"
          className="btn-press h-14 w-14 rounded-full bg-accent hover:bg-accent-hover text-canvas flex items-center justify-center disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowUp className="w-5 h-5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(overlay, document.body) : null
}
