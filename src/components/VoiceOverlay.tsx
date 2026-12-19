import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUp, MicOff, X } from 'lucide-react'

interface SpeechRecognitionAlternativeLike {
  transcript: string
}

interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: SpeechRecognitionAlternativeLike
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: SpeechRecognitionEventLike) => void) | null
  onerror: ((e: { error?: string }) => void) | null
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

interface Props {
  onClose: () => void
  onCommitTranscript: (text: string) => void
}

export function VoiceOverlay({ onClose, onCommitTranscript }: Props) {
  const [transcript, setTranscript] = useState('')
  const [status, setStatus] = useState<'starting' | 'listening' | 'unsupported' | 'denied'>('starting')
  const [level, setLevel] = useState(0) // 0..1 smoothed voice amplitude
  const [isSpeaking, setIsSpeaking] = useState(false)

  const transcriptRef = useRef('')
  const smoothLevelRef = useRef(0)
  const finalSentRef = useRef(false)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const rafRef = useRef(0)

  const stopEverything = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    try {
      recognitionRef.current?.abort()
    } catch {
      // ignore
    }
    recognitionRef.current = null
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      void audioCtxRef.current.close().catch(() => undefined)
    }
    audioCtxRef.current = null
  }, [])

  const handleSend = useCallback(() => {
    if (finalSentRef.current) return
    const clean = transcriptRef.current.trim()
    stopEverything()
    if (clean) {
      finalSentRef.current = true
      onCommitTranscript(clean)
    } else {
      onClose()
    }
  }, [onClose, onCommitTranscript, stopEverything])

  const handleCancel = useCallback(() => {
    finalSentRef.current = true
    stopEverything()
    onClose()
  }, [onClose, stopEverything])

  useEffect(() => {
    const SpeechCtor = getSpeechCtor()
    let active = true

    const startAudioAnalyser = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        if (!active) {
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
          if (!active) return
          analyser.getByteTimeDomainData(timeData)

          // Compute RMS amplitude around silence midpoint (128)
          let sumSq = 0
          for (let i = 0; i < timeData.length; i++) {
            const norm = (timeData[i] - 128) / 128
            sumSq += norm * norm
          }
          const rms = Math.sqrt(sumSq / timeData.length)
          // Amplify speech range nicely into 0..1
          const raw = Math.min(1, Math.max(0, (rms - 0.012) * 5.2))
          // Fast attack, smooth organic decay
          const factor = raw > smoothLevelRef.current ? 0.34 : 0.14
          smoothLevelRef.current += (raw - smoothLevelRef.current) * factor

          setLevel(smoothLevelRef.current)
          setIsSpeaking(smoothLevelRef.current > 0.08)
          rafRef.current = requestAnimationFrame(tick)
        }
        rafRef.current = requestAnimationFrame(tick)
      } catch {
        if (active && !SpeechCtor) {
          setStatus('denied')
        }
      }
    }

    if (!SpeechCtor) {
      const t = window.setTimeout(() => {
        if (active) setStatus('unsupported')
      }, 0)
      return () => {
        active = false
        window.clearTimeout(t)
        stopEverything()
      }
    }

    void startAudioAnalyser()

    try {
      const recognition = new SpeechCtor()
      recognition.lang = 'en-IN'
      recognition.continuous = true
      recognition.interimResults = true

      recognition.onresult = (event) => {
        let combined = ''
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0]?.transcript || ''
        }
        const clean = combined.trim()
        transcriptRef.current = clean
        setTranscript(clean)
      }

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setStatus('denied')
        }
      }

      recognition.onend = () => {
        if (active && !finalSentRef.current && transcriptRef.current.trim()) {
          setIsSpeaking(false)
          smoothLevelRef.current = 0
          setLevel(0)
        }
      }

      recognitionRef.current = recognition
      recognition.start()
      const t = window.setTimeout(() => {
        if (active) setStatus((prev) => (prev === 'starting' ? 'listening' : prev))
      }, 0)

      return () => {
        active = false
        window.clearTimeout(t)
        stopEverything()
      }
    } catch {
      const t = window.setTimeout(() => {
        if (active) setStatus('unsupported')
      }, 0)
      return () => {
        active = false
        window.clearTimeout(t)
        stopEverything()
      }
    }
  }, [stopEverything])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleCancel()
      if (e.key === 'Enter' && transcriptRef.current.trim()) handleSend()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleCancel, handleSend])

  const orbScale = 1 + level * 0.42
  const ringScale = 1 + level * 0.72
  const ringOpacity = Math.min(0.45, 0.08 + level * 0.36)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live voice input"
      className="fixed inset-0 z-50 bg-canvas flex flex-col items-center justify-between px-6 py-10 animate-rise"
    >
      {/* Minimal status line */}
      <div className="font-mono text-xs text-ink-muted tracking-wide">
        {status === 'unsupported'
          ? 'Voice unavailable'
          : status === 'denied'
          ? 'Mic blocked'
          : isSpeaking
          ? 'Hearing you'
          : 'Listening'}
      </div>

      {/* Live text above + growing/shrinking monochrome circle */}
      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-xl gap-14">
        <div className="min-h-[5.5rem] flex items-end justify-center text-center px-2">
          {status === 'unsupported' ? (
            <p className="text-lg sm:text-xl font-medium text-ink-secondary">
              Speech input needs Chrome, Edge, or Safari.
            </p>
          ) : status === 'denied' ? (
            <p className="text-lg sm:text-xl font-medium text-ink-secondary">
              Allow mic access, then try again.
            </p>
          ) : transcript ? (
            <p className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] leading-snug text-ink">
              {transcript}
            </p>
          ) : (
            <p className="text-lg sm:text-xl font-medium text-ink-muted">
              Speak naturally
            </p>
          )}
        </div>

        {/* Breathing Reactive Orb */}
        <div className="relative w-56 h-56 flex items-center justify-center">
          {/* Outer echo ring */}
          {status !== 'unsupported' && status !== 'denied' && (
            <div
              aria-hidden="true"
              className="absolute w-36 h-36 sm:w-40 sm:h-40 rounded-full border border-ink pointer-events-none"
              style={{
                transform: `scale(${ringScale.toFixed(3)})`,
                opacity: ringOpacity,
                transition: 'transform 60ms linear, opacity 90ms linear',
              }}
            />
          )}

          {/* Core solid monochrome circle that grows & shrinks with voice */}
          <div
            className={`relative w-36 h-36 sm:w-40 sm:h-40 rounded-full flex items-center justify-center ${
              status === 'unsupported' || status === 'denied'
                ? 'bg-card border border-hairline-strong'
                : 'bg-ink'
            }`}
            style={{
              transform:
                status === 'unsupported' || status === 'denied'
                  ? 'scale(1)'
                  : `scale(${orbScale.toFixed(3)})`,
              transition: 'transform 55ms linear',
            }}
          >
            {status === 'unsupported' || status === 'denied' ? (
              <MicOff className="w-8 h-8 text-ink-muted" strokeWidth={1.5} />
            ) : (
              <div
                aria-hidden="true"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full border"
                style={{
                  borderColor: isSpeaking ? 'rgba(76, 195, 138, 0.7)' : 'rgba(9, 9, 11, 0.14)',
                  transform: `scale(${(0.92 + level * 0.25).toFixed(3)})`,
                  transition: 'transform 70ms linear, border-color 180ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={handleCancel}
          aria-label="Cancel voice input"
          className="btn-press h-13 w-13 rounded-full bg-raised border border-hairline-strong text-ink hover:bg-card flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleSend}
          disabled={!transcript.trim()}
          aria-label="Send voice message"
          className="btn-press h-13 w-13 rounded-full bg-accent hover:bg-accent-hover text-canvas flex items-center justify-center disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
        >
          <ArrowUp className="w-5 h-5" strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )
}
