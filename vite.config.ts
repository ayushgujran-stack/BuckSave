import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const GEMINI_MODELS = ['gemini-flash-lite-latest', 'gemini-3-flash-preview', 'gemini-flash-latest']

function coachDevPlugin(geminiKey: string): Plugin {
  const attach = (middlewares: Connect.Server) => {
    middlewares.use('/api/coach', (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: 'Method not allowed' }))
        return
      }

      if (!geminiKey) {
        res.statusCode = 200
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ fallback: true, reason: 'no_server_key' }))
        return
      }

      let rawBody = ''
      req.on('data', (chunk) => {
        rawBody += String(chunk)
      })
      req.on('end', async () => {
        try {
          const body = rawBody ? JSON.parse(rawBody) : {}
          const p = body.profile || {}
          const firstName = String(p.name || 'friend').split(' ')[0]
          const entrySummary =
            Array.isArray(body.parsedEntries) && body.parsedEntries.length > 0
              ? body.parsedEntries
                  .map((e: { type?: string; amount?: number; title?: string; category?: string }) =>
                    `${e.type} ₹${e.amount} ${e.title} (${e.category})`
                  )
                  .join('; ')
              : 'chat / comparison question (do not log as expense)'

          const recentReplies = Array.isArray(body.recentReplies)
            ? body.recentReplies.slice(-3).map((r: unknown) => String(r).slice(0, 120))
            : []
          const prompt = [
            `You are StackBucks — ${firstName}'s sharp, funny, non-judgmental Gen Z money friend.`,
            `Research facts you know (cite naturally only when relevant, never dump all at once): 75-76% of youth UPI spends in India are under ₹2,000 (peaking 6-11 AM and 6-11 PM+); 70-75% of young digital-pay users admit spending more due to lower "pain of paying"; 40-44% make unplanned buys from cashback/promo nudges; 50-60% keep no formal monthly budget. Behavioral levers: present bias (reframe daily ₹ into yearly ₹), status quo inertia (audit auto-renewals), ostrich effect (calm weekly check-ins), if-then skips (skip a snack, bank it).`,
            `9 core habits: (1) Borrow wisely — skip buy-now-pay-later/EMIs for wants, (2) Track every rupee, (3) Cut bad spending & unused subs, (4) Keep records clean, (5) Sleep 2 days on big buys, (6) Make cash grow via compounding, (7) Buy in bulk/passes, (8) Protect health — cut late-night junk, (9) Never stop learning.`,
            `Do real math accurately when comparing options. Never repeat or parrot what the user typed word for word.`,
            `ANTI-REPETITION: Vary your opening line every single reply. Do NOT start with "Real talk", "Yo ${firstName}", "Logged", or reuse the opening words of your previous replies.${recentReplies.length > 0 ? ` Previous replies to avoid echoing: ${recentReplies.map((r: string) => `"${r}"`).join(' | ')}.` : ''}`,
            `No exclamation marks. No emojis. No markdown. Max 2 short crisp sentences.`,
            `Use natural phrasing sparingly — never force slang or sound scripted.`,
            `Live context: Goal="${p.goalLabel || 'savings goal'}" (₹${p.goalTarget || 0}), Saved=₹${p.savedTotal || 0} (${p.pctFunded || 0}% locked, ₹${p.remaining || 0} left, ~${p.weeksLeft || 0} wks), Weekly spend=₹${p.weeklySpend || 0}/₹${p.weeklySpendCap || 0} cap, Streak=${p.streakDays || 0}d, Top leak=${p.topLeak || 'none'}.`,
            `Parsed entry: ${entrySummary}.`,
            `Tracker note: ${body.contextText || ''}`,
            `User said: "${body.message || ''}"`,
          ].join(' ')

          let lastStatus = 'no_response'
          for (const model of GEMINI_MODELS) {
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), 6000)
            try {
              const response = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
                  geminiKey
                )}`,
                {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  signal: controller.signal,
                  body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                      maxOutputTokens: 256,
                      temperature: 0.92,
                    },
                  }),
                }
              )
              clearTimeout(timer)
              if (!response.ok) {
                lastStatus = `${model}:HTTP_${response.status}`
                if (response.status === 401 || response.status === 403) {
                  break
                }
                continue
              }
              const data = (await response.json()) as {
                candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
              }
              const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
              const text = rawText
                ? rawText.replace(/\*\*|__/g, '').replace(/^#+\s*/gm, '').replace(/!+/g, '.').trim()
                : ''
              if (text) {
                res.statusCode = 200
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ text, source: 'gemini', model }))
                return
              }
              lastStatus = `${model}:empty_candidate`
            } catch (err) {
              clearTimeout(timer)
              lastStatus = `${model}:${err instanceof Error ? err.name : 'fetch_error'}`
              continue
            }
          }

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ fallback: true, reason: lastStatus }))
        } catch {
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ fallback: true, reason: 'parse_error' }))
        }
      })
    })
  }

  return {
    name: 'stackbucks-local-coach-proxy',
    configureServer(server) {
      attach(server.middlewares)
    },
    configurePreviewServer(server) {
      attach(server.middlewares)
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const geminiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || ''
  return {
    plugins: [react(), tailwindcss(), coachDevPlugin(geminiKey)],
  }
})
