/** The Banco de España, the González Campuzano and Vinader palaces and the Delegación del Gobierno, measured on their photographs, the cadastre and the aerial. */
import { type Flood, GLASS, IRON, type Mason, type Opening, paint, type Paint, type Point, sides } from './mason'
import { closer } from './santoDomingoKit'

const WARM = [1.0, 0.72, 0.42] as const, WHITE = [1.0, 0.86, 0.66] as const
const flood = (colour: Flood['colour'], power: number, from: readonly number[] = [0], reach = 9): Flood =>
  ({ colour: [colour[0] * power, colour[1] * power, colour[2] * power], from, reach })
const UNLIT = flood(WHITE, 0)

const TILE = paint(0x9a5238, 'tile'), DARK_WOOD = paint(0x3a2618, 'wood'), VOID = paint(0x0b0a0a, 'plaster'), SHAFT = paint(0x0c0f14, 'glow')
const CREAM_LINE = paint(0xe9e4d8, 'plaster'), GOLD = paint(0xc9a14a, 'plaster')

type Spot = readonly [number, number, number]
type Four = readonly [Point, Point, Point, Point]
type Side = readonly [Point, Point]
const mid = (a: Point, b: Point, t = 0.5): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const lift = (p: Point, y: number): Spot => [p[0], y, p[1]]
const lengthOf = ([a, b]: Side): number => Math.hypot(b[0] - a[0], b[1] - a[1])
/** Where a side looks: its unit normal towards the street. */
const facing = ([a, b]: Side): Point => { const l = lengthOf([a, b]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }

/** How far each side has to run on, per metre a moulding stands out, to meet its neighbours at the corner. */
function corners(ring: readonly Point[]): (readonly [number, number])[] {
  const all = sides(ring), n = all.length
  const turn = (i: number): number => { const [ax, az] = facing(all[(i + n) % n]!), [bx, bz] = facing(all[(i + 1) % n]!); return (az * bx - ax * bz) / (1 + ax * bx + az * bz) }
  return all.map((_, i) => [turn(i - 1), turn(i)] as const)
}
type Ends = readonly [number, number]
/** A moulding that turns the corner instead of stopping at it. */
function mitre(m: Mason, u0: number, u1: number, y: number, profile: readonly Point[], p: Paint, base: number, [e0, e1]: Ends): void {
  for (let i = 0; i + 1 < profile.length; i += 1) {
    const [o0, h0] = profile[i]!, [o1, h1] = profile[i + 1]!, a = base + o0, b = base + o1
    m.quad([u0 - e0 * a, y + h0, a], [u1 + e1 * a, y + h0, a], [u1 + e1 * b, y + h1, b], [u0 - e0 * b, y + h1, b], p)
  }
}
/** Plain upright bars, the ironwork of this town. */
function bars(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, pitch = 0.13, t = 0.032, p = IRON): void {
  const n = Math.max(1, Math.round((u1 - u0) / pitch)), step = (u1 - u0) / n
  for (let i = 0; i <= n; i += 1) m.panel(u0 + i * step - t / 2, u0 + i * step + t / 2, y0, y1, d, p)
}

/** Three sides of railing round a slab that stands `out` from the wall. */
function cage(m: Mason, l: number, r: number, y: number, h: number, out: number, p = IRON, t = 0.032): void {
  bars(m, l, r, y, y + h, out, 0.13, t, p)
  for (const [e, k] of [[l, 1], [r, -1]] as const) for (let i = 1; i * 0.13 < out; i += 1) {
    const a = out - i * 0.13, [q0, q1] = k > 0 ? [a, a + t] : [a + t, a]
    m.quad([e, y, q0], [e, y, q1], [e, y + h, q1], [e, y + h, q0], p)
  }
  for (const [y0, y1] of [[y + 0.07, y + 0.1], [y + h, y + h + 0.045]] as const) {
    m.box(l - 0.02, r + 0.02, y0, y1, out - 0.03, out + 0.025, p)
    for (const e of [l, r]) m.box(e - 0.025, e + 0.025, y0, y1, 0, out - 0.03, p)
  }
}

// --- Roofs, said in the city's own axes ------------------------------------------------------------
/** One plane, turned to face the sky, or away from `inside` when it stands upright. */
function plane(m: Mason, a: Spot, b: Spot, c: Spot, d: Spot, p: Paint, inside?: Point): void {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const
  const good = inside ? n[0] * (a[0] - inside[0]) + n[2] * (a[2] - inside[1]) : n[1]
  // Under snow every slope is the same white: a little more sky to the south-west tells them apart.
  const shade = inside ? 0.9 : 0.68 + (0.42 * Math.sign(good) * (n[2] * 0.75 - n[0] * 0.66)) / (Math.hypot(...n) || 1)
  if (good >= 0) m.quad(a, b, c, d, p, 0.5, shade)
  else m.quad(b, a, d, c, p, 0.5, shade)
}
/** Two slopes, or four when `cut` pulls the ridge in. Its short ends are ab and cd. */
function roof(m: Mason, [a, b, c, d]: Four, y: number, rise: number, p: Paint, cut = 0, end = p): void {
  m.at([0, 0], [1, 0])
  m.flood = UNLIT
  const e = mid(a, b), f = mid(c, d), r0 = lift(mid(e, f, cut), y + rise), r1 = lift(mid(e, f, 1 - cut), y + rise), heart = mid(e, f)
  plane(m, lift(b, y), lift(c, y), r1, r0, p)
  plane(m, lift(d, y), lift(a, y), r0, r1, p)
  plane(m, lift(a, y), lift(b, y), r0, r0, cut ? p : end, cut ? undefined : heart)
  plane(m, lift(c, y), lift(d, y), r1, r1, cut ? p : end, cut ? undefined : heart)
}
function hut(m: Mason, ring: readonly Point[], y0: number, y1: number, p: Paint, top = p): void {
  m.flood = UNLIT
  for (const [a, b] of sides(ring)) m.panel(0, m.at(a, b), y0, y1, 0, p)
  m.slab(ring, y1, top)
}
/** A level rectangle by its corner, its two lengths and the way it is turned. */
function block(x: number, z: number, w: number, deep: number, [ux, uz]: Point = [1, 0]): Four {
  return [[x, z], [x + ux * w, z + uz * w], [x + ux * w - uz * deep, z + uz * w + ux * deep], [x - uz * deep, z + ux * deep]]
}

// --- Small work --------------------------------------------------------------------------------------
/** A wall with one row of openings, without the shade that Mason.wall lays on the foot of a storey. */
function pierced(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, openings: readonly Opening[] = []): void {
  let from = u0
  for (const o of [...openings].sort((a, b) => a.u - b.u)) {
    const { arch = 0, depth = 0.3, u, w } = o, l = u - w / 2, r = u + w / 2, spring = o.y1 - arch, n = arch ? 8 : 1, e = d - depth, back = o.back ?? GLASS, tone = m.random()
    const head = (i: number): Point => arch ? [u - Math.cos((Math.PI * i) / n) * (w / 2), spring + Math.sin((Math.PI * i) / n) * arch] : [i ? r : l, o.y1]
    m.panel(from, l, y0, y1, d, p)
    m.panel(l, r, y0, o.y0, d, p)
    m.panel(l, r, o.y0, spring, e, back, tone)
    for (let i = 0; i < n; i += 1) {
      const [ua, ya] = head(i), [ub, yb] = head(i + 1)
      if (y1 > o.y1 + 0.001 || arch) m.quad([ua, ya, d], [ub, yb, d], [ub, y1, d], [ua, y1, d], p)
      m.quad([ua, ya, e], [ub, yb, e], [ub, yb, d], [ua, ya, d], p, 0.5, 0.8)
      if (arch) m.quad([ua, spring, e], [ub, spring, e], [ub, yb, e], [ua, ya, e], back, tone)
    }
    m.quad([l, o.y0, d], [l, o.y0, e], [l, spring, e], [l, spring, d], p, 0.5, 0.6)
    m.quad([r, o.y0, e], [r, o.y0, d], [r, spring, d], [r, spring, e], p, 0.5, 0.6)
    m.quad([l, o.y0, d], [r, o.y0, d], [r, o.y0, e], [l, o.y0, e], p, 0.5, 0.8)
    from = r
  }
  m.panel(from, u1, y0, y1, d, p)
}
/** What closes a window: frame, leaves, transom, and a blind let down over part of it. */
function sash(m: Mason, o: Opening, d: number, p: Paint, blind?: Paint, drop = 0): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2, top = o.y1 - (o.arch ?? 0), t = 0.075, e = d + 0.035
  m.panel(l, l + t, o.y0, top, e, p)
  m.panel(r - t, r, o.y0, top, e, p)
  m.panel(o.u - t * 0.7, o.u + t * 0.7, o.y0, o.y1 - (o.arch ? 0.05 : 0), e, p)
  m.panel(l, r, top - t, top + (o.arch ? 0.05 : 0), e, p)
  if (o.y1 - o.y0 > 2.2) { m.panel(l, r, o.y0, o.y0 + 0.62, e, p); m.panel(l, r, o.y1 - 0.75, o.y1 - 0.68, e, p) }
  if (blind && drop) m.panel(l, r, o.y1 - (o.y1 - o.y0) * drop, o.y1, d + 0.07, blind)
}
/** A flat margin round an opening, painted or barely raised. */
function margin(m: Mason, o: Opening, w: number, d: number, p: Paint): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2
  m.panel(l - w, l, o.y0, o.y1 + w, d, p)
  m.panel(r, r + w, o.y0, o.y1 + w, d, p)
  m.panel(l, r, o.y1, o.y1 + w, d, p)
}
/** Rustication: every course stands off the joint below it, cut short at the openings. */
function courses(m: Mason, u0: number, u1: number, y0: number, y1: number, n: number, d: number, out: number, p: Paint, gaps: readonly Opening[] = [], joint = 0.03, [e0, e1]: Ends = [0, 0]): void {
  const h = (y1 - y0) / n, sorted = [...gaps].sort((a, b) => a.u - b.u)
  for (let i = 0; i < n; i += 1) {
    const lo = y0 + i * h + joint, hi = y0 + (i + 1) * h - joint, e = d + out
    let from = u0 - e0 * (d + out)
    const lay = (to: number): void => {
      if (to - from < 0.05) return
      if (from > u0) m.quad([from, lo, d], [from, lo, e], [from, hi, e], [from, hi, d], p)
      if (to < u1) m.quad([to, lo, e], [to, lo, d], [to, hi, d], [to, hi, e], p)
      m.panel(from, to, lo, hi, e, p)
      m.quad([from, lo, d], [to, lo, d], [to, lo, e], [from, lo, e], p, 0.5, 0.6)
      m.quad([from, hi, e], [to, hi, e], [to, hi, d], [from, hi, d], p, 0.5, 0.9)
    }
    for (const o of sorted) if (o.y0 < hi - 0.05 && o.y1 > lo + 0.05) { lay(o.u - o.w / 2); from = o.u + o.w / 2 }
    lay(u1 + e1 * (d + out))
  }
}
/** A moulding that follows any line drawn on the wall from left to right. */
function ribbon(m: Mason, line: readonly Point[], t: number, d0: number, d1: number, p: Paint): void {
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [ua, ya] = line[i]!, [ub, yb] = line[i + 1]!
    m.quad([ua, ya, d1], [ub, yb, d1], [ub, yb + t, d1], [ua, ya + t, d1], p)
    m.quad([ua, ya, d0], [ub, yb, d0], [ub, yb, d1], [ua, ya, d1], p)
    m.quad([ua, ya + t, d1], [ub, yb + t, d1], [ub, yb + t, d0], [ua, ya + t, d0], p)
  }
}
/** A round boss, its face to the street: the eye of a scroll. */
function drum(m: Mason, u: number, y: number, r: number, d0: number, d1: number, p: Paint, n = 10): void {
  const at = (k: number, d: number): Spot => { const a = (k / n) * Math.PI * 2; return [u + Math.cos(a) * r, y + Math.sin(a) * r, d] }
  for (let k = 0; k < n; k += 1) m.quad(at(k, d0), at(k + 1, d0), at(k + 1, d1), at(k, d1), p)
  m.disc(u, y, r, d1, p, 0.5, n)
}
/** A leaf in low relief: two slopes from a raised rib, dark round the edge. */
function leaf(m: Mason, u: number, y: number, turn: number, long: number, wide: number, d: number, out: number, p: Paint): void {
  const c = Math.cos(turn), s = Math.sin(turn), at = (a: number, b: number, h: number): Spot => [u + c * a - s * b, y + s * a + c * b, d + h]
  const foot = at(-long / 2, 0, 0.005), tip = at(long / 2, 0, 0.005), rib = at(-long * 0.08, 0, out)
  for (const k of [-1, 1]) {
    const edge = at(-long * 0.1, (k * wide) / 2, 0.005), n: Spot = [-s * k * 0.62, c * k * 0.36, 0.7], shades = [0.7, 0.42, 0.7, 1] as const
    if (k < 0) m.quad(foot, edge, tip, rib, p, 0.5, shades, [n, n, n, n])
    else m.quad(tip, edge, foot, rib, p, 0.5, shades, [n, n, n, n])
  }
}
/** Foliage along a field: leaves at both sides of a stem that waves. */
function carve(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, n: number, out = 0.08): void {
  const step = (u1 - u0) / n, across = y1 - y0, long = Math.min(across * 0.85, step * 1.5)
  for (let i = 0; i < n; i += 1) for (const k of [-1, 1]) {
    const off = k * across * 0.22 + (i % 2 ? 1 : -1) * across * 0.07
    leaf(m, u0 + (i + 0.5) * step, (y0 + y1) / 2 + off, k * (0.75 + 0.5 * m.random()), long * (0.85 + 0.3 * m.random()), long * 0.5, d, out * (0.7 + 0.6 * m.random()), p)
  }
}
/** Leaves round a shield. */
function wreath(m: Mason, u: number, y: number, rx: number, ry: number, n: number, d: number, p: Paint, out = 0.16, size = 0.42): void {
  for (let i = 0; i < n; i += 1) { const t = (i / n) * Math.PI * 2; leaf(m, u + Math.cos(t) * rx, y + Math.sin(t) * ry, t + (i % 2 ? 0.9 : 2.2), (rx + ry) * size, (rx + ry) * size * 0.55, d, out, p) }
}
/** A shield of arms on its point: raised rim, cross of quarters and a charge in each. */
function shield(m: Mason, u: number, y: number, w: number, h: number, d: number, out: number, p: Paint): void {
  const line = [[0.08, 0], [0.34, 0.12], [0.5, 0.36], [0.5, 1]] as const, e = d + out
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [w0, h0] = line[i]!, [w1, h1] = line[i + 1]!, a0 = w0 * w, a1 = w1 * w, y0 = y + h0 * h, y1 = y + h1 * h
    m.quad([u - a0, y0, e], [u + a0, y0, e], [u + a1, y1, e], [u - a1, y1, e], p)
    m.quad([u - a0, y0, d], [u - a0, y0, e], [u - a1, y1, e], [u - a1, y1, d], p)
    m.quad([u + a0, y0, e], [u + a0, y0, d], [u + a1, y1, d], [u + a1, y1, e], p)
  }
  m.quad([u - w / 2, y + h, e], [u + w / 2, y + h, e], [u + w / 2, y + h, d], [u - w / 2, y + h, d], p)
  m.box(u - w * 0.03, u + w * 0.03, y + h * 0.1, y + h * 0.95, e, e + out * 0.2, p)
  m.box(u - w * 0.46, u + w * 0.46, y + h * 0.5, y + h * 0.55, e, e + out * 0.2, p)
  // Castles in two of its quarters, lions in the other two.
  for (const [o, k] of [[-0.25, 0.63], [0.2, 0.2]] as const) for (const [a, b, l, r] of [[0, 0.12, -0.15, 0.15], [0.12, 0.21, -0.12, -0.05], [0.12, 0.26, -0.04, 0.04], [0.12, 0.21, 0.05, 0.12]] as const) m.box(u + (o + l) * w, u + (o + r) * w, y + (k + a) * h, y + (k + b) * h, e, e + out * 0.3, p)
  for (const [o, k] of [[0.25, 0.75], [-0.2, 0.33]] as const) { leaf(m, u + o * w, y + k * h, 1.1, h * 0.36, w * 0.24, e, out * 0.4, p); leaf(m, u + (o + 0.08) * w, y + (k - 0.03) * h, 2.4, h * 0.22, w * 0.1, e, out * 0.3, p) }
}
/** A flag on a leaning pole: its cloth in upright bands, the way it falls when there is no wind. */
export function flag(m: Mason, u: number, y: number, d: number, bands: readonly Paint[], h = 2.5, lean = 1.1): void {
  const pole = paint(0xc4c4c0, 'iron'), n = bands.length
  m.quad([u - 0.03, y, d], [u + 0.03, y, d], [u + 0.03, y + h, d + lean], [u - 0.03, y + h, d + lean], pole)
  const at = (s: number, t: number): Spot => [u + 0.03 + s * 0.46, y + h * 0.97 - s * 0.55 - t * h * 0.58, d + lean * (0.97 - t * 0.55) + (s % 0.7) * 0.18]
  bands.forEach((p, i) => m.quad(at(i / n, 1), at((i + 1) / n, 1), at((i + 1) / n, 0), at(i / n, 0), p))
}
const RED = paint(0xb8141c, 'plaster'), YELLOW = paint(0xe8b21c, 'plaster'), CRIMSON = paint(0x86142c, 'plaster'), CRIMSON_FOLD = paint(0x6d0f22, 'plaster'), BLUE = paint(0x1f3c96, 'plaster'), BLUE_FOLD = paint(0x182f78, 'plaster')
export const SPAIN = [RED, YELLOW, RED] as const, REGION = [CRIMSON, CRIMSON_FOLD, CRIMSON] as const, EUROPE = [BLUE, BLUE_FOLD, BLUE] as const

