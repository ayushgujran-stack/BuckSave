import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowUp, MessageSquare, Mic } from 'lucide-react'
import { computeConsecutiveStreak } from '../data/presets'
import { parseMessageEntries, requestCoachReply } from '../lib/coachEngine'
import type { ChatMessage, Transaction, UserProfile } from '../types'
import { VoiceOverlay } from './VoiceOverlay'
import { ThinkingPill } from './ui/thinking-pill'

interface Props {
  profile: UserProfile
  onAddTransactions: (items: Omit<Transaction, 'id' | 'date'>[]) => void
  onAppendMessagesToProfile: (
    profileId: string,
    msgs: Omit<ChatMessage, 'id' | 'timestamp'>[],
  ) => void
  onBack?: () => void
}

interface PillMood {
  label: string
  speed: number
  colors?: string[]
}

const COOL_COLORS = ['#0b5f8a', '#139fb8', '#2f7cf2', '#5a4cf0', '#3b1fa8']
const WARM_COLORS = ['#b8401a', '#d9792a', '#e0a640', '#d2507a', '#8a1f6e']
const SAVE_COLORS = ['#065f46', '#10b981', '#4cc38a', '#84cc16', '#0ea5e9']

function getThinkingMood(text: string, hasEntries: boolean, allSaves: boolean): PillMood {
  const lower = text.toLowerCase()
  if (allSaves) return { label: 'Stacking', speed: 1.2, colors: SAVE_COLORS }
  if (/\b(vs|versus|or|which one|compare|choose|better|per day|per month)\b/i.test(lower)) {
    return { label: 'Doing math', speed: 1.4, colors: COOL_COLORS }
  }
  if (hasEntries || /\b(leak|spent|paid|bought)\b/i.test(lower)) {
    return { label: 'Logging', speed: 1.0, colors: WARM_COLORS }
  }
  return { label: 'Cooking', speed: 1.0 }
}

const QUICK_PROMPTS = [
  '140 cold coffee',
  'saved 250',
  'top leak',
  'hype me up',
]

