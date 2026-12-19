import { GoalPreset, Transaction } from '../types'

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
  'Small hits stack. ₹50/day is ₹18,250 a year.',
  'Week 1 feels slow. Week 4 feels like a cheat code.',
  'Big goals are just boring ₹100 wins on repeat.',
  'Skipped impulse = future flex. Keep rolling.',
  'You are not broke. Your chai and apps are just loud.',
  'Every ₹140 banked shaves time right off your clock.',
  'Zero guilt. Just one smarter tap today.',
  'Most students guess. You actually see the numbers.',
]

export const LLA_HABIT_TIPS = [
  {
    num: 1,
    title: 'Borrow wisely',
    line: 'Skip BNPL for wants. If it is not urgent, wait.',
  },
  {
    num: 2,
    title: 'Track every rupee',
    line: 'If you cannot see a ₹40 leak, it runs the month.',
  },
  {
    num: 3,
    title: 'Cut bad spending',
    line: 'Audit unused apps before you buy anything new.',
  },
  {
    num: 4,
    title: 'Keep records clean',
    line: 'One ledger beats 40 messy UPI screenshots.',
  },
  {
    num: 5,
    title: 'Wait on big buys',
    line: 'Give huge purchases a 48-hour cool-off.',
  },
  {
    num: 6,
    title: 'Make cash grow',
    line: 'Idle money shrinks. Compounding rewards early starts.',
  },
  {
    num: 7,
    title: 'Buy in bulk',
    line: 'Packs and student passes beat daily single buys.',
  },
  {
    num: 8,
    title: 'Protect your health',
    line: 'Late-night junk drains both energy and wallet.',
  },
  {
    num: 9,
    title: 'Never stop learning',
    line: '5 minutes a week keeps scams and bad habits out.',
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
    { id: 't6', title: 'Auto to college', amount: 60, category: 'Commute', type: 'spend', date: daysAgo(2), recurring: true },
    { id: 't7', title: 'Spotify Premium', amount: 119, category: 'Subscriptions', type: 'spend', date: daysAgo(2), recurring: true },
    { id: 't8', title: 'Week stash', amount: 500, category: 'Savings', type: 'save', date: daysAgo(2) },
    { id: 't9', title: 'Chai & bun', amount: 55, category: 'Food & Chai', type: 'spend', date: daysAgo(3), recurring: true },
    { id: 't10', title: 'Late-night delivery', amount: 210, category: 'Delivery', type: 'spend', date: daysAgo(3), recurring: true },
    { id: 't11', title: 'Printouts & notes', amount: 90, category: 'Study', type: 'spend', date: daysAgo(4) },
    { id: 't12', title: 'Cold coffee', amount: 140, category: 'Food & Chai', type: 'spend', date: daysAgo(4), recurring: true },
    { id: 't13', title: 'OTT Bundle', amount: 199, category: 'Subscriptions', type: 'spend', date: daysAgo(5), recurring: true },
    { id: 't14', title: 'Round-up save', amount: 150, category: 'Savings', type: 'save', date: daysAgo(5) },
    { id: 't15', title: 'Movie snack', amount: 180, category: 'Fun', type: 'spend', date: daysAgo(6) },
    { id: 't16', title: 'Chai & bun', amount: 55, category: 'Food & Chai', type: 'spend', date: daysAgo(6), recurring: true },
  ]
}

export function formatINR(value: number): string {
  return `₹${Math.round(value).toLocaleString('en-IN')}`
}

export function estimateGoalCost(rawText: string): { label: string; cost: number } {
  const clean = rawText.trim()
  const lower = clean.toLowerCase()
  const amountMatch = clean.match(/(\d[\d,]*)\s*(k|K)?/)
  if (amountMatch) {
    const num = Number(amountMatch[1].replace(/,/g, ''))
    const cost = amountMatch[2] ? num * 1000 : num
    if (cost >= 500) {
      const stripped = clean.replace(amountMatch[0], '').replace(/\s+/g, ' ').trim()
      return { label: stripped || 'Custom Goal', cost }
    }
  }
  if (lower.includes('iphone') || lower.includes('mac')) return { label: clean, cost: 75000 }
  if (lower.includes('phone') || lower.includes('mobile')) return { label: clean, cost: 28000 }
  if (lower.includes('laptop') || lower.includes('pc')) return { label: clean, cost: 55000 }
  if (lower.includes('abroad') || lower.includes('college') || lower.includes('uni')) return { label: clean, cost: 250000 }
  if (lower.includes('trip') || lower.includes('goa') || lower.includes('travel')) return { label: clean, cost: 12000 }
  if (lower.includes('bike') || lower.includes('scoot')) return { label: clean, cost: 85000 }
  if (lower.includes('concert') || lower.includes('fest') || lower.includes('show')) return { label: clean, cost: 6500 }
  if (lower.includes('shoe') || lower.includes('sneaker')) return { label: clean, cost: 8000 }
  if (lower.includes('headphone') || lower.includes('airpod') || lower.includes('earbud')) return { label: clean, cost: 14000 }
  if (lower.includes('camera')) return { label: clean, cost: 45000 }
  return { label: clean || 'My Goal', cost: 15000 }
}
