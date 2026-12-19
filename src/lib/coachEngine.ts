import type { DetectedLeak, ExpenseCategory, Transaction, UserProfile } from '../types'
import { LLA_HABIT_TIPS, formatINR, getBillYearlyCost } from '../data/presets'

export interface ParsedEntry {
  title: string
  amount: number
  category: ExpenseCategory
  type: 'spend' | 'save'
  recurring?: boolean
}

const CATEGORY_RULES: { category: ExpenseCategory; patterns: RegExp[] }[] = [
  {
    category: 'Delivery',
    patterns: [
      /\b(swiggy|zomato|blinkit|zepto|instamart|dunzo|delivery|deliver|order|ordered|takeout|takeaway|dominos|pizza|burger|momos|biryani|fries|kfc|mcd|mcdonalds|subway)\b/i,
      /\blate[\s-]?night\b/i,
    ],
  },
  {
    category: 'Food & Chai',
    patterns: [
      /\b(chai|tea|coffee|cold coffee|latte|matcha|boba|shake|smoothie|juice|soda|drink|canteen|cafe|cafeteria|snack|snacks|maggi|bun|puff|samosa|vada\s?pav|dosa|idli|food|lunch|dinner|breakfast|brunch|meal|mess|tiffin|ice\s?cream|cake|chocolate|cookies|biscuit|chips)\b/i,
    ],
  },
  {
    category: 'Commute',
    patterns: [
      /\b(auto|rickshaw|uber|ola|rapido|metro|bus|train|local|cab|taxi|ride|petrol|diesel|fuel|parking|toll|fare|pass|commute|travel)\b/i,
    ],
  },
  {
    category: 'Subscriptions',
    patterns: [
      /\b(netflix|spotify|prime|hotstar|jio\s?cinema|disney|youtube\s?premium|icloud|apple\s?music|chatgpt|claude|subscription|subscriptions|sub|subs|ott|membership|plan|renewal|renew|recharge|wifi|data\s?pack)\b/i,
    ],
  },
  {
    category: 'Study',
    patterns: [
      /\b(print|prints|printout|printouts|xerox|photocopy|notes|notebook|book|books|textbook|pen|pens|pencil|pencils|stationery|highlighter|folder|course|tuition|coaching|exam|fees|fee|tuition\s?fee|library|lab|class|workshop)\b/i,
    ],
  },
  {
    category: 'Fun',
    patterns: [
      /\b(doll|dolls|toy|toys|plushie|plush|lego|figurine|collectible|gift|gifts|present|flower|flowers|movie|movies|cinema|pvr|inox|concert|fest|show|event|party|club|arcade|bowling|game|games|gaming|steam|ps5|bgmi|valorant|mall|shop|shopping|clothes|shirt|tshirt|hoodie|jeans|shoe|shoes|sneaker|sneakers|cap|bag|watch|accessory|accessories|makeup|skincare|perfume|haircut|salon|outing|hangout|date|trip|fun|entertainment)\b/i,
    ],
  },
]

const EXPLICIT_SAVE_RE =
  /\b(saved|save|saving|banked|stashed|stash|put\s+aside|put\b.+\bin\s+savings|added?\b.+\bto\s+savings)\b/i
const WEAK_SKIP_RE = /\b(skipped|skip|skipping|avoided|avoid)\b/i
const SAVE_VERB_RE =
  /\b(saved|save|saving|banked|stashed|stash|skipped|skip|skipping|kept|put\s+aside|avoided|avoid|put\b.+\bin\s+savings|added?\b.+\bto\s+savings)\b/i
const STRONG_SPEND_RE =
  /\b((?:need|have|had|got|forced)\s+to\s+pay|paid|pay|paying|spent|spend|spending|bought|purchased|charged|cost\s+me|messed\s+up|missed\s+(?:my|the))\b/i
