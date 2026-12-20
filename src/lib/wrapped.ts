import { formatINR, getIsoWeekKey } from '../data/presets'
import { detectAllLeaks, getTimeline } from './coachEngine'
import type { UserProfile } from '../types'

export interface WrappedStats {
  weekKey: string
  firstName: string
  goalLabel: string
  savedThisWeek: number
  spentThisWeek: number
  weeklySaveTarget: number
  weeklySpendCap: number
  hitSaveTarget: boolean
  overCap: boolean
  streakDays: number
  pctFunded: number
  remaining: number
  weeksLeft: number
  topLeak: {
    title: string
    yearlyCost: number
    category: string
  } | null
  personaTitle: string
  personaLine: string
  personaTag: string
}

export function computeWrappedStats(profile: UserProfile): WrappedStats {
  const now = new Date()
  const windowStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime()
  const weekKey = getIsoWeekKey(now)
  const firstName = profile.name.split(' ')[0] || 'bro'

  let spentThisWeek = 0
  let savedThisWeek = 0
  for (const tx of profile.transactions) {
    if (new Date(tx.date).getTime() >= windowStart) {
      if (tx.type === 'spend') spentThisWeek += tx.amount
      else savedThisWeek += tx.amount
    }
  }

  const leaks = detectAllLeaks(profile)
  const topLeak = leaks[0]
    ? {
        title: leaks[0].title,
        yearlyCost: leaks[0].yearlyCost,
        category: leaks[0].category,
      }
    : null

  const { remaining, weeks, pct } = getTimeline(
    profile.goalTarget,
    profile.savedTotal,
    profile.weeklySaveTarget,
  )

  const hitSaveTarget = savedThisWeek >= profile.weeklySaveTarget
  const overCap = spentThisWeek > profile.weeklySpendCap

  let personaTitle = 'Steady Grinder'
  let personaLine = 'Consistent moves every week beat random hype.'
  let personaTag = 'Consistent'

  if (hitSaveTarget && !overCap && profile.streakDays >= 7) {
    personaTitle = 'Locked-In Legend'
    personaLine = 'Hit your save target, respected the cap, kept the streak alive.'
    personaTag = 'Top tier'
  } else if (hitSaveTarget && !overCap) {
    personaTitle = 'Stealth Saver'
    personaLine = 'Quietly stacking cash while staying right inside your cap.'
    personaTag = 'On pace'
  } else if (topLeak && topLeak.category === 'Food & Chai') {
    personaTitle = 'Chai Loyalist'
    personaLine = `${topLeak.title} ran the week, still time to claw it back.`
    personaTag = 'Reset'
  } else if (topLeak && topLeak.category === 'Delivery') {
    personaTitle = 'Late-Night Snacker'
    personaLine = 'Delivery apps got loud this week. One swap changes the math.'
    personaTag = 'Reset'
  } else if (overCap) {
    personaTitle = 'Impulse Arc'
    personaLine = 'Spend went past cap this week. Clean slate next Monday.'
    personaTag = 'Plot twist'
  } else if (savedThisWeek > 0) {
    personaTitle = 'Momentum Builder'
    personaLine = 'Every stash counts. Stack one more win before Sunday.'
    personaTag = 'Building'
  }

  return {
    weekKey,
    firstName,
    goalLabel: profile.goalLabel,
    savedThisWeek,
    spentThisWeek,
    weeklySaveTarget: profile.weeklySaveTarget,
    weeklySpendCap: profile.weeklySpendCap,
    hitSaveTarget,
    overCap,
    streakDays: profile.streakDays,
    pctFunded: pct,
    remaining,
    weeksLeft: weeks,
    topLeak,
    personaTitle,
    personaLine,
    personaTag,
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function seededRand(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

export async function renderWrappedSharePng(stats: WrappedStats): Promise<Blob | null> {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  // Vibrant Spotify-Wrapped-inspired multi-color gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920)
  bgGrad.addColorStop(0, '#0b1026')
  bgGrad.addColorStop(0.35, '#2b187a')
  bgGrad.addColorStop(0.68, '#0b5c6e')
  bgGrad.addColorStop(1, '#0c2b22')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, 1080, 1920)

  // Large soft color orbs
  const orb1 = ctx.createRadialGradient(900, 260, 20, 900, 260, 520)
  orb1.addColorStop(0, 'rgba(244, 63, 94, 0.52)')
  orb1.addColorStop(1, 'rgba(244, 63, 94, 0)')
  ctx.fillStyle = orb1
  ctx.fillRect(0, 0, 1080, 1920)

  const orb2 = ctx.createRadialGradient(180, 1480, 20, 180, 1480, 560)
  orb2.addColorStop(0, 'rgba(76, 195, 138, 0.45)')
  orb2.addColorStop(1, 'rgba(76, 195, 138, 0)')
  ctx.fillStyle = orb2
  ctx.fillRect(0, 0, 1080, 1920)

  const orb3 = ctx.createRadialGradient(840, 1180, 10, 840, 1180, 400)
  orb3.addColorStop(0, 'rgba(250, 204, 21, 0.28)')
  orb3.addColorStop(1, 'rgba(250, 204, 21, 0)')
  ctx.fillStyle = orb3
  ctx.fillRect(0, 0, 1080, 1920)

  // Vibrant confetti/particle shapes scattered around the card
  const rand = seededRand(stats.savedThisWeek + stats.streakDays * 31 + 17)
  const particlePalette = ['#b8f24d', '#f43f5e', '#38bdf8', '#facc15', '#fb923c', '#c084fc', '#4cc38a']
  for (let i = 0; i < 64; i++) {
    const px = rand() * 1080
    const py = rand() * 1920
    const size = 6 + rand() * 18
    const color = particlePalette[Math.floor(rand() * particlePalette.length)]
    const alpha = 0.25 + rand() * 0.55
    const kind = Math.floor(rand() * 3)
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(rand() * Math.PI * 2)
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    if (kind === 0) {
      ctx.beginPath()
      ctx.arc(0, 0, size * 0.55, 0, Math.PI * 2)
      ctx.fill()
    } else if (kind === 1) {
      drawRoundedRect(ctx, -size, -size * 0.35, size * 2, size * 0.7, size * 0.25)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.moveTo(0, -size)
      ctx.lineTo(size * 0.75, 0)
      ctx.lineTo(0, size)
      ctx.lineTo(-size * 0.75, 0)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  // Top header wordmark
  ctx.fillStyle = '#fafafa'
  ctx.font = '700 44px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('StackBucks Wrapped', 88, 152)

  ctx.fillStyle = '#b8f24d'
  ctx.font = '600 30px "JetBrains Mono", ui-monospace, monospace'
  ctx.textAlign = 'right'
  ctx.fillText(stats.weekKey, 992, 150)
  ctx.textAlign = 'left'

  // Greeting line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.font = '500 38px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(`Yo ${stats.firstName}, here is your week.`, 88, 268)

  // Hero Card 1: Saved this week
  drawRoundedRect(ctx, 88, 348, 904, 420, 44)
  ctx.fillStyle = 'rgba(10, 12, 24, 0.72)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(184, 242, 77, 0.45)'
  ctx.lineWidth = 3
  ctx.stroke()

  ctx.fillStyle = '#b8f24d'
  ctx.font = '600 28px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText('STACKED THIS WEEK', 148, 446)

  ctx.fillStyle = '#fafafa'
  ctx.font = '700 132px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText(formatINR(stats.savedThisWeek), 148, 608)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
  ctx.font = '500 32px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(
    stats.hitSaveTarget
      ? `Cleared your ${formatINR(stats.weeklySaveTarget)} weekly target`
      : `Target ${formatINR(stats.weeklySaveTarget)}/wk · ${stats.personaTitle}`,
    148,
    696,
  )

  // Hero Card 2: Manifestation Countdown
  drawRoundedRect(ctx, 88, 824, 904, 490, 44)
  const card2Grad = ctx.createLinearGradient(88, 824, 992, 1314)
  card2Grad.addColorStop(0, 'rgba(244, 63, 94, 0.85)')
  card2Grad.addColorStop(1, 'rgba(124, 58, 237, 0.85)')
  ctx.fillStyle = card2Grad
  ctx.fill()

  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)'
  ctx.font = '600 28px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText('MANIFESTATION CLOCK', 148, 922)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 144px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText(stats.remaining === 0 ? 'DONE' : `${stats.weeksLeft} wks`, 148, 1086)

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)'
  ctx.font = '600 38px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(
    stats.remaining === 0 ? `${stats.goalLabel} manifested` : `away from ${stats.goalLabel}`,
    148,
    1164,
  )

  // Progress bar inside card
  const barX = 148
  const barY = 1226
  const barW = 784
  const barH = 26
  drawRoundedRect(ctx, barX, barY, barW, barH, 13)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.fill()

  const fillW = Math.max(26, Math.round((stats.pctFunded / 100) * barW))
  drawRoundedRect(ctx, barX, barY, fillW, barH, 13)
  ctx.fillStyle = '#facc15'
  ctx.fill()

  // Persona & Streak Row
  drawRoundedRect(ctx, 88, 1368, 434, 240, 36)
  ctx.fillStyle = 'rgba(10, 12, 24, 0.72)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = '#38bdf8'
  ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText('PERSONA', 136, 1440)
  ctx.fillStyle = '#fafafa'
  ctx.font = '700 38px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(stats.personaTitle, 136, 1522)

  drawRoundedRect(ctx, 558, 1368, 434, 240, 36)
  ctx.fillStyle = 'rgba(10, 12, 24, 0.72)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)'
  ctx.lineWidth = 2.5
  ctx.stroke()

  ctx.fillStyle = '#facc15'
  ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText('STREAK & LOCKED', 606, 1440)
  ctx.fillStyle = '#fafafa'
  ctx.font = '700 44px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText(`🔥 ${stats.streakDays}d · ${stats.pctFunded}%`, 606, 1524)

  // Footer
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
  ctx.font = '500 28px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('Spend less. Manifest more.', 88, 1796)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#b8f24d'
  ctx.font = '600 28px "JetBrains Mono", ui-monospace, monospace'
  ctx.fillText('stackbucks', 992, 1796)

  return await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
}
