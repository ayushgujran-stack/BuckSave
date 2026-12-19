export type Point2D = [number, number]
export type Point3D = [number, number, number]

export interface Camera {
  az: number
  k: number
  S: number
  ox: number
  oy: number
}

export type Projector = (x: number, y: number, z: number) => Point2D

export interface RingSample {
  u: number
  v: number
  nu: number
  nv: number
}

export interface PrismPaths {
  sil: string
  crease: string
}

export interface GhostPaths {
  d: string
  y0: number
  y1: number
}

export interface SpringOptions {
  k?: number
  c?: number
  m?: number
  eps?: number
}

export interface SpringState {
  x: number
  v: number
  t: number
  k: number
  c: number
  m: number
  eps: number
}

export interface TweenState {
  from: number
  to: number
  t0: number
  dur: number
}

export interface SolidGroup {
  g: SVGGElement
  sil: SVGPathElement
  cr: SVGPathElement
}

export type TickFn = (dt: number, now: number) => boolean

export interface BoardHandle {
  wake: () => void
  unregister: () => void
}

export type PointerInputEvent = PointerEvent | { pointerType: string }

export interface PointerHandlers {
  move: (point: Point2D, event: PointerInputEvent) => void
  down?: (point: Point2D, event: PointerInputEvent) => void
  leave: (event: PointerInputEvent) => void
}

export interface Disposer {
  add: (fn: () => void) => void
  on: <K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: K | string,
    fn: EventListenerOrEventListenerObject,
    opts?: boolean | AddEventListenerOptions,
  ) => void
  dispose: () => void
}

export type TourStop = Point2D | null

export interface TourHandle {
  stop: () => void
}

export interface MountContext {
  stage: HTMLElement
  svg: SVGSVGElement
  read: (text: string) => void
}

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

export const rad = (deg: number): number => (deg * Math.PI) / 180

export const r2 = (n: number): number => Math.round(n * 100) / 100

export const poly = (pts: readonly Point2D[]): string =>
  pts.length === 0 ? '' : 'M' + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L') + 'Z'

export const seg = (a: Point2D, b: Point2D): string =>
  `M${r2(a[0])} ${r2(a[1])}L${r2(b[0])} ${r2(b[1])}`

export const open = (pts: readonly Point2D[]): string =>
  pts.length < 2 ? '' : 'M' + pts.map((p) => `${r2(p[0])} ${r2(p[1])}`).join('L')

export const Cam = (azDeg: number, k: number, S: number): Camera => ({
  az: rad(azDeg),
  k,
  S,
  ox: 0,
  oy: 0,
})

export function proj(C: Camera): Projector {
  const c = Math.cos(C.az)
  const s = Math.sin(C.az)
  const zf = Math.sqrt(1 - C.k * C.k)
  return (x: number, y: number, z: number): Point2D => {
    const X = x * c - y * s
    const Y = x * s + y * c
    return [C.ox + C.S * X, C.oy + C.S * (Y * C.k - z * zf)]
  }
}

export function unproj(C: Camera, sx: number, sy: number, z: number): Point2D {
  const c = Math.cos(C.az)
  const s = Math.sin(C.az)
  const zf = Math.sqrt(1 - C.k * C.k)
  const X = (sx - C.ox) / C.S
  const Y = ((sy - C.oy) / C.S + z * zf) / C.k
  return [X * c + Y * s, -X * s + Y * c]
}

export function fit(C: Camera, pts: readonly Point3D[], cx: number, cy: number): void {
  C.ox = 0
  C.oy = 0
  const P = proj(C)
  let a = 1e9
  let b = -1e9
  let c = 1e9
  let d = -1e9
  for (const p of pts) {
    const q = P(p[0], p[1], p[2])
    a = Math.min(a, q[0])
    b = Math.max(b, q[0])
    c = Math.min(c, q[1])
    d = Math.max(d, q[1])
  }
  C.ox = cx - (a + b) / 2
  C.oy = cy - (c + d) / 2
}

export function rrect(u0: number, v0: number, u1: number, v1: number, r: number, n = 4): RingSample[] {
  const clampedR = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2))
  const out: RingSample[] = []
  const corners: readonly [number, number, number][] = [
    [u1 - clampedR, v1 - clampedR, 0],
    [u0 + clampedR, v1 - clampedR, 90],
    [u0 + clampedR, v0 + clampedR, 180],
    [u1 - clampedR, v0 + clampedR, 270],
  ]
  for (const [cu, cv, a0] of corners) {
    for (let k = 0; k <= n; k++) {
      const a = rad(a0 + (90 * k) / n)
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      out.push({ u: cu + clampedR * ca, v: cv + clampedR * sa, nu: ca, nv: sa })
    }
  }
  return out
}