// --- Banco de España, on the Gran Vía ---------------------------------------------------------------------
const ASHLAR = paint(0xc9b48c), CUT = paint(0xcdb992, 'plaster'), JOINT = paint(0x857658, 'plaster'), MARBLE = paint(0xb9bbbb), BLIND = paint(0x6b4d3c, 'plaster'), LEAD = paint(0x6d747c, 'plaster')
/** Its levels: top of the marble, first cornice, floor of the order, entablature, attic, parapet. */
const B = { base: 2.25, band: 6.6, ledge: 7.0, order: 7.72, beam: 14.3, attic: 16.7, crown: 18.35, roof: 18.95 } as const

export function bancoDeEspana(m: Mason, plan: readonly Point[]): void {
  // The cadastre counts the vault under the pavement: the front stands eight metres inside the plan.
  const west = -300.3, ring: Point[] = [[west, -213.37], [west, -193.62], ...sides(plan).map(([a]) => a).filter(([x]) => x > west)]
  const ends = corners(ring)
  for (const [i, side] of sides(ring).entries()) {
    const L = lengthOf(side), turn = ends[i]!
    m.at(...side)
    m.flood = flood([1, 0.82, 0.58], 0.66, [0, B.order], 9)
    if (facing(side)[0] < -0.9) { bankFront(m, L, turn); continue }
    if (L > 25) bankFlank(m, L, [5.6, 10.15, 13.9, 17.8, 21.55, 26.1].map((u) => (u * L) / 31.7), (3.4 * L) / 31.7, turn)
    else if (L > 10) bankFlank(m, L, [2.95, 6.5, 10.1, 13.65].map((u) => (u * L) / 16.6), 1.1, turn)
    else {
      // The rounded corners towards the back.
      bankPlinth(m, 0, L, 0, [], turn)
      m.panel(0, L, B.base, B.band, -0.05, JOINT)
      courses(m, 0, L, B.base, B.band, 7, -0.05, 0.07, CUT, [], 0.03, turn)
      m.panel(0, L, B.order, B.beam, 0, ASHLAR)
      m.panel(turn[0] * 0.3, L - turn[1] * 0.3, B.attic, B.crown, -0.3, ASHLAR)
      bankBands(m, 0, L, 0, turn)
    }
    parapet(m, turn[0] * 0.4, L - turn[1] * 0.4, B.roof, 19.65, -0.85, -0.4, ASHLAR)
    if (L > 25) for (const u of [L * 0.33, L * 0.67]) parapet(m, u - 4.4, u + 4.4, B.roof, 20.05, -0.8, -0.3, ASHLAR)
  }
  bankRoof(m, ring)
}
/** Both faces and the coping: from the air a parapet is seen from inside. */
function parapet(m: Mason, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint): void {
  m.box(u0, u1, y0, y1, d0, d1, p)
  m.quad([u1, y0, d0], [u0, y0, d0], [u0, y1, d0], [u1, y1, d0], p, 0.5, 0.7)
}
/** Straight ends where a stretch stops, mitred where it turns the corner. */
function run(m: Mason, u0: number, u1: number, y: number, profile: readonly Point[], p: Paint, d: number, turn?: Ends): void {
  if (turn) mitre(m, u0, u1, y, profile, p, d, turn)
  else m.mould(u0, u1, y, profile, p, d)
}
function bankPlinth(m: Mason, u0: number, u1: number, d: number, cellars: readonly number[] = [], turn?: Ends): void {
  run(m, u0, u1, 0, [[0.2, 0], [0.2, 1.78], [0.33, 1.88], [0.33, 2.04], [0.18, 2.18], [0, 2.25]], MARBLE, d, turn)
  for (const u of cellars) m.panel(u - 0.85, u + 0.85, 0.42, 1.28, d + 0.21, VOID)
}
/** The mouldings that tie the building together. */
function bankBands(m: Mason, u0: number, u1: number, d: number, turn?: Ends): void {
  const lap = (out: number): Ends => turn ? [u0 - turn[0] * out, u1 + turn[1] * out] : [u0, u1]
  m.panel(...lap(d + 0.04), B.band - 0.04, B.ledge, d + 0.04, CUT)
  run(m, u0, u1, B.ledge, [[0.04, 0], [0.16, 0.08], [0.16, 0.18], [0.58, 0.32], [0.58, 0.5], [0.68, 0.64]], CUT, d, turn)
  run(m, u0, u1, B.ledge + 0.64, [[0.7, 0], [0.7, 0.05], [0, 0.09]], LEAD, d, turn)
  run(m, u0, u1, B.beam, [[0.05, 0], [0.05, 0.2], [0.11, 0.22], [0.11, 0.42], [0.2, 0.5], [0.04, 0.54]], CUT, d, turn)
  m.panel(...lap(d + 0.04), B.beam + 0.54, B.beam + 1.3, d + 0.04, ASHLAR)
  run(m, u0, u1, B.beam + 1.3, [[0.1, 0], [0.16, 0.08], [0.16, 0.3], [0.3, 0.36], [0.92, 0.48], [0.92, 0.74], [1.06, 0.92], [1.06, 0.99], [-0.35, 1.1]], CUT, d, turn)
  // Dentils: from the pavement only their faces over the shade behind them.
  m.panel(...lap(d + 0.165), B.beam + 1.4, B.beam + 1.58, d + 0.165, JOINT)
  for (let u = u0 + 0.12; u < u1 - 0.2; u += 0.42) m.panel(u, u + 0.22, B.beam + 1.4, B.beam + 1.58, d + 0.24, CUT)
  run(m, u0, u1, B.crown, [[0, 0], [0.1, 0.06], [0.12, 0.18], [0.44, 0.28], [0.44, 0.44], [0.52, 0.55], [0, 0.6]], CUT, d - 0.3, turn)
}
/** One bay of the order: the window with its hood on two brackets and, over it, a smaller one. */
function bankBay(m: Mason, u: number, d: number, gable: boolean, sill: number): void {
  for (const [y0, y1, w] of [[sill, 10.45, 1.42], [12.4, 13.72, 1.36]] as const) {
    const o: Opening = { u, y0, y1, w }, drop = 0.35 + 0.65 * m.random()
    m.panel(u - w / 2, u + w / 2, y0, y1, d + 0.012, GLASS, m.random())
    sash(m, o, d + 0.01, BLIND, BLIND, drop > 0.86 ? 1 : drop)
    for (const s of [-1, 1]) m.box(u + s * (w / 2 + 0.14) - 0.14, u + s * (w / 2 + 0.14) + 0.14, y0, y1, d, d + 0.17, CUT)
    m.box(u - w / 2 - 0.28, u + w / 2 + 0.28, y1, y1 + 0.26, d, d + 0.17, CUT)
  }
  m.box(u - 1.1, u + 1.1, 12.2, 12.4, d, d + 0.24, CUT)
  // Frieze of the hood with its panel, and the brackets.
  m.box(u - 1.06, u + 1.06, 10.7, 11.36, d, d + 0.1, CUT)
  m.box(u - 0.42, u + 0.42, 10.86, 11.18, d + 0.1, d + 0.14, CUT)
  for (const s of [-1, 1]) m.mould(u + s * 1.12 - 0.11, u + s * 1.12 + 0.11, 10.2, [[0.1, 0], [0.16, 0.3], [0.3, 0.9], [0.32, 1.16]], CUT, d)
  m.mould(u - 1.34, u + 1.34, 11.34, [[0.1, 0], [0.16, 0.08], [0.36, 0.14], [0.38, 0.28], [0, 0.32]], CUT, d)
  if (gable) m.pediment(u - 1.34, u + 1.34, 11.62, 0.62, d + 0.06, 0.32, CUT, ASHLAR)
}
function bankWindow(u: number): Opening { return { u, y0: 2.86, y1: 5.98, w: 1.9, depth: 0.55 } }
function grille(m: Mason, o: Opening, d: number): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2
  bars(m, l + 0.05, r - 0.05, o.y0, o.y1, d, 0.18, 0.036)
  for (const y of [o.y0 + 0.05, o.y0 + 0.9, o.y1 - 0.75, o.y1 - 0.1]) m.panel(l, r, y, y + 0.05, d + 0.01, IRON)
}
function bankFlank(m: Mason, L: number, bays: readonly number[], end: number, turn: Ends): void {
  const last = bays.length - 1, low = bays.map(bankWindow), inner = -0.16
  bankPlinth(m, 0, L, 0, bays, turn)
  pierced(m, 0, L, B.base, B.band, -0.05, JOINT, low)
  courses(m, 0, L, B.base, B.band, 7, -0.05, 0.07, CUT, low, 0.03, turn)
  for (const o of low) grille(m, o, -0.25)
  bankBands(m, 0, L, 0, turn)
  // Blank ends, and between them the bays sunk among their strips.
  m.panel(0, end, B.order, B.beam, 0, ASHLAR)
  m.panel(L - end, L, B.order, B.beam, 0, ASHLAR)
  m.panel(end, L - end, B.order, B.beam, inner, ASHLAR)
  for (const [u0, u1] of [[0, end], [L - end, L]] as const) if (end > 2) { m.box(u0, u1, 13.62, 13.7, 0, 0.05, CUT); carve(m, u0 + 0.1, u1 - 0.1, 13.74, 14.24, 0.01, CUT, 7, 0.1) }
  const strips = [end + 0.32, ...bays.slice(1).map((u, i) => (u + bays[i]!) / 2), L - end - 0.32]
  for (const [i, u] of strips.entries()) {
    const w = i === 0 || i === strips.length - 1 ? 0.3 : 0.44, scroll = end > 2 && (i < 2 || i > strips.length - 3)
    m.box(u - w, u + w, B.order, B.beam, inner, 0.03, ASHLAR)
    m.box(u - w - 0.05, u + w + 0.05, B.order, B.order + 0.3, inner, 0.1, CUT)
    if (scroll) { m.mould(u - 0.24, u + 0.24, 13.05, [[0.03, 0], [0.12, 0.2], [0.16, 0.55], [0.42, 0.85], [0.5, 1.25]], CUT); drum(m, u, 14.02, 0.2, 0.3, 0.56, CUT, 8) }
    else m.mould(u - w - 0.05, u + w + 0.05, 13.85, [[0.03, 0], [0.12, 0.12], [0.08, 0.25], [0.18, 0.45]], CUT)
  }
  for (const [i, u] of bays.entries()) {
    bankBay(m, u, inner, i > 0 && i < last, 8.62)
    // The sill: a slab on two blocks with a grille between them.
    m.box(u - 1.05, u + 1.05, 8.42, 8.62, inner, 0.3, CUT)
    for (const s of [-1, 1]) m.box(u + s * 0.85 - 0.18, u + s * 0.85 + 0.18, B.order, 8.42, inner, 0.22, CUT)
    bars(m, u - 0.6, u + 0.6, B.order, 8.42, 0.1, 0.2)
  }
  const attic = bays.map((u): Opening => ({ u, y0: 16.98, y1: 18, w: 1.5, depth: 0.25 }))
  m.wall(turn[0] * 0.3, L - turn[1] * 0.3, B.attic, B.crown, -0.3, ASHLAR, attic)
  for (const o of attic) sash(m, o, -0.55, BLIND, BLIND, 0.5)
  for (const u of strips) m.box(u - 0.36, u + 0.36, B.attic, B.crown, -0.3, -0.2, CUT)
}
/** The letters cut in the frieze, as strokes on a grid of one by one. */
const STROKES: Record<string, readonly (readonly [number, number, number, number])[]> = {
  B: [[0, 0, 0, 1], [0, 1, 0.8, 0.9], [0.8, 0.9, 0.7, 0.55], [0, 0.52, 0.7, 0.55], [0.7, 0.55, 0.9, 0.15], [0, 0, 0.9, 0.12]],
  A: [[0, 0, 0.5, 1], [0.5, 1, 1, 0], [0.2, 0.35, 0.8, 0.35]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], Ñ: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1], [0.2, 1.25, 0.8, 1.25]],
  C: [[1, 0.85, 0.5, 1], [0.5, 1, 0.05, 0.7], [0.05, 0.7, 0.05, 0.3], [0.05, 0.3, 0.5, 0], [0.5, 0, 1, 0.15]],
  O: [[0.5, 1, 0, 0.7], [0, 0.7, 0, 0.3], [0, 0.3, 0.5, 0], [0.5, 0, 1, 0.3], [1, 0.3, 1, 0.7], [1, 0.7, 0.5, 1]],
  D: [[0, 0, 0, 1], [0, 1, 0.65, 0.92], [0.65, 0.92, 1, 0.5], [1, 0.5, 0.65, 0.08], [0.65, 0.08, 0, 0]], E: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0, 0.52, 0.65, 0.52], [0, 0, 0.8, 0]],
  S: [[0.9, 0.88, 0.45, 1], [0.45, 1, 0.08, 0.75], [0.08, 0.75, 0.9, 0.3], [0.9, 0.3, 0.5, 0], [0.5, 0, 0.05, 0.12]], P: [[0, 0, 0, 1], [0, 1, 0.8, 0.92], [0.8, 0.92, 0.8, 0.55], [0.8, 0.55, 0, 0.45]],
}
function cut(m: Mason, text: string, u: number, y: number, h: number, pitch: number, d: number, p: Paint): void {
  for (const [i, letter] of [...text].entries()) for (const [x0, y0, x1, y1] of STROKES[letter] ?? []) {
    const w = h * 0.72, a: Point = [u + i * pitch + x0 * w, y + y0 * h], b: Point = [u + i * pitch + x1 * w, y + y1 * h], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = h * 0.075
    const nu = (-(b[1] - a[1]) / l) * t, ny = ((b[0] - a[0]) / l) * t
    m.quad([a[0] - nu, a[1] - ny, d], [b[0] - nu, b[1] - ny, d], [b[0] + nu, b[1] + ny, d], [a[0] + nu, a[1] + ny, d], p)
  }
}
function ionic(m: Mason, u: number, d: number, y0: number, y1: number, r: number, p: Paint): void {
  m.box(u - r * 1.35, u + r * 1.35, y0, y0 + 0.2, d - r * 1.3, d + r * 1.3, p)
  m.turned(u, d, y0 + 0.2, [[r * 1.3, 0], [r * 1.3, 0.12], [r * 1.12, 0.18], [r * 1.18, 0.3], [r, 0.38]], p, 14)
  m.turned(u, d, y0 + 0.58, [[r * 1.03, 0], [r * 0.88, y1 - y0 - 1.05]], p, 36, 0.12)
  m.turned(u, d, y1 - 0.47, [[r * 0.86, 0], [r * 1.08, 0.2]], p, 14)
  m.box(u - r * 1.25, u + r * 1.25, y1 - 0.14, y1, d - r, d + r * 1.12, p)
  m.box(u - r * 0.9, u + r * 0.9, y1 - 0.36, y1 - 0.14, d, d + r * 1.02, p)
  for (const s of [-1, 1]) { drum(m, u + s * r * 0.98, y1 - 0.4, 0.27, d - r * 0.6, d + r * 1.08, p); drum(m, u + s * r * 0.98, y1 - 0.4, 0.1, d + r, d + r * 1.2, p, 6) }
}
function bankFront(m: Mason, L: number, [e0, e1]: Ends): void {
  const c = L / 2, half = 8.75, d = 0.6, deep = -0.25, pier = 6.95, U = (o: number): number => c + o
  // The corners fall back behind the middle.
  for (const [u0, u1, turn] of [[0, c - half, [e0, 0]], [c + half, L, [0, e1]]] as const) {
    bankPlinth(m, u0, u1, 0, [], turn)
    m.panel(u0, u1, B.base, B.band, -0.05, JOINT)
    courses(m, u0, u1, B.base, B.band, 7, -0.05, 0.07, CUT, [], 0.03, turn)
    m.panel(u0, u1, B.order, B.beam, 0, ASHLAR)
    m.box(u0, u1, 13.62, 13.7, 0, 0.05, CUT)
    carve(m, u0 + 0.05, u1 - 0.05, 13.74, 14.24, 0.01, CUT, 3, 0.1)
    bankBands(m, u0, u1, 0, turn)
    m.panel(u0 + turn[0] * 0.3, u1 - turn[1] * 0.3, B.attic, B.crown, -0.3, ASHLAR)
    parapet(m, u0 + turn[0] * 0.4, u1 - turn[1] * 0.4, B.roof, 19.65, -0.85, -0.4, ASHLAR)
  }
  // Two steps the width of the building.
  m.box(U(-half), U(half), 0, 0.15, d, d + 3, MARBLE)
  m.box(U(-half), U(half), 0.15, 0.3, d, d + 2.6, MARBLE)

  // Ground floor: two barred windows at the sides of a door in grey marble.
  for (const s of [-1, 1]) {
    const [l, r] = s < 0 ? [U(-half), U(-1.85)] : [U(1.85), U(half)], o = bankWindow(U(s * 4.27))
    bankPlinth(m, l, r, d, [o.u])
    pierced(m, l, r, B.base, B.band, d - 0.06, JOINT, [o])
    courses(m, l, r, B.base, B.band, 7, d - 0.06, 0.08, CUT, [o])
    grille(m, o, d - 0.25)
    // Fluted band under the cornice.
    for (let u = l + 0.9; u < r - 0.9; u += 0.3) m.panel(u, u + 0.13, 6.68, 6.94, d + 0.05, JOINT)
    // The bracket of the balcony, with its drops.
    const b = U(s * 2.16)
    m.mould(b - 0.29, b + 0.29, 5.3, [[0.1, 0], [0.24, 0.1], [0.3, 0.5], [0.42, 0.95], [0.86, 1.35], [0.95, 1.72]], CUT, d)
    drum(m, b, 6.72, 0.24, d + 0.6, d + 1.0, CUT, 8)
    for (const k of [-0.19, 0, 0.19]) m.turned(b + k, d + 0.16, 5.08, [[0, 0], [0.08, 0.16], [0.08, 0.22]], CUT, 5)
    for (const k of [-0.18, 0, 0.18]) m.box(b + k - 0.035, b + k + 0.035, 5.75, 6.3, d + 0.35, d + 0.44, CUT)
    m.quad([U(s * half), 0, s < 0 ? 0 : d], [U(s * half), 0, s < 0 ? d : 0], [U(s * half), B.roof, s < 0 ? d : 0], [U(s * half), B.roof, s < 0 ? 0 : d], ASHLAR)
  }
  const door: Opening = { u: c, y0: 0.3, y1: 6.2, w: 2.36, depth: 0.85, back: paint(0x3c2d17, 'glow') }, marble = paint(0xaeb2b4, 'plaster')
  pierced(m, U(-1.85), U(1.85), 0.3, 7, d + 0.16, marble, [door])
  for (const s of [-1, 1]) m.quad([U(s * 1.85), 0, s < 0 ? d : d + 0.16], [U(s * 1.85), 0, s < 0 ? d + 0.16 : d], [U(s * 1.85), 7, s < 0 ? d + 0.16 : d], [U(s * 1.85), 7, s < 0 ? d : d + 0.16], marble)
  m.surround(door, 0.16, d + 0.16, 0.06, marble, false)
  m.surround({ ...door, w: 3.1, y1: 6.57 }, 0.09, d + 0.16, 0.05, marble, false)
  // Iron leaves with gilt studs, and four gilt bars in the light over them.
  const leafs = d - 0.45
  bars(m, U(-1.05), U(1.05), 1.25, 5.25, leafs, 0.12)
  for (const [y0, y1] of [[0.3, 1.25], [2.95, 3.1], [5.15, 5.4], [6.05, 6.2]] as const) m.box(U(-1.18), U(1.18), y0, y1, leafs - 0.05, leafs + 0.05, IRON)
  for (const o of [-1.13, 0, 1.13]) m.box(U(o) - 0.07, U(o) + 0.07, 0.3, 6.2, leafs - 0.05, leafs + 0.07, IRON)
  m.panel(U(-1.18), U(1.18), 5.4, 6.05, leafs, paint(0x15171c, 'iron'))
  for (const o of [-0.86, -0.3, 0.3, 0.86]) m.box(U(o) - 0.06, U(o) + 0.06, 5.5, 5.95, leafs, leafs + 0.04, GOLD)
  for (const y of [2.1, 4.55]) for (let i = 0; i < 8; i += 1) { const o = U(-0.94 + i * 0.27 - (i > 3 ? 0 : 0.02)); m.panel(o - 0.045, o + 0.045, y, y + 0.08, leafs + 0.02, GOLD) }

  // First cornice, breaking forward over the door as a balcony.
  bankBands(m, U(-half), U(half), d)
  m.box(U(-2.75), U(2.75), B.ledge + 0.05, B.order + 0.02, d, d + 1.2, CUT)
  m.disc(c, B.ledge + 0.3, 0.2, d + 1.21, CUT, 0.5, 10)
  m.quad([U(-pier), B.order, d], [U(pier), B.order, d], [U(pier), B.order, deep], [U(-pier), B.order, deep], ASHLAR)
  m.quad([U(-pier), B.beam, deep], [U(pier), B.beam, deep], [U(pier), B.beam, d + 0.05], [U(-pier), B.beam, d + 0.05], CUT, 0.5, 0.8)
  m.panel(U(-pier), U(pier), B.order, B.beam, deep, ASHLAR)
  for (const s of [-1, 1]) {
    const [l, r] = s < 0 ? [U(-half), U(-pier)] : [U(pier), U(half)], w = (l + r) / 2
    m.box(l, r, B.order, 13.62, deep, d, ASHLAR)
    m.box(l - 0.04, r + 0.04, B.order, B.order + 0.35, deep, d + 0.08, CUT)
    m.box(l, r, 13.62, B.beam, deep, d, CUT)
    m.box(l, r, 13.62, 13.7, d, d + 0.05, CUT)
    carve(m, l + 0.1, r - 0.1, 13.72, 14.26, d + 0.01, CUT, 5, 0.13)
    // The attic repeats the pier, with a sunk panel and a carved lantern on top.
    m.box(l, r, B.attic, B.crown, -0.3, 0.45, ASHLAR)
    m.box(w - 0.5, w + 0.5, 17.05, 17.95, 0.45, 0.5, CUT)
    m.panel(w - 0.36, w + 0.36, 17.18, 17.82, 0.51, ASHLAR)
    m.box(l + 0.1, r - 0.1, B.roof - 0.05, 19.75, -0.9, 0.4, CUT)
    m.quad([r - 0.1, 18.9, -0.9], [l + 0.1, 18.9, -0.9], [l + 0.1, 19.75, -0.9], [r - 0.1, 19.75, -0.9], CUT, 0.5, 0.7)
    m.turned(w, -0.25, 19.75, [[0.66, 0], [0.7, 0.12], [0.6, 0.2], [0.68, 0.62], [0.52, 0.95], [0.6, 1.02], [0.24, 1.3], [0, 1.36]], CUT, 12, 0.05)
    for (const o of [-0.35, 0.35]) leaf(m, w + o, 20.15, Math.PI / 2 - o, 0.6, 0.32, 0.35, 0.14, CUT)
  }
  for (const o of [-6.25, -2.08, 2.08, 6.25]) {
    ionic(m, U(o), d - 0.42, B.order, B.beam, 0.47, CUT)
    // Over each column the attic has a fluted strip.
    m.box(U(o) - 0.45, U(o) + 0.45, B.attic, B.crown, 0.2, 0.36, CUT)
    for (let i = 0; i < 4; i += 1) m.panel(U(o) - 0.33 + i * 0.18, U(o) - 0.25 + i * 0.18, 16.95, 18.1, 0.365, JOINT)
  }
  for (const [i, o] of [-4.15, 0, 4.15].entries()) {
    bankBay(m, U(o), deep, true, B.order + 0.1)
    for (const s of [-1, 1]) m.box(U(o) + s * 1.22 - 0.12, U(o) + s * 1.22 + 0.12, B.attic, B.crown, 0.2, 0.3, CUT)
    // Balusters between blocks; the middle one stands on the brackets.
    const w = i === 1 ? 2.62 : 1.55, e = i === 1 ? d + 1.12 : d + 0.42
    m.balustrade(U(o) - w + 0.3, U(o) + w - 0.3, B.order, 0.92, e, CUT, 9)
    m.box(U(o) - w, U(o) + w, B.order + 0.92, B.order + 1.04, e - 0.55, e + 0.05, CUT)
    if (i === 1) for (const s of [-1, 1]) m.box(U(s * 2.35) - 0.2, U(s * 2.35) + 0.2, B.order, B.order + 0.95, d - 0.2, e - 0.4, CUT)
  }
  const attic = [-4.15, 0, 4.15].map((o): Opening => ({ u: U(o), y0: 17, y1: 18.05, w: 1.6, depth: 0.28 }))
  m.wall(U(-pier), U(pier), B.attic, B.crown, 0.2, ASHLAR, attic)
  for (const o of attic) sash(m, o, -0.08, BLIND, BLIND, 0.55)
  m.mould(U(-half) - 0.1, U(half) + 0.1, B.crown, [[0, 0], [0.1, 0.06], [0.12, 0.18], [0.44, 0.28], [0.44, 0.44], [0.52, 0.55], [0, 0.6]], CUT, 0.4)
  m.quad([U(-half), B.roof, 0.4], [U(half), B.roof, 0.4], [U(half), B.roof, -1], [U(-half), B.roof, -1], CUT)
  parapet(m, U(-pier) - 0.1, U(pier) + 0.1, B.roof, 20.05, -0.55, -0.05, ASHLAR)
  for (const [text, o] of [['BANCO', -5.05], ['DE', -0.72], ['ESPAÑA', 1.62]] as const) cut(m, text, U(o), B.beam + 0.66, 0.5, 0.64, d + 0.055, paint(0x4c4234, 'plaster'))
  bankArms(m, c)
  for (const [i, bands] of [REGION, SPAIN, EUROPE].entries()) flag(m, U((i - 1) * 0.95), B.order + 0.9, d + 1.0, bands, 3.4, 0.7)
}
/** The arms of Spain between two horns of plenty, under an open crown. */
function bankArms(m: Mason, c: number): void {
  const y = B.roof
  m.box(c - 2.05, c + 2.05, y - 0.02, y + 0.22, -0.6, 0.4, CUT)
  m.box(c - 0.75, c + 0.75, y + 0.2, y + 2.3, -0.6, 0.05, CUT)
  shield(m, c, y + 0.38, 1.12, 1.5, 0.05, 0.24, CUT)
  // The collar round the point of the shield.
  for (let i = 0; i < 9; i += 1) { const t = Math.PI * (1.06 + (i / 8) * 0.88), u = c + Math.cos(t) * 0.86, h = y + 1.1 + Math.sin(t) * 0.86; m.box(u - 0.11, u + 0.11, h - 0.09, h + 0.09, 0, 0.24, CUT) }
  for (const s of [-1, 1]) {
    drum(m, c + s * 0.62, y + 2.12, 0.34, -0.35, 0.2, CUT, 10)
    drum(m, c + s * 0.62, y + 2.12, 0.14, 0.2, 0.28, CUT, 6)
    // A fan of shells, the mouth of the horn, and the fruit that falls from it.
    for (const [k, reach, far] of [[7, 1.02, -0.2], [6, 0.74, -0.02]] as const) for (let i = 0; i < k; i += 1) { const t = Math.PI / 2 - s * (0.3 + (i * 1.5) / k); drum(m, c + s * 0.5 + Math.cos(t) * reach, y + 0.85 + Math.sin(t) * reach, 0.21, far - 0.25, far, CUT, 6); leaf(m, c + s * 0.5 + Math.cos(t) * reach * 0.8, y + 0.85 + Math.sin(t) * reach * 0.8, t, 0.62, 0.32, far + 0.01, 0.13, CUT) }
    m.box(Math.min(c + s * 0.6, c + s * 1.25), Math.max(c + s * 0.6, c + s * 1.25), y + 0.2, y + 1.35, -0.5, 0, CUT)
    for (const [o, h, r] of [[0.95, 0.42, 0.24], [1.32, 0.4, 0.23], [1.12, 0.72, 0.2], [1.62, 0.36, 0.17], [1.5, 0.66, 0.16], [1.82, 0.34, 0.12], [1.76, 0.56, 0.11]] as const) {
      m.turned(c + s * o, 0.1, y + h - r, [[r * 0.6, 0], [r, r * 0.9], [0, r * 2]], CUT, 6)
    }
  }
  m.turned(c, -0.05, y + 2.3, [[0.5, 0], [0.56, 0.1], [0.53, 0.14], [0.56, 0.34], [0.62, 0.4], [0.5, 0.42]], CUT, 14)
  m.turned(c, -0.05, y + 2.7, [[0.44, 0], [0.4, 0.3], [0.14, 0.5], [0.12, 0.62], [0, 0.72]], CUT, 8)
  for (let i = 0; i < 7; i += 1) { const t = (i / 7) * Math.PI * 2 + Math.PI / 2; m.turned(c + Math.cos(t) * 0.58, -0.05 + Math.sin(t) * 0.58, y + 2.68, [[0.08, 0], [0.2, 0.24], [0.08, 0.36], [0, 0.52]], CUT, 6, 0, 0.7) }
}
function bankRoof(m: Mason, ring: readonly Point[]): void {
  const pavers = paint(0xa9755a, 'plaster'), kerb = paint(0xcfc8b6, 'plaster'), y = B.roof
  m.flood = UNLIT
  m.slab(ring, y - 0.02, pavers)
  // The glazed court, with a paved strip before it, and the vents.
  hut(m, [[-287.7, -207.8], [-284.6, -207.8], [-284.4, -200], [-287.5, -200]], y, y + 0.35, paint(0xa7a79c, 'plaster'))
  const court: Four = [[-284.3, -207.7], [-274.9, -207.9], [-274.7, -200], [-284.1, -199.9]]
  for (const [a, b] of sides(court)) m.box(-0.35, m.at(a, b) + 0.35, y, y + 0.55, -0.35, 0.2, kerb)
  m.slab(court, y + 0.12, SHAFT)
  m.at(court[3], court[2])
  for (let i = 1; i < 9; i += 1) m.box(i * 1.05 - 0.04, i * 1.05 + 0.04, y + 0.12, y + 0.24, -7.9, 0, paint(0x7f858c, 'iron'))
  for (const [x, z, w, h] of [[-296.6, -209.6, 0.9, 0.9], [-293.4, -209.9, 0.6, 1.2], [-295.4, -202.2, 1.6, 1.1], [-291.8, -198.2, 1.1, 0.9], [-279.2, -210.9, 1.3, 1], [-272.6, -208, 1.1, 1], [-272.3, -201.3, 1.2, 0.8]] as const) hut(m, block(x, z, w, w), y, y + h, kerb)
}

