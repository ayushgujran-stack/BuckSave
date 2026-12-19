import type { DetectedLeak, ExpenseCategory, Transaction, UserProfile } from '../types'
import { LLA_HABIT_TIPS, formatINR } from '../data/presets'

export interface ParsedEntry {
  title: string
  amount: number
  category: ExpenseCategory
  type: 'spend' | 'save'
}

const CATEGORY_RULES: { category: ExpenseCategory; words: string[] }[] = [
  { category: 'Delivery', words: ['swiggy', 'zomato', 'delivery', 'pizza', 'burger', 'momos', 'late night', 'order'] },
  { category: 'Food & Chai', words: ['chai', 'coffee', 'tea', 'snack', 'canteen', 'cafe', 'maggi', 'bun', 'food', 'lunch', 'breakfast', 'drink', 'juice'] },
  { category: 'Commute', words: ['auto', 'uber', 'ola', 'rapido', 'metro', 'bus', 'train', 'cab', 'petrol', 'fuel', 'rickshaw'] },
  { category: 'Subscriptions', words: ['netflix', 'spotify', 'prime', 'hotstar', 'subscription', 'ott', 'icloud', 'youtube', 'plan', 'renewal'] },
  { category: 'Study', words: ['print', 'xerox', 'notes', 'book', 'pen', 'stationery', 'course', 'coaching', 'exam', 'class'] },
  { category: 'Fun', words: ['movie', 'game', 'concert', 'party', 'mall', 'clothes', 'shoe', 'sneaker', 'outing', 'fest', 'bgmi', 'valorant'] },
]

export function detectCategory(text: string): ExpenseCategory {
  const lower = text.toLowerCase()
  for (const rule of CATEGORY_RULES) {
    if (rule.words.some((w) => lower.includes(w))) {
      return rule.category
    }
  }
  return 'Fun'
}

export function parseMessageEntries(input: string): ParsedEntry[] {
  const parts = input
    .split(/\s*(?:,|&|\band\b|\+)\s*/i)
    .map((p) => p.trim())
    .filter(Boolean)

  const entries: ParsedEntry[] = []

  for (const part of parts) {
    const match = part.match(/(?:(?:₹|\b(?:rs\.?|inr))\s*)?(\d[\d,]*)/i)
    if (!match) continue
    const amount = Number(match[1].replace(/,/g, ''))
    if (!amount || amount <= 0) continue

    const lower = part.toLowerCase()
    const isSave = /(saved|save|banked|stashed|skipped|kept|put aside)/i.test(lower)

    const rawTitle = part
      .replace(match[0], '')
      .replace(/\b(spent|paid|bought|for|on|got|saved|save|banked|stashed|rs|inr|₹|rupees)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()

    const title = rawTitle
      ? rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1)
      : isSave
      ? 'Quick save'
      : 'Expense'

    entries.push({
      title,
      amount,
      category: isSave ? 'Savings' : detectCategory(part),
      type: isSave ? 'save' : 'spend',
    })
  }

  return entries
}

export function getTimeline(target: number, saved: number, weeklySave: number) {
  const remaining = Math.max(0, target - saved)
  const safeWeekly = Math.max(100, weeklySave)
  const weeks = Math.ceil(remaining / safeWeekly)
  const months = weeks / 4.33
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0
  return { remaining, weeks, months, pct }
}

export function getDaysShaved(amount: number, weeklySave: number) {
  const dailyRate = Math.max(15, weeklySave / 7)
  return Math.max(0.2, amount / dailyRate)
}

export function compoundValue(monthlyAmount: number, years: number, annualRate = 0.08) {
  const r = annualRate / 12
  const n = years * 12
  if (monthlyAmount <= 0) return 0
  return Math.round(monthlyAmount * ((Math.pow(1 + r, n) - 1) / r))
}