export function circ(R: number, n = 96): RingSample[] {
  const out: RingSample[] = []
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2
    const ca = Math.cos(a)
    const sa = Math.sin(a)
    out.push({ u: R * ca, v: R * sa, nu: ca, nv: sa })
  }
  return out
}

export function hull(input: readonly Point2D[]): Point2D[] {
  const pts = input.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Point2D, a: Point2D, b: Point2D): number =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo: Point2D[] = []
  const up: Point2D[] = []
  for (const p of pts) {
    while (lo.length > 1 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop()
    lo.push(p)
  }
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i]
    while (up.length > 1 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop()
    up.push(p)
  }
  lo.pop()
  up.pop()
  return lo.concat(up)
}

export const ringAt = (P: Projector, ring: readonly RingSample[], z: number): Point2D[] =>
  ring.map((q) => P(q.u, q.v, z))

export const facing = (C: Camera): ((q: RingSample) => boolean) => {
  const s = Math.sin(C.az)
  const c = Math.cos(C.az)
  return (q: RingSample) => q.nu * s + q.nv * c >= -1e-6
}

export function run(ring: readonly RingSample[], keep: (q: RingSample) => boolean): RingSample[] {
  const n = ring.length
  if (n === 0) return []
  let s = -1
  for (let i = 0; i < n; i++) {
    if (keep(ring[i]) && !keep(ring[(i + n - 1) % n])) {
      s = i
      break
    }
  }
  if (s < 0) return keep(ring[0]) ? ring.slice() : []
  const out: RingSample[] = []
  for (let k = 0; k < n && keep(ring[(s + k) % n]); k++) {
    out.push(ring[(s + k) % n])
  }
  return out
}

export function prism(
  P: Projector,
  front: (q: RingSample) => boolean,
  ring: readonly RingSample[],
  inner: readonly RingSample[] | null | undefined,
  z0: number,
  z1: number,
): PrismPaths {
  return {
    sil: poly(hull(ringAt(P, ring, z1).concat(ringAt(P, ring, z0)))),
    crease: inner ? open(ringAt(P, run(inner, front), z1)) : '',
  }
}

export const rings = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
  b: number,
): [RingSample[], RingSample[]] => [
  rrect(x0, y0, x1, y1, r),
  rrect(x0 + b, y0 + b, x1 - b, y1 - b, Math.max(0.3, r - b)),
]

export function extremes(P: Projector, ring: readonly RingSample[]): [RingSample, RingSample, RingSample] {
  const pr = ring.map((q) => P(q.u, q.v, 0))
  let a = 0
  let b = 0
  let c = 0
  pr.forEach((p, k) => {
    if (p[0] < pr[a][0]) a = k
    if (p[0] > pr[b][0]) b = k
    if (p[1] > pr[c][1]) c = k
  })
  return [ring[a], ring[b], ring[c]]
}

export function fillet(pts: readonly Point2D[], rs: readonly number[], n = 4): Point2D[] {
  const m = pts.length
  const out: Point2D[] = []
  for (let i = 0; i < m; i++) {
    const a = pts[(i + m - 1) % m]
    const p = pts[i]
    const b = pts[(i + 1) % m]
    const la = Math.hypot(a[0] - p[0], a[1] - p[1])
    const lb = Math.hypot(b[0] - p[0], b[1] - p[1])
    const t = Math.min(rs[i] ?? 0, la / 2, lb / 2)
    const p1: Point2D =
      la > 1e-9 ? [p[0] + ((a[0] - p[0]) / la) * t, p[1] + ((a[1] - p[1]) / la) * t] : [p[0], p[1]]
    const p2: Point2D =
      lb > 1e-9 ? [p[0] + ((b[0] - p[0]) / lb) * t, p[1] + ((b[1] - p[1]) / lb) * t] : [p[0], p[1]]
    for (let k = 0; k <= n; k++) {
      const s = k / n
      const w = 1 - s
      out.push([
        w * w * p1[0] + 2 * w * s * p[0] + s * s * p2[0],
        w * w * p1[1] + 2 * w * s * p[1] + s * s * p2[1],
      ])
    }
  }
  return out
}

