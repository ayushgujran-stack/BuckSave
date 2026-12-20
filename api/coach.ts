// Vercel Serverless Function: /api/coach
// Keeps the developer's GEMINI_API_KEY strictly on the server (never sent to the browser).
// Returns HTTP 200 { fallback: true, reason } when GEMINI_API_KEY is unset or unavailable
// so browser console never logs an error and the client seamlessly uses its local coach.

interface RequestBody {
  message?: string
  parsedEntries?: Array<{
    title?: string
    amount?: number
    category?: string
    type?: string
  }>
  profile?: {
    name?: string
    goalLabel?: string
    goalTarget?: number
    savedTotal?: number
    remaining?: number
    pctFunded?: number
    weeksLeft?: number
    weeklySaveTarget?: number
    weeklySpend?: number
    weeklySpendCap?: number
    streakDays?: number
    topLeak?: string
  }
  contextText?: string
  recentReplies?: string[]
}

const MODELS = ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-flash-latest']

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(200).json({ fallback: true, reason: 'no_server_key' })
  }

  let body: RequestBody = {}
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}
  } catch {
    body = {}
  }
  const p = body.profile || {}
  const firstName = (p.name || 'friend').split(' ')[0]
  const entrySummary = Array.isArray(body.parsedEntries) && body.parsedEntries.length > 0
    ? body.parsedEntries.map((e) => `${e.type} ₹${e.amount} ${e.title} (${e.category})`).join('; ')
    : 'chat / comparison question (do not log as expense)'

  const recentReplies = Array.isArray(body.recentReplies)
    ? body.recentReplies.slice(-3).map((r) => String(r).slice(0, 120))
    : []
  const prompt = [
    `You are StackBucks — ${firstName}'s sharp, funny, non-judgmental Gen Z money friend.`,
    `Research facts you know (cite naturally only when relevant, never dump all at once): 75-76% of youth UPI spends in India are under ₹2,000 (peaking 6-11 AM and 6-11 PM+); 70-75% of young digital-pay users admit spending more due to lower "pain of paying"; 40-44% make unplanned buys from cashback/promo nudges; 50-60% keep no formal monthly budget. Behavioral levers: present bias (reframe daily ₹ into yearly ₹), status quo inertia (audit auto-renewals), ostrich effect (calm weekly check-ins), if-then skips (skip a snack, bank it).`,
    `9 core habits: (1) Borrow wisely — skip buy-now-pay-later/EMIs for wants, (2) Track every rupee, (3) Cut bad spending & unused subs, (4) Keep records clean, (5) Sleep 2 days on big buys, (6) Make cash grow via compounding, (7) Buy in bulk/passes, (8) Protect health — cut late-night junk, (9) Never stop learning.`,
    `Do real math accurately when comparing options. Never repeat or parrot what the user typed word for word.`,
    `ANTI-REPETITION: Vary your opening line every single reply. Do NOT start with "Real talk", "Yo ${firstName}", "Logged", or reuse the opening words of your previous replies.${recentReplies.length > 0 ? ` Previous replies to avoid echoing: ${recentReplies.map((r) => `"${r}"`).join(' | ')}.` : ''}`,
    `No exclamation marks. No emojis. No markdown. Max 2 short crisp sentences.`,
    `Use natural phrasing sparingly — never force slang or sound scripted.`,
    `Live context: Goal="${p.goalLabel || 'savings goal'}" (₹${p.goalTarget || 0}), Saved=₹${p.savedTotal || 0} (${p.pctFunded || 0}% locked, ₹${p.remaining || 0} left, ~${p.weeksLeft || 0} wks), Weekly spend=₹${p.weeklySpend || 0}/₹${p.weeklySpendCap || 0} cap, Streak=${p.streakDays || 0}d, Top leak=${p.topLeak || 'none'}.`,
    `Parsed entry: ${entrySummary}.`,
    `Tracker note: ${body.contextText || ''}`,
    `User said: "${body.message || ''}"`,
  ].join(' ')

  let lastReason = 'no_response'
  for (const model of MODELS) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 6500)
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { maxOutputTokens: 256, temperature: 0.92 },
          }),
        }
      )
      clearTimeout(timer)
      if (!response.ok) {
        lastReason = `${model}:HTTP_${response.status}`
        if (response.status === 401 || response.status === 403) {
          break
        }
        continue
      }
      const data = await response.json()
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
      const text = rawText
        ? rawText.replace(/\*\*|__/g, '').replace(/^#+\s*/gm, '').replace(/!+/g, '.').trim()
        : ''
      if (text) {
        return res.status(200).json({ text, source: 'gemini', model })
      }
      lastReason = `${model}:empty_candidate`
    } catch (err) {
      clearTimeout(timer)
      lastReason = `${model}:${err instanceof Error ? err.name : 'fetch_error'}`
      continue
    }
  }

  return res.status(200).json({ fallback: true, reason: lastReason })
}