export function CoachView({
  profile,
  onAddTransactions,
  onAppendMessagesToProfile,
  onBack,
}: Props) {
  const firstName = profile.name.split(' ')[0] || 'friend'
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [pillMood, setPillMood] = useState<PillMood>({ label: 'Cooking', speed: 1.0 })
  const [voiceOpen, setVoiceOpen] = useState(false)
  const sendingRef = useRef(false)
  const listEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [profile.messages.length, profile.id, isSending])

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed || sendingRef.current) return

    sendingRef.current = true
    const entries = parseMessageEntries(trimmed)
    const allSaves = entries.length > 0 && entries.every((e) => e.type === 'save')
    setPillMood(getThinkingMood(trimmed, entries.length > 0, allSaves))
    setIsSending(true)
    setInput('')

    const targetProfileId = profile.id

    const saveDelta = entries
      .filter((e) => e.type === 'save')
      .reduce((sum, e) => sum + e.amount, 0)

    const nowIso = new Date().toISOString()
    const optimisticCreated: Transaction[] = entries.map((e, idx) => ({
      ...e,
      id: `opt-${Date.now()}-${idx}`,
      date: nowIso,
    }))

    const nextTransactions = [...optimisticCreated, ...profile.transactions]
    const optimisticProfile: UserProfile = {
      ...profile,
      savedTotal: profile.savedTotal + saveDelta,
      streakDays: computeConsecutiveStreak(nextTransactions),
      transactions: nextTransactions,
    }

    if (entries.length > 0) {
      onAddTransactions(entries)
    }

    onAppendMessagesToProfile(targetProfileId, [
      {
        role: 'user',
        text: trimmed,
      },
    ])

    try {
      const reply = await requestCoachReply(optimisticProfile, entries, trimmed)
      onAppendMessagesToProfile(targetProfileId, [
        {
          role: 'coach',
          text: reply.text,
          tag: reply.tag,
          amount: reply.amount,
          kind: reply.kind,
        },
      ])
    } finally {
      sendingRef.current = false
      setIsSending(false)
    }
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    void sendMessage(input)
  }

  return (
    <div className="fixed inset-x-0 top-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 bg-canvas flex flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 gap-3 md:static md:z-auto md:h-[calc(100dvh-5rem)] md:p-0 md:gap-4 md:animate-rise min-h-0">
      {/* Header */}
      <div className="flex items-center md:items-end justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="md:hidden btn-press h-10 w-10 rounded-xl bg-raised border border-hairline text-ink flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
          <div className="min-w-0 space-y-0.5">
            <p className="hidden md:block font-mono text-xs text-ink-muted">Coach</p>
            <h1 className="text-lg sm:text-2xl md:text-3xl font-semibold tracking-[-0.025em] text-ink truncate">
              Yo {firstName}, talk money
            </h1>
          </div>
        </div>
        <span className="hidden md:inline text-xs font-mono text-ink-muted shrink-0">
          Drop spends or ask for swaps
        </span>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex overflow-x-auto no-scrollbar md:flex-wrap gap-1.5 sm:gap-2 shrink-0">
        {QUICK_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={isSending}
            onClick={() => void sendMessage(chip)}
            className="btn-press h-8 px-3 rounded-lg bg-card border border-hairline hover:border-hairline-strong text-xs font-medium text-ink-secondary hover:text-ink disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Message Stream */}
      <div className="flex-1 rounded-2xl bg-card border border-hairline p-3.5 sm:p-5 flex flex-col justify-between gap-3 min-h-0 min-w-0">
        <div className="flex-1 space-y-3 overflow-y-auto pr-1 min-h-0">
          {profile.messages.map((msg) => {
            const isUser = msg.role === 'user'
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed border ${
                    isUser
                      ? 'bg-ink text-canvas border-ink'
                      : 'bg-raised text-ink border-hairline'
                  }`}
                >
                  {!isUser && msg.tag && (
                    <div
                      className={`text-[11px] font-mono mb-1 ${
                        msg.kind === 'save' ? 'text-accent' : 'text-ink-muted'
                      }`}
                    >
                      {msg.tag}
                    </div>
                  )}
                  <p>{msg.text}</p>
                </div>
              </div>
            )
          })}

          {isSending && (
            <div className="flex justify-start py-1">
              <ThinkingPill
                label={pillMood.label}
                speed={pillMood.speed}
                colors={pillMood.colors}
                width={176}
                height={48}
                active={isSending}
              />
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="pt-3 border-t border-hairline flex items-center gap-2 min-w-0 shrink-0"
        >
          <div className="hidden sm:flex w-10 h-10 rounded-xl bg-raised border border-hairline items-center justify-center text-ink-muted shrink-0">
            <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Drop "140 cold coffee" or "saved 250"'
            aria-label="Message StackBucks coach"
            disabled={isSending}
            className="flex-1 min-w-0 h-11 sm:h-10 px-3.5 sm:px-3 rounded-xl bg-raised border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
          />
          <button
            type="button"
            onClick={() => setVoiceOpen(true)}
            disabled={isSending}
            aria-label="Speak message"
            className="btn-press h-11 w-11 sm:h-10 sm:w-10 rounded-xl bg-raised border border-hairline hover:border-hairline-strong text-ink-secondary hover:text-ink flex items-center justify-center disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <Mic className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send message"
            className="btn-press h-11 w-11 sm:h-10 sm:w-10 rounded-xl bg-accent hover:bg-accent-hover text-canvas flex items-center justify-center disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <ArrowUp className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </form>
      </div>

      {voiceOpen && (
        <VoiceOverlay
          onClose={() => setVoiceOpen(false)}
          onCommitTranscript={(spoken) => {
            setVoiceOpen(false)
            void sendMessage(spoken)
          }}
        />
      )}
    </div>
  )
}
