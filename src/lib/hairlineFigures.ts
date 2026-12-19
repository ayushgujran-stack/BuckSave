import {
  Cam,
  clamp,
  disposer,
  facing,
  fillet,
  fit,
  flatDot,
  hull,
  mk,
  open,
  place,
  pointer,
  poly,
  prism,
  proj,
  put,
  rad,
  reflect,
  register,
  ringAt,
  rings,
  rrect,
  run,
  seg,
  solid,
  spring,
  stepS,
  tdone,
  tour,
  tset,
  tval,
  tween,
  unproj,
  type MountContext,
  type Point2D,
  type Point3D,
  type RingSample,
  type SolidGroup,
  type SpringState,
  type TourHandle,
  type TourStop,
  type TweenState,
} from './hairlineKernel'

export interface FigureHandle<TProps> {
  destroy: () => void
  update?: (nextProps: TProps) => void
}

export interface SavingsPillarsProps {
  progressRatio: number
  currentValue?: number
  targetValue?: number
  totalPillars?: number
  onSelectStep?: (stepIndex: number) => void
  autoTour?: boolean
}

export interface LedgerRiffleProps {
  activeCategoryIndex?: number | null
  onSelectCategory?: (index: number) => void
  autoTour?: boolean
}

const falloff = (u: number): number =>
  u <= 0
    ? 1
    : u <= 0.417
      ? 1 - (u / 0.417) * 0.6875
      : u <= 1
        ? 0.3125 - ((u - 0.417) / 0.583) * 0.2185
        : 0.094

interface PillarNode {
  index: number
  i: number
  j: number
  cx: number
  cy: number
  restZ: number
  filled: boolean
  threshold: number
  ring: RingSample[]
  inner: RingSample[]
  sp: SpringState
  el: SolidGroup
  dot: SVGEllipseElement
  numEl: SVGTextElement
  drawn: number
}