export function detectLeaks(transactions: Transaction[], goalTarget: number): DetectedLeak[] {
  const spendTx = transactions.filter((t) => t.type === 'spend')
  const grouped = new Map<string, Transaction[]>()

  for (const tx of spendTx) {
    const key = tx.title.toLowerCase().trim()
    const list = grouped.get(key) || []
    list.push(tx)
    grouped.set(key, list)
  }

  const swapMap: Record<ExpenseCategory, { tip: string; habit: string }> = {
    'Food & Chai': { tip: 'Cut 2 runs/week or make it at home', habit: 'Habit 3' },
    Delivery: { tip: 'Swap late orders for hostel/home stash', habit: 'Habit 8' },
    Subscriptions: { tip: 'Share family plan or pause unused apps', habit: 'Habit 3' },
    Commute: { tip: 'Split rides or switch to a weekly pass', habit: 'Habit 7' },
    Study: { tip: 'Buy packs once a month instead of daily', habit: 'Habit 7' },
    Fun: { tip: 'Wait 48 hours before impulse buys', habit: 'Habit 5' },
    Savings: { tip: 'Keep going', habit: 'Habit 6' },
  }

  const leaks: DetectedLeak[] = []

  grouped.forEach((items, key) => {
    const isSub = items.some((i) => i.category === 'Subscriptions')
    if (items.length >= 2 || isSub) {
      const total = items.reduce((s, i) => s + i.amount, 0)
      const unitAmount = Math.max(1, Math.round(total / items.length))
      const weeklyAvg = isSub ? Math.round((total * 12) / 52) : total
      const yearlyCost = weeklyAvg * 52
      const cat = items[0].category
      const swap = swapMap[cat]

      leaks.push({
        id: `leak-${key}`,
        title: items[0].title,
        category: cat,
        count: items.length,
        unitAmount,
        weeklyAvg,
        yearlyCost,
        pctOfGoal: goalTarget > 0 ? Math.min(100, Math.round((yearlyCost / goalTarget) * 100)) : 0,
        swapTip: swap.tip,
        habitRef: swap.habit,
      })
    }
  })

  return leaks.sort((a, b) => b.yearlyCost - a.yearlyCost).slice(0, 6)
}