// --- Palacio González Campuzano, on the Plaza de Romea ------------------------------------------------------
const CREAM = paint(0xe2cf9e, 'plaster'), MAROON = paint(0x763836, 'plaster'), STUCCO = paint(0xddca9a, 'plaster'), BROWN = paint(0x452a20, 'wood')
/** Its levels: plinth, noble floor, upper floor, cornice, strip of glass, eaves. */
const C = { base: 1.15, noble: 4.95, upper: 10.15, cornice: 13.75, strip: 14.25, eaves: 14.95, tile: 15.5, back: 12.8 } as const

export function campuzano(m: Mason, plan: readonly Point[]): void {
  const brick = paint(0x94705c, 'brick'), party = paint(0xb7a68c, 'plaster')
  const ends = corners(plan)
  for (const [i, side] of sides(plan).entries()) {
    const [ox, oz] = facing(side), L = m.at(...side), turn = ends[i]!
    if (oz < -0.9 && L > 15) campuzanoFront(m, L, [turn[0], 0])
    else if (ox > 0.9 && L > 15) campuzanoFlank(m, L, brick, [0, turn[1]])
    else if (oz > 0.9 && L > 15) modernWing(m, 0, L, C.back, brick)
    else { m.flood = UNLIT; m.panel(0, L, 0, side[0][1] < -240 && side[1][1] < -240 ? C.eaves : C.back, 0, party) }
  }
  campuzanoRoofs(m, brick, party)
}
/** The first tiles of a roof, seen from the street: a row of round ends. */
function tiles(m: Mason, u0: number, u1: number, y: number, out: number): void {
  const n = Math.round((u1 - u0) / 0.42), step = (u1 - u0) / n
  for (let i = 0; i < n; i += 1) {
    const a = u0 + i * step, b = a + step * 0.24, c = a + step * 0.52, e = a + step * 0.76
    m.quad([a, y, out], [e, y, out], [c, y + 0.13, out], [b, y + 0.13, out], TILE)
    m.quad([b, y + 0.13, out], [c, y + 0.13, out], [c, y + 0.2, out - 0.5], [b, y + 0.2, out - 0.5], TILE)
    m.quad([e, y, out], [e, y + 0.06, out - 0.5], [c, y + 0.2, out - 0.5], [c, y + 0.13, out], TILE)
    m.quad([a, y + 0.06, out - 0.5], [a, y, out], [b, y + 0.13, out], [b, y + 0.2, out - 0.5], TILE)
  }
}
/** Lit from ledges and eaves, as it is every night: cornice, band of glass, soffit and the edge of the tiles. */
function campuzanoCrown(m: Mason, u0: number, u1: number, turn: Ends): void {
  m.panel(u0, u1, 12.95 + 0.42, 13.5, 0.05, CREAM)
  m.flood = flood(WHITE, 1.05, [0, C.noble, C.upper, 13.4], 9)
  mitre(m, u0, u1, C.cornice, [[0, 0], [0.12, 0.06], [0.14, 0.18], [0.36, 0.28], [0.36, 0.42], [0, 0.5]], CREAM, 0, turn)
  m.panel(u0, u1, C.strip, C.eaves, -0.42, paint(0x59584f, 'glow'))
  m.quad([u0, C.strip, 0.1], [u1, C.strip, 0.1], [u1, C.strip, -0.42], [u0, C.strip, -0.42], CREAM)
  for (let u = u0; u < u1; u += 0.93) m.box(u, u + 0.07, C.strip, C.eaves, -0.42, -0.32, paint(0x8d8d88, 'iron'))
  mitre(m, u0, u1, C.eaves, [[-0.42, 0], [0.62, 0], [0.68, 0.12], [0.62, 0.22], [0.82, 0.42], [0.86, 0.55]], CREAM, 0, turn)
  tiles(m, u0 - turn[0] * 0.9, u1 + turn[1] * 0.9, C.tile - 0.02, 0.98)
}
/** The windows of the upper floor: round heads in a frame that follows them. */
function campuzanoArch(m: Mason, u: number): Opening {
  const o: Opening = { u, y0: 10.32, y1: 12.85, w: 0.92, arch: 0.46, depth: 0.3 }
  for (const s of [-1, 1]) m.box(u + s * 0.59 - 0.13, u + s * 0.59 + 0.13, o.y0, 12.39, 0, 0.09, CREAM)
  m.arch(u, 12.39, 0.46, 0.46, 0.26, 0, 0.09, CREAM, 8)
  sash(m, o, -0.3, BROWN)
  return o
}
function iron(m: Mason, u: number, w: number, y: number, out: number): void {
  m.mould(u - w / 2, u + w / 2, y - 0.3, [[out * 0.55, 0], [out * 0.7, 0.1], [out * 0.94, 0.14], [out, 0.3], [0, 0.3]], CREAM)
  cage(m, u - w / 2 + 0.05, u + w / 2 - 0.05, y, 0.98, out - 0.06)
}
function campuzanoFront(m: Mason, L: number, turn: Ends): void {
  const c = L / 2, bay = 4.13, bays = [-2, -1, 0, 1, 2].map((k) => c + k * bay)
  m.flood = flood(WHITE, 0.95, [0, C.noble, C.upper], 9)
  // Ground floor in cream courses over a grey plinth.
  const low = bays.map((u, i): Opening => i === 2 ? { u, y0: 0.1, y1: 3.62, w: 2.15, depth: 0.5, back: DARK_WOOD } : { u, y0: 1.3, y1: 3.62, w: 1.35, depth: 0.3 })
  for (const [u0, u1, e] of [[0, c - 1.45, turn], [c + 1.45, L, [0, 0]]] as const) mitre(m, u0, u1, 0, [[0.07, 0], [0.07, C.base], [0, C.base + 0.02]], paint(0x807c7c), 0, e)
  pierced(m, 0, L, 0, 4.62, -0.02, paint(0xa8986c, 'plaster'), low)
  courses(m, 0, L, C.base, 4.62, 8, -0.02, 0.04, STUCCO, low.map((o) => ({ ...o, w: o.w + (o.w > 2 ? 0.7 : 0.4), y1: o.y1 + 0.3 })), 0.016, turn)
  for (const [i, o] of low.entries()) {
    m.surround(o, i === 2 ? 0.34 : 0.2, 0, i === 2 ? 0.14 : 0.07, CREAM, i !== 2)
    if (i !== 2) sash(m, o, -0.32, BROWN)
  }
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.35, 1.3], [1.5, 2.5], [2.7, 3.4]] as const) m.box(c + s * 0.54 - 0.36, c + s * 0.54 + 0.36, y0, y1, -0.52, -0.46, BROWN)
  mitre(m, 0, L, 4.6, [[0, 0], [0.1, 0.08], [0.1, 0.18], [0.2, 0.26], [0.2, 0.33], [0, 0.36]], CREAM, 0, turn)
  // Noble floor: tall balconies under a frieze and a cornice, the middle one wider and on brackets.
  const tall = bays.map((u): Opening => ({ u, y0: C.noble + 0.05, y1: 8.32, w: 1.46, depth: 0.34 }))
  pierced(m, 0, L, C.noble, C.upper, 0, MAROON, tall)
  for (const [i, o] of tall.entries()) {
    const { u } = o
    sash(m, o, -0.34, BROWN)
    m.surround(o, 0.4, 0, 0.1, CREAM, false)
    m.surround(o, 0.13, 0.1, 0.05, CREAM, false)
    m.box(u - 1.13, u + 1.13, 8.72, 9.18, 0, 0.08, CREAM)
    m.mould(u - 1.44, u + 1.44, 9.16, [[0.08, 0], [0.2, 0.1], [0.22, 0.2], [0.4, 0.32], [0.42, 0.46], [0, 0.5]], CREAM)
    iron(m, u, i === 2 ? 4.2 : 2.7, C.noble, i === 2 ? 0.8 : 0.55)
    for (const k of i === 2 ? [-1.85, 1.85] : [-0.95, 0.95]) m.mould(u + k - 0.13, u + k + 0.13, i === 2 ? 3.7 : 4.05, [[0, 0], [0.1, 0.1], [0.16, i === 2 ? 0.7 : 0.3], [0.42, i === 2 ? 1.05 : 0.6]], CREAM)
  }
  // Upper floor: a pair of round-headed windows on every balcony, three small ones behind the arms.
  const pairs = bays.flatMap((u, i) => i === 2 ? [] : [campuzanoArch(m, u - 0.8), campuzanoArch(m, u + 0.8)])
  const small = [-0.98, 0, 0.98].map((k): Opening => ({ u: c + k, y0: 11.25, y1: 12.78, w: 0.52, arch: 0.26, depth: 0.25 }))
  pierced(m, 0, L, C.upper, C.cornice, 0, MAROON, [...pairs, ...small])
  for (const o of small) {
    sash(m, { ...o, w: 0.52 }, -0.25, BROWN)
    for (const s of [-1, 1]) m.box(o.u + s * 0.34 - 0.08, o.u + s * 0.34 + 0.08, o.y0, 12.52, 0, 0.07, CREAM)
    m.arch(o.u, 12.52, 0.26, 0.26, 0.16, 0, 0.07, CREAM, 6)
    m.box(o.u - 0.46, o.u + 0.46, 11.08, 11.25, 0, 0.13, CREAM)
  }
  for (const [i, u] of bays.entries()) if (i !== 2) iron(m, u, 3.3, 10.3, 0.5)
  for (const [u0, u1] of [[0, bays[0]! - 1.65], [bays[0]! + 1.65, bays[1]! - 1.65], [bays[1]! + 1.65, c - 1.4], [c + 1.4, bays[3]! - 1.65], [bays[3]! + 1.65, bays[4]! - 1.65], [bays[4]! + 1.65, L]] as const) m.box(u0, u1, 10.06, 10.22, 0, 0.08, CREAM)
  campuzanoArms(m, c)
  campuzanoCrown(m, 0, L, turn)
  // The eaves stop against the neighbour.
  m.box(L - 0.1, L + 0.02, C.eaves, C.tile, -0.42, 0.7, CREAM)
  m.box(L - 0.1, L + 0.02, C.cornice, C.strip, 0, 0.34, CREAM)
  m.flood = flood(WHITE, 0.95, [0, C.noble], 9)
  for (const [i, bands] of [REGION, SPAIN, EUROPE].entries()) flag(m, c + (i - 1) * 1.5, C.noble + 0.75, 0.75, bands, 3.1, 0.75)
}
/** On the middle cornice: a helmet with its plumes, the shield, and a banner flying at each side. */
function campuzanoArms(m: Mason, c: number): void {
  const y = 9.66, p = paint(0xe9d5a0, 'plaster')
  m.box(c - 0.62, c + 0.62, y, y + 0.22, 0.05, 0.36, p)
  carve(m, c - 0.75, c + 0.75, y + 0.02, y + 0.42, 0.34, p, 5, 0.14)
  m.box(c - 0.4, c + 0.4, y + 0.2, y + 1.55, 0, 0.16, p)
  shield(m, c, y + 0.3, 0.84, 1.15, 0.14, 0.22, p)
  wreath(m, c, y + 0.92, 0.56, 0.7, 12, 0.14, p, 0.26, 0.4)
  m.turned(c, 0.3, y + 1.5, [[0.15, 0], [0.2, 0.16], [0.21, 0.32], [0.12, 0.48], [0, 0.54]], p, 8)
  for (const [k, t] of [[-0.3, 2.6], [-0.18, 2.1], [0.05, 1.5], [0.26, 0.9], [0.36, 0.4]] as const) leaf(m, c + k, y + 1.98 - Math.abs(k) * 0.5, t, 0.5, 0.24, 0.24, 0.2, p)
  for (const s of [-1, 1]) {
    const at = (a: number, b: number): Spot => [c + s * (0.55 + a * 0.85), y + 0.62 + a * 0.14 + b * (0.9 - 0.1 * a), 0.16 + 0.12 * Math.sin(a * 7 + b * 2)]
    for (let i = 0; i < 4; i += 1) {
      const a0 = i / 4, a1 = (i + 1) / 4
      if (s > 0) m.quad(at(a0, 0), at(a1, 0), at(a1, 1), at(a0, 1), p)
      else m.quad(at(a1, 0), at(a0, 0), at(a0, 1), at(a1, 1), p)
    }
    for (const b of [0.05, 0.5, 0.95]) leaf(m, c + s * 1.42, y + 0.75 + b * 0.85, s > 0 ? 0.3 : 2.8, 0.36, 0.2, 0.12, 0.14, p)
  }
}
/** Calle Alfaro: one bay of the palace turns the corner; behind it the new wing, blind above and slit below. */
function campuzanoFlank(m: Mason, L: number, brick: Paint, turn: Ends): void {
  const old = L - 5.4, wing = L - 14.4, u = L - 2.7
  m.flood = flood(WHITE, 0.8, [0, C.noble, C.upper], 9)
  const door: Opening = { u: L - 3.6, y0: 0.05, y1: 2.35, w: 0.95, depth: 0.3, back: VOID }
  for (const [u0, u1, e] of [[old, door.u - 0.48, [0, 0]], [door.u + 0.48, L, turn]] as const) mitre(m, u0, u1, 0, [[0.07, 0], [0.07, C.base], [0, C.base + 0.02]], paint(0x807c7c), 0, e)
  pierced(m, old, L, 0, 4.62, -0.02, paint(0xa8986c, 'plaster'), [door])
  courses(m, old, L, C.base, 4.62, 8, -0.02, 0.04, STUCCO, [door], 0.016, turn)
  mitre(m, old, L, 4.6, [[0, 0], [0.1, 0.08], [0.1, 0.18], [0.2, 0.26], [0.2, 0.33], [0, 0.36]], CREAM, 0, turn)
  m.panel(old, L, C.noble, C.upper, 0, MAROON)
  pierced(m, old, L, C.upper, C.cornice, 0, MAROON, [campuzanoArch(m, u)])
  iron(m, u, 1.9, 10.3, 0.5)
  for (const [u0, u1] of [[old, u - 0.95], [u + 0.95, L]] as const) m.box(u0, u1, 10.06, 10.22, 0, 0.08, CREAM)
  modernWing(m, wing, old, C.cornice + 0.5, brick, 7.6)
  modernWing(m, 0, wing, C.back, brick)
  m.panel(wing, old, C.cornice + 0.5, C.eaves, 0, brick)
  campuzanoCrown(m, old, L, turn)
  m.flood = flood(WHITE, 0.25, [0], 9)
  m.box(wing, old, C.eaves, C.tile, 0, 0.8, CREAM)
  tiles(m, wing, old, C.tile - 0.02, 0.9)
}
/** Grey-brown brick: piers over a dark ground floor and rows of slits up to `blind`. */
function modernWing(m: Mason, u0: number, u1: number, top: number, brick: Paint, blind = 99): void {
  const n = Math.round((u1 - u0) / 1.32), step = (u1 - u0) / n
  m.flood = flood(WARM, 0.16, [0], 7)
  const doors = Array.from({ length: Math.floor(n / 2) }, (_, i): Opening => ({ u: u0 + (i * 2 + 1) * step, y0: 0.05, y1: 3.9, w: step * 1.45, depth: 0.9, back: i % 3 === 1 ? paint(0x1d1812, 'glow') : VOID }))
  pierced(m, u0, u1, 0, 4.6, 0, brick, doors)
  let y = 4.6
  for (const [sill, head] of [[5.2, 7.4], [8.5, 10.5]] as const) {
    if (sill > blind) break
    const slits = Array.from({ length: n }, (_, i): Opening => ({ u: u0 + (i + 0.5) * step, y0: sill, y1: head, w: 0.56, depth: 0.32 }))
    pierced(m, u0, u1, y, head + 0.5, 0, brick, slits)
    y = head + 0.5
  }
  m.panel(u0, u1, y, top, 0, brick)
  m.box(u0, u1, 4.45, 4.7, 0, 0.06, paint(0x9a8f84, 'plaster'))
  if (top < C.cornice) m.box(u0 - 0.1, u1 + 0.1, top - 0.15, top + 0.2, -0.3, 0.75, paint(0x56514d, 'plaster'))
}
function campuzanoRoofs(m: Mason, brick: Paint, party: Paint): void {
  const y = C.tile, sheet = paint(0x5b5966, 'plaster'), pale = paint(0xc9c5bb, 'plaster')
  m.flood = UNLIT
  m.slab([[-189.9, -257.2], [-211.2, -261.5], [-211.2, -253], [-207.6, -253.1], [-206.6, -242.8], [-188.6, -242.8]], C.strip - 0.05, pale)
  // Tiles on the wing over the square and, narrower, on the one along Calle Alfaro.
  roof(m, [[-188.9, -257.9], [-188.3, -249.6], [-211.2, -254], [-211.05, -262.3]], y + 0.02, 1.7, TILE, 0.12, party)
  roof(m, [[-194.9, -252.4], [-188.5, -251.6], [-187.6, -242.6], [-193.8, -243.1]], y + 0.01, 1.2, TILE, 0, party)
  // The glazed court and the terrace of machines behind it.
  hut(m, [[-199.8, -252.3], [-194.9, -251.4], [-195.3, -247.6], [-200.4, -248.6]], C.strip, y - 0.2, party, SHAFT)
  // Two panes that lean on a ridge, with the light of the stairs under them.
  for (const [a, b, c, d] of [[[-200.4, -248.6], [-195.3, -247.6], [-195.1, -249.5], [-200.1, -250.45]], [[-194.9, -251.4], [-199.8, -252.3], [-200.1, -250.45], [-195.1, -249.5]]] as const) {
    m.at([0, 0], [1, 0])
    m.quad([a[0], y - 0.15, a[1]], [b[0], y - 0.15, b[1]], [c[0], y + 0.75, c[1]], [d[0], y + 0.75, d[1]], paint(0x41361f, 'glow'), 0.5, [0.55, 0.8, 1, 0.7])
    const l = m.at(a, b)
    for (let k = 0; k <= 5; k += 1) { const u = (k * l) / 5; m.quad([u - 0.05, y - 0.12, 0.03], [u + 0.05, y - 0.12, 0.03], [u + 0.05, y + 0.8, -1.86], [u - 0.05, y + 0.8, -1.86], sheet) }
  }
  hut(m, [[-205.8, -249], [-194.6, -246.4], [-195.4, -242.8], [-206.2, -244.6]], C.strip, y + 0.35, brick, paint(0xa35f48, 'plaster'))
  for (const [x, z, w, d] of [[-198.6, -246.6, 1.6, 1.2], [-204.4, -246.4, 1.2, 1]] as const) hut(m, block(x, z, w, d), y + 0.35, y + 1.5, pale)
  // The new wing at the back: a terrace, and over the hall a dark glazed roof under five beams with blades from one to the next.
  m.slab([[-206.6, -242.8], [-206.6, -241], [-209.6, -240.8], [-208.4, -228.7], [-187.5, -231.3], [-188.6, -242.8]], C.back, pale)
  m.at([-207, -242.8], [-188.6, -242.8])
  m.panel(0, 18.4, C.back, C.strip, 0, party)
  m.slab([[-202.7, -240.8], [-201.6, -230.6], [-189.4, -232.1], [-190.5, -242.3]], C.back + 0.06, paint(0x23262c, 'slate'), 0.3)
  for (let i = 0; i < 5; i += 1) {
    const z = -240.6 + i * 2.4, k = i * 0.26, l = m.at([-202.7 + k, z], [-190.5 + k, z - 1.5])
    m.box(0, l, C.back + 0.62, C.back + 0.95, -0.24, 0, pale)
    m.quad([l, C.back + 0.62, -0.24], [0, C.back + 0.62, -0.24], [0, C.back + 0.95, -0.24], [l, C.back + 0.95, -0.24], pale)
    if (i) closer(m, 2, () => { for (let u = 0.5; u < l; u += 0.72) m.box(u - 0.04, u + 0.04, C.back + 0.3, C.back + 0.85, 0.24 - 2.4, -0.24, sheet) })
  }
  // The edge of the terrace, and its machines.
  for (const [a, b] of [[[-208.4, -228.7], [-187.5, -231.3]], [[-209.6, -240.8], [-208.4, -228.7]], [[-187.5, -231.3], [-188.6, -242.8]]] as const) {
    const l = m.at(a, b)
    m.quad([l, C.back, -0.25], [0, C.back, -0.25], [0, C.back + 0.6, -0.25], [l, C.back + 0.6, -0.25], pale)
    m.box(0, l, C.back + 0.2, C.back + 0.62, -0.25, 0.02, brick)
  }
  for (const [x, z] of [[-206, -233.2], [-204.6, -232.9]] as const) hut(m, block(x, z, 1, 0.8, [0.99, -0.1]), C.back, C.back + 1.1, sheet)
  hut(m, block(-206.6, -237.6, 2.6, 4, [0.99, -0.1]), C.back, C.back + 1.9, pale)
}