export function ghost(
  P: Projector,
  front: (q: RingSample) => boolean,
  ring: readonly RingSample[],
  z0: number,
  depth: number,
): GhostPaths {
  const f = run(ring, front)
  const lowP = ringAt(P, f, z0 - depth)
  const topP = ringAt(P, f, z0)
  const ends = f.length > 0 ? [f[0], f[f.length - 1]] : []
  return {
    d: open(lowP) + ends.map((q) => seg(P(q.u, q.v, z0), P(q.u, q.v, z0 - depth))).join(''),
    y0: topP.length > 0 ? Math.min(...topP.map((p) => p[1])) : 0,
    y1: lowP.length > 0 ? Math.max(...lowP.map((p) => p[1])) + 2 : 2,
  }
}

let reduced = false

export const setReducedMotion = (on: boolean): void => {
  reduced = on
}

export const reducedMotion = (): boolean => reduced

export function spring(x: number, o: SpringOptions = {}): SpringState {
  return {
    x,
    v: 0,
    t: x,
    k: o.k ?? 100,
    c: o.c ?? 18,
    m: o.m ?? 1,
    eps: o.eps ?? 0.01,
  }
}

export function stepS(sp: SpringState, dt: number): boolean {
  if (reduced) {
    sp.x = sp.t
    sp.v = 0
    return false
  }
  const n = Math.max(1, Math.ceil(dt * 240))
  const h = dt / n
  for (let i = 0; i < n; i++) {
    const a = (-sp.k * (sp.x - sp.t) - sp.c * sp.v) / sp.m
    sp.v += a * h
    sp.x += sp.v * h
  }
  if (Math.abs(sp.x - sp.t) < sp.eps && Math.abs(sp.v) < sp.eps * 10) {
    sp.x = sp.t
    sp.v = 0
    return false
  }
  return true
}

export function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const X = (u: number): number => ((ax * u + bx) * u + cx) * u
  const Y = (u: number): number => ((ay * u + by) * u + cy) * u
  const dX = (u: number): number => (3 * ax * u + 2 * bx) * u + cx
  return (t: number): number => {
    if (t <= 0) return 0
    if (t >= 1) return 1
    let u = t
    for (let i = 0; i < 8; i++) {
      const e = X(u) - t
      if (Math.abs(e) < 1e-5) break
      const d = dX(u)
      if (Math.abs(d) < 1e-6) break
      u -= e / d
    }
    if (!(u >= 0 && u <= 1) || Math.abs(X(u) - t) > 1e-4) {
      let lo = 0
      let hi = 1
      u = t
      for (let i = 0; i < 24; i++) {
        if (X(u) < t) lo = u
        else hi = u
        u = (lo + hi) / 2
      }
    }
    return Y(u)
  }
}

export const EASE_LIFT: (t: number) => number = bezier(0.32, 0.72, 0, 1)

export const tween = (v: number, dur = 700): TweenState => ({
  from: v,
  to: v,
  t0: -1e9,
  dur,
})

export const tval = (tw: TweenState, now: number): number => {
  const p = clamp((now - tw.t0) / tw.dur, 0, 1)
  return tw.from + (tw.to - tw.from) * (reduced ? 1 : EASE_LIFT(p))
}

export const tset = (tw: TweenState, to: number, now: number, delay: number): void => {
  if (tw.to === to) return
  tw.from = tval(tw, now)
  tw.to = to
  tw.t0 = now + delay
}

export const tdone = (tw: TweenState, now: number): boolean => reduced || now >= tw.t0 + tw.dur

const NS = 'http://www.w3.org/2000/svg'

export function mk<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number>,
  parent?: Element | null,
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag)
  if (attrs) {
    for (const k of Object.keys(attrs)) {
      e.setAttribute(k, String(attrs[k]))
    }
  }
  if (parent) parent.appendChild(e)
  return e
}

export function solid(parent?: Element | null): SolidGroup {
  const g = mk('g', {}, parent)
  return {
    g,
    sil: mk('path', { class: 'sil' }, g),
    cr: mk('path', { class: 'nf lo' }, g),
  }
}

export const put = (el: SolidGroup, s: PrismPaths): void => {
  el.sil.setAttribute('d', s.sil)
  el.cr.setAttribute('d', s.crease)
}

export const flatDot = (parent: Element | null, C: Camera, r: number, cls: string): SVGEllipseElement =>
  mk('ellipse', { rx: r2(r * C.S), ry: r2(r * C.S * C.k), class: cls }, parent)