const SKIP_PHRASE_RE =
  /\b(skipped|skip|skipping|not\s+(?:taking|going|buying|ordering|using|getting|spending)|didn'?t\s+(?:take|go|buy|order|use|get|spend)|didnt\s+(?:take|go|buy|order|use|get|spend)|avoided|avoid|instead\s+of|no\s+(?:auto|rickshaw|uber|ola|cab|chai|coffee|swiggy|zomato|delivery|snack|order))\b/i
const SPEND_VERB_RE =
  /\b(spent|spend|paid|pay|paying|bought|buy|purchased|wasted|waste|leaked|leak|logged|log|cost|got|ordered|charged)\b/i

const FILLER_WORDS = new Set([
  'i', 'im', 'ive', 'me', 'my', 'mine', 'we', 'our', 'you', 'your',
  'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'it', 'its', 'this', 'that', 'these', 'those', 'there', 'here',
  'just', 'up', 'down', 'out', 'off', 'over', 'by', 'not', 'no', 'nor',
  'dont', 'didnt', 'wont', 'cant', 'isnt', 'wasnt', 'instead',
  'of', 'from', 'to', 'in', 'into', 'at', 'for', 'on', 'with', 'about', 'without',
  'going', 'go', 'went', 'taking', 'take', 'took', 'using', 'use', 'used',
  'buying', 'buy', 'bought', 'purchase', 'purchased',
  'ordering', 'order', 'ordered', 'getting', 'get', 'got',
  'having', 'have', 'had', 'doing', 'do', 'did',
  'because', 'since', 'so', 'as', 'if', 'then', 'than', 'and', 'or', 'but',
  'also', 'too', 'very', 'really', 'actually', 'only', 'even',
  'today', 'yesterday', 'tonight', 'morning', 'afternoon', 'evening', 'night', 'now',
  'still', 'already', 'more', 'less', 'much', 'many', 'some', 'any', 'every', 'all',
  'a', 'an', 'the', 'rs', 'inr', 'rupee', 'rupees', 'buck', 'bucks',
  'saved', 'save', 'saving', 'savings', 'banked', 'stashed', 'stash',
  'skipped', 'skip', 'skipping', 'kept', 'put', 'aside', 'added', 'add',
  'spent', 'spend', 'spending', 'paid', 'pay', 'paying',
  'wasted', 'waste', 'leaked', 'leak', 'logged', 'log', 'cost', 'worth',
  'around', 'like', 'maybe', 'avoided', 'avoid',
  'recurring', 'repeat', 'repeating', 'daily', 'weekly', 'monthly',
  'day', 'week', 'month', 'year', 'money', 'cash', 'upi',
])

const COMPOUND_PHRASES: RegExp[] = [
  /\bauto\s+rickshaw\b/i,
  /\bcold\s+coffee\b/i,
  /\bvada\s+pav\b/i,
  /\bice\s+cream\b/i,
  /\bdata\s+pack\b/i,
  /\byoutube\s+premium\b/i,
  /\bapple\s+music\b/i,
  /\bjio\s+cinema\b/i,
  /\btuition\s+fee\b/i,
  /\blate[\s-]?night\b/i,
]

function extractItemKeywords(text: string): string {
  const cleaned = text
    .replace(/₹/g, ' ')
    .replace(/['’]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) return ''

  // 1) Prefer recognizable compound phrases or category keywords (deduplicated).
  const matched: string[] = []
  const seen = new Set<string>()
  const addMatch = (phrase: string) => {
    const norm = phrase.toLowerCase().replace(/\s+/g, ' ').trim()
    if (!norm || seen.has(norm)) return
    // Skip if already covered inside an existing longer phrase
    if (matched.some((m) => m.includes(norm))) return
    seen.add(norm)
    matched.push(norm)
  }

  for (const re of COMPOUND_PHRASES) {
    const m = cleaned.match(re)
    if (m) addMatch(m[0])
  }
  for (const rule of CATEGORY_RULES) {
    for (const re of rule.patterns) {
      const globalRe = new RegExp(re.source, re.flags.includes('g') ? re.flags : `${re.flags}g`)
      for (const m of cleaned.matchAll(globalRe)) {
        addMatch(m[0])
      }
    }
  }

  if (matched.length > 0) {
    return matched.slice(0, 2).join(' ')
  }

  // 2) Fallback: strip filler/stop words, deduplicate, keep up to 3 meaningful words.
  const words: string[] = []
  const wordSeen = new Set<string>()
  for (const raw of cleaned.split(' ')) {
    const w = raw.toLowerCase().replace(/^-+|-+$/g, '')
    if (!w || w.length <= 1 || /^\d+$/.test(w)) continue
    if (FILLER_WORDS.has(w) || wordSeen.has(w)) continue
    wordSeen.add(w)
    words.push(w)
    if (words.length >= 3) break
  }

  return words.join(' ')
}

function formatEntryTitle(rawKeyword: string, isSave: boolean, isRecurring: boolean, fullText: string): string {
  const kw = rawKeyword.trim()
  if (isSave) {
    if (!kw) return 'Quick save'
    const isSkip = SKIP_PHRASE_RE.test(fullText) || kw.length > 0
    return isSkip ? `Skipped ${kw}` : kw.charAt(0).toUpperCase() + kw.slice(1)
  }
  if (!kw) return isRecurring ? 'Recurring leak' : 'Expense'
  return kw.charAt(0).toUpperCase() + kw.slice(1)
}

function stripActionVerbs(text: string): string {
  return extractItemKeywords(text)
}

export function detectCategory(text: string): ExpenseCategory {
  const cleaned = stripActionVerbs(text)
  for (const rule of CATEGORY_RULES) {
    if (rule.patterns.some((re) => re.test(cleaned))) {
      return rule.category
    }
  }
  return 'Fun'
}

const WORD_NUMS: Record<string, string> = {
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  twelve: '12',
}

function normalizeWordNumbers(text: string): string {
  return text.replace(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b/gi,
    (m) => WORD_NUMS[m.toLowerCase()] || m
  )
}

function isComparisonOrHypothetical(text: string): boolean {
  const lower = text.toLowerCase().trim()
  if (lower.endsWith('?')) return true
  if (
    /^(how|what|why|when|where|who|can|should|could|would|do|does|did|is|are|will|tell|show|give|help|explain|compare)\b/i.test(
      lower
    )
  ) {
    return true
  }
  return /\b(which one|should i|would it|could i|is it better|better to|worth buying|worth it|what if|if i had to|if i buy|if i spend|if i get|if i take|choose between|decide between|vs\.?|versus|compare|or should|or i have to|or spending|per day|every day for)\b/i.test(
    lower
  )
}

function parseTradeoffComparison(rawInput: string, firstName: string, goalLabel: string): string | null {
  const text = normalizeWordNumbers(rawInput).replace(/(\d),(\d{3})/g, '$1$2').replace(/(\d),(\d{2})/g, '$1$2')
  const lower = text.toLowerCase()

  const looksLikeChoice = /\b(or|vs\.?|versus|which one|choose|better|compare)\b/i.test(lower)
  if (!looksLikeChoice) return null

  // Extract recurring rate like "10 per day", "10/day", "500 a month", "200 per week"
  const rateMatch = lower.match(
    /(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(?:rs\.?|rupees|inr|bucks)?\s*(?:per|a|every|\/)\s*(day|daily|week|wk|month|mo|year|yr)\b/i
  )
  // Extract duration like "4 years", "6 months", "20 weeks"
  const durMatch = lower.match(/(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?|weeks?|wks?|days?)\b/i)

  // Extract all plain amounts >= 50 (ignoring the duration number & rate number)
  const rateNum = rateMatch ? Number(rateMatch[1]) : null
  const durNum = durMatch ? Number(durMatch[1]) : null
  const allNums = Array.from(text.matchAll(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)(?:\s*(k|l|lakh|lakhs))?\b/gi))
    .map((m) => {
      const base = Number(m[1])
      const unit = m[2]?.toLowerCase()
      const mult = unit === 'k' ? 1000 : unit && unit.startsWith('l') ? 100000 : 1
      return Math.round(base * mult)
    })
    .filter((n) => Number.isFinite(n) && n > 0)

  const lumpSum = allNums.find((n) => n >= 100 && n !== rateNum && n !== durNum)

  if (lumpSum && rateMatch && durMatch) {
    const rate = Number(rateMatch[1])
    const unit = rateMatch[2].toLowerCase()
    const durValue = Number(durMatch[1])
    const durUnit = durMatch[2].toLowerCase()

    // Convert duration to years
    let years = durValue
    if (durUnit.startsWith('mo')) years = durValue / 12
    else if (durUnit.startsWith('wk') || durUnit.startsWith('week')) years = durValue / 52
    else if (durUnit.startsWith('day')) years = durValue / 365

    // Annualize rate
    let yearlyRate = rate
    if (unit.startsWith('day') || unit === 'daily') yearlyRate = rate * 365
    else if (unit.startsWith('w')) yearlyRate = rate * 52
    else if (unit.startsWith('m')) yearlyRate = rate * 12

    const recurringTotal = Math.round(yearlyRate * years)
    const diff = Math.abs(lumpSum - recurringTotal)
    const durLabel = `${durValue} ${durValue === 1 ? 'yr' : 'yrs'}`
    const rateLabel = `${formatINR(rate)}/${unit.startsWith('day') || unit === 'daily' ? 'day' : unit.startsWith('w') ? 'wk' : unit.startsWith('m') ? 'mo' : 'yr'}`

    if (recurringTotal < lumpSum) {
      return `Math check, ${firstName}: ${rateLabel} for ${durLabel} totals ${formatINR(recurringTotal)} vs ${formatINR(lumpSum)} today. Paying over time saves ${formatINR(diff)} — keeps more cash for ${goalLabel} unless convenience or resale wins.`
    }
    if (lumpSum < recurringTotal) {
      return `Math check, ${firstName}: ${formatINR(lumpSum)} today beats ${rateLabel} for ${durLabel} (${formatINR(recurringTotal)}) by ${formatINR(diff)}. If it lasts, the upfront buy saves more long-term.`
    }
    return `Dead tie, ${firstName}: ${formatINR(lumpSum)} today equals ${rateLabel} for ${durLabel} (${formatINR(recurringTotal)}). Pick based on flexibility and keeping cash free for ${goalLabel}.`
  }

  return null
}

export function parseMessageEntries(input: string): ParsedEntry[] {
  const trimmed = input.trim()
  const lowerAll = trimmed.toLowerCase()

  // Never log hypotheticals, comparisons, or conversational questions as expenses
  if (isComparisonOrHypothetical(trimmed)) return []

  // Skip bare greetings / small talk
  if (/^(hi|hey|hello|yo|sup|heyy|hii|thanks|thank you|thx|ok|okay|cool|nice|gm|gn|bye)\b[.!]*$/i.test(lowerAll)) {
    return []
  }

  // Long sentences (> 10 words) without explicit logging verb are chat, not quick logs
  const hasStrictLogVerb = SAVE_VERB_RE.test(lowerAll) || SPEND_VERB_RE.test(lowerAll) || /\b(leak|leaked|waste|wasted|recurring)\b/i.test(lowerAll)
  if (trimmed.split(/\s+/).length > 10 && !hasStrictLogVerb) return []

  // Count monetary numbers in the full message (excluding durations/times/counts/points).
  const TIME_UNIT_NUM_RE =
    /\b\d+(?:\.\d+)?\s*(?:am|pm|hr|hrs|hour|hours|min|mins|day|days|wk|wks|week|weeks|mo|mos|month|months|yr|yrs|year|years|tip|tips|habit|habits|time|times|point|points|pts|star|stars|mark|marks|score|x|%|percent)\b/gi
  const MONEY_TOKEN_GLOBAL_RE =
    /(?:(?:₹|\b(?:rs\.?|inr))\s*)?\d[\d,]*(?:\.\d+)?(?:\s*(?:k|l|lac|lacs|lakh|lakhs|cr|crore|crores)\b)?/gi
  const MONEY_TOKEN_RE =
    /(?:(?:₹|\b(?:rs\.?|inr))\s*)?(\d[\d,]*(?:\.\d+)?)(?:\s*(k|l|lac|lacs|lakh|lakhs|cr|crore|crores)\b)?/i

  const scrubbedForCount = trimmed.replace(TIME_UNIT_NUM_RE, ' ')
  const totalAmounts = scrubbedForCount.match(MONEY_TOKEN_GLOBAL_RE) || []

  // Protect digit commas like "17,000" or "1,20,000" before splitting multi-item messages.
  // If there is only ONE amount in the whole sentence (e.g., "I saved up 400, not taking auto rickshaw"),
  // keep the entire sentence together so we can extract the real keyword from the explanation clause.
  const parts =
    totalAmounts.length <= 1
      ? [trimmed]
      : trimmed
          .replace(/(\d),(?=\d)/g, '$1__COMMA__')
          .split(/\s*(?:,|&|\band\b|\+)\s*/i)
          .map((p) => p.replace(/__COMMA__/g, ',').trim())
          .filter(Boolean)

  const entries: ParsedEntry[] = []

  for (const part of parts) {
    // Reject standalone chunks whose only number is a time/duration/percentage/count
    const partWithoutTime = part.replace(TIME_UNIT_NUM_RE, ' ')
    const match = partWithoutTime.match(MONEY_TOKEN_RE)
    if (!match) continue
    const baseNum = Number(match[1].replace(/,/g, ''))
    const suffix = match[2]?.toLowerCase()
    const mult =
      suffix === 'k'
        ? 1000
        : suffix === 'l' ||
          suffix === 'lac' ||
          suffix === 'lacs' ||
          suffix === 'lakh' ||
          suffix === 'lakhs'
        ? 100000
        : suffix === 'cr' || suffix === 'crore' || suffix === 'crores'
        ? 10000000
        : 1
    const amount = Math.round(baseNum * mult)
    if (!amount || amount <= 0) continue

    const lower = part.toLowerCase()
    const hasExplicitSave = EXPLICIT_SAVE_RE.test(lower)
    const hasStrongSpend = STRONG_SPEND_RE.test(lower)
    const hasWeakSkip = WEAK_SKIP_RE.test(lower)
    // Strong spend phrases ("need to pay 400", "messed up", "missed my bus") beat weak "skipped"
    // unless the user explicitly says they saved/banked/stashed money.
    const isSave =
      hasExplicitSave ||
      (!hasStrongSpend && hasWeakSkip) ||
      (!hasStrongSpend && /\bkept\b/i.test(lower))
    const isRecurring =
      !isSave &&
      /\b(leak|leaked|waste|wasted|recurring|repeat|repeating|daily|every\s+day|weekly|every\s+week|monthly|every\s+month)\b/i.test(
        lower
      )
    const hasCurrencyOrVerb =
      isSave ||
      isRecurring ||
      SPEND_VERB_RE.test(lower) ||
      /\b(for|on)\b/i.test(lower) ||
      /(?:₹|\brs\.?|\binr\b|\bbucks\b)/i.test(lower)

    const matchIdx = match.index ?? 0
    const afterAmount = partWithoutTime.slice(matchIdx + match[0].length)
    const withoutAmount = partWithoutTime.replace(match[0], ' ')
    // For spends inside multi-clause sentences ("skipped my bus ... pay 400 for the auto"),
    // prefer the item keyword right after the amount so we log "Auto" instead of "Bus auto".
    const afterKeyword = !isSave && afterAmount.trim() ? extractItemKeywords(afterAmount) : ''
    const hasKnownAfterKeyword =
      Boolean(afterKeyword) &&
      CATEGORY_RULES.some((rule) => rule.patterns.some((re) => re.test(afterKeyword)))
    const keyword = hasKnownAfterKeyword ? afterKeyword : extractItemKeywords(withoutAmount)

    // For short log format like "140 cold coffee" require an item word AND amount >= 5
    if (!hasCurrencyOrVerb && (!keyword || amount < 5)) continue
    // Reject long conversational sentences without explicit spend/save verb or currency symbol
    const wordCount = part.split(/\s+/).length
    if (!hasCurrencyOrVerb && wordCount > 5) continue

    const title = formatEntryTitle(keyword, isSave, isRecurring, part)

    entries.push({
      title,
      amount,
      category: isSave ? 'Savings' : detectCategory(hasKnownAfterKeyword ? afterKeyword : withoutAmount),
      type: isSave ? 'save' : 'spend',
      ...(isRecurring ? { recurring: true } : {}),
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

function normalizeLeakKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function detectLeaks(transactions: Transaction[], goalTarget: number): DetectedLeak[] {
  const spendTx = transactions.filter((t) => t.type === 'spend')
  const saveTx = transactions.filter((t) => t.type === 'save')
  const grouped = new Map<string, Transaction[]>()

  for (const tx of spendTx) {
    const key = normalizeLeakKey(tx.title)
    if (!key) continue
    const list = grouped.get(key) || []
    list.push(tx)
    grouped.set(key, list)
  }

  const swapMap: Record<ExpenseCategory, { tip: string; habit: string }> = {
    'Food & Chai': { tip: 'Skip 2 runs a week or make it at home', habit: 'Habit 3' },
    Delivery: { tip: 'Keep easy snacks around instead of late orders', habit: 'Habit 8' },
    Subscriptions: { tip: 'Split a family plan or cancel unused apps', habit: 'Habit 3' },
    Commute: { tip: 'Split rides or grab a weekly pass', habit: 'Habit 7' },
    Study: { tip: 'Buy packs once a month instead of daily', habit: 'Habit 7' },
    Fun: { tip: 'Sleep on impulse buys for 2 days', habit: 'Habit 5' },
    Savings: { tip: 'Keep going', habit: 'Habit 6' },
  }

  const leaks: DetectedLeak[] = []

  grouped.forEach((items, key) => {
    const isSub = items.some((i) => i.category === 'Subscriptions')
    const isRecurring = items.some((i) => Boolean(i.recurring))
    if (items.length >= 2 || isSub || isRecurring) {
      const total = items.reduce((s, i) => s + i.amount, 0)
      const unitAmount = Math.max(1, Math.round(total / items.length))
      const weeklyAvg = isSub ? Math.round((total * 12) / 52) : total
      const yearlyCost = weeklyAvg * 52
      const cat = items[0].category
      const swap = swapMap[cat]
      const skippedPrefix = `skipped ${key}`
      const skippedCount = saveTx.filter((t) =>
        normalizeLeakKey(t.title).startsWith(skippedPrefix)
      ).length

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
        skippedCount,
        source: 'spend',
      })
    }
  })

  return leaks.sort((a, b) => b.yearlyCost - a.yearlyCost).slice(0, 8)
}

/**
 * Unified leak radar across BOTH transactions (repeat / recurring / subscription spends)
 * AND active subscriptions/maybe-drop bills logged in Subs & Bills.
 */
export function detectAllLeaks(profile: UserProfile): DetectedLeak[] {
  const fromTx = detectLeaks(profile.transactions, profile.goalTarget)
  const existingKeys = new Set(fromTx.map((l) => normalizeLeakKey(l.title)))
  const saveTx = profile.transactions.filter((t) => t.type === 'save')

  const fromSubs: DetectedLeak[] = []
  for (const sub of profile.subscriptions || []) {
    if (sub.status === 'dropped') continue
    // Fixed living costs (rent/PG) aren't leaks unless user explicitly flags "Maybe drop"
    if (sub.kind === 'living' && sub.status !== 'audit') continue

    const key = normalizeLeakKey(sub.name)
    if (!key || existingKeys.has(key)) continue
    existingKeys.add(key)

    const yearlyCost = getBillYearlyCost(sub)
    const weeklyAvg = Math.max(1, Math.round(yearlyCost / 52))
    const skippedCount = saveTx.filter((t) =>
      normalizeLeakKey(t.title).startsWith(`skipped ${key}`)
    ).length

    fromSubs.push({
      id: `leak-sub-${sub.id}`,
      title: sub.name,
      category: sub.kind === 'sub' ? 'Subscriptions' : sub.kind === 'internet' ? 'Subscriptions' : 'Fun',
      count: 1,
      unitAmount: Math.max(1, Math.round(sub.amount)),
      weeklyAvg,
      yearlyCost,
      pctOfGoal:
        profile.goalTarget > 0 ? Math.min(100, Math.round((yearlyCost / profile.goalTarget) * 100)) : 0,
      swapTip:
        sub.status === 'audit'
          ? 'Flagged to review — cancel if unused this month'
          : 'Check if you still use it or split a family plan',
      habitRef: 'Habit 3',
      skippedCount,
      source: 'sub',
    })
  }

  return [...fromTx, ...fromSubs].sort((a, b) => b.yearlyCost - a.yearlyCost).slice(0, 8)
}

function getRollingWeekSpend(transactions: Transaction[]): number {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime()
  return transactions
    .filter((t) => t.type === 'spend' && new Date(t.date).getTime() >= start)
    .reduce((sum, t) => sum + t.amount, 0)
}

function pick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length]
}

export function buildCoachReply(
  profile: UserProfile,
  entries: ParsedEntry[],
  rawInput: string
): { text: string; tag?: string; amount?: number; kind: 'spend' | 'save' | 'tip' } {
  const firstName = profile.name.split(' ')[0] || 'bro'
  const seed = profile.messages.length + rawInput.length
  const { remaining, weeks, pct } = getTimeline(
    profile.goalTarget,
    profile.savedTotal,
    profile.weeklySaveTarget
  )
  const weekSpend = getRollingWeekSpend(profile.transactions)
  const capPct = profile.weeklySpendCap > 0 ? Math.round((weekSpend / profile.weeklySpendCap) * 100) : 0
  const leaks = detectAllLeaks(profile)

  if (entries.length === 0) {
    const lower = rawInput.toLowerCase().trim()
    const capLeft = Math.max(0, profile.weeklySpendCap - weekSpend)

    // Real math trade-off / comparison questions ("17,000 today vs 10/day for 4 years")
    const tradeoff = parseTradeoffComparison(rawInput, firstName, profile.goalLabel)
    if (tradeoff) {
      return { text: tradeoff, tag: 'Math check', kind: 'tip' }
    }

    // Greetings
    if (/^(hi|hey|hello|yo|sup|heyy|hii|gm|gn|whats\s?up|what's\s?up)\b/i.test(lower)) {
      const greetings = [
        `Yo ${firstName}. ${profile.goalLabel} is ${pct}% locked — what did your wallet do today.`,
        `Hey ${firstName}. Sitting on a ${profile.streakDays}d streak right now. Talk to me.`,
        `What is good, ${firstName}. You got ${formatINR(capLeft)} left in this week's cap.`,
      ]
      return { text: pick(greetings, seed), tag: 'Coach', kind: 'tip' }
    }

    // How are you / vibe check / thanks / ack
    if (/(how are you|how r u|how's it going|what can you do|who are you)/i.test(lower)) {
      return {
        text: `Locked in, ${firstName}. I track your spends, catch repeat leaks, and keep ${profile.goalLabel} (${weeks} wks away) on schedule. Ask me anything about your money.`,
        tag: 'Coach',
        kind: 'tip',
      }
    }
    if (/^(thanks|thank you|thx|ty|nice|cool|ok|okay|got it|bet)\b/i.test(lower)) {
      const acks = [
        `Always, ${firstName}. Keep that ${profile.streakDays}d streak breathing.`,
        `Say less, ${firstName}. I am right here whenever you spend or stash.`,
      ]
      return { text: pick(acks, seed), tag: 'Coach', kind: 'tip' }
    }

    // Saved summary / "how much have I saved"
    if (/(how much.*sav|total.*sav|saved so far|my savings)/i.test(lower)) {
      return {
        text: `You stacked ${formatINR(profile.savedTotal)} toward ${profile.goalLabel} (${pct}% locked, ${formatINR(remaining)} left). On a ${profile.streakDays}d streak right now.`,
        tag: 'Saved',
        kind: 'tip',
      }
    }

    // Spend summary / "where did my money go"
    if (/(how much.*spen|total.*spen|where.*money|summary|my stats|this week|week spend)/i.test(lower)) {
      const topLine = leaks.length > 0 ? ` Loudest repeat: ${leaks[0].title} (${formatINR(leaks[0].yearlyCost)}/yr).` : ''
      return {
        text: `This week you spent ${formatINR(weekSpend)} out of ${formatINR(profile.weeklySpendCap)} (${capPct}%).${topLine}`,
        tag: 'Summary',
        kind: 'tip',
      }
    }

    // Affordability / "should I buy" / "can I buy"
    if (/(can i buy|should i buy|worth it|should i spend|can i afford|buy or skip)/i.test(lower)) {
      const verdict =
        capLeft <= 0
          ? `Real talk ${firstName}, you are already over this week's cap. Sleep on it for 2 days.`
          : `You have ${formatINR(capLeft)} left in this week's cap. If you still want it in 2 days, go for it — else bank it for ${profile.goalLabel}.`
      return { text: verdict, tag: 'Habit 5', kind: 'tip' }
    }

    // Feeling broke / stressed / struggling / advice
    if (/(broke|no money|stress|hard to save|cant save|can't save|overspent|help|advice|what should i do|save more)/i.test(lower)) {
      const move =
        leaks.length > 0
          ? `Skip ${leaks[0].title} once this week and pocket ${formatINR(leaks[0].unitAmount)}.`
          : `Start tiny — stash ₹50 today and keep the streak alive.`
      return {
        text: `Deep breath, ${firstName}. You do not need to fix everything today. ${move}`,
        tag: 'Reset',
        kind: 'tip',
      }
    }

    if (lower.includes('leak') || lower.includes('waste') || lower.includes('sub') || lower.includes('cut')) {
      if (leaks.length > 0) {
        const top = leaks[0]
        return {
          text: `${firstName}, your loudest drain is ${top.title} — lowkey burning ${formatINR(top.yearlyCost)}/yr (${top.pctOfGoal}% of ${profile.goalLabel}). ${top.swapTip}.`,
          tag: top.habitRef,
          kind: 'tip',
        }
      }
      return {
        text: `Clean radar so far, ${firstName}. Drop a few daily spends and I will call out the repeats.`,
        tag: 'Habit 2',
        kind: 'tip',
      }
    }
    if (lower.includes('upi') || lower.includes('cashback') || lower.includes('why do') || lower.includes('overspend') || lower.includes('research') || lower.includes('stat')) {
      return {
        text: `Real talk ${firstName}: 75% of youth UPI spends are under ₹2,000, and 70-75% admit digital taps make it easier to overspend because there is less pain of paying.`,
        tag: 'Research',
        kind: 'tip',
      }
    }
    if (lower.includes('bnpl') || lower.includes('borrow') || lower.includes('emi') || lower.includes('pay later')) {
      const h = LLA_HABIT_TIPS[0]
      return { text: `${firstName}, ${h.title.toLowerCase()}. ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('record') || lower.includes('track') || lower.includes('ledger') || lower.includes('receipt')) {
      const h = LLA_HABIT_TIPS[3]
      return { text: `${firstName}, ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('big') || lower.includes('48') || lower.includes('cool') || lower.includes('impulse')) {
      const h = LLA_HABIT_TIPS[4]
      return { text: `Pause rule for ${firstName}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('invest') || lower.includes('compound') || lower.includes('grow')) {
      const h = LLA_HABIT_TIPS[5]
      const projected = compoundValue(profile.weeklySaveTarget * 4, 3)
      return {
        text: `${firstName}, ${formatINR(profile.weeklySaveTarget)}/wk compounded at 8% hits ${formatINR(projected)} in 3 yrs. Time is the real cheat code.`,
        tag: `Habit ${h.num}`,
        kind: 'tip',
      }
    }
    if (lower.includes('bulk') || lower.includes('pack') || lower.includes('pass') || lower.includes('commute')) {
      const h = LLA_HABIT_TIPS[6]
      return { text: `Pro move, ${firstName}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('health') || lower.includes('junk') || lower.includes('late') || lower.includes('swiggy') || lower.includes('zomato')) {
      const h = LLA_HABIT_TIPS[7]
      return { text: `Real talk, ${firstName}: ${h.line}`, tag: `Habit ${h.num}`, kind: 'tip' }
    }
    if (lower.includes('habit') || lower.includes('learn') || lower.includes('tip')) {
      const h = LLA_HABIT_TIPS[seed % LLA_HABIT_TIPS.length]
      return {
        text: `Play ${h.num} (${h.title}), ${firstName}: ${h.line}`,
        tag: `Habit ${h.num}`,
        kind: 'tip',
      }
    }
    if (lower.includes('goal') || lower.includes('eta') || lower.includes('how long') || lower.includes('left')) {
      return {
        text: `Yo ${firstName}, ${profile.goalLabel} is ${pct}% locked (${formatINR(remaining)} to go). Stay on ${formatINR(profile.weeklySaveTarget)}/wk and it hits in ~${weeks} wks.`,
        tag: 'Goal',
        kind: 'tip',
      }
    }
    if (lower.includes('motivat') || lower.includes('hype') || lower.includes('worth') || lower.includes('small') || lower.includes('streak')) {
      const hypeLines = [
        `${firstName}, ${profile.streakDays}d streak and ${pct}% locked on ${profile.goalLabel}. Boring wins stack way harder than luck.`,
        `Real talk ${firstName}: ₹50/day feels invisible until it becomes ₹18,250 a year. Only ${weeks} wks till ${profile.goalLabel} hits.`,
        `Most people talk about saving, ${firstName}. You are actually logging the numbers with ${formatINR(remaining)} left to ${profile.goalLabel}. Keep cooking.`,
      ]
      return { text: pick(hypeLines, seed), tag: 'Mindset', kind: 'tip' }
    }

    const fallbackLines = [
      `I hear you, ${firstName}. Right now ${profile.goalLabel} is ${pct}% locked (${formatINR(capLeft)} left in this week's cap). Ask about your leaks, this week's spend, or whether a buy is worth it.`,
      `Fair point, ${firstName}. Quick snapshot: ${formatINR(weekSpend)} spent this week and ${weeks} wks to ${profile.goalLabel}. Want a swap idea or a quick check-in.`,
    ]
    return { text: pick(fallbackLines, seed), tag: 'Coach', kind: 'tip' }
  }

  const totalAmount = entries.reduce((s, e) => s + e.amount, 0)
  const allSaves = entries.every((e) => e.type === 'save')

  if (allSaves) {
    const days = getDaysShaved(totalAmount, profile.weeklySaveTarget)
    const timeLabel = days >= 1 ? `${days.toFixed(1)} days` : `${Math.max(1, Math.round(days * 24))} hrs`
    const saveLines = [
      `Huge W, ${firstName}. Stashed ${formatINR(totalAmount)} — pulled ${profile.goalLabel} ${timeLabel} closer (${pct}% locked).`,
      `Locked in ${formatINR(totalAmount)}, ${firstName}. ${profile.streakDays}d streak alive and only ${formatINR(remaining)} left till ${profile.goalLabel}.`,
      `Clean move, ${firstName}. That ${formatINR(totalAmount)} just shaved ${timeLabel} off your ${profile.goalLabel} clock.`,
    ]
    return {
      text: pick(saveLines, seed),
      tag: 'Saved',
      amount: totalAmount,
      kind: 'save',
    }
  }

  const firstItem = entries[0]
  const catSummary = Array.from(new Set(entries.map((e) => e.category))).join(' · ')
  const yearlyIfDaily = totalAmount * 365
  const goalShare = profile.goalTarget > 0 ? Math.min(999, Math.round((yearlyIfDaily / profile.goalTarget) * 100)) : 0

  if (firstItem.recurring) {
    return {
      text: `Flagged ${firstItem.title} (${formatINR(totalAmount)}) as a repeat leak, ${firstName}. At that rate it hits ${formatINR(totalAmount * 52)}/yr — check Leak Radar and Wrapped.`,
      tag: 'Leak logged',
      amount: totalAmount,
      kind: 'spend',
    }
  }

  if (totalAmount >= 600) {
    return {
      text: `Big drop logged, ${firstName} — ${formatINR(totalAmount)} on ${firstItem.title} (${catSummary}). You are at ${capPct}% of your weekly cap, so maybe chill on big buys for 48 hrs.`,
      tag: catSummary,
      amount: totalAmount,
      kind: 'spend',
    }
  }

  if (firstItem.category === 'Food & Chai' || firstItem.category === 'Delivery') {
    const foodLines = [
      `Got ${firstItem.title} (${formatINR(totalAmount)}), ${firstName}. No stress once in a while — just know daily it runs ${formatINR(yearlyIfDaily)}/yr (${goalShare}% of ${profile.goalLabel}).`,
      `Logged ${formatINR(totalAmount)} for ${firstItem.title}. That puts this week at ${capPct}% of cap — skip the next one and ${profile.goalLabel} stays cruising.`,
    ]
    return { text: pick(foodLines, seed), tag: catSummary, amount: totalAmount, kind: 'spend' }
  }

  if (firstItem.category === 'Fun') {
    const funLines = [
      `Guilt-free vibes, ${firstName} — put ${firstItem.title} (${formatINR(totalAmount)}) under Fun. You still got ${formatINR(Math.max(0, profile.weeklySpendCap - weekSpend))} left in this week's cap.`,
      `Filed ${firstItem.title} (${formatINR(totalAmount)}) in Fun, ${firstName}. Treat yourself, just keep ${profile.goalLabel} (${pct}% locked) in the frame.`,
      `Logged ${formatINR(totalAmount)} on ${firstItem.title} under Fun. One-off joys are valid — repeats are the real ops.`,
    ]
    return { text: pick(funLines, seed), tag: catSummary, amount: totalAmount, kind: 'spend' }
  }

  if (firstItem.category === 'Study') {
    return {
      text: `Respect the grind, ${firstName}. Logged ${firstItem.title} (${formatINR(totalAmount)}) under Study — investing in yourself always clears.`,
      tag: catSummary,
      amount: totalAmount,
      kind: 'spend',
    }
  }

  if (firstItem.category === 'Subscriptions') {
    return {
      text: `Tracked ${firstItem.title} (${formatINR(totalAmount)}) as a sub, ${firstName}. Yearly that is ${formatINR(totalAmount * 12)} — check if you actually used it this month.`,
      tag: catSummary,
      amount: totalAmount,
      kind: 'spend',
    }
  }

  const genericLines = [
    `Logged ${formatINR(totalAmount)} on ${firstItem.title} (${catSummary}), ${firstName}. Week spend sits at ${capPct}% of cap.`,
    `Sorted ${firstItem.title} (${formatINR(totalAmount)}) into ${catSummary}, ${firstName}. ${profile.goalLabel} is still ${pct}% locked.`,
  ]
  return {
    text: pick(genericLines, seed),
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
  const { remaining, weeks, pct } = getTimeline(
    profile.goalTarget,
    profile.savedTotal,
    profile.weeklySaveTarget
  )
  const weekSpend = getRollingWeekSpend(profile.transactions)
  const topLeak = detectAllLeaks(profile)[0]

  const recentReplies = profile.messages
    .filter((m) => m.role === 'coach')
    .slice(-3)
    .map((m) => m.text)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10000)
  try {
    const res = await fetch('/api/coach', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message: rawInput,
        contextText: local.text,
        recentReplies,
        parsedEntries: entries,
        profile: {
          name: profile.name,
          goalLabel: profile.goalLabel,
          goalTarget: profile.goalTarget,
          savedTotal: profile.savedTotal,
          remaining,
          pctFunded: pct,
          weeksLeft: weeks,
          weeklySaveTarget: profile.weeklySaveTarget,
          weeklySpend: weekSpend,
          weeklySpendCap: profile.weeklySpendCap,
          streakDays: profile.streakDays,
          topLeak: topLeak ? `${topLeak.title} (${formatINR(topLeak.yearlyCost)}/yr)` : 'none',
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
