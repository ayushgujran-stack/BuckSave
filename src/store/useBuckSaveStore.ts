import { useEffect, useState } from 'react'
import type {
  BillKind,
  BillStatus,
  BillingCycle,
  ChatMessage,
  CustomIntervalUnit,
  ExpenseCategory,
  GoalPreset,
  ReminderSettings,
  SubscriptionItem,
  Transaction,
  UserProfile,
  WeeklyCheckIn,
} from '../types'
import {
  computeConsecutiveStreak,
  getLocalDateKey,
  makeDemoSubscriptions,
  makeDemoTransactions,
} from '../data/presets'

const STORAGE_KEY = 'bucksave_profiles_v1'
const ACTIVE_KEY = 'bucksave_active_id_v1'

let idSeq = 0
function makeId(prefix: string): string {
  idSeq += 1
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
  return `${prefix}-${idSeq}-${suffix}`
}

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
  const id = input.isDemo ? 'demo-arjun' : makeId('user')
  const transactions = input.isDemo ? makeDemoTransactions() : []
  const savedTotal = input.isDemo
    ? 6870
    : 0

  const welcomeLines = [
    `Hey ${firstName}. Tell me what you spent, skipped, or want to save for — I got you.`,
    `What's the move today, ${firstName}? Drop a spend like "140 cold coffee" or "saved 2k".`,
    `${firstName}, ready when you are. Log a spend, ask if something's worth it, or talk goals.`,
  ]
  const welcomeMsg: ChatMessage = {
    id: makeId('m'),
    role: 'coach',
    text: welcomeLines[Math.floor(Math.random() * welcomeLines.length)],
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
    streakDays: computeConsecutiveStreak(transactions),
    transactions,
    messages: [welcomeMsg],
    reminders: {
      enabled: true,
      day: 'Sun',
      time: '19:00',
    },
    weeklyCheckIns: [],
    subscriptions: input.isDemo ? makeDemoSubscriptions() : [],
    createdAt: new Date().toISOString(),
  }
}

const VALID_GOAL_ICONS = new Set<GoalPreset['icon']>([
  'smartphone',
  'plane',
  'graduation',
  'laptop',
  'music',
  'shield',
  'sparkles',
])

const VALID_CATEGORIES = new Set<ExpenseCategory>([
  'Food & Chai',
  'Delivery',
  'Commute',
  'Subscriptions',
  'Study',
  'Fun',
  'Savings',
])

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function posNum(val: unknown, fallback: number, min = 0): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min ? val : fallback
}

function normalizeReminders(raw: unknown): ReminderSettings {
  const r = isPlainRecord(raw) ? raw : {}
  const day =
    r.day === 'Sun' || r.day === 'Mon' || r.day === 'Fri' || r.day === 'Sat' ? r.day : 'Sun'
  const time = typeof r.time === 'string' && /^\d{2}:\d{2}$/.test(r.time) ? r.time : '19:00'
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : true,
    day,
    time,
    ...(typeof r.lastTested === 'string' ? { lastTested: r.lastTested } : {}),
    ...(typeof r.dismissedWeek === 'string' ? { dismissedWeek: r.dismissedWeek } : {}),
    ...(typeof r.lastCheckInWeek === 'string' ? { lastCheckInWeek: r.lastCheckInWeek } : {}),
    ...(typeof r.lastCheckInAt === 'string' ? { lastCheckInAt: r.lastCheckInAt } : {}),
  }
}

function normalizeTransaction(raw: unknown, fallbackDate: string): Transaction | null {
  if (!isPlainRecord(raw)) return null
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null
  const amount = typeof raw.amount === 'number' && Number.isFinite(raw.amount) && raw.amount > 0 ? raw.amount : null
  if (amount === null) return null
  const type = raw.type === 'save' || raw.type === 'spend' ? raw.type : 'spend'
  const category =
    typeof raw.category === 'string' && VALID_CATEGORIES.has(raw.category as ExpenseCategory)
      ? (raw.category as ExpenseCategory)
      : type === 'save'
      ? 'Savings'
      : 'Fun'
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeId('tx'),
    title: raw.title,
    amount,
    category,
    type,
    date: typeof raw.date === 'string' && raw.date ? raw.date : fallbackDate,
    ...(typeof raw.recurring === 'boolean' ? { recurring: raw.recurring } : {}),
    ...(typeof raw.note === 'string' ? { note: raw.note } : {}),
  }
}

