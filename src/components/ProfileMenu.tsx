import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Plus, Sparkles, Trash2 } from 'lucide-react'
import type { UserProfile } from '../types'

interface Props {
  profiles: UserProfile[]
  activeProfile: UserProfile
  onSwitch: (id: string | null) => void
  onStartDemo: () => void
  onDelete: (id: string) => void
  compact?: boolean
}

export function ProfileMenu({
  profiles,
  activeProfile,
  onSwitch,
  onStartDemo,
  onDelete,
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEsc)
    return () => {
      window.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  const activePct = Math.min(
    100,
    Math.round((activeProfile.savedTotal / Math.max(1, activeProfile.goalTarget)) * 100),
  )

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`btn-press flex items-center justify-between gap-2 rounded-xl border border-hairline bg-raised hover:border-hairline-strong text-left cursor-pointer min-w-0 ${
          compact ? 'h-9 px-3 max-w-[190px]' : 'w-full px-3 py-2.5'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold text-ink truncate">
            {compact ? `${activeProfile.name.split(' ')[0]} · Switch` : activeProfile.name}
          </div>
          {!compact && (
            <div className="text-[11px] font-mono text-ink-muted tabular-nums truncate">
              {activeProfile.goalLabel} · {activePct}%
            </div>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-ink-muted shrink-0 surface-transition ${open ? 'rotate-180' : ''}`}
          strokeWidth={1.5}
        />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute z-40 mt-2 rounded-xl bg-card border border-hairline-strong p-2 space-y-1.5 shadow-xl ${
            compact ? 'right-0 w-64' : 'left-0 right-0 w-full min-w-[216px]'
          }`}
        >
          <div className="px-2 py-1 text-[11px] font-mono text-ink-muted">
            Local profiles ({profiles.length})
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1">
            {profiles.map((p) => {
              const isCurrent = p.id === activeProfile.id
              const pct = Math.min(100, Math.round((p.savedTotal / Math.max(1, p.goalTarget)) * 100))
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg surface-transition ${
                    isCurrent ? 'bg-raised border border-hairline-strong' : 'hover:bg-raised'
                  }`}
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSwitch(p.id)
                      setOpen(false)
                    }}
                    className="flex-1 min-w-0 text-left flex items-center gap-2 cursor-pointer"
                  >
                    <span className="w-4 h-4 flex items-center justify-center shrink-0">
                      {isCurrent && <Check className="w-3.5 h-3.5 text-accent" strokeWidth={1.5} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-ink truncate">{p.name}</div>
                      <div className="text-[11px] font-mono text-ink-muted tabular-nums truncate">
                        {p.goalLabel} · {pct}%
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(p.id)
                      setOpen(false)
                    }}
                    aria-label={`Delete ${p.name}`}
                    className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-card surface-transition cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              )
            })}
          </div>

          <div className="pt-1.5 border-t border-hairline space-y-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onSwitch(null)
                setOpen(false)
              }}
              className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-ink hover:bg-raised flex items-center gap-2 surface-transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-ink-secondary" strokeWidth={1.5} />
              New profile
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onStartDemo()
                setOpen(false)
              }}
              className="w-full h-9 px-2.5 rounded-lg text-xs font-medium text-ink-secondary hover:text-ink hover:bg-raised flex items-center gap-2 surface-transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-accent" strokeWidth={1.5} />
              Demo mode (Arjun)
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
