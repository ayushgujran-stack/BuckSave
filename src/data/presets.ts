import type { GoalPreset, SubscriptionItem, Transaction } from '../types'

export const GOAL_PRESETS: GoalPreset[] = [
  {
    id: 'phone',
    label: 'New Phone',
    estimatedCost: 28000,
    defaultWeeklySave: 800,
    icon: 'smartphone',
    tagline: 'Upgrade without EMIs',
  },
  {
    id: 'trip',
    label: 'Trip',
    estimatedCost: 12000,
    defaultWeeklySave: 600,
    icon: 'plane',
    tagline: 'Goa, hills, or weekend escape',
  },
  {
    id: 'abroad',
    label: 'Study Abroad',
    estimatedCost: 250000,
    defaultWeeklySave: 2000,
    icon: 'graduation',
    tagline: 'Flight + starter fund',
  },
  {
    id: 'laptop',
    label: 'Laptop',
    estimatedCost: 55000,
    defaultWeeklySave: 1100,
    icon: 'laptop',
    tagline: 'Build, edit, learn faster',
  },
  {
    id: 'concert',
    label: 'Concert Pass',
    estimatedCost: 6500,
    defaultWeeklySave: 500,
    icon: 'music',
    tagline: 'Front row energy',
  },
  {
    id: 'safety',
    label: 'Safety Stash',
    estimatedCost: 10000,
    defaultWeeklySave: 500,
    icon: 'shield',
    tagline: 'Zero panic month-end',
  },
]

export const MOTIVATION_LINES = [
  'Lowkey wild: ₹50/day is ₹18,250 a year.',
  'Week 1 drags. Week 4 hits like a cheat code.',
  'Big goals are just boring ₹100 wins on repeat.',
  'Skipped impulse equals future flex. Stay locked.',
  'Not broke. Your chai and apps are just loud.',
  'Every ₹140 stashed pulls your goal closer.',
  'No guilt, no cap. Just one smarter tap today.',
  'Most students guess. You actually run the numbers.',
]

export const LLA_HABIT_TIPS = [
  {
    num: 1,
    title: 'Borrow wisely',
    line: 'Skip buy-now-pay-later and EMIs for wants. Wait till you have the cash.',
  },
  {
    num: 2,
    title: 'Track every rupee',
    line: 'Small ₹40 spends add up fast when you stop looking.',
  },
  {
    num: 3,
    title: 'Cut bad spending',
    line: 'Cancel apps and subs you forgot about before buying new stuff.',
  },
  {
    num: 4,
    title: 'Keep records clean',
    line: 'One clean list beats 40 messy payment screenshots.',
  },
  {
    num: 5,
    title: 'Wait on big buys',
    line: 'Sleep on big purchases for 2 days before you pay.',
  },
  {
    num: 6,
    title: 'Make cash grow',
    line: 'Money sitting idle loses value. Start small and let it build.',
  },
  {
    num: 7,
    title: 'Buy in bulk',
    line: 'Bigger packs and student passes cost less than daily single buys.',
  },
  {
    num: 8,
    title: 'Protect your health',
    line: 'Late-night junk drains both your energy and your wallet.',
  },
  {
    num: 9,
    title: 'Never stop learning',
    line: '5 minutes a week keeps scams and bad money habits out.',
  },
]

export function makeDemoTransactions(): Transaction[] {
  const daysAgo = (d: number) => {
    const dt = new Date()
    dt.setDate(dt.getDate() - d)
    return dt.toISOString()
  }

  return [
    { id: 't1', title: 'Cold coffee', amount: 140, category: 'Food & Chai', type: 'spend', date: daysAgo(0), recurring: true },
    { id: 't2', title: 'Auto to coaching', amount: 60, category: 'Commute', type: 'spend', date: daysAgo(0), recurring: true },
    { id: 't3', title: 'Skipped Swiggy', amount: 220, category: 'Savings', type: 'save', date: daysAgo(0) },
    { id: 't4', title: 'Late-night delivery', amount: 240, category: 'Delivery', type: 'spend', date: daysAgo(1), recurring: true },
    { id: 't5', title: 'Cold coffee', amount: 140, category: 'Food & Chai', type: 'spend', date: daysAgo(1), recurring: true },
    { id: 't5s', title: 'Skipped auto', amount: 60, category: 'Savings', type: 'save', date: daysAgo(1) },
    { id: 't6', title: 'Auto to college', amount: 60, category: 'Commute', type: 'spend', date: daysAgo(2), recurring: true },
    { id: 't7', title: 'Spotify Premium', amount: 119, category: 'Subscriptions', type: 'spend', date: daysAgo(2), recurring: true },
    { id: 't8', title: 'Week stash', amount: 500, category: 'Savings', type: 'save', date: daysAgo(2) },
    { id: 't9', title: 'Chai & bun', amount: 55, category: 'Food & Chai', type: 'spend', date: daysAgo(3), recurring: true },
    { id: 't9s', title: 'Round-up save', amount: 100, category: 'Savings', type: 'save', date: daysAgo(3) },
    { id: 't10', title: 'Late-night delivery', amount: 210, category: 'Delivery', type: 'spend', date: daysAgo(3), recurring: true },
    { id: 't11', title: 'Printouts & notes', amount: 90, category: 'Study', type: 'spend', date: daysAgo(4) },
    { id: 't11s', title: 'Skipped snack', amount: 80, category: 'Savings', type: 'save', date: daysAgo(4) },
    { id: 't12', title: 'Cold coffee', amount: 140, category: 'Food & Chai', type: 'spend', date: daysAgo(4), recurring: true },
    { id: 't13', title: 'OTT Bundle', amount: 199, category: 'Subscriptions', type: 'spend', date: daysAgo(5), recurring: true },
    { id: 't14', title: 'Round-up save', amount: 150, category: 'Savings', type: 'save', date: daysAgo(5) },
    { id: 't15', title: 'Movie snack', amount: 180, category: 'Fun', type: 'spend', date: daysAgo(6) },
    { id: 't16', title: 'Chai & bun', amount: 55, category: 'Food & Chai', type: 'spend', date: daysAgo(6), recurring: true },
  ]
}

