import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowUp, MessageSquare, Mic } from 'lucide-react'
import { parseMessageEntries, requestCoachReply } from '../lib/coachEngine'
import type { ChatMessage, Transaction, UserProfile } from '../types'
import { VoiceOverlay } from './VoiceOverlay'

interface Props {
  profile: UserProfile
  onAddTransactions: (items: Omit<Transaction, 'id' | 'date'>[]) => void
  onAppendMessagesToProfile: (
    profileId: string,
    msgs: Omit<ChatMessage, 'id' | 'timestamp'>[],
  ) => void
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
}: Props) {
  const firstName = profile.name.split(' ')[0] || 'friend'
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [voiceOpen, setVoiceOpen] = useState(false)
  const sendingRef = useRef(false)
  const listEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [profile.messages.length, profile.id])

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed || sendingRef.current) return

    sendingRef.current = true
    setIsSending(true)
    setInput('')

    const targetProfileId = profile.id
    const entries = parseMessageEntries(trimmed)

    const saveDelta = entries
      .filter((e) => e.type === 'save')
      .reduce((sum, e) => sum + e.amount, 0)

    const nowIso = new Date().toISOString()
    const optimisticCreated: Transaction[] = entries.map((e, idx) => ({
      ...e,
      id: `opt-${Date.now()}-${idx}`,
      date: nowIso,
    }))

    const optimisticProfile: UserProfile = {
      ...profile,
      savedTotal: profile.savedTotal + saveDelta,
      transactions: [...optimisticCreated, ...profile.transactions],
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
    <div className="space-y-5 animate-rise flex flex-col min-h-[calc(100vh-12rem)] md:min-h-[calc(100vh-6rem)]">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs text-ink-muted">Coach</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-ink">
            Yo {firstName}, talk money
          </h1>
        </div>
        <span className="text-xs font-mono text-ink-muted">
          Drop spends or ask for swaps
        </span>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            disabled={isSending}
            onClick={() => void sendMessage(chip)}
            className="btn-press h-8 px-3 rounded-lg bg-card border border-hairline hover:border-hairline-strong text-xs font-medium text-ink-secondary hover:text-ink disabled:opacity-40 cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Message Stream */}
      <div className="flex-1 rounded-2xl bg-card border border-hairline p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[340px] min-w-0">
        <div className="space-y-3 overflow-y-auto max-h-[52vh] pr-1">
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
            <div className="flex justify-start">
              <div className="rounded-2xl px-4 py-2.5 text-xs font-mono text-ink-muted bg-raised border border-hairline">
                Cooking
              </div>
            </div>
          )}

          <div ref={listEndRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="pt-3 border-t border-hairline flex items-center gap-2 min-w-0"
        >
          <div className="w-9 h-9 rounded-xl bg-raised border border-hairline flex items-center justify-center text-ink-muted shrink-0">
            <MessageSquare className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='Drop "140 cold coffee" or "saved 250"'
            aria-label="Message BuckSave coach"
            disabled={isSending}
            className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-raised border border-hairline text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:border-ink"
          />
          <button
            type="button"
            onClick={() => setVoiceOpen(true)}
            disabled={isSending}
            aria-label="Speak message"
            className="btn-press h-10 w-10 rounded-xl bg-raised border border-hairline hover:border-hairline-strong text-ink-secondary hover:text-ink flex items-center justify-center disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <Mic className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="submit"
            disabled={!input.trim() || isSending}
            aria-label="Send message"
            className="btn-press h-10 w-10 rounded-xl bg-accent hover:bg-accent-hover text-canvas flex items-center justify-center disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed shrink-0"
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