const formatCompactThreshold = (val: number): string => {
  if (val >= 10000) {
    const k = val / 1000
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`
  }
  return String(Math.round(val))
}

const formatRupeeShort = (val: number): string => {
  const abs = Math.round(Math.abs(val)).toLocaleString('en-IN')
  return val < 0 ? `-₹${abs}` : `₹${abs}`
}

export function mountSavingsPillars(
  ctx: MountContext,
  initialProps: SavingsPillarsProps,
): FigureHandle<SavingsPillarsProps> {
  const { stage, svg, read } = ctx
  const bag = disposer()
  let props = initialProps
  const count = clamp(Math.round(props.totalPillars ?? 12), 1, 24)
  const cols = count === 12 ? 4 : Math.ceil(Math.sqrt(count))
  const rows = Math.ceil(count / cols)

  const CELL = 23
  const FOOT = 16.5
  const EXTX = cols * CELL
  const EXTY = rows * CELL
  const PB = 7
  const HMAX = 64
  const LIFT = 12

  const C = Cam(45, 0.5, 1.82)
  const fitPts: Point3D[] = [
    [-8, -8, -PB],
    [EXTX + 8, -8, -PB],
    [-8, EXTY + 8, -PB],
    [EXTX + 8, EXTY + 8, -PB],
    [0, 0, HMAX + 8],
    [EXTX, EXTY, HMAX + 8],
  ]
  fit(C, fitPts, 200, 174)
  const P = proj(C)
  const front = facing(C)

  const g = mk('g', {}, svg)

  // Outer stepped vault plinth + filleted inner deck collar + recessed floor guide
  const [plinthRing, plinthInner] = rings(-8, -8, EXTX + 8, EXTY + 8, 8.5, 2.1)
  put(solid(g), prism(P, front, plinthRing, plinthInner, -PB, 0))

  const chamfer = 6
  const deckOutline = fillet(
    [
      [-3 + chamfer, -3],
      [EXTX + 3 - chamfer, -3],
      [EXTX + 3, -3 + chamfer],
      [EXTX + 3, EXTY + 3 - chamfer],
      [EXTX + 3 - chamfer, EXTY + 3],
      [-3 + chamfer, EXTY + 3],
      [-3, EXTY + 3 - chamfer],
      [-3, -3 + chamfer],
    ],
    [2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2],
    4,
  )
  mk('path', { d: poly(deckOutline.map((q) => P(q[0], q[1], 0.2))), class: 'nf lo' }, g)
  mk(
    'path',
    {
      d: poly([
        P(-1, -1, 0.2),
        P(EXTX + 1, -1, 0.2),
        P(EXTX + 1, EXTY + 1, 0.2),
        P(-1, EXTY + 1, 0.2),
      ]),
      class: 'nf lo dash',
    },
    g,
  )

  const useThresholds =
    typeof props.targetValue === 'number' && props.targetValue > 0 && typeof props.currentValue === 'number'

  const getThreshold = (stepIndex: number): number => {
    const target = Math.max(100, props.targetValue ?? 1200)
    return Math.round(((stepIndex + 1) / count) * target)
  }

  const computeFilledCount = (ratio: number, currentVal?: number, targetVal?: number): number => {
    if (typeof targetVal === 'number' && targetVal > 0 && typeof currentVal === 'number') {
      if (currentVal <= 0) return 0
      let reached = 0
      for (let i = 0; i < count; i++) {
        if (currentVal >= Math.round(((i + 1) / count) * targetVal)) reached += 1
      }
      return clamp(reached, 0, count)
    }
    return clamp(Math.round(clamp(ratio, 0, 1) * count), 0, count)
  }

  const computeRestZ = (stepIndex: number, filled: boolean): number =>
    filled ? 24 + stepIndex * 2.1 : 6.5 + stepIndex * 0.72

  let filledCount = computeFilledCount(props.progressRatio, props.currentValue, props.targetValue)
  let frontierIndex = filledCount > 0 ? filledCount - 1 : -1

  const cells: Array<{ index: number; i: number; j: number }> = []
  for (let idx = 0; idx < count; idx++) {
    const j = Math.floor(idx / cols)
    const i = idx % cols
    cells.push({ index: idx, i, j })
  }
  // Strictly back-to-front paint order by ascending (i + j)
  cells.sort((a, b) => a.i + a.j - (b.i + b.j) || a.i - b.i)

  const labelLayer = mk('g', { 'pointer-events': 'none' }, g)

  const pillars: PillarNode[] = cells.map(({ index, i, j }) => {
    const cx = (i + 0.5) * CELL
    const cy = (j + 0.5) * CELL
    const x0 = cx - FOOT / 2
    const y0 = cy - FOOT / 2
    const [ring, inner] = rings(x0, y0, x0 + FOOT, y0 + FOOT, 3.4, 1.05)
    const threshold = getThreshold(index)
    const filled = index < filledCount
    const restZ = computeRestZ(index, filled)
    const el = solid(g)
    const dot = flatDot(el.g, C, 1.35, 'dot off')
    const numEl = mk(
      'text',
      {
        'text-anchor': 'middle',
        'dominant-baseline': 'central',
        'font-family': '"JetBrains Mono", ui-monospace, monospace',
        'font-size': '6.4',
        'font-weight': '600',
        'letter-spacing': '-0.02em',
        fill: '#71717a',
      },
      labelLayer,
    )
    numEl.textContent = formatCompactThreshold(threshold)
    // Keep numbers layered cleanly above all solid geometry
    return {
      index,
      i,
      j,
      cx,
      cy,
      restZ,
      filled,
      threshold,
      ring,
      inner,
      sp: spring(restZ, { eps: 0.04 }),
      el,
      dot,
      numEl,
      drawn: NaN,
    }
  })
  // Ensure label layer renders on top of all pillars
  g.appendChild(labelLayer)

  const byIndex = new Map<number, PillarNode>()
  for (const p of pillars) byIndex.set(p.index, p)

  let activeIndex = -1

  function formatRestReadout(): string {
    if (useThresholds && typeof props.currentValue === 'number') {
      return `${formatRupeeShort(props.currentValue)} · ${filledCount}/${count}`
    }
    return 'rest'
  }

  function updateHighlights(): void {
    const hiIdx = activeIndex >= 0 ? activeIndex : frontierIndex
    for (const p of pillars) {
      const isHi = hiIdx >= 0 && p.index === hiIdx
      p.el.sil.classList.toggle('hi', isHi)
      p.dot.setAttribute('class', isHi ? 'dot' : p.filled ? 'dot m' : 'dot off')
      p.numEl.setAttribute(
        'fill',
        isHi ? '#ffffff' : p.filled ? 'var(--color-accent, #4cc38a)' : '#62626c',
      )
      p.numEl.setAttribute('opacity', isHi || p.filled ? '1' : '0.82')
    }
  }

  function drawPillar(p: PillarNode): void {
    const h = Math.max(2, p.sp.x)
    if (h === p.drawn) return
    p.drawn = h
    put(p.el, prism(P, front, p.ring, p.inner, 0, h))
    place(p.dot, P(p.cx, p.cy, h))
    const labelPt = P(p.cx, p.cy, h + 6.5)
    p.numEl.setAttribute('x', labelPt[0].toFixed(1))
    p.numEl.setAttribute('y', labelPt[1].toFixed(1))
  }

  function retarget(): void {
    const active = activeIndex >= 0 ? byIndex.get(activeIndex) : undefined
    for (const p of pillars) {
      if (!active) {
        p.sp.t = p.restZ
        continue
      }
      const dist = Math.hypot(p.cx - active.cx, p.cy - active.cy) / (CELL * 1.8)
      p.sp.t = clamp(p.restZ + LIFT * falloff(dist), 4, HMAX)
    }
    updateHighlights()
    if (active) {
      read(`${formatRupeeShort(active.threshold)} · ${active.filled ? 'hit' : 'left'}`)
    } else {
      read(formatRestReadout())
    }
  }

  // Stepped-height hit test (Rule 01): unproj onto each pillar's own rest-top plane
  function hit(pt: Point2D): number {
    let bestIdx = -1
    let bestDist = Infinity
    for (const p of pillars) {
      const w = unproj(C, pt[0], pt[1], p.restZ)
      const dx = Math.abs(w[0] - p.cx)
      const dy = Math.abs(w[1] - p.cy)
      if (dx <= CELL * 0.56 && dy <= CELL * 0.56) {
        const d = Math.hypot(w[0] - p.cx, w[1] - p.cy)
        if (d < bestDist) {
          bestDist = d
          bestIdx = p.index
        }
      }
    }
    return bestIdx
  }

  const board = register(stage, (dt) => {
    let moving = false
    for (const p of pillars) {
      if (stepS(p.sp, dt)) moving = true
      drawPillar(p)
    }
    return moving
  })
  bag.add(board.unregister)

  updateHighlights()
  read(formatRestReadout())

  bag.add(
    pointer(stage, {
      move: (pt) => {
        const next = hit(pt)
        if (next === activeIndex) return
        activeIndex = next
        retarget()
        board.wake()
      },
      down: (pt) => {
        const next = hit(pt)
        if (next !== activeIndex) {
          activeIndex = next
          retarget()
          board.wake()
        }
        if (next >= 0) {
          props.onSelectStep?.(next)
        }
      },
      leave: () => {
        if (activeIndex < 0) return
        activeIndex = -1
        retarget()
        board.wake()
      },
    }),
  )

  let tourHandle: TourHandle | null = null
  if (props.autoTour !== false) {
    const pickStop = (idx: number): Point2D => {
      const p = byIndex.get(clamp(idx, 0, count - 1)) ?? pillars[0]
      return P(p.cx, p.cy, p.restZ)
    }
    const stops: TourStop[] = [
      pickStop(0),
      pickStop(Math.floor((count - 1) * 0.45)),
      pickStop(count - 1),
      null,
    ]
    tourHandle = tour(stage, stops)
  }

  bag.add(() => svg.replaceChildren())

  return {
    update: (nextProps) => {
      props = nextProps
      const nextFilled = computeFilledCount(props.progressRatio, props.currentValue, props.targetValue)
      const nextFrontier = nextFilled > 0 ? nextFilled - 1 : -1
      let changed = nextFilled !== filledCount || nextFrontier !== frontierIndex
      filledCount = nextFilled
      frontierIndex = nextFrontier
      for (const p of pillars) {
        const nowThreshold = getThreshold(p.index)
        const nowFilled = p.index < filledCount
        const nowRestZ = computeRestZ(p.index, nowFilled)
        if (p.threshold !== nowThreshold) {
          p.threshold = nowThreshold
          p.numEl.textContent = formatCompactThreshold(nowThreshold)
          changed = true
        }
        if (p.filled !== nowFilled || p.restZ !== nowRestZ) {
          p.filled = nowFilled
          p.restZ = nowRestZ
          changed = true
        }
      }
      if (changed) {
        retarget()
        board.wake()
      } else if (activeIndex < 0) {
        read(formatRestReadout())
      }
    },
    destroy: () => {
      tourHandle?.stop()
      tourHandle = null
      bag.dispose()
    },
  }
}

interface CardNode {
  n: number
  catIndex: number
  t0: number
  shape: Point2D[]
  back: SVGPathElement
  face: SVGPathElement
  head: SVGPathElement
  rules: SVGPathElement
  punch: SVGCircleElement[]
  a: TweenState
  z: TweenState
  lastA: number
  lastZ: number
}

const LR = (pts: Point2D[]): Point2D[] =>
  pts[0][0] <= pts[pts.length - 1][0] ? pts : pts.slice().reverse()

export function mountLedgerRiffle(
  ctx: MountContext,
  initialProps: LedgerRiffleProps,
): FigureHandle<LedgerRiffleProps> {
  const { stage, svg, read } = ctx
  const bag = disposer()
  let props = initialProps

  const N = 6
  const W = 84
  const H = 54
  const G = 15
  const TW = 22
  const TH = 7.5
  const TABS = [6, 31, 56]
  const TK = 1.4
  const REST = -12
  const BACK = -24
  const FWD = 20
  const LIFT = 16
  const STAGGER = 40
  const X0 = -5
  const X1 = W + 5
  const Y0 = -9
  const Y1 = (N - 1) * G + 9
  const WH = 20
  const WR = 6
  const WT = 2.4

  const C = Cam(45, 0.5, 1.72)
  fit(
    C,
    [
      [X0, Y0, 0],
      [X1, Y1, -8],
      [X1, Y0, 0],
      [X0, Y1, 0],
      [X0, Y0, H + TH],
      [X1, Y0, H + TH + LIFT],
    ],
    200,
    166,
  )
  const P = proj(C)
  const front = facing(C)
  const outer = rrect(X0, Y0, X1, Y1, WR, 6)
  const inner = rrect(X0 + WT, Y0 + WT, X1 - WT, Y1 - WT, WR - WT, 6)

  function buildTray(): { far: Array<[string, string]>; near: Array<[string, string]> } {
    const far: Array<[string, string]> = [
      [poly(hull(ringAt(P, outer, 0).concat(ringAt(P, outer, WH)))), 'sil'],
      [poly(ringAt(P, inner, WH)), 'nf'],
      [open(ringAt(P, run(inner, (q) => !front(q)), 2.5)), 'nf lo'],
    ]
    const iF = LR(ringAt(P, run(inner, front), WH))
    const oT = LR(ringAt(P, run(outer, front), WH))
    const oB = LR(ringAt(P, run(outer, front), 0))
    const hx = (X0 + X1) / 2
    const onFront = (ring: readonly RingSample[]): Point2D[] => ring.map((q) => P(q.u, Y1, q.v))
    const near: Array<[string, string]> = [
      [poly([...iF, oT[oT.length - 1], ...oB.slice().reverse(), oT[0]]), 'fo'],
      [open(oT), 'nf lo'],
      [open(iF), 'nf'],
      [open([oT[0], ...oB, oT[oT.length - 1]]), 'nf sil'],
      [poly(onFront(rrect(hx - 11, 6.5, hx + 11, 12.5, 3, 5))), 'nf'],
      [poly(onFront(rrect(hx - 9.4, 8, hx + 9.4, 11, 1.5, 5))), 'nf lo'],
    ]
    return { far, near }
  }

  function makeCard(i: number): { n: number; catIndex: number; t0: number; shape: Point2D[] } {
    const n = N - i
    const catIndex = n - 1
    const t0 = TABS[(N - 1 - i) % 3]
    const shape = fillet(
      [
        [0, 0],
        [W, 0],
        [W, H],
        [t0 + TW, H],
        [t0 + TW, H + TH],
        [t0, H + TH],
        [t0, H],
        [0, H],
      ],
      [1, 1, 3.2, 1.8, 2.4, 2.4, 1.8, 3.2],
    )
    return { n, catIndex, t0, shape }
  }

  function cardPose(i: number, t0: number, shape: Point2D[], th: number, lift: number) {
    const yb = i * G
    const s = Math.sin(rad(th))
    const c = Math.cos(rad(th))
    const w = (u: number, v: number): Point2D => P(u, yb + v * s, v * c + lift)
    const wb = (u: number, v: number): Point2D => P(u, yb + v * s - TK * c, v * c + TK * s + lift)
    const punch: Point2D[] = []
    for (let k = 0; k < 6; k++) {
      punch.push(
        w(t0 + TW / 2 + ((k % 3) - 1) * 4.2, H + TH / 2 + (0.5 - Math.floor(k / 3)) * 2.8),
      )
    }
    return {
      back: poly(shape.map((p) => wb(p[0], p[1]))),
      face: poly(shape.map((p) => w(p[0], p[1]))),
      head: seg(w(6, H - 11), w(W - 6, H - 11)),
      rules: [H - 18, H - 25, H - 32, H - 39].map((v) => seg(w(6, v), w(W - 6, v))).join(''),
      punch,
    }
  }

  const paths = buildTray()
  const g = mk('g', {}, svg)
  reflect(svg, g, P, front, outer, 0, 12)
  for (const [d, cls] of paths.far) mk('path', { d, class: cls }, g)

  const cards: CardNode[] = []
  for (let i = 0; i < N; i++) {
    const { n, catIndex, t0, shape } = makeCard(i)
    const grp = mk('g', {}, g)
    const back = mk('path', { class: 'lo' }, grp)
    const face = mk('path', { class: 'sil' }, grp)
    const head = mk('path', { class: 'nf' }, grp)
    const rules = mk('path', { class: 'nf lo' }, grp)
    const punch: SVGCircleElement[] = []
    for (let k = 0; k < 6; k++) {
      punch.push(mk('circle', { r: 1.05, class: k === n - 1 ? 'dot m' : 'dot off' }, grp))
    }
    cards.push({
      n,
      catIndex,
      t0,
      shape,
      back,
      face,
      head,
      rules,
      punch,
      a: tween(REST),
      z: tween(0),
      lastA: NaN,
      lastZ: NaN,
    })
  }
  for (const [d, cls] of paths.near) mk('path', { d, class: cls }, g)

  // Static oblique hit bands along resting top edges (Rule 01)
  const top = (i: number): Point2D =>
    P(W / 2, i * G + H * Math.sin(rad(REST)), H * Math.cos(rad(REST)))
  const c0 = top(0)
  const c1 = top(1)
  const dVec: Point2D = [c1[0] - c0[0], c1[1] - c0[1]]
  const px0 = P(0, 0, 0)
  const px1 = P(1, 0, 0)
  const ex: Point2D = [px1[0] - px0[0], px1[1] - px0[1]]
  const HALF = W / 2 + 6
  const det = dVec[0] * ex[1] - dVec[1] * ex[0]

  function hit(pt: Point2D): number {
    const qx = pt[0] - c0[0]
    const qy = pt[1] - c0[1]
    const s = (qx * ex[1] - qy * ex[0]) / det
    const r = (dVec[0] * qy - dVec[1] * qx) / det
    if (Math.abs(r) > HALF || s < -0.5 || s > N + 0.75) return -1
    return clamp(Math.round(s), 0, N - 1)
  }

  function drawCard(i: number, th: number, lift: number): void {
    const cd = cards[i]
    if (th === cd.lastA && lift === cd.lastZ) return
    cd.lastA = th
    cd.lastZ = lift
    const q = cardPose(i, cd.t0, cd.shape, th, lift)
    cd.back.setAttribute('d', q.back)
    cd.face.setAttribute('d', q.face)
    cd.head.setAttribute('d', q.head)
    cd.rules.setAttribute('d', q.rules)
    cd.punch.forEach((el, k) => place(el, q.punch[k]))
  }

  const board = register(stage, (_dt, now) => {
    let moving = false
    for (let i = 0; i < N; i++) {
      const cd = cards[i]
      drawCard(i, tval(cd.a, now), tval(cd.z, now))
      if (!tdone(cd.a, now) || !tdone(cd.z, now)) moving = true
    }
    return moving
  })
  bag.add(board.unregister)

  const resolveSelectedCard = (catIdx: number | null | undefined): number =>
    catIdx != null && catIdx >= 0 && catIdx < N ? N - 1 - catIdx : -1

  let hoveredCard = -1
  let selectedCard = resolveSelectedCard(props.activeCategoryIndex)
  let displayCard = -999

  function applyState(nextDisplay: number): void {
    if (nextDisplay === displayCard) return
    const now = performance.now()
    const from = nextDisplay >= 0 ? nextDisplay : displayCard >= 0 ? displayCard : 0
    displayCard = nextDisplay

    // Rest mark sits on frontmost card's punch dot when nothing is active (Rule 04 + Rule 05)
    const brightDotCard = displayCard >= 0 ? displayCard : N - 1

    cards.forEach((cd, i) => {
      const delay = Math.abs(i - from) * STAGGER
      const th = displayCard < 0 ? REST : i < displayCard ? BACK : i > displayCard ? FWD : 0
      tset(cd.a, th, now, delay)
      tset(cd.z, i === displayCard ? LIFT : 0, now, delay)
      const isActive = i === displayCard
      cd.face.classList.toggle('hi', isActive)
      cd.head.classList.toggle('hi', isActive)
      cd.punch[cd.n - 1].setAttribute('class', i === brightDotCard ? 'dot' : 'dot m')
    })
    read(displayCard < 0 ? 'rest' : String(N - displayCard).padStart(2, '0'))
    board.wake()
  }

  applyState(selectedCard)

  bag.add(
    pointer(stage, {
      move: (pt) => {
        hoveredCard = hit(pt)
        applyState(hoveredCard >= 0 ? hoveredCard : selectedCard)
      },
      down: (pt) => {
        const cardIdx = hit(pt)
        hoveredCard = cardIdx
        applyState(cardIdx >= 0 ? cardIdx : selectedCard)
        if (cardIdx >= 0) {
          props.onSelectCategory?.(N - 1 - cardIdx)
        }
      },
      leave: () => {
        hoveredCard = -1
        applyState(selectedCard)
      },
    }),
  )

  let tourHandle: TourHandle | null = null
  const startTourIfIdle = (): void => {
    if (props.autoTour === false || tourHandle || selectedCard >= 0) return
    const stops: TourStop[] = [top(N - 1), top(Math.floor(N / 2)), top(0), null]
    tourHandle = tour(stage, stops)
  }
  startTourIfIdle()

  bag.add(() => svg.replaceChildren())

  return {
    update: (nextProps) => {
      props = nextProps
      const nextSelected = resolveSelectedCard(props.activeCategoryIndex)
      if (nextSelected !== selectedCard) {
        selectedCard = nextSelected
        if (selectedCard >= 0 && tourHandle) {
          tourHandle.stop()
          tourHandle = null
        } else if (selectedCard < 0) {
          startTourIfIdle()
        }
        applyState(hoveredCard >= 0 ? hoveredCard : selectedCard)
      }
    },
    destroy: () => {
      tourHandle?.stop()
      tourHandle = null
      bag.dispose()
    },
  }
}