export function makeDemoSubscriptions(): SubscriptionItem[] {
  const now = new Date().toISOString()
  return [
    {
      id: 'sub-1',
      name: 'Spotify Premium',
      amount: 119,
      kind: 'sub',
      cycle: 'monthly',
      status: 'keep',
      note: 'Daily commute',
      createdAt: now,
    },
    {
      id: 'sub-2',
      name: 'OTT Bundle',
      amount: 199,
      kind: 'sub',
      cycle: 'monthly',
      status: 'audit',
      note: 'Check if still used',
      createdAt: now,
    },
    {
      id: 'sub-3',
      name: 'Mobile Data Pack',
      amount: 299,
      kind: 'internet',
      cycle: 'custom',
      customEvery: 28,
      customUnit: 'days',
      status: 'keep',
      createdAt: now,
    },
    {
      id: 'sub-4',
      name: 'Hostel / PG',
      amount: 6500,
      kind: 'living',
      cycle: 'monthly',
      status: 'keep',
      note: 'Rent + WiFi split',
      createdAt: now,
    },
  ]
}

export function getBillYearlyCost(item: SubscriptionItem): number {
  if (item.cycle === 'yearly') return Math.round(item.amount)
  if (item.cycle === 'monthly') return Math.round(item.amount * 12)
  const every = Math.max(1, item.customEvery || 1)
  if (item.customUnit === 'days') return Math.round((item.amount * 365) / every)
  if (item.customUnit === 'weeks') return Math.round((item.amount * 52) / every)
  return Math.round((item.amount * 12) / every)
}

export function formatBillCycle(item: SubscriptionItem): string {
  if (item.cycle === 'yearly') return 'Yearly'
  if (item.cycle === 'monthly') return 'Monthly'
  const every = Math.max(1, item.customEvery || 1)
  const unit = item.customUnit || 'months'
  const unitLabel = every === 1 ? unit.replace(/s$/, '') : unit
  return `Every ${every} ${unitLabel}`
}

export function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

/**
 * Parses normal rupee strings and Gen Z shorthand:
 * "5000", "5,000", "₹5k", "2.5k", "20K", "1.5l", "2 lac", "1 lakh", "1.2cr" -> rounded integer rupees.
 * Returns 0 when invalid or empty.
 */