export const place = (el: Element, q: Point2D): void => {
  el.setAttribute('cx', String(r2(q[0])))
  el.setAttribute('cy', String(r2(q[1])))
}

let fid = 0

export function fade(svg: SVGSVGElement, y0: number, y1: number, a0 = 0.7): string {
  const id = `hl-fd${++fid}`
  const defs = mk('defs', {}, svg)
  const lg = mk(
    'linearGradient',
    { id: `${id}g`, gradientUnits: 'userSpaceOnUse', x1: 0, y1: r2(y0), x2: 0, y2: r2(y1) },
    defs,
  )
  mk('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': a0 }, lg)
  mk('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, lg)
  const m = mk('mask', { id, maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: 400, height: 320 }, defs)
  mk('rect', { x: 0, y: 0, width: 400, height: 320, fill: `url(#${id}g)` }, m)
  return `url(#${id})`
}

export function reflect(
  svg: SVGSVGElement,
  parent: Element,
  P: Projector,
  front: (q: RingSample) => boolean,
  ring: readonly RingSample[],
  z0: number,
  depth: number,
): void {
  const r = ghost(P, front, ring, z0, depth)
  const gh = mk('g', { class: 'ghost', mask: fade(svg, r.y0, r.y1) }, parent)
  mk('path', { d: r.d }, gh)
}

interface BoardEntry {
  stage: HTMLElement
  tick: TickFn
  vis: boolean
  awake: boolean
}

let boards: BoardEntry[] = []
const byStage = new Map<Element, Set<BoardEntry>>()
let raf = 0
let last = 0
let io: IntersectionObserver | null = null
let rm: MediaQueryList | null = null

function frame(now: number): void {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1e3))
  last = now
  let any = false
  for (const b of boards.slice()) {
    if (b.vis && b.awake) {
      try {
        b.awake = Boolean(b.tick(dt, now))
      } catch (err) {
        b.awake = false
        setTimeout(() => {
          throw err
        })
      }
      any = any || b.awake
    }
  }
  raf = any ? requestAnimationFrame(frame) : 0
}

function wake(b: BoardEntry): void {
  b.awake = true
  if (!raf && typeof requestAnimationFrame === 'function') {
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
}

const onMotion = (): void => {
  setReducedMotion(Boolean(rm?.matches))
  boards.forEach(wake)
}

function start(): void {
  if (io || rm) return
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          const set = byStage.get(e.target)
          if (!set) continue
          for (const b of set) {
            b.vis = e.isIntersecting
            if (b.vis) wake(b)
          }
        }
      },
      { rootMargin: '80px' },
    )
  }
  if (typeof matchMedia === 'function') {
    rm = matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(rm.matches)
    rm.addEventListener('change', onMotion)
  }
}

function stop(): void {
  if (raf) cancelAnimationFrame(raf)
  raf = 0
  io?.disconnect()
  io = null
  rm?.removeEventListener('change', onMotion)
  rm = null
}

export function register(stage: HTMLElement, tick: TickFn): BoardHandle {
  start()
  const b: BoardEntry = { stage, tick, vis: !io, awake: true }
  boards.push(b)
  const peers = byStage.get(stage)
  if (peers) {
    for (const p of peers) b.vis = p.vis
    peers.add(b)
    if (b.vis) wake(b)
  } else {
    byStage.set(stage, new Set([b]))
    if (io) io.observe(stage)
    else wake(b)
  }
  tick(0, performance.now())
  let gone = false
  return {
    wake: () => {
      if (!gone) wake(b)
    },
    unregister: () => {
      if (gone) return
      gone = true
      boards = boards.filter((x) => x !== b)
      const set = byStage.get(stage)
      if (set) {
        set.delete(b)
        if (!set.size) {
          byStage.delete(stage)
          io?.unobserve(stage)
        }
      }
      if (!boards.length) stop()
    },
  }
}

const handlers = new WeakMap<HTMLElement, PointerHandlers>()
const touring = new WeakMap<HTMLElement, { hold: () => void; release: () => void }>()