// --- Palacio Vinader, on the Plaza de Romea ---------------------------------------------------------------------
const BRICKS = paint(0xa57f6a, 'brick'), LIME = paint(0xe0d3aa, 'plaster'), SOCLE = paint(0x7c8087), LEAVES = paint(0x40241a, 'wood')
/** Floors of its balconies and where the brick ends. */
const V = { socle: 1.35, mezzanine: 3.72, noble: 7.32, top: 11.85, frieze: 13.5, eaves: 14.1 } as const

export function vinader(m: Mason, plan: readonly Point[]): void {
  const party = paint(0xb39a84, 'plaster')
  for (const side of sides(plan)) {
    const [ox, oz] = facing(side), L = m.at(...side)
    m.flood = flood(WARM, 0.72, [0], 11)
    if (ox > 0.9 && L > 15) vinaderFront(m, L)
    else if (oz > 0.9 && L > 15) {
      vinaderWall(m, L, [2.6, 6.6, 9.3, 12, 16, 20.4].map((u) => L - u), [])
      quoins(m, L, -1, 0.62)
      m.box(L - 1.42, L - 1.3, 0.3, V.eaves, 0.04, 0.16, paint(0x3a3c3f, 'iron'))
    }
    else if (ox > 0.9 && L > 3.2 && side[0][0] > -233) redHouse(m, L)
    else { m.flood = UNLIT; m.panel(0, L, 0, V.eaves, 0, side[0][0] > -235 ? paint(0x9a5040, 'plaster') : party) }
  }
  vinaderRoofs(m, plan, party)
}
/** A balcony with rounded shoulders on a corbel of plaster, and its iron. */
function bowed(m: Mason, u: number, w: number, y: number, out: number, drop: number, h: number): void {
  const plan = [[-w / 2, 0], [-w / 2, out * 0.62], [-w / 2 + 0.26, out], [w / 2 - 0.26, out], [w / 2, out * 0.62], [w / 2, 0]] as const
  const at = (i: number, s: number, k = 1): Spot => [u + plan[i]![0] * k, s, plan[i]![1] * k]
  for (let i = 0; i + 1 < plan.length; i += 1) {
    m.quad(at(i, y - 0.13), at(i + 1, y - 0.13), at(i + 1, y), at(i, y), LIME)
    m.quad(at(i, y - drop, 0.62), at(i + 1, y - drop, 0.62), at(i + 1, y - 0.13, 0.95), at(i, y - 0.13, 0.95), LIME, 0.5, 0.85)
    const [a, b] = [at(i, y, 0.97), at(i + 1, y, 0.97)], n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.135), on = (t: number, up: number): Spot => [a[0] + (b[0] - a[0]) * t, up, a[2] + (b[2] - a[2]) * t], half = 0.016 / Math.hypot(b[0] - a[0], b[2] - a[2])
    for (let k = 0; k < n; k += 1) { const t = (k + 0.5) / n; m.quad(on(t - half, y), on(t + half, y), on(t + half, y + h), on(t - half, y + h), IRON) }
    m.quad(at(i, y + h - 0.02, 0.985), at(i + 1, y + h - 0.02, 0.985), at(i + 1, y + h + 0.03, 0.985), at(i, y + h + 0.03, 0.985), IRON)
  }
  m.quad(at(1, y), at(4, y), at(5, y), at(0, y), LIME)
  m.quad(at(1, y), at(2, y), at(3, y), at(4, y), LIME)
  m.quad(at(0, y - drop, 0.62), at(5, y - drop, 0.62), at(4, y - drop, 0.62), at(1, y - drop, 0.62), LIME, 0.5, 0.8)
}
/** The frame of the noble floor: ears, a hood that bends upwards and a cartouche breaking it. */
function rocaille(m: Mason, o: Opening, rich: boolean): void {
  const { u } = o, l = u - o.w / 2, r = u + o.w / 2, head = o.y1
  for (const s of [-1, 1]) {
    const e = s < 0 ? l : r
    m.box(Math.min(e, e + s * 0.36), Math.max(e, e + s * 0.36), o.y0, head + 0.05, 0, 0.09, LIME)
    m.box(Math.min(e, e + s * 0.13), Math.max(e, e + s * 0.13), o.y0, head, 0.09, 0.14, LIME)
    m.box(Math.min(e + s * 0.3, e + s * 0.48), Math.max(e + s * 0.3, e + s * 0.48), 9.75, head + 0.45, 0, 0.1, LIME)
    leaf(m, e + s * 0.42, 9.52, -Math.PI / 2, 0.7, 0.26, 0, 0.13, LIME)
  }
  const line: Point[] = [[l - 0.48, head + 0.42], [l - 0.12, head + 0.6], [l + 0.12, head + 0.56], [u, head + 0.86], [r - 0.12, head + 0.56], [r + 0.12, head + 0.6], [r + 0.48, head + 0.42]]
  for (let i = 0; i + 1 < line.length; i += 1) m.quad([line[i]![0], head, 0.09], [line[i + 1]![0], head, 0.09], [...line[i + 1]!, 0.09], [...line[i]!, 0.09], LIME)
  ribbon(m, line, 0.13, 0, 0.26, LIME)
  const y = head + (rich ? 1.05 : 0.95), k = rich ? 1.25 : 1
  drum(m, u, y, 0.15 * k, 0.05, 0.26, LIME, 8)
  wreath(m, u, y, 0.24 * k, 0.3 * k, 8, 0.1, LIME, 0.16, 0.62)
  leaf(m, u, y + 0.42 * k, Math.PI / 2, 0.5 * k, 0.26, 0.06, 0.16, LIME)
}
/** Corner blocks, long and short, with the white line that outlines them against the brick. */
function quoins(m: Mason, u: number, s: 1 | -1, k = 1): void {
  const lay = (y0: number, y1: number, n: number, narrow: number, wide: number, d: number): void => {
    const h = (y1 - y0) / n
    for (let i = 0; i < n; i += 1) {
      const w = i % 2 ? narrow : wide, a = (k: number): [number, number] => s > 0 ? [u, u + k] : [u - k, u]
      m.panel(...a(w + 0.07), y0 + i * h - (i % 2 ? 0 : 0.06), y0 + (i + 1) * h + (i % 2 ? 0 : 0.06), 0.02, CREAM_LINE)
      const [p, q] = a(w); m.box(s > 0 ? p - d : p, s > 0 ? q : q + d, y0 + i * h + 0.012, y0 + (i + 1) * h - 0.012, 0.01, d, LIME)
    }
  }
  lay(V.socle, 7.0, 8, 0.82 * k, 1.14 * k, 0.13)
  m.mould(Math.min(u - s * 0.24, u + s * 1.2 * k), Math.max(u - s * 0.24, u + s * 1.2 * k), 6.98, [[0.13, 0], [0.24, 0.08], [0.26, 0.18], [0, 0.24]], LIME)
  lay(7.22, V.frieze, 10, 0.55 * k, 0.85 * k, 0.06)
  m.box(Math.min(u - s * 0.13, u + s * 1.16 * k), Math.max(u - s * 0.13, u + s * 1.16 * k), 0, V.socle, 0.05, 0.145, paint(0xa39c8e))
}
/** The shape between two lines, one above the other. */
function between(m: Mason, low: readonly Point[], high: readonly Point[], d: number, p: Paint): void {
  for (let i = 0; i + 1 < low.length; i += 1) m.quad([...low[i]!, d], [...low[i + 1]!, d], [...high[i + 1]!, d], [...high[i]!, d], p)
}
function vinaderWall(m: Mason, L: number, bays: readonly number[], gates: readonly number[], door?: number): void {
  const others = bays.filter((u) => u !== door), glow = paint(0x6b4a22, 'glow')
  const ground = others.map((u): Opening => gates.includes(u) ? { u, y0: 0.12, y1: 3.02, w: 2.7, arch: 0.42, depth: 0.35, back: glow } : { u, y0: 1.02, y1: 2.24, w: 1.08, depth: 0.28, back: m.random() > 0.5 ? glow : VOID })
  const low = others.map((u): Opening => ({ u, y0: V.mezzanine + 0.03, y1: 6.25, w: 1.16, depth: 0.42 }))
  const noble = bays.map((u): Opening => ({ u, y0: V.noble + 0.03, y1: 10.28, w: 1.42, depth: 0.4 }))
  const high = bays.map((u): Opening => ({ u, y0: V.top + 0.03, y1: 13.38, w: 0.98, depth: 0.4 }))
  const plain = door === undefined ? [[0, L]] as const : [[0, door - 1.25], [door + 1.25, L]] as const
  for (const [u0, u1] of plain) {
    const within = (list: readonly Opening[]): Opening[] => list.filter((o) => o.u > u0 && o.u < u1)
    pierced(m, u0, u1, 0, V.socle, 0.05, SOCLE, within(ground).map((o) => ({ ...o, y1: V.socle, arch: 0, depth: (o.depth ?? 0) + 0.05 })))
    pierced(m, u0, u1, V.socle, 3.4, 0, BRICKS, within(ground).map((o) => ({ ...o, y0: V.socle })))
    pierced(m, u0, u1, 3.4, 6.95, 0, BRICKS, within(low))
    m.panel(u0, u1, V.socle - 0.02, V.socle + 0.06, 0.055, CREAM_LINE)
  }
  pierced(m, 0, L, 6.95, 11.3, 0, BRICKS, noble)
  pierced(m, 0, L, 11.3, V.frieze, 0, BRICKS, high)
  for (const o of ground) {
    // Iron before the glass, and flat arches of brick drawn in white.
    const l = o.u - o.w / 2, r = o.u + o.w / 2, gate = o.w > 2, y = o.y1 - (o.arch ?? 0), t = 0.075, spread = gate ? 0.42 : 0.2, rise = gate ? 0.62 : 0.5
    bars(m, l, r, o.y0, gate ? y + 0.3 : y, -0.16, 0.17)
    for (let h = o.y0 + 0.2; h < y + 0.2; h += 0.24) m.panel(l, r, h, h + 0.032, -0.15, IRON)
    if (gate) m.arch(o.u, y, o.w / 2, 0.42, t, 0, 0.025, CREAM_LINE, 8)
    else margin(m, o, t, 0.02, CREAM_LINE)
    for (const s of [-1, 1]) { const foot = o.u + s * (o.w / 2 + 0.03), tip = foot + s * spread; m.quad([foot - t / 2, y, 0.02], [foot + t / 2, y, 0.02], [tip + t / 2, y + rise, 0.02], [tip - t / 2, y + rise, 0.02], CREAM_LINE) }
    if (gate) ribbon(m, [[l - spread, y + rise], [o.u - 0.7, y + rise + 0.14], [o.u + 0.7, y + rise + 0.14], [r + spread, y + rise]], t, 0, 0.02, CREAM_LINE)
    else m.panel(l - spread, r + spread, y + rise, y + rise + t, 0.02, CREAM_LINE)
  }
  for (const o of low) {
    sash(m, o, -0.42, LEAVES)
    margin(m, o, 0.33, 0.025, CREAM_LINE)
    bowed(m, o.u, 2.0, V.mezzanine, 0.42, 0.55, 1.05)
  }
  for (const o of noble) {
    sash(m, o, -0.4, LEAVES, paint(0xc9c0ab, 'plaster'), m.random() > 0.55 ? 0.42 : 0)
    rocaille(m, o, o.u === door)
    bowed(m, o.u, o.u === door ? 3.05 : 2.75, V.noble, 0.72, 0.66, 0.95)
  }
  for (const o of high) {
    sash(m, o, -0.4, LEAVES, paint(0xcfc9ba, 'plaster'), 0.85)
    margin(m, o, 0.27, 0.025, CREAM_LINE)
    bowed(m, o.u, 1.68, V.top, 0.42, 0.42, 0.85)
  }
  // The string at the height of the last balconies, the frieze, and eaves of dark wood under the tiles.
  let from = 0
  for (const u of [...bays].sort((a, b) => a - b)) { m.box(from, u - 0.8, 12.36, 12.5, 0, 0.09, LIME); from = u + 0.8 }
  m.box(from, L, 12.36, 12.5, 0, 0.09, LIME)
  m.mould(-0.1, L + 0.1, V.frieze - 0.05, [[0.03, 0], [0.03, 0.32], [0.12, 0.42], [0.26, 0.62]], LIME)
  tiledEaves(m, -0.95, L + 0.95, V.eaves, 0.95)
}
function tiledEaves(m: Mason, u0: number, u1: number, y: number, out: number): void {
  m.quad([u0, y, 0], [u1, y, 0], [u1, y, out], [u0, y, out], DARK_WOOD, 0.5, 0.7)
  // Rafters: only the faces that show from below.
  const low = y - 0.15, tip = out - 0.08
  for (let l = u0 + 0.2; l < u1; l += 0.62) {
    const r = l + 0.13
    m.panel(l, r, low, y, tip, DARK_WOOD)
    m.quad([l, low, 0], [r, low, 0], [r, low, tip], [l, low, tip], DARK_WOOD, 0.5, 0.8)
    m.quad([l, low, 0], [l, low, tip], [l, y, tip], [l, y, 0], DARK_WOOD)
    m.quad([r, low, tip], [r, low, 0], [r, y, 0], [r, y, tip], DARK_WOOD)
  }
  m.panel(u0, u1, y, y + 0.13, out, paint(0x4d4a46, 'plaster'))
  tiles(m, u0, u1, y + 0.1, out + 0.05)
}
function vinaderFront(m: Mason, L: number): void {
  const bays = [3.25, 6.85, 10.45, 14.05, 17.65].map((u) => (u * L) / 20.9), c = bays[2]!
  vinaderWall(m, L, bays, [bays[0]!, bays[4]!], c)
  quoins(m, 0, 1)
  quoins(m, L, -1)
  // The gate: two carved leaves, a double frame and an entablature that arches over the arms.
  const depth = 0.5, door: Opening = { u: c, y0: 0.14, y1: 5.1, w: 2.5, depth, back: paint(0x4a2c1c, 'wood') }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i += 1) {
    const w = i % 2 ? 0.98 : 1.18, a = c + s * 1.25, y0 = V.socle + i * 0.54
    m.panel(Math.min(a, a + s * w), Math.max(a, a + s * w), y0, y0 + 0.54, 0.03, CREAM_LINE)
    m.panel(Math.min(a, a + s * (w - 0.08)), Math.max(a, a + s * (w - 0.08)), y0 + (i % 2 ? -0.06 : 0.07), y0 + (i % 2 ? 0.6 : 0.47), 0.04, LIME)
  }
  pierced(m, c - 1.25, c + 1.25, 0, 6.95, 0.05, LIME, [door])
  m.box(c - 1.3, c + 1.3, 0, 0.14, 0, 0.35, paint(0xa39c8e))
  for (const s of [-1, 1]) {
    const box = (p: number, q: number, y0: number, y1: number, d0: number, d1: number, k: Paint): void => m.box(Math.min(c + s * p, c + s * q), Math.max(c + s * p, c + s * q), y0, y1, d0, d1, k)
    box(1.25, 1.95, 0, V.socle, 0.05, 0.3, SOCLE)
    box(1.25, 1.5, V.socle, 5.1, 0.03, 0.24, LIME)
    box(1.5, 1.92, V.socle, 5.85, 0.03, 0.15, LIME)
    box(1.58, 1.84, V.socle + 0.35, 4.2, 0.15, 0.18, LIME)
    drum(m, c + s * 2.02, 5.0, 0.13, 0.03, 0.22, LIME, 8)
    leaf(m, c + s * 2, 4.55, -Math.PI / 2, 0.7, 0.24, 0.03, 0.17, LIME)
    // Leaves of the door: panels, a lozenge round the knocker, slats at the foot.
    const u = c + s * 0.62, d = 0.05 - depth
    for (const [y0, y1] of [[4.35, 4.95], [3.85, 4.15], [1.55, 1.85]] as const) m.box(u - 0.5, u + 0.5, y0, y1, d, d + 0.07, LEAVES)
    ribbon(m, [[u - 0.5, 2.8], [u, 3.65], [u + 0.5, 2.8]], 0.09, d, d + 0.08, LEAVES)
    ribbon(m, [[u - 0.5, 2.8], [u, 1.95], [u + 0.5, 2.8]], 0.09, d, d + 0.08, LEAVES)
    drum(m, u, 2.85, 0.13, d, d + 0.12, IRON, 8)
    for (let i = 0; i < 7; i += 1) m.box(u - 0.48 + i * 0.14, u - 0.39 + i * 0.14, 0.25, 1.4, d, d + 0.05, LEAVES)
  }
  m.box(c - 0.04, c + 0.04, 0.14, 5.1, -0.45, -0.34, LEAVES)
  m.box(c - 1.5, c + 1.5, 5.1, 5.36, 0.03, 0.24, LIME)
  const bow: Point[] = [[-2.32, 6.02], [-1.35, 6.02], [-1.08, 6.2], [-0.8, 6.52], [-0.42, 6.74], [0, 6.82], [0.42, 6.74], [0.8, 6.52], [1.08, 6.2], [1.35, 6.02], [2.32, 6.02]].map(([o, y]) => [c + o!, y!] as const)
  between(m, bow.map(([u]) => [u, 5.36] as const), bow, 0.14, LIME)
  ribbon(m, bow.map(([u, y]) => [u, y - 0.16] as const), 0.17, 0.1, 0.34, LIME)
  ribbon(m, bow, 0.24, 0.1, 0.55, LIME)
  for (const s of [-1, 1]) m.quad([c + s * 2.32, 5.86, s < 0 ? 0 : 0.55], [c + s * 2.32, 5.86, s < 0 ? 0.55 : 0], [c + s * 2.32, 6.26, s < 0 ? 0.55 : 0], [c + s * 2.32, 6.26, s < 0 ? 0 : 0.55], LIME)
  shield(m, c, 5.2, 0.76, 0.92, 0.14, 0.14, LIME)
  wreath(m, c, 5.68, 0.56, 0.62, 14, 0.15, LIME, 0.17, 0.36)
  m.turned(c, 0.24, 6.12, [[0.12, 0], [0.17, 0.12], [0.16, 0.28], [0, 0.42]], LIME, 7)
}
/** The narrow house that belongs to it, in plain red with its windows in pairs. */
function redHouse(m: Mason, L: number): void {
  const red = paint(0x9a5040, 'plaster'), c = L / 2, dark = paint(0x23262a, 'iron'), shutter = paint(0x74787a, 'iron')
  m.panel(-0.2, L, 0, 3.2, 0, red)
  m.panel(c - 1.35, c + 1.35, 0.05, 2.8, 0.02, shutter)
  for (let y = 0.2; y < 2.75; y += 0.21) m.panel(c - 1.35, c + 1.35, y, y + 0.03, 0.03, dark)
  let y = 3.2
  for (const [y0, y1, top] of [[3.4, 5.95, 6.6], [7.25, 9.05, 10.4], [11.85, 13.1, 13.65]] as const) {
    const pair = [-0.82, 0.82].map((o): Opening => ({ u: c + o, y0, y1, w: 1.08, depth: 0.2 }))
    pierced(m, -0.2, L, y, top, 0, red, pair)
    for (const o of pair) sash(m, o, -0.2, dark, paint(0xc7c3b6, 'plaster'), 0.4)
    for (const [a, b, p, q] of [[c - 1.5, c + 1.5, y1 + 0.1, y1 + 0.15], [c - 1.5, c + 1.5, y0 - 0.3, y0 - 0.25], [c - 1.5, c - 1.45, y0 - 0.3, y1 + 0.1], [c + 1.45, c + 1.5, y0 - 0.3, y1 + 0.1]] as const) m.panel(a, b, p, q, 0.015, CREAM_LINE)
    y = top
  }
  tiledEaves(m, 0, L, 13.65, 0.55)
}
function vinaderRoofs(m: Mason, plan: readonly Point[], party: Paint): void {
  const old = paint(0xa07f5e, 'tile'), pale = paint(0xc7bfae, 'plaster'), y = V.eaves + 0.2
  m.flood = UNLIT
  m.slab(plan, V.eaves, pale)
  m.at([0, 0], [1, 0])
  // The old tiles climb from the square to a ridge seven metres in, and there they end in a wall.
  const s: Point = [-231.6, -272], n: Point = [-229.9, -293.9], back = 7.6, rise = 3
  const r0: Point = [-238.6, -278.6], r1: Point = [-237, -297.9], e: Point = [-240.4, -274.4]
  plane(m, lift(s, y), lift(n, y), lift([n[0] - back, n[1]], y + rise), lift(r0, y + rise), old)
  plane(m, lift(e, y), lift(s, y), lift(r0, y + rise), lift(r0, y + rise), old)
  plane(m, [-231.2, y - 0.45, -293.9], [-230.4, y - 0.45, -297.7], [r1[0], y + rise - 0.3, r1[1]], [n[0] - back, y + rise - 0.3, n[1]], old)
  plane(m, lift(e, y), lift(r0, y + rise), lift(r0, y), lift(e, y), party, [-232, -280])
  plane(m, lift(r0, y), lift([n[0] - back, n[1]], y), lift([n[0] - back, n[1]], y + rise), lift(r0, y + rise), party, [-232, -285])
  plane(m, lift([n[0] - back, n[1]], y), lift(r1, y), lift(r1, y + rise - 0.3), lift([n[0] - back, n[1]], y + rise - 0.3), party, [-232, -295])
  // Lower and redder roofs round the court, a terrace at the far end, a skylight between the two.
  roof(m, [[-240, -273.9], [-241.7, -281], [-253.2, -283.8], [-254.6, -277.4]], y, 1.25, TILE, 0, party)
  roof(m, [[-253.3, -283.6], [-248.8, -282.9], [-250.4, -290.2], [-252.4, -290.2]], y, 0.9, TILE, 0, party)
  roof(m, [[-251.6, -294.3], [-250.2, -290], [-242.9, -288.6], [-243.2, -293.8]], y, 1.1, TILE, 0, party)
  hut(m, [[-248.7, -289.5], [-243.5, -288], [-242.6, -283.6], [-248, -284.6]], V.eaves, y + 0.25, pale, SHAFT)
  hut(m, [[-241.6, -288], [-240, -287.8], [-239.5, -281.6], [-241, -281.8]], V.eaves, y + 0.8, paint(0xd8d8d2, 'plaster'), paint(0x453c30, 'glow'))
  for (const [x, z, h] of [[-247.6, -278.6, 2.4], [-251.4, -292.2, 2.1], [-238.6, -300, 2]] as const) hut(m, block(x, z, 0.9, 0.7), V.eaves, y + h, pale)
}