function normalizeMessage(raw: unknown, fallbackDate: string): ChatMessage | null {
  if (!isPlainRecord(raw)) return null
  if (typeof raw.text !== 'string') return null
  const role = raw.role === 'user' || raw.role === 'coach' ? raw.role : 'coach'
  const kind =
    raw.kind === 'spend' || raw.kind === 'save' || raw.kind === 'goal' || raw.kind === 'tip'
      ? raw.kind
      : undefined
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeId('msg'),
    role,
    text: raw.text,
    ...(typeof raw.tag === 'string' ? { tag: raw.tag } : {}),
    ...(typeof raw.amount === 'number' && Number.isFinite(raw.amount) ? { amount: raw.amount } : {}),
    ...(kind ? { kind } : {}),
    timestamp: typeof raw.timestamp === 'string' && raw.timestamp ? raw.timestamp : fallbackDate,
  }
}

const VALID_BILL_KINDS = new Set<BillKind>(['sub', 'internet', 'living'])
const VALID_BILL_CYCLES = new Set<BillingCycle>(['monthly', 'yearly', 'custom'])
const VALID_BILL_UNITS = new Set<CustomIntervalUnit>(['days', 'weeks', 'months'])
const VALID_BILL_STATUSES = new Set<BillStatus>(['keep', 'audit', 'dropped'])

function normalizeSubscription(raw: unknown, fallbackDate: string): SubscriptionItem | null {
  if (!isPlainRecord(raw)) return null
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null
  const amount = posNum(raw.amount, 0, 1)
  if (amount <= 0) return null
  const kind: BillKind =
    typeof raw.kind === 'string' && VALID_BILL_KINDS.has(raw.kind as BillKind)
      ? (raw.kind as BillKind)
      : 'sub'
  const cycle: BillingCycle =
    typeof raw.cycle === 'string' && VALID_BILL_CYCLES.has(raw.cycle as BillingCycle)
      ? (raw.cycle as BillingCycle)
      : 'monthly'
  const customUnit: CustomIntervalUnit | undefined =
    typeof raw.customUnit === 'string' && VALID_BILL_UNITS.has(raw.customUnit as CustomIntervalUnit)
      ? (raw.customUnit as CustomIntervalUnit)
      : cycle === 'custom'
      ? 'months'
      : undefined
  const status: BillStatus =
    typeof raw.status === 'string' && VALID_BILL_STATUSES.has(raw.status as BillStatus)
      ? (raw.status as BillStatus)
      : 'keep'
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : makeId('sub'),
    name: raw.name.trim(),
    amount,
    kind,
    cycle,
    ...(cycle === 'custom' ? { customEvery: Math.max(1, Math.floor(posNum(raw.customEvery, 1, 1))) } : {}),
    ...(customUnit ? { customUnit } : {}),
    status,
    ...(typeof raw.note === 'string' && raw.note.trim() ? { note: raw.note.trim() } : {}),
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : fallbackDate,
  }
}

function normalizeCheckIn(raw: unknown, fallbackDate: string): WeeklyCheckIn | null {
  if (!isPlainRecord(raw)) return null
  if (typeof raw.weekKey !== 'string' || !raw.weekKey) return null
  return {
    weekKey: raw.weekKey,
    completedAt:
      typeof raw.completedAt === 'string' && raw.completedAt ? raw.completedAt : fallbackDate,
    spentThisWeek: posNum(raw.spentThisWeek, 0, 0),
    savedThisWeek: posNum(raw.savedThisWeek, 0, 0),
    habitNum: Math.min(9, Math.max(1, Math.floor(posNum(raw.habitNum, 1, 1)))),
    ...(typeof raw.note === 'string' ? { note: raw.note } : {}),
  }
}