export function pointer(stage: HTMLElement, on: PointerHandlers): () => void {
  handlers.set(stage, on)
  let tm = 0
  const pt = (e: PointerEvent): Point2D => {
    const r = stage.getBoundingClientRect()
    const w = r.width || 1
    const h = r.height || 1
    return [((e.clientX - r.left) / w) * 400, ((e.clientY - r.top) / h) * 320]
  }
  const move = (e: PointerEvent): void => {
    window.clearTimeout(tm)
    touring.get(stage)?.hold()
    on.move(pt(e), e)
  }
  const down = (e: PointerEvent): void => {
    window.clearTimeout(tm)
    touring.get(stage)?.hold()
    if (e.pointerType !== 'mouse') stage.releasePointerCapture?.(e.pointerId)
    if (on.down) on.down(pt(e), e)
    else on.move(pt(e), e)
  }
  const leave = (e: PointerEvent): void => {
    window.clearTimeout(tm)
    tm = window.setTimeout(
      () => {
        on.leave(e)
        touring.get(stage)?.release()
      },
      e.pointerType === 'mouse' ? 0 : 1400,
    )
  }
  stage.addEventListener('pointermove', move)
  stage.addEventListener('pointerdown', down)
  stage.addEventListener('pointerleave', leave)
  return () => {
    window.clearTimeout(tm)
    if (handlers.get(stage) === on) handlers.delete(stage)
    stage.removeEventListener('pointermove', move)
    stage.removeEventListener('pointerdown', down)
    stage.removeEventListener('pointerleave', leave)
  }
}

export const LAP: readonly TourStop[] = [[128, 150], [200, 118], [272, 150], [200, 206], null]

const TRAVEL = 900
const DWELL = 1200
const REST = 1800
const RESUME = 1200
const STAGGER = 450
const GHOST: PointerInputEvent = { pointerType: 'ghost' }
let started = 0

function entry([x, y]: Point2D): Point2D {
  const dx = x - 200
  const dy = y - 160
  if (!dx && !dy) return [200, 320]
  const k = Math.min(dx ? (dx > 0 ? 200 : -200) / dx : Infinity, dy ? (dy > 0 ? 160 : -160) / dy : Infinity)
  return [200 + dx * k, 160 + dy * k]
}

export function tour(
  stage: HTMLElement,
  stops: readonly TourStop[],
  onStop?: (index: number) => void,
): TourHandle {
  let i = 0
  let wait = RESUME + STAGGER * (started++ % 4)
  let t = -1
  let at: Point2D | null = null
  let origin: Point2D = [200, 320]
  let hand = false
  let keys = stage.contains(stage.ownerDocument.activeElement)
  let gone = false

  const leave = (): void => {
    at = null
    t = -1
    handlers.get(stage)?.leave(GHOST)
  }

  const tick = (dt: number): boolean => {
    if (hand || keys || !stops.length) return false
    if (reducedMotion()) {
      if (at) leave()
      return false
    }
    if (wait > 0) {
      wait -= dt * 1e3
      return true
    }
    const stopPoint = stops[i]
    if (stopPoint === null) {
      if (at) leave()
      onStop?.(i)
      i = (i + 1) % stops.length
      wait = REST
      return true
    }
    const h = handlers.get(stage)
    if (!h) return true
    if (t < 0) {
      origin = at ?? entry(stopPoint)
      t = 0
    }
    t = Math.min(TRAVEL, t + dt * 1e3)
    const k = EASE_LIFT(t / TRAVEL)
    at = [origin[0] + (stopPoint[0] - origin[0]) * k, origin[1] + (stopPoint[1] - origin[1]) * k]
    h.move(at, GHOST)
    if (t < TRAVEL) return true
    onStop?.(i)
    i = (i + 1) % stops.length
    t = -1
    wait = DWELL
    return true
  }

  const take = (): void => {
    at = null
    t = -1
  }
  const give = (): void => {
    if (hand || keys) return
    i = 0
    t = -1
    wait = RESUME
    board.wake()
  }
  const me = {
    hold: () => {
      hand = true
      take()
    },
    release: () => {
      if (!hand) return
      hand = false
      give()
    },
  }
  const focusIn = (): void => {
    keys = true
    take()
  }
  const focusOut = (e: FocusEvent): void => {
    if (keys && !stage.contains(e.relatedTarget as Node | null)) {
      keys = false
      give()
    }
  }

  stage.addEventListener('focusin', focusIn)
  stage.addEventListener('focusout', focusOut)
  touring.set(stage, me)
  const board = register(stage, tick)

  return {
    stop: () => {
      if (gone) return
      gone = true
      board.unregister()
      stage.removeEventListener('focusin', focusIn)
      stage.removeEventListener('focusout', focusOut)
      if (touring.get(stage) === me) touring.delete(stage)
      if (at) leave()
    },
  }
}