// --- Delegación del Gobierno, on Teniente Flomesta ------------------------------------------------------------------
const PALE = paint(0xd6c3a6, 'plaster'), RIB = paint(0xdfcfb5, 'plaster'), FRAME = paint(0x55585a, 'iron'), ROLL = paint(0x968a70, 'plaster')
/** Its floors, the roofs of the wing and of the main block, and the parapet over each. */
const D = { first: 4.33, second: 8.1, third: 11.7, top: 16.8, coping: 17.7 } as const
const ROWS = [[1.25, 3.05, 1.75], [5.2, 7.2, 1.75], [9.1, 11.05, 1.75], [12.75, 14.3, 1.5]] as const

export function delegacion(m: Mason, plan: readonly Point[]): void {
  const at = (x: number, z: number): Point => plan.reduce((best, p) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(best[0] - x, best[1] - z) ? p : best)
  const north = at(77.8, 170.2), west = at(69.3, 189), notch = at(75.7, 191.9), left = at(72.9, 198.4), right = at(84.6, 203.7), elbow = at(92.8, 185.1), tip = at(104.9, 190.5), far = at(107.9, 183.5)
  // Four floors towards the avenue; three in the wing to the north and in the piece behind.
  const step = (a: Point, b: Point, k: number): Point => mid(a, b, k / lengthOf([a, b]))
  const seam = step(right, elbow, 20.35 + 2.9), inner = step(north, west, 4.8), corner = step(north, west, 14.7), heel = step(left, notch, lengthOf([left, notch]) + 5.9)
  const main = [right, seam, inner, corner, heel, left], wing = [north, inner, seam, elbow, tip, far], low = [west, notch, heel, corner]
  const soft = flood(WARM, 0.36, [0], 11), low3 = D.third + 0.95
  const between3 = (a: Point, b: Point, top: number): void => { m.flood = soft; offices(m, m.at(a, b), top) }

  m.flood = soft
  delegacionDoor(m, m.at(right, elbow))
  delegacionFront(m, m.at(left, right))
  between3(elbow, tip, low3)
  between3(far, north, low3)
  between3(north, inner, low3)
  between3(inner, corner, D.coping)
  between3(corner, west, low3)
  between3(west, notch, low3)
  between3(notch, left, D.coping)
  // The end of the wing is blind: panels and their joints.
  const L = m.at(tip, far), joint = paint(0xa99c89, 'plaster')
  m.panel(0, L, 0, low3, 0, PALE)
  for (let y = 1.05; y < low3; y += 1.05) m.panel(0, L, y, y + 0.03, 0.01, joint)
  for (let u = L / 6; u < L - 0.1; u += L / 6) m.panel(u, u + 0.03, 0, low3, 0.01, joint)
  // Where the main block rises over its neighbours.
  for (const [a, b] of [[elbow, seam], [seam, inner], [corner, heel], [heel, notch]] as const) m.panel(0, m.at(a, b), D.third, D.coping, 0, PALE)

  const gravel = paint(0xc2b7a3, 'plaster'), white = paint(0xd9dad6, 'plaster')
  m.flood = UNLIT
  for (const [ring, y] of [[main, D.top], [wing, D.third], [low, D.third]] as const) {
    m.slab(ring, y, gravel)
    const all = sides(ring)
    // No parapet where the wing and the low piece lean on the main block.
    for (const [a, b] of all) if (ring === main || !(main.includes(a) && main.includes(b))) { const l = m.at(a, b); m.quad([l, y, -0.3], [0, y, -0.3], [0, y + 0.95, -0.3], [l, y + 0.95, -0.3], PALE, 0.5, 0.7); m.quad([0, y + 0.95, 0], [l, y + 0.95, 0], [l, y + 0.95, -0.3], [0, y + 0.95, -0.3], RIB) }
  }
  const [ux, uz] = [(right[0] - left[0]) / lengthOf([left, right]), (right[1] - left[1]) / lengthOf([left, right])], turn: Point = [ux, uz]
  // Machines on the corner that looks to Calle San Juan de Dios, and the stair and lift house.
  for (const [x, z, w, d, h] of [[74.6, 178.6, 2, 1.5, 1.4], [77.6, 179.6, 2.4, 2.4, 1.1], [73.6, 181.8, 1.3, 1.3, 1.5], [76.6, 183, 1.4, 1.4, 1.5]] as const) hut(m, block(x, z, w, d, turn), D.top, D.top + h, white)
  hut(m, block(84.6, 181.4, 4.6, 3.4, turn), D.top, D.top + 2.6, PALE, gravel)
  hut(m, block(97, 182.6, 1.6, 1.2, turn), D.third, D.third + 1.1, white)
}
/** Window of an office: metal frame and a roller blind at whatever height its owner left it. */
function office(m: Mason, o: Opening, d: number): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2, drop = m.random()
  m.panel(o.u - 0.04, o.u + 0.04, o.y0, o.y1, d + 0.03, FRAME)
  m.panel(l, r, o.y0, o.y0 + 0.07, d + 0.03, FRAME)
  m.panel(l, r, o.y1 - (o.y1 - o.y0) * (drop > 0.8 ? 1 : 0.18 + drop * 0.6), o.y1, d + 0.06, ROLL)
  m.box(l - 0.06, r + 0.06, o.y0 - 0.08, o.y0, 0, 0.07, RIB)
}
/** The sides nobody photographs: the same windows, evenly spaced, between two courses. */
function offices(m: Mason, L: number, top: number): void {
  const n = Math.floor((L - 0.6) / 2.86), pad = (L - (n - 1) * 2.86) / 2, floors = [0, D.first, D.second, D.third, top]
  for (const [i, [y0, y1, w]] of ROWS.entries()) {
    const from = floors[i]!, to = Math.min(top, floors[i + 1]!)
    if (from >= top || y1 > top) { if (to > from) m.panel(0, L, from, to, 0, PALE); break }
    const row = Array.from({ length: n }, (_, k): Opening => ({ u: pad + k * 2.86, y0, y1, w, depth: 0.26 }))
    pierced(m, 0, L, from, to, 0, PALE, row)
    for (const o of row) office(m, o, -0.26)
    if (i) m.box(0, L, from - 0.07, from + 0.07, 0, 0.07, RIB)
  }
}
function delegacionDoor(m: Mason, L: number): void {
  const pitch = 2.855, u = (k: number): number => 7.1 + k * pitch, edge = u(-0.5) - 0.02, floors = [0, D.first, D.second, D.third, D.coping]
  const door: Opening = { u: u(2.5), y0: 0.4, y1: 3.55, w: 4.3, depth: 0.95, back: paint(0x4d3d25, 'glow') }
  m.panel(0, edge, 0, D.coping, 0, PALE)
  for (const [i, [y0, y1, w]] of ROWS.entries()) {
    const row = (i ? [0, 1, 2, 3, 4] : [0, 1, 4]).map((k): Opening => ({ u: u(k), y0, y1, w, depth: 0.3 }))
    pierced(m, edge, L, floors[i]!, floors[i + 1]!, 0, PALE, i ? row : [...row, door])
    for (const o of row) office(m, o, -0.3)
  }
  // Two storeys framed by thin strips and three courses; over the door a wide band.
  for (const y of [D.first, D.second, D.third]) m.box(edge, L, y - 0.1, y + 0.1, 0, 0.14, RIB)
  m.box(edge, L, 3.42, 3.5, 0, 0.05, RIB)
  for (let k = 0; k <= 5; k += 1) { const at = Math.min(L - 0.16, u(k - 0.5)); m.box(at - 0.16, at + 0.16, D.first, D.third, 0, 0.12, RIB) }
  for (const k of [0.5, 1.5, 3.5]) m.box(u(k) - 0.14, u(k) + 0.14, 0, 3.42, 0, 0.1, RIB)
  // The door: a hall lit behind iron leaves, three steps and a plant at each side.
  m.surround(door, 0.3, 0, 0.16, RIB, false)
  const l = door.u - 2.15, r = door.u + 2.15
  for (let i = 0; i <= 6; i += 1) { const x = l + 0.05 + (i * (door.w - 0.1)) / 6; m.box(x - 0.045, x + 0.045, 0.4, 3.55, -0.9, -0.8, FRAME) }
  for (const y of [0.4, 2.65, 3.45]) m.box(l, r, y, y + 0.1, -0.9, -0.82, FRAME)
  for (let i = 0; i < 3; i += 1) m.box(l - 0.2, r + 0.2, i * 0.133, (i + 1) * 0.133, 0, 1.15 - i * 0.36, paint(0xb5ab9b))
  for (const x of [l + 0.35, r - 0.35]) { m.turned(x, -0.35, 0.4, [[0.18, 0], [0.26, 0.5]], paint(0x8a4a32, 'plaster'), 8); m.turned(x, -0.35, 0.9, [[0.1, 0], [0.42, 0.35], [0.36, 0.8], [0, 1.15]], paint(0x33502c, 'plaster'), 7, 0.25) }
  // The red square with the arms that is seen from the avenue, in relief of its own colour.
  const red = paint(0xc4202e, 'plaster'), deep = paint(0x8f1520, 'plaster')
  const u0 = 2.4, y0 = 11
  m.box(u0 - 1.22, u0 + 1.22, y0, y0 + 2.45, 0, 0.1, red)
  shield(m, u0, y0 + 0.35, 0.85, 1.05, 0.1, 0.05, deep)
  for (const s of [-0.78, 0.78]) { m.box(u0 + s - 0.09, u0 + s + 0.09, y0 + 0.35, y0 + 1.5, 0.1, 0.14, deep); m.box(u0 + s - 0.16, u0 + s + 0.16, y0 + 1.5, y0 + 1.6, 0.1, 0.15, deep) }
  m.box(u0 - 0.475, u0 + 0.475, y0 + 1.6, y0 + 1.72, 0.1, 0.15, deep)
  for (let i = -2; i <= 2; i += 1) drum(m, u0 + i * 0.1875, y0 + 1.88, 0.11, 0.1, 0.15, deep, 6)
  // Three flags in the forecourt, on the side of the avenue.
  for (const [i, bands] of [REGION, SPAIN, EUROPE].entries()) { const x = 0.8 + i * 1.25; m.box(x - 0.04, x + 0.04, 0, 5, 2.36, 2.44, paint(0xc4c4c0, 'iron')); flag(m, x, 5, 2.4, bands, 3, 0.02) }
}
/** Towards the avenue: windows from floor to ceiling between fins, behind two balconies as wide as the building. */
function delegacionFront(m: Mason, L: number): void {
  const n = 5, pitch = (L - 1) / n, u = (k: number): number => 0.5 + (k + 0.5) * pitch, rail = paint(0x2c3844, 'iron')
  const row = (y0: number, y1: number, w: number, depth = 0.45): Opening[] => Array.from({ length: n }, (_, k): Opening => ({ u: u(k), y0, y1, w, depth }))
  const ground = Array.from({ length: n * 2 }, (_, k): Opening => ({ u: 0.5 + ((k + 0.5) * pitch) / 2, y0: 1.25, y1: 3.05, w: 0.55, depth: 0.3, back: k % 3 ? VOID : GLASS }))
  m.box(0, L, 0, 0.75, 0, 0.06, paint(0xa39a8c))
  pierced(m, 0, L, 0, D.first, 0, PALE, ground)
  const first = row(5.05, 7.2, 1.6, 0.3), second = row(D.second + 0.1, 10.95, 1.85), third = row(D.third + 0.1, 14.3, 1.85)
  pierced(m, 0, L, D.first, D.second, 0, PALE, first)
  pierced(m, 0, L, D.second, D.third, 0, PALE, second)
  pierced(m, 0, L, D.third, D.coping, 0, PALE, third)
  for (const o of first) office(m, o, -0.3)
  for (const o of [...second, ...third]) { sash(m, o, -0.45, FRAME, ROLL, 0.15 + m.random() * 0.4) }
  for (const y of [D.second, D.third]) {
    for (let k = 0; k <= n; k += 1) { const x = 0.5 + k * pitch; m.box(x - 0.13, x + 0.13, y, y + 2.75, 0, 0.3, RIB) }
    m.box(0.25, L - 0.25, y - 0.32, y, 0, 1.2, RIB)
    cage(m, 0.32, L - 0.32, y, 1.02, 1.13, rail, 0.038)
  }
  m.box(-0.02, L + 0.02, D.coping - 0.12, D.coping, -0.3, 0.04, RIB)
}