export function buildCoachReply(
  profile: UserProfile,
  entries: ParsedEntry[],
  rawInput: string
): { text: string; tag?: string; amount?: number; kind: 'spend' | 'save' | 'tip' } {
  const firstName = profile.name.split(' ')[0] || 'friend'

  if (entries.length === 0) {
    const lower = rawInput.toLowerCase()
    if (lower.includes('leak') || lower.includes('waste') || lower.includes('sub') || lower.includes('cut')) {
      const leaks = detectLeaks(profile.transactions, profile.goalTarget)
      if (leaks.length > 0) {
        return {
          text: `Top leak right now: ${leaks[0].title} (${formatINR(leaks[0].yearlyCost)}/yr). ${leaks[0].swapTip}.`,
          tag: leaks[0].habitRef,
          kind: 'tip',
        }
      }
      return {
        text: `No repeat leaks detected yet, ${firstName}. Log a few daily spends so recurring patterns surface.`,
        tag: 'Habit 2',
        kind: 'tip',
      }
    }
    if (lower.includes('bnpl') || lower.includes('borrow') || lower.includes('emi') || lower.includes('pay later')) {
      const h = LLA_HABIT_TIPS[0]
      return { text: `${h.title}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('record') || lower.includes('track') || lower.includes('ledger') || lower.includes('receipt')) {
      const h = LLA_HABIT_TIPS[3]
      return { text: `${h.title}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('big') || lower.includes('48') || lower.includes('cool') || lower.includes('impulse')) {
      const h = LLA_HABIT_TIPS[4]
      return { text: `${h.title}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('invest') || lower.includes('compound') || lower.includes('grow')) {
      const h = LLA_HABIT_TIPS[5]
      const projected = compoundValue(profile.weeklySaveTarget * 4, 3)
      return {
        text: `${h.title}: ${h.line} At ${formatINR(profile.weeklySaveTarget)}/wk, 3 years at 8% reaches ${formatINR(projected)}.`,
        tag: `Habit ${h.num}`,
        kind: 'tip',
      }
    }
    if (lower.includes('bulk') || lower.includes('pack') || lower.includes('pass') || lower.includes('commute')) {
      const h = LLA_HABIT_TIPS[6]
      return { text: `${h.title}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('health') || lower.includes('junk') || lower.includes('late') || lower.includes('swiggy') || lower.includes('zomato')) {
      const h = LLA_HABIT_TIPS[7]
      return { text: `${h.title}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('habit') || lower.includes('learn') || lower.includes('tip')) {
      const idx = profile.messages.length % LLA_HABIT_TIPS.length
      const h = LLA_HABIT_TIPS[idx]
      return {
        text: `Habit ${h.num} (${h.title}): ${h.line}`,
        tag: `Habit ${h.num}`,
        kind: 'tip',
      }
    }
    if (lower.includes('goal') || lower.includes('eta') || lower.includes('how long') || lower.includes('left')) {
      const { remaining, weeks, pct } = getTimeline(profile.goalTarget, profile.savedTotal, profile.weeklySaveTarget)
      return {
        text: `${firstName}, ${profile.goalLabel} is at ${pct}% (${formatINR(remaining)} left). At ${formatINR(profile.weeklySaveTarget)}/wk, that is ~${weeks} wks.`,
        tag: 'Goal',
        kind: 'tip',
      }
    }
    if (lower.includes('motivat') || lower.includes('worth') || lower.includes('small') || lower.includes('streak')) {
      const { weeks } = getTimeline(profile.goalTarget, profile.savedTotal, profile.weeklySaveTarget)
      return {
        text: `${firstName}, ₹50/day sounds tiny. Over a year it is ₹18,250. Stay on pace and ${profile.goalLabel} hits in ~${weeks} wks.`,
        tag: 'Mindset',
        kind: 'tip',
      }
    }
    return {
      text: `Got it, ${firstName}. Try typing "140 cold coffee" or "saved 200" and I will track it instantly.`,
      tag: 'Coach',
      kind: 'tip',
    }
  }

  const totalAmount = entries.reduce((s, e) => s + e.amount, 0)
  const allSaves = entries.every((e) => e.type === 'save')

  if (allSaves) {
    const days = getDaysShaved(totalAmount, profile.weeklySaveTarget)
    const label = days >= 1 ? `${days.toFixed(1)} days` : `${Math.round(days * 24)} hrs`
    return {
      text: `W move, ${firstName}. Banked ${formatINR(totalAmount)}. ${profile.goalLabel} is ${label} closer.`,
      tag: 'Saved',
      amount: totalAmount,
      kind: 'save',
    }
  }

  const catSummary = Array.from(new Set(entries.map((e) => e.category))).join(' · ')
  const yearlyIfDaily = totalAmount * 365
  const pct = profile.goalTarget > 0 ? Math.round((yearlyIfDaily / profile.goalTarget) * 100) : 0
  const extra =
    totalAmount <= 250
      ? ` Daily, that is ${formatINR(yearlyIfDaily)}/yr (${Math.min(pct, 999)}% of ${profile.goalLabel}).`
      : ` Logged cleanly — check your weekly cap.`

  return {
    text: `Logged ${formatINR(totalAmount)}, ${firstName}.${extra}`,
    tag: catSummary,
    amount: totalAmount,
    kind: 'spend',
  }
}

export function getCoachReply(
  profile: UserProfile,
  entries: ParsedEntry[],
  rawInput: string
): { text: string; tag?: string; amount?: number; kind: 'spend' | 'save' | 'tip'; source: 'local' } {
  const reply = buildCoachReply(profile, entries, rawInput)
  return { ...reply, source: 'local' }
}

/**
 * Calls the secure server-side /api/coach endpoint (uses developer's hidden GEMINI_API_KEY).
 * Zero key input is ever shown to users. Automatically falls back to the instant local coach
 * if running offline, if no server key is configured, or if Gemini errors/times out.
 */
export async function requestCoachReply(
  profile: UserProfile,
  entries: ParsedEntry[],
  rawInput: string
): Promise<{ text: string; tag?: string; amount?: number; kind: 'spend' | 'save' | 'tip'; source: 'gemini' | 'local' }> {
  const local = getCoachReply(profile, entries, rawInput)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 6000)
  try {
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message: rawInput,
        contextText: local.text,
        profile: {
          name: profile.name,
          goalLabel: profile.goalLabel,
          goalTarget: profile.goalTarget,
          savedTotal: profile.savedTotal,
          weeklySaveTarget: profile.weeklySaveTarget,
        },
      }),
    })
    clearTimeout(timer)
    if (!res.ok) return local
    const data = await res.json()
    if (data?.text && typeof data.text === 'string') {
      return { ...local, text: data.text, source: 'gemini' }
    }
    return local
  } catch {
    clearTimeout(timer)
    return local
  }
}