export function disposer(): Disposer {
  let fns: Array<() => void> = []
  return {
    add: (fn) => {
      fns.push(fn)
    },
    on: (target, type, fn, opts) => {
      target.addEventListener(type, fn, opts)
      fns.push(() => target.removeEventListener(type, fn, opts))
    },
    dispose: () => {
      const runList = fns
      fns = []
      for (let i = runList.length - 1; i >= 0; i--) {
        runList[i]()
      }
    },
  }
}

const LIGHT: Record<string, string> = {
  plate: '#ffffff',
  hi: '#232327',
  edge: '#a4a4ac',
  mid: '#c3c3c9',
  lo: '#e0e0e4',
}
const DARK: Record<string, string> = {
  plate: '#131316',
  hi: '#fafafa',
  edge: '#71717a',
  mid: '#3f3f46',
  lo: '#27272a',
}
const KEYS = ['plate', 'hi', 'edge', 'mid', 'lo'] as const
const vars = (p: Record<string, string>): string =>
  KEYS.map((k) => `--hl-${k}:var(--hairline-${k},${p[k]});`).join('')
const EASE = 'cubic-bezier(0.5,0,0.1,1)'
const SVG_SEL = ':where([data-hairline]>svg)'

export function css(lightDark: boolean): string {
  const both = Object.fromEntries(KEYS.map((k) => [k, `light-dark(${LIGHT[k]},${DARK[k]})`]))
  return [
    `:where([data-hairline]){display:block;position:relative;aspect-ratio:5/4;touch-action:pan-y;user-select:none;-webkit-user-select:none;--hl-sw:var(--hairline-stroke,0.9);${vars(DARK)}}`,
    lightDark ? `:where([data-hairline]){${vars(both)}}` : '',
    `:where(.dark,[data-theme="dark"]) :where([data-hairline]){${vars(DARK)}}`,
    `:where([data-hairline][data-hairline-theme="light"]){${vars(LIGHT)}}`,
    `:where([data-hairline][data-hairline-theme="dark"]){${vars(DARK)}}`,
    `:where([data-hairline]:focus-visible){outline:1.5px solid var(--hl-hi);outline-offset:2px}`,
    `${SVG_SEL}{position:absolute;inset:0;width:100%;height:100%;display:block}`,
    `:where([data-hairline]>[data-hairline-live]){position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`,
    `${SVG_SEL} :where(path,polygon,ellipse,line){fill:var(--hl-plate);stroke:var(--hl-mid);stroke-width:var(--hl-sw);vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:stroke 260ms ${EASE}}`,
    `${SVG_SEL} :where(.nf){fill:none}`,
    `${SVG_SEL} :where(.fo){stroke:none}`,
    `${SVG_SEL} :where(.sil){stroke:var(--hl-edge)}`,
    `${SVG_SEL} :where(.hi){stroke:var(--hl-hi)}`,
    `${SVG_SEL} :where(.lo){stroke:var(--hl-lo)}`,
    `${SVG_SEL} :where(.dash){stroke-dasharray:1 3}`,
    `${SVG_SEL} :where(.dot){stroke:none;fill:var(--hl-hi);transition:fill 260ms ${EASE}}`,
    `${SVG_SEL} :where(.dot.m){fill:var(--hl-edge)}`,
    `${SVG_SEL} :where(.dot.off){fill:var(--hl-lo)}`,
    `${SVG_SEL} :where(.ghost path){fill:none;stroke:var(--hl-mid)}`,
  ].join('')
}

const injectedRoots = new WeakSet<Document | ShadowRoot>()

export function inject(root: Document | ShadowRoot): void {
  if (injectedRoots.has(root)) return
  injectedRoots.add(root)
  const doc = root.nodeType === 9 ? (root as Document) : root.ownerDocument
  if (!doc) return
  const win = doc.defaultView
  const text = css(Boolean(win?.CSS?.supports?.('color', 'light-dark(#000,#fff)')))
  if (win && 'adoptedStyleSheets' in root) {
    try {
      const sheet = new win.CSSStyleSheet()
      sheet.replaceSync(text)
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]
      return
    } catch {
      // Fallback to style tag injection below
    }
  }
  const style = doc.createElement('style')
  style.setAttribute('data-hairline-style', '')
  style.textContent = text
  const host = root.nodeType === 9 ? (doc.head ?? doc.documentElement) : root
  host.appendChild(style)
}