function normalizeProfile(raw: unknown): UserProfile | null {
  if (!isPlainRecord(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null

  const nowIso = new Date().toISOString()
  const createdAt =
    typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : nowIso
  const goalTarget = posNum(raw.goalTarget, 28000, 500)
  const weeklySaveTarget = posNum(raw.weeklySaveTarget, 800, 100)
  const weeklyWasteEstimate = posNum(raw.weeklyWasteEstimate, weeklySaveTarget, 100)
  const weeklySpendCap = posNum(
    raw.weeklySpendCap,
    Math.max(800, Math.round(weeklyWasteEstimate * 1.4)),
    100
  )
  const goalIcon =
    typeof raw.goalIcon === 'string' && VALID_GOAL_ICONS.has(raw.goalIcon as GoalPreset['icon'])
      ? (raw.goalIcon as GoalPreset['icon'])
      : 'smartphone'

  const transactions = Array.isArray(raw.transactions)
    ? raw.transactions
        .map((t) => normalizeTransaction(t, createdAt))
        .filter((t): t is Transaction => t !== null)
    : []

  const messages = Array.isArray(raw.messages)
    ? raw.messages
        .map((m) => normalizeMessage(m, createdAt))
        .filter((m): m is ChatMessage => m !== null)
    : []

  const weeklyCheckIns = Array.isArray(raw.weeklyCheckIns)
    ? raw.weeklyCheckIns
        .map((c) => normalizeCheckIn(c, createdAt))
        .filter((c): c is WeeklyCheckIn => c !== null)
    : []

  const subscriptions = Array.isArray(raw.subscriptions)
    ? raw.subscriptions
        .map((s) => normalizeSubscription(s, createdAt))
        .filter((s): s is SubscriptionItem => s !== null)
    : []

  return {
    id: raw.id.trim(),
    name: raw.name.trim(),
    goalLabel:
      typeof raw.goalLabel === 'string' && raw.goalLabel.trim() ? raw.goalLabel.trim() : 'New Phone',
    goalId: typeof raw.goalId === 'string' && raw.goalId.trim() ? raw.goalId.trim() : 'phone',
    goalIcon,
    goalTarget,
    weeklyWasteEstimate,
    weeklySaveTarget,
    weeklySpendCap,
    savedTotal: posNum(raw.savedTotal, 0, 0),
    streakDays: computeConsecutiveStreak(transactions),
    transactions,
    messages,
    reminders: normalizeReminders(raw.reminders),
    createdAt,
    ...(typeof raw.lastSaveDate === 'string' ? { lastSaveDate: raw.lastSaveDate } : {}),
    weeklyCheckIns,
    subscriptions,
  }
}

function loadProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((item) => normalizeProfile(item))
      .filter((p): p is UserProfile => p !== null)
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
    const nowDate = new Date()
    const now = nowDate.toISOString()
    const todayKey = getLocalDateKey(nowDate)
    const created: Transaction[] = items.map((item) => ({
      ...item,
      id: makeId('tx'),
      date: now,
    }))
    const saveDelta = created
      .filter((t) => t.type === 'save')
      .reduce((sum, t) => sum + t.amount, 0)

    updateActive((p) => {
      const nextTransactions = [...created, ...p.transactions]
      return {
        ...p,
        savedTotal: p.savedTotal + saveDelta,
        streakDays: computeConsecutiveStreak(nextTransactions, nowDate),
        lastSaveDate: saveDelta > 0 ? todayKey : p.lastSaveDate,
        transactions: nextTransactions,
      }
    })
  }

  const quickSave = (amount: number, title = 'Quick save') => {
    addTransactions([{ title, amount, category: 'Savings', type: 'save' }])
  }

  const updateTransaction = (
    txId: string,
    patch: Partial<Pick<Transaction, 'title' | 'amount' | 'category' | 'recurring' | 'note'>>
  ) => {
    updateActive((p) => {
      let saveAmountDiff = 0
      const nextTransactions = p.transactions.map((t) => {
        if (t.id !== txId) return t
        const nextAmount = typeof patch.amount === 'number' ? patch.amount : t.amount
        if (t.type === 'save') {
          saveAmountDiff = nextAmount - t.amount
        }
        return { ...t, ...patch, amount: nextAmount }
      })
      return {
        ...p,
        savedTotal: Math.max(0, p.savedTotal + saveAmountDiff),
        streakDays: computeConsecutiveStreak(nextTransactions),
        transactions: nextTransactions,
      }
    })
  }

  const deleteTransaction = (txId: string) => {
    updateActive((p) => {
      const target = p.transactions.find((t) => t.id === txId)
      const delta = target && target.type === 'save' ? target.amount : 0
      const nextTransactions = p.transactions.filter((t) => t.id !== txId)
      return {
        ...p,
        savedTotal: Math.max(0, p.savedTotal - delta),
        streakDays: computeConsecutiveStreak(nextTransactions),
        transactions: nextTransactions,
      }
    })
  }

  const appendMessagesToProfile = (
    profileId: string,
    msgs: Omit<ChatMessage, 'id' | 'timestamp'>[]
  ) => {
    const now = new Date().toISOString()
    const created: ChatMessage[] = msgs.map((m) => ({
      ...m,
      id: makeId('msg'),
      timestamp: now,
    }))
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === profileId ? { ...p, messages: [...p.messages, ...created] } : p
      )
    )
  }

  const appendMessages = (msgs: Omit<ChatMessage, 'id' | 'timestamp'>[]) => {
    if (!activeId) return
    appendMessagesToProfile(activeId, msgs)
  }

  const updateGoal = (patch: Partial<Pick<UserProfile, 'goalLabel' | 'goalTarget' | 'weeklySaveTarget' | 'weeklyWasteEstimate' | 'weeklySpendCap'>>) => {
    updateActive((p) => ({ ...p, ...patch }))
  }

  const updateReminders = (patch: Partial<ReminderSettings>) => {
    updateActive((p) => ({ ...p, reminders: { ...p.reminders, ...patch } }))
  }

  const dismissWeeklyBanner = (weekKey: string) => {
    updateActive((p) => ({
      ...p,
      reminders: {
        ...p.reminders,
        dismissedWeek: weekKey,
      },
    }))
  }

  const completeWeeklyCheckIn = (input: {
    weekKey: string
    savedAmount?: number
    habitNum: number
    note?: string
  }) => {
    const nowDate = new Date()
    const nowIso = nowDate.toISOString()
    const todayKey = getLocalDateKey(nowDate)
    const windowStart = new Date(
      nowDate.getFullYear(),
      nowDate.getMonth(),
      nowDate.getDate() - 6
    ).getTime()
    const extraSave = input.savedAmount && input.savedAmount > 0 ? Math.round(input.savedAmount) : 0
    const cleanNote = input.note?.trim() || undefined

    updateActive((p) => {
      let spentThisWeek = 0
      let savedThisWeek = 0
      for (const tx of p.transactions) {
        if (new Date(tx.date).getTime() >= windowStart) {
          if (tx.type === 'spend') spentThisWeek += tx.amount
          else savedThisWeek += tx.amount
        }
      }

      const extraTx: Transaction[] =
        extraSave > 0
          ? [
              {
                id: makeId('tx'),
                title: 'Weekly check-in stash',
                amount: extraSave,
                category: 'Savings',
                type: 'save',
                date: nowIso,
                note: cleanNote,
              },
            ]
          : []

      const entry: WeeklyCheckIn = {
        weekKey: input.weekKey,
        completedAt: nowIso,
        spentThisWeek,
        savedThisWeek: savedThisWeek + extraSave,
        habitNum: input.habitNum,
        note: cleanNote,
      }

      const nextCheckIns = [
        entry,
        ...(p.weeklyCheckIns || []).filter((c) => c.weekKey !== input.weekKey),
      ]

      const nextTransactions = [...extraTx, ...p.transactions]
      return {
        ...p,
        savedTotal: p.savedTotal + extraSave,
        streakDays: computeConsecutiveStreak(nextTransactions, nowDate),
        lastSaveDate: extraSave > 0 ? todayKey : p.lastSaveDate,
        transactions: nextTransactions,
        weeklyCheckIns: nextCheckIns,
        reminders: {
          ...p.reminders,
          lastCheckInWeek: input.weekKey,
          lastCheckInAt: nowIso,
        },
      }
    })
  }

  const addSubscription = (item: Omit<SubscriptionItem, 'id' | 'createdAt'>) => {
    const cleanName = item.name.trim()
    const amt = Math.round(item.amount)
    if (!cleanName || !Number.isFinite(amt) || amt <= 0) return
    const created: SubscriptionItem = {
      ...item,
      id: makeId('sub'),
      name: cleanName,
      amount: amt,
      ...(item.cycle === 'custom'
        ? {
            customEvery: Math.max(1, Math.round(item.customEvery || 1)),
            customUnit: item.customUnit || 'months',
          }
        : {}),
      note: item.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    }
    updateActive((p) => ({
      ...p,
      subscriptions: [created, ...(p.subscriptions || [])],
    }))
  }

  const updateSubscription = (
    subId: string,
    patch: Partial<Omit<SubscriptionItem, 'id' | 'createdAt'>>
  ) => {
    updateActive((p) => ({
      ...p,
      subscriptions: (p.subscriptions || []).map((s) =>
        s.id === subId ? { ...s, ...patch } : s
      ),
    }))
  }

  const deleteSubscription = (subId: string) => {
    updateActive((p) => ({
      ...p,
      subscriptions: (p.subscriptions || []).filter((s) => s.id !== subId),
    }))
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
    updateTransaction,
    deleteTransaction,
    appendMessages,
    appendMessagesToProfile,
    updateGoal,
    updateReminders,
    dismissWeeklyBanner,
    completeWeeklyCheckIn,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    deleteProfile,
  }
}
