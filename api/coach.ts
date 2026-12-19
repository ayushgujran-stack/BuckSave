// Vercel Serverless Function: /api/coach
// Keeps the developer's GEMINI_API_KEY strictly on the server (never sent to the browser).
// Set GEMINI_API_KEY in Vercel Project Settings -> Environment Variables.

interface RequestBody {
  message?: string
  profile?: {
    name?: string
    goalLabel?: string
    goalTarget?: number
    savedTotal?: number
    weeklySaveTarget?: number
  }
  contextText?: string
}

const MODELS = ['gemini-2.0-flash', 'gemini-1.5-flash']

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return res.status(200).json({ fallback: true, reason: 'no_server_key' })
  }

  const body: RequestBody = req.body || {}
  const prompt = [
    `You are BuckSave, a minimal Gen Z student budget coach for ${body.profile?.name || 'a student'}.`,
    `Goal: ${body.profile?.goalLabel || 'savings goal'} (₹${body.profile?.goalTarget || 0}).`,
    `Saved: ₹${body.profile?.savedTotal || 0}.`,
    `Weekly save pace: ₹${body.profile?.weeklySaveTarget || 0}/wk.`,
    `Reply in max 2 short, punchy, motivating sentences. Zero emojis. No markdown.`,
    `Tracker context: ${body.contextText || ''}`,
    `User said: ${body.message || ''}`,
  ].join(' ')

  for (const model of MODELS) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5500)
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
            generationConfig: { maxOutputTokens: 100, temperature: 0.6 },
          }),
        }
      )
      clearTimeout(timer)
      if (!response.ok) {
        if (response.status === 400 || response.status === 401 || response.status === 403) {
          break
        }
        continue
      }
      const data = await response.json()
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
      if (text) {
        return res.status(200).json({ text, source: 'gemini', model })
      }
    } catch {
      clearTimeout(timer)
      continue
    }
  }

  return res.status(200).json({ fallback: true, reason: 'gemini_unavailable' })
}
