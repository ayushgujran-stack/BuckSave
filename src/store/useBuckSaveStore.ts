import { useEffect, useState } from 'react'
import { ChatMessage, GoalPreset, ReminderSettings, Transaction, UserProfile } from '../types'
import { makeDemoTransactions } from '../data/presets'

const STORAGE_KEY = 'bucksave_profiles_v1'
const ACTIVE_KEY = 'bucksave_active_id_v1'

interface CreateProfileInput {
  name: string
  goalLabel: string
  goalId: string
  goalIcon: GoalPreset['icon']
  goalTarget: number
  weeklyWasteEstimate: number
  weeklySaveTarget: number
  isDemo?: boolean
}

function makeDefaultProfile(input: CreateProfileInput): UserProfile {
  const firstName = input.name.trim().split(' ')[0] || 'friend'
  const id = input.isDemo ? 'demo-arjun' : `user-${Date.now()}`
  const transactions = input.isDemo ? makeDemoTransactions() : []
  const savedTotal = input.isDemo
    ? 6870
    : 0

  const welcomeMsg: ChatMessage = {
    id: `m-${Date.now()}`,
    role: 'coach',
    text: `Hey ${firstName}. Drop what you spend like "140 cold coffee" or "saved 200".`,
    tag: 'Ready',
    kind: 'tip',
    timestamp: new Date().toISOString(),
  }

  return {
    id,
    name: input.name.trim(),
    goalLabel: input.goalLabel,
    goalId: input.goalId,
    goalIcon: input.goalIcon,
    goalTarget: input.goalTarget,
    weeklyWasteEstimate: input.weeklyWasteEstimate,
    weeklySaveTarget: input.weeklySaveTarget,
    weeklySpendCap: Math.max(800, Math.round(input.weeklyWasteEstimate * 1.4)),
    savedTotal,
    streakDays: input.isDemo ? 9 : 1,
    transactions,
    messages: [welcomeMsg],
    reminders: {
      enabled: true,
      day: 'Sun',
      time: '19:00',
    },
    createdAt: new Date().toISOString(),
  }
}

function loadProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadActiveId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}

export function useBuckSaveStore() {
  const [profiles, setProfiles] = useState<UserProfile[]>(() => loadProfiles())
  const [activeId, setActiveId] = useState<string | null>(() => loadActiveId())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles))
    } catch {
      // ignore storage quota errors
    }
  }, [profiles])

  useEffect(() => {
    try {
      if (activeId) localStorage.setItem(ACTIVE_KEY, activeId)
      else localStorage.removeItem(ACTIVE_KEY)
    } catch {
      // ignore
    }
  }, [activeId])

  const activeProfile = profiles.find((p) => p.id === activeId) || null

  const createProfile = (input: CreateProfileInput) => {
    const profile = makeDefaultProfile(input)
    setProfiles((prev) => [profile, ...prev.filter((p) => p.id !== profile.id)])
    setActiveId(profile.id)
    return profile
  }

  const startDemo = () => {
    const existing = profiles.find((p) => p.id === 'demo-arjun')
    if (existing) {
      setActiveId(existing.id)
      return existing
    }
    return createProfile({
      name: 'Arjun',
      goalLabel: 'New Phone',
      goalId: 'phone',
      goalIcon: 'smartphone',
      goalTarget: 28000,
      weeklyWasteEstimate: 850,
      weeklySaveTarget: 850,
      isDemo: true,
    })
  }

  const switchProfile = (id: string | null) => {
    setActiveId(id)
  }

  const updateActive = (updater: (p: UserProfile) => UserProfile) => {
    if (!activeId) return
    setProfiles((prev) => prev.map((p) => (p.id === activeId ? updater(p) : p)))
  }

  const addTransactions = (items: Omit<Transaction, 'id' | 'date'>[]) => {
    const now = new Date().toISOString()
    const created: Transaction[] = items.map((item, idx) => ({
      ...item,
      id: `tx-${Date.now()}-${idx}`,
      date: now,
    }))
    const saveDelta = created
      .filter((t) => t.type === 'save')
      .reduce((sum, t) => sum + t.amount, 0)

    updateActive((p) => ({
      ...p,
      savedTotal: p.savedTotal + saveDelta,
      streakDays: saveDelta > 0 ? Math.max(1, p.streakDays + 1) : p.streakDays,
      transactions: [...created, ...p.transactions],
    }))
  }

  const quickSave = (amount: number, title = 'Quick save') => {
    addTransactions([{ title, amount, category: 'Savings', type: 'save' }])
  }

  const deleteTransaction = (txId: string) => {
    updateActive((p) => {
      const target = p.transactions.find((t) => t.id === txId)
      const delta = target && target.type === 'save' ? target.amount : 0
      return {
        ...p,
        savedTotal: Math.max(0, p.savedTotal - delta),
        transactions: p.transactions.filter((t) => t.id !== txId),
      }
    })
  }

  const appendMessages = (msgs: Omit<ChatMessage, 'id' | 'timestamp'>[]) => {
    const now = new Date().toISOString()
    const created: ChatMessage[] = msgs.map((m, idx) => ({
      ...m,
      id: `msg-${Date.now()}-${idx}`,
      timestamp: now,
    }))
    updateActive((p) => ({
      ...p,
      messages: [...p.messages, ...created],
    }))
  }

  const updateGoal = (patch: Partial<Pick<UserProfile, 'goalLabel' | 'goalTarget' | 'weeklySaveTarget' | 'weeklyWasteEstimate' | 'weeklySpendCap'>>) => {
    updateActive((p) => ({ ...p, ...patch }))
  }

  const updateReminders = (patch: Partial<ReminderSettings>) => {
    updateActive((p) => ({ ...p, reminders: { ...p.reminders, ...patch } }))
  }

  const deleteProfile = (id: string) => {
    setProfiles((prev) => prev.filter((p) => p.id !== id))
    if (activeId === id) setActiveId(null)
  }

  return {
    profiles,
    activeProfile,
    createProfile,
    startDemo,
    switchProfile,
    addTransactions,
    quickSave,
    deleteTransaction,
    appendMessages,
    updateGoal,
    updateReminders,
    deleteProfile,
  }
}