export function parseINRInput(raw: string): number {
  const cleaned = raw.trim().toLowerCase().replace(/₹|rs\.?|inr|\s+/g, '').replace(/,/g, '')
  if (!cleaned) return 0
  const m = cleaned.match(/^(\d+(?:\.\d+)?)(k|l|lac|lacs|lakh|lakhs|cr|crore|crores)?$/i)
  if (!m) return 0
  const base = Number(m[1])
  if (!Number.isFinite(base) || base <= 0) return 0
  const unit = m[2]?.toLowerCase()
  const mult =
    unit === 'k'
      ? 1000
      : unit === 'l' || unit === 'lac' || unit === 'lacs' || unit === 'lakh' || unit === 'lakhs'
      ? 100000
      : unit === 'cr' || unit === 'crore' || unit === 'crores'
      ? 10000000
      : 1
  return Math.round(base * mult)
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * Consecutive calendar days with at least one save/skip transaction.
 * - Starts at 0 when no saves exist.
 * - Multiple saves on the same day count as 1 day (never double-counted).
 * - Preserves an active streak if you saved yesterday even before today's save.
 * - Automatically resets to 0 if a full day is missed.
 */
export function computeConsecutiveStreak(
  transactions: Transaction[],
  referenceDate: Date = new Date()
): number {
  const saveDays = new Set<string>()
  for (const tx of transactions) {
    if (tx.type !== 'save' || tx.amount <= 0) continue
    const dt = new Date(tx.date)
    if (!Number.isNaN(dt.getTime())) {
      saveDays.add(getLocalDateKey(dt))
    }
  }
  if (saveDays.size === 0) return 0

  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  )
  const todayKey = getLocalDateKey(cursor)
  if (!saveDays.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1)
    if (!saveDays.has(getLocalDateKey(cursor))) return 0
  }

  let streak = 0
  while (saveDays.has(getLocalDateKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const dayNum = d.getDay() || 7
  d.setDate(d.getDate() + 4 - dayNum)
  const utcThursday = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())
  const utcYearStart = Date.UTC(d.getFullYear(), 0, 1)
  const weekNo = Math.ceil(((utcThursday - utcYearStart) / 86400000 + 1) / 7)
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export function getWrappedUnlockStatus(
  profile: { id: string; createdAt: string; weeklyCheckIns?: unknown[] },
  nowMs: number = Date.now(),
): { unlocked: boolean; daysRemaining: number } {
  if (profile.id === 'demo-arjun') {
    return { unlocked: true, daysRemaining: 0 }
  }
  if (profile.weeklyCheckIns && profile.weeklyCheckIns.length > 0) {
    return { unlocked: true, daysRemaining: 0 }
  }
  const createdMs = new Date(profile.createdAt).getTime()
  if (!Number.isFinite(createdMs)) {
    return { unlocked: false, daysRemaining: 7 }
  }
  const ageMs = Math.max(0, nowMs - createdMs)
  if (ageMs >= WEEK_MS) {
    return { unlocked: true, daysRemaining: 0 }
  }
  return {
    unlocked: false,
    daysRemaining: Math.max(1, Math.ceil((WEEK_MS - ageMs) / DAY_MS)),
  }
}

function stripGoalPrefix(raw: string): string {
  let text = raw.trim()
  const prefixRe =
    /^(?:i\s+(?:want|wanna|need|would\s+like)\s+to\s+(?:save\s+up\s+for|save\s+for|buy|get)|saving\s+up\s+for|saving\s+for|save\s+up\s+for|save\s+for|buy|get|manifesting|manifest)\s+(?:(?:a|an|the|my|new)\s+)?/i
  let prev = ''
  while (text && text !== prev) {
    prev = text
    text = text.replace(prefixRe, '').trim()
  }
  if (/^(?:a|an)\s+/i.test(text)) {
    text = text.replace(/^(?:a|an)\s+/i, '').trim()
  }
  return text
}

function formatGoalLabel(raw: string): string {
  const cleaned = raw
    .replace(/^[\s\-–—:]+|[\s\-–—:]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned) return ''
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

export function estimateGoalCost(rawText: string): { label: string; cost: number } {
  const trimmed = rawText.trim()
  if (!trimmed) return { label: 'My Goal', cost: 15000 }

  const clean = stripGoalPrefix(trimmed) || trimmed
  const lower = clean.toLowerCase()

  const unitMultipliers: Record<string, number> = {
    k: 1000,
    l: 100000,
    lac: 100000,
    lacs: 100000,
    lakh: 100000,
    lakhs: 100000,
    cr: 10000000,
    crore: 10000000,
    crores: 10000000,
  }

  const amountRe = /(?:(?:₹|\b(?:rs\.?|inr))\s*)?(\d+(?:,\d+)*(?:\.\d+)?)\s*(k|l|lac|lacs|lakh|lakhs|cr|crore|crores)?\b/gi
  for (const match of clean.matchAll(amountRe)) {
    const num = Number(match[1].replace(/,/g, ''))
    if (!Number.isFinite(num) || num <= 0) continue
    const unit = match[2]?.toLowerCase()
    const multiplier = unit ? unitMultipliers[unit] ?? 1 : 1
    const cost = Math.round(num * multiplier)
    if (cost >= 500) {
      const stripped = clean
        .replace(match[0], ' ')
        .replace(/\b(?:for|around|approx|about|worth|under)\b/gi, ' ')
      const label = formatGoalLabel(stripped)
      return { label: label || 'Custom Goal', cost }
    }
  }

  const niceLabel = formatGoalLabel(clean) || 'My Goal'
  if (lower.includes('iphone') || lower.includes('mac')) return { label: niceLabel, cost: 75000 }
  if (lower.includes('phone') || lower.includes('mobile')) return { label: niceLabel, cost: 28000 }
  if (lower.includes('laptop') || lower.includes('pc')) return { label: niceLabel, cost: 55000 }
  if (lower.includes('abroad') || lower.includes('college') || lower.includes('uni')) return { label: niceLabel, cost: 250000 }
  if (lower.includes('trip') || lower.includes('goa') || lower.includes('bali') || lower.includes('travel')) return { label: niceLabel, cost: 12000 }
  if (lower.includes('bike') || lower.includes('scoot')) return { label: niceLabel, cost: 85000 }
  if (lower.includes('concert') || lower.includes('fest') || lower.includes('show')) return { label: niceLabel, cost: 6500 }
  if (lower.includes('shoe') || lower.includes('sneaker')) return { label: niceLabel, cost: 8000 }
  if (lower.includes('headphone') || lower.includes('airpod') || lower.includes('earbud')) return { label: niceLabel, cost: 14000 }
  if (lower.includes('camera')) return { label: niceLabel, cost: 45000 }
  return { label: niceLabel, cost: 15000 }
}
