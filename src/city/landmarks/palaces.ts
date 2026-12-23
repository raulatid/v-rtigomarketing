/** The Casino, the Almudí, the market of Verónicas and the Teatro Circo, measured on their photographs, the cadastre and the aerial. */
import { facade, type Skin } from './facade'
import { type Flood, IRON, type Mason, type Opening, paint, type Paint, type Point, sides } from './mason'

const WARM = [1.0, 0.72, 0.42] as const, WHITE = [1.0, 0.86, 0.66] as const
const flood = (colour: Flood['colour'], power: number, from: readonly number[] = [0], reach = 9): Flood =>
  ({ colour: [colour[0] * power, colour[1] * power, colour[2] * power], from, reach })
const UNLIT = flood(WHITE, 0)

const ROOF = paint(0x8d8578), TILE = paint(0x9a4f38, 'tile'), DARK_WOOD = paint(0x3a2618, 'wood'), VOID = paint(0x0b0a0a, 'plaster')
const SHEET = paint(0xa9a9a4, 'plaster')
/** A skylight over rooms that are still lit, seen through its dust. */
const SKYLIGHT = paint(0x453c30, 'glow'), GLAZED = paint(0x10161c, 'glass')

type Spot = readonly [number, number, number]
type Four = readonly [Point, Point, Point, Point]
const mid = (a: Point, b: Point, t = 0.5): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const lift = (p: Point, y: number): Spot => [p[0], y, p[1]]
const lengthOf = ([a, b]: readonly [Point, Point]): number => Math.hypot(b[0] - a[0], b[1] - a[1])
/** Where a side looks: its unit normal towards the street. */
const facing = ([a, b]: readonly [Point, Point]): Point => { const l = lengthOf([a, b]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }

// --- Roofs, said in the city's own axes ------------------------------------------------------------
/** One plane, turned to face the sky, or away from `inside` when it stands upright. */
function plane(m: Mason, a: Spot, b: Spot, c: Spot, d: Spot, p: Paint, inside?: Point): void {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const
  const good = inside ? n[0] * (a[0] - inside[0]) + n[2] * (a[2] - inside[1]) : n[1]
  // Under snow every slope is the same white: a little more sky to the south-west tells them apart.
  const shade = 0.68 + (0.42 * Math.sign(good) * (n[2] * 0.75 - n[0] * 0.66)) / (Math.hypot(...n) || 1)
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
function walls(m: Mason, ring: readonly Point[], y0: number, y1: number, p: Paint): void {
  for (const [a, b] of sides(ring)) m.panel(0, m.at(a, b), y0, y1, 0, p)
}
/** Ribs of iron from eaves to ridge. */
function ribs(m: Mason, [a, b, c, d]: Four, y: number, rise: number, n: number, p: Paint, cut = 0): void {
  m.at([0, 0], [1, 0])
  const e = mid(a, b), f = mid(c, d)
  for (let i = 0; i <= n; i += 1) {
    const t = i / n, top = mid(e, f, cut + (1 - 2 * cut) * t)
    for (const low of [mid(b, c, t), mid(a, d, t)]) {
      const w = 0.045, q = mid(low, top, 0.02), along: Point = [((c[0] - b[0]) / lengthOf([b, c])) * w, ((c[1] - b[1]) / lengthOf([b, c])) * w]
      plane(m, [q[0] - along[0], y + 0.05, q[1] - along[1]], [q[0] + along[0], y + 0.05, q[1] + along[1]], [top[0] + along[0], y + rise + 0.05, top[1] + along[1]], [top[0] - along[0], y + rise + 0.05, top[1] - along[1]], p)
    }
  }
}

// --- Small work ------------------------------------------------------------------------------------
/** A leaf in low relief: two slopes from a raised rib, dark round the edge. Too steep to hold snow, whatever its angle. */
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
  const wide = u1 - u0 > y1 - y0, length = wide ? u1 - u0 : y1 - y0, across = wide ? y1 - y0 : u1 - u0, step = length / n, long = Math.min(across * 0.8, step * 1.5)
  for (let i = 0; i < n; i += 1) for (const k of [-1, 1]) {
    const t = (i + 0.5) * step, off = k * across * 0.22 + (i % 2 ? 1 : -1) * across * 0.07, turn = k * (0.75 + 0.5 * m.random()) + (wide ? 0 : Math.PI / 2)
    leaf(m, wide ? u0 + t : (u0 + u1) / 2 - off, wide ? (y0 + y1) / 2 + off : y0 + t, turn, long * (0.85 + 0.3 * m.random()), long * 0.5, d, out * (0.7 + 0.6 * m.random()), p)
  }
}
/** Leaves round a shield. */
function wreath(m: Mason, u: number, y: number, rx: number, ry: number, n: number, d: number, p: Paint, out = 0.16): void {
  for (let i = 0; i < n; i += 1) { const t = (i / n) * Math.PI * 2; leaf(m, u + Math.cos(t) * rx, y + Math.sin(t) * ry, t + (i % 2 ? 0.9 : 2.2), (rx + ry) * 0.42, (rx + ry) * 0.24, d, out, p) }
}
/** Somebody in low relief: an outline of (sideways, half width, height) as shares of their size, raised along the middle. */
const ROBED = [[0, 0.2, 0], [0.02, 0.19, 0.14], [0.05, 0.13, 0.44], [0.03, 0.15, 0.62], [0, 0.17, 0.77], [0, 0.045, 0.83], [0.01, 0.072, 0.88], [0.01, 0.078, 0.93], [0.01, 0, 1]] as const
const SEATED = [[0, 0.42, 0], [0, 0.44, 0.12], [0.03, 0.4, 0.36], [0.02, 0.2, 0.46], [0, 0.22, 0.7], [-0.01, 0.06, 0.77], [-0.02, 0.09, 0.84], [-0.02, 0.1, 0.92], [-0.02, 0, 1]] as const
function figure(m: Mason, u: number, y: number, h: number, d: number, out: number, p: Paint, lean = 0, shape: readonly (readonly [number, number, number])[] = ROBED): void {
  for (let i = 0; i + 1 < shape.length; i += 1) {
    const [[s0, w0, h0], [s1, w1, h1]] = [shape[i]!, shape[i + 1]!], c0 = u + (s0 + lean * h0) * h, c1 = u + (s1 + lean * h1) * h, k0 = out * Math.min(1, w0 * 7), k1 = out * Math.min(1, w1 * 7)
    const l: Spot = [-0.6, 0.12, 0.75], r: Spot = [0.6, 0.12, 0.75], f: Spot = [0, 0.1, 0.98]
    m.quad([c0 - w0 * h, y + h0 * h, d], [c0, y + h0 * h, d + k0], [c1, y + h1 * h, d + k1], [c1 - w1 * h, y + h1 * h, d], p, 0.5, [0.35, 1, 1, 0.35], [l, f, f, l])
    m.quad([c0, y + h0 * h, d + k0], [c0 + w0 * h, y + h0 * h, d], [c1 + w1 * h, y + h1 * h, d], [c1, y + h1 * h, d + k1], p, 0.5, [1, 0.35, 0.35, 1], [f, r, r, f])
  }
}
/** What shows of a room through its doors: floor, sides, ceiling and far wall in perspective, painted on the pane. */
function beyond(m: Mason, l: number, r: number, y0: number, y1: number, d: number, far: number, tones: readonly [floor: number, side: number, ceiling: number, end: number]): void {
  const c = (l + r) / 2, eye = 1.5, at = (u: number, y: number, k = 1): Spot => [c + (u - c) * k, eye + (y - eye) * k, d], [floor, side, ceiling, end] = tones.map((hex) => paint(hex, 'glow')) as [Paint, Paint, Paint, Paint]
  m.quad(at(l, y0, far), at(r, y0, far), at(r, y1, far), at(l, y1, far), end)
  m.quad(at(l, y0), at(r, y0), at(r, y0, far), at(l, y0, far), floor)
  m.quad(at(l, y1, far), at(r, y1, far), at(r, y1), at(l, y1), ceiling)
  m.quad(at(l, y0), at(l, y0, far), at(l, y1, far), at(l, y1), side)
  m.quad(at(r, y0, far), at(r, y0), at(r, y1), at(r, y1, far), side)
}
/** Blocks with an open joint between them. */
function rusticated(m: Mason, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint, course = 0.6): void {
  const n = Math.max(1, Math.round((y1 - y0) / course)), h = (y1 - y0) / n
  m.box(u0 + 0.04, u1 - 0.04, y0, y1, d0, d1 - 0.05, p, 0.55)
  for (let i = 0; i < n; i += 1) m.box(u0, u1, y0 + i * h + 0.03, y0 + (i + 1) * h - 0.03, d0, d1, p)
}
/** A four-sided block that narrows upwards, all its faces seen. */
function taper(m: Mason, u: number, d: number, y0: number, y1: number, r0: number, r1: number, p: Paint): void {
  const ring = (r: number, y: number): readonly [Spot, Spot, Spot, Spot] => [[u - r, y, d + r], [u + r, y, d + r], [u + r, y, d - r], [u - r, y, d - r]]
  const low = ring(r0, y0), high = ring(r1, y1)
  for (let k = 0; k < 4; k += 1) { const j = (k + 1) % 4; m.quad(low[k]!, low[j]!, high[j]!, high[k]!, p) }
  m.quad(high[0], high[1], high[2], high[3], p)
}
/** A strip that climbs from one height to another: the raking edge of a gable. */
function rake(m: Mason, u0: number, y0: number, u1: number, y1: number, t: number, d0: number, d1: number, p: Paint): void {
  m.quad([u0, y0, d1], [u1, y1, d1], [u1, y1 + t, d1], [u0, y0 + t, d1], p)
  m.quad([u0, y0, d0], [u1, y1, d0], [u1, y1, d1], [u0, y0, d1], p)
  m.quad([u0, y0 + t, d1], [u1, y1 + t, d1], [u1, y1 + t, d0], [u0, y0 + t, d0], p)
}
function flag(m: Mason, u: number, y: number, d: number): void {
  const red = paint(0xb8141c, 'plaster'), pole = paint(0xb8b8b4, 'iron'), cloth = [0, 0.32, 0.68, 1] as const
  m.quad([u - 0.03, y, d], [u + 0.03, y, d], [u + 0.03, y + 2.5, d + 1.1], [u - 0.03, y + 2.5, d + 1.1], pole)
  const at = (s: number, t: number): Spot => [u + 0.03 + s * 0.42, y + 2.4 - s * 0.55 - t * 1.5, d + 1.05 - t * 0.5 + s * 0.15]
  for (let i = 0; i < 3; i += 1) m.quad(at(cloth[i]!, 1), at(cloth[i + 1]!, 1), at(cloth[i + 1]!, 0), at(cloth[i]!, 0), i === 1 ? paint(0xe8b21c, 'plaster') : red)
}

// --- Real Casino, on Trapería ------------------------------------------------------------------------
const CREAM = paint(0xe4d9bd, 'plaster'), FIELD = paint(0xbfb190, 'plaster'), MARBLE = paint(0x85594c, 'plaster')
export function casino(m: Mason, plan: readonly Point[]): void {
  const eaves = 9.2, attic = 14.2, party = paint(0xb9a98c, 'plaster')
  const street: Skin = {
    wall: paint(0xe2dccf, 'plaster'), trim: paint(0xe9e4d8, 'plaster'), joinery: DARK_WOOD, bay: 4.2, frame: 0.18, bands: true,
    storeys: [{ y: 0, h: 5, sill: 1.4, head: 3.9, w: 1.4 }, { y: 5, h: 4.2, sill: 0.6, head: 3, w: 1.3 }],
    cornice: { h: 0.5, out: 0.4 }, base: { h: 0.9, paint: paint(0x9a938a) }, flood: flood(WARM, 0.35),
  }
  const all = sides(plan), front = all.reduce((best, side) => (side[0][0] + side[1][0] < best[0][0] + best[1][0] ? side : best))
  for (const side of all) {
    if (side === front) continue
    const [ox, oz] = facing(side), length = lengthOf(side)
    // Only the ballroom and the back wing look onto a street; the rest are party walls.
    if ((length > 24 && oz > 0.9 && ox > 0) || length > 40) { facade(m, side[0], side[1], street); continue }
    m.flood = UNLIT
    m.panel(0, m.at(side[0], side[1]), 0, eaves, 0, party)
  }
  m.slab(plan, eaves, ROOF)
  // The block on the street stands a floor above everything behind it.
  const [a, b] = front, block: Point[] = [a, b, [-38.7, -110.7], [-32.6, -112.6], [-34.4, -129.3]]
  m.flood = UNLIT
  for (const side of sides(block)) if (side[0] !== a || side[1] !== b) { const l = m.at(side[0], side[1]); m.panel(0, l, 4, attic, 0, party); m.box(0, l, attic, attic + 0.7, -0.3, 0, party) }
  m.slab(block, attic, paint(0xb5b2a8))
  courtyards(m, eaves)
  casinoFront(m, a, b)
}
/** What the aerial shows behind: the Moorish patio's dome, the glazed gallery, two glass pyramids and the tiled halls. */
function courtyards(m: Mason, eaves: number): void {
  const iron = paint(0xd6d3c8, 'iron'), y = eaves + 0.1
  const halls: readonly (readonly [Four, number, number])[] = [
    [[[-29.4, -143.4], [-26.4, -134.6], [-16.4, -137.4], [-18.6, -146.4]], 0, 1.5],
    [[[-13.2, -147.9], [-5.6, -150.1], [-1.2, -133], [-8.6, -126.6]], 0.2, 1.6],
    [[[-5.6, -150.1], [10.4, -154.8], [14.3, -139.2], [-1.6, -134.2]], 0.2, 2.2],
    [[[-31.6, -118.2], [-28.4, -112.6], [-12, -116.4], [-14.4, -122.9]], 0.1, 1.5],
    [[[-28, -112.6], [-24, -97], [-0.8, -105.2], [-4.4, -118.6]], 1.4, 2.6],
    [[[-1.7, -112.6], [1, -121.4], [16.2, -126], [17.8, -119.2]], 0, 1.5],
  ]
  const plaster = paint(0xb9a98c, 'plaster')
  for (const [ring, up, rise] of halls) {
    if (up) { m.flood = UNLIT; walls(m, ring, eaves, y + up, plaster) }
    roof(m, ring, y + up, rise, TILE, 0, plaster)
  }
  const glazed: readonly (readonly [Four, number, number, number, number, Paint?])[] = [
    // The long gallery, its arm to the north and the three patios beside it.
    [[[-34, -124.6], [-33, -120], [-14.8, -124.4], [-16, -129]], 0.6, 1.5, 12, 0],
    [[[-17.8, -143], [-13.3, -144.2], [-9.2, -127.4], [-13.4, -126.4]], 0.6, 1.4, 10, 0],
    [[[-34.2, -131.4], [-30, -132.8], [-28.4, -126.6], [-32.8, -125.4]], 0.3, 0.7, 4, 0],
    [[[-29.4, -133], [-24.4, -134.4], [-22.8, -128], [-27.8, -126.8]], 0.3, 0.7, 4, 0],
    [[[-23.8, -134.6], [-17.2, -136.4], [-15.6, -129.8], [-22.2, -128.2]], 0.3, 0.7, 4, 0],
    // The two pyramids, the greater one over the court the plan leaves open.
    [[[-14, -121.8], [-11.2, -113.6], [-2, -115.4], [-4.8, -125]], 0.9, 3.4, 8, 0.46, GLAZED],
    [[[-2.9, -132.9], [0.4, -121.7], [15.9, -126.3], [12.6, -137.3]], 0.9, 3.8, 14, 0.3, GLAZED],
  ]
  for (const [ring, up, rise, n, cut, pane = SKYLIGHT] of glazed) {
    m.flood = UNLIT
    walls(m, ring, eaves - 0.4, y + up, iron)
    roof(m, ring, y + up, rise, pane, cut)
    ribs(m, ring, y + up, rise, n, iron, cut)
  }
  // The dome over the Moorish patio breaks through the terrace.
  m.at([-38.4, -119.4], [-37.4, -119.4])
  m.turned(0, 0, 14.1, [[3.2, 0], [3.2, 0.9], [3.35, 0.95], [3.35, 1.1]], iron, 16)
  m.turned(0, 0, 15.2, [[3.15, 0], [2.95, 0.9], [2.35, 1.75], [1.3, 2.35], [0.45, 2.55]], SKYLIGHT, 16)
  m.turned(0, 0, 17.75, [[0.5, 0], [0.5, 0.35], [0.2, 0.6], [0.05, 1.3]], iron, 8)
  for (let k = 0; k < 16; k += 1) {
    const turn = (k / 16) * Math.PI * 2, at = (r: number, h: number, w: number): Spot => [Math.cos(turn + w) * r, 15.2 + h, Math.sin(turn + w) * r]
    const line = [[3.2, 0], [3, 0.9], [2.4, 1.78], [1.35, 2.38], [0.48, 2.58]] as const
    for (let i = 0; i + 1 < line.length; i += 1) m.quad(at(line[i]![0], line[i]![1], 0.02), at(line[i]![0], line[i]![1], -0.02), at(line[i + 1]![0], line[i + 1]![1], -0.03), at(line[i + 1]![0], line[i + 1]![1], 0.03), iron)
  }
}
function casinoFront(m: Mason, a: Point, b: Point): void {
  const L = m.at(a, b), c = L / 2, U = (o: number): number => c + o
  const sash = paint(0x6b3a1e, 'wood'), column = paint(0x2b2f33, 'iron'), brass = paint(0xc79a45, 'plaster'), lamp = paint(0xb88d58, 'glow')
  const low = flood(WHITE, 0.62, [0], 8), high = flood(WHITE, 1.15, [0, 8.45], 8)
  const floor = 8.45, sill = 1.7, head = 6.1

  for (const k of [-1, 1]) {
    const O = (o: number): number => U(k * o), span = (p: number, q: number): [number, number] => k > 0 ? [O(p), O(q)] : [O(q), O(p)]
    m.flood = low
    // Red marble below the great window, with its two cellar lights.
    m.wall(...span(2.8, 7.5), 0, 1.45, 0.22, MARBLE, [4.35, 5.6].map((o): Opening => ({ u: O(o), y0: 0.4, y1: 0.98, w: 0.66, depth: 0.3, back: VOID, joinery: null })))
    for (const o of [4.35, 5.6]) m.surround({ u: O(o), y0: 0.4, y1: 0.98, w: 0.66 }, 0.12, 0.22, 0.05, MARBLE, false)
    m.box(...span(2.8, 7.5), 1.45, sill, -0.12, 0.34, MARBLE)
    // The corner pier: marble to a man's height and more, then a smooth shaft with a hanging basket, and shells under the cornice.
    rusticated(m, ...span(7.45, 9.2), 0, 2.7, 0, 0.42, MARBLE, 0.68)
    m.box(...span(7.42, 9.2), 2.7, 2.95, 0, 0.5, MARBLE)
    m.mould(...span(7.42, 9.2), 2.95, [[0.46, 0], [0.46, 0.22], [0.36, 0.42], [0.26, 0.5], [0, 0.5]], CREAM)
    m.box(...span(7.5, 9.2), 3.45, 7.3, 0, 0.26, FIELD)
    m.ring(O(8.32), 5.95, 0.36, 0.09, 0.26, 0.34, CREAM)
    carve(m, O(8.32) - 0.24, O(8.32) + 0.24, 4.6, 6.7, 0.28, CREAM, 8, 0.13)
    m.mould(...span(7.42, 9.2), 7.25, [[0.26, 0], [0.36, 0.08], [0.32, 0.6], [0.42, 0.7], [0, 0.7]], CREAM)
    for (const [o, r] of [[7.72, 0.2], [8.33, 0.33], [8.94, 0.2]] as const) for (let i = 0; i < 6; i += 1) {
      const t0 = (i / 6) * Math.PI, t1 = ((i + 0.85) / 6) * Math.PI
      m.quad([O(o), 7.36, 0.36], [O(o) + Math.cos(t0) * r, 7.36 + Math.sin(t0) * r * 1.4, 0.44], [O(o) + Math.cos(t1) * r, 7.36 + Math.sin(t1) * r * 1.4, 0.44], [O(o) + Math.cos(t1) * r, 7.36 + Math.sin(t1) * r * 1.4, 0.44], CREAM)
    }

    // The «fishbowl»: a salon in gold behind the glass, a chandelier in each half.
    const [l, r] = span(2.85, 7.45), centre = (l + r) / 2, deep = -3.6, gold = paint(0xdcc67c, 'plaster')
    m.flood = { colour: [1.75, 1.2, 0.5], from: [sill], reach: 7 }
    m.panel(l, r, sill, head, deep, gold)
    m.quad([l, sill, 0], [l, sill, deep], [l, head, deep], [l, head, 0], gold)
    m.quad([r, sill, deep], [r, sill, 0], [r, head, 0], [r, head, deep], gold)
    m.quad([l, head, deep], [r, head, deep], [r, head, 0], [l, head, 0], paint(0xefe6c6, 'plaster'))
    const flat: Spot = [0, 0, 1]
    m.quad([l, sill, 0], [r, sill, 0], [r, sill, deep], [l, sill, deep], paint(0x5a3820, 'wood'), 0.5, 1, [flat, flat, flat, flat])
    for (const [o, w, h, p] of [[0.75, 0.55, 2.5, paint(0x4a2c18, 'wood')], [2.3, 0.7, 2.9, paint(0x8fa29a, 'plaster')], [3.85, 0.55, 2.5, paint(0x4a2c18, 'wood')]] as const) {
      m.panel(l + o - w, l + o + w, sill + (h > 2.6 ? 0.9 : 0), sill + h, deep + 0.04, p)
      m.surround({ u: l + o, y0: sill + (h > 2.6 ? 0.9 : 0), y1: sill + h, w: w * 2 }, 0.1, deep, 0.09, paint(0xf0e2ae, 'plaster'), false)
    }
    for (const s of [-1, 1]) {
      m.turned(centre + s * 1.15, -1.7, 4.35, [[0, 0], [0.22, 0.12], [0.42, 0.36], [0.44, 0.44], [0.12, 0.52], [0.24, 0.66], [0.05, 0.8], [0, 0.95]], paint(0xb98a45, 'glow'), 8)
      m.box(centre + s * 1.15 - 0.015, centre + s * 1.15 + 0.015, 5.2, head, -1.72, -1.69, brass)
      // Armchairs with their backs to the street.
      for (const o of [-0.42, 0.42]) { const u = centre + s * 1.15 + o; m.panel(u - 0.33, u + 0.33, sill, sill + 0.62, -0.9, paint(0x3d1d14, 'wood')); m.quad([u - 0.33, sill + 0.62, -0.9], [u + 0.33, sill + 0.62, -0.9], [u + 0.33, sill + 0.62, -1.1], [u - 0.33, sill + 0.62, -1.1], paint(0x4a261a, 'wood'), 0.5, 1, [flat, flat, flat, flat]) }
    }
    // Joinery: frames, two transoms with their tracery, a brass rail and an iron column in the middle.
    m.flood = flood(WHITE, 0.5, [sill], 7)
    for (const [p, q] of [[l, l + 0.17], [r - 0.17, r], [centre - 0.36, centre - 0.22], [centre + 0.22, centre + 0.36]] as const) m.box(p, q, sill, head, -0.12, 0.05, sash)
    for (const [p, q] of [[sill, sill + 0.14], [3.86, 3.96], [4.42, 4.6], [5.02, 5.18]] as const) m.box(l, r, p, q, -0.1, 0.04, sash)
    for (const [p, q] of [[l + 0.17, centre - 0.36], [centre + 0.36, r - 0.17]] as const) {
      const step = (q - p) / 4
      for (let i = 0; i < 4; i += 1) m.arch(p + (i + 0.5) * step, 4.6, step * 0.44, 0.36, 0.045, -0.05, 0.02, sash, 6)
    }
    m.box(l - 0.1, r + 0.1, 2.36, 2.41, 0.1, 0.15, brass)
    m.turned(centre, 0.1, sill, [[0.24, 0], [0.24, 0.22], [0.15, 0.3], [0.18, 0.7], [0.15, 1.1], [0.12, 1.2], [0.11, 3.6], [0.14, 3.7], [0.24, 4.02], [0.24, 4.4]], column, 10, 0)
    // The carved lintel, and a console at each end of it.
    m.box(l, r, head, 6.95, -0.1, 0.12, sash)
    m.mould(l, r, 6.86, [[0, 0], [0.1, 0.05], [0.1, 0.12], [0, 0.14]], sash, 0.12)
    m.mould(l, r, head - 0.04, [[0, 0], [0.08, 0.04], [0.08, 0.1], [0, 0.12]], sash, 0.12)
    carve(m, l + 0.05, r - 0.05, 6.2, 6.85, 0.12, paint(0x8a5530, 'wood'), 17, 0.12)
    m.flood = low
    for (const o of [2.97, 7.33]) m.mould(O(o) - 0.16, O(o) + 0.16, 5.35, [[0.08, 0], [0.16, 0.25], [0.4, 0.62], [0.42, 0.85], [0, 0.85]], CREAM)
    m.panel(l, r, 6.98, 7.9, 0.02, FIELD)
    m.box(l, r, 6.95, 6.98, -0.1, 0.02, CREAM)
    // The window is a hand narrower than the bay: these close the slit at each side.
    for (const o of [2.76, 7.4]) m.box(...span(o, o + 0.13), sill, 7.9, -0.12, 0.015, FIELD)

    // Door piers, and the lions that carry the balcony.
    rusticated(m, ...span(1.42, 2.85), 0, 1.7, 0, 0.72, MARBLE, 1.7)
    rusticated(m, ...span(1.46, 2.8), 1.7, 4.95, 0, 0.66, CREAM, 0.65)
    m.mould(...span(1.4, 2.88), 4.9, [[0.66, 0], [0.7, 0.08], [0.66, 0.3], [0.82, 0.42], [0.82, 0.55], [0, 0.55]], CREAM)
    m.box(...span(1.42, 2.8), 4.9, 7.9, 0, 0.42, FIELD)
    m.mould(O(2.2) - 0.36, O(2.2) + 0.36, 6.05, [[0.02, 0], [0.24, 0.35], [0.36, 0.75], [0.72, 1.2], [0.8, 1.7], [0, 1.7]], CREAM, 0.42)
    m.relief(O(2.2), 6.85, 0.85, 1.0, 1.02, CREAM, 7)
    carve(m, O(2.2) - 0.14, O(2.2) + 0.14, 5.3, 6.3, 0.5, CREAM, 5, 0.14)
  }

  // The door: iron and coloured glass, and over it an oculus with a crowned head.
  m.flood = low
  const hall = paint(0x55401f, 'glow')
  m.wall(U(-1.5), U(1.5), 0, 7.75, 0.34, FIELD, [{ u: c, y0: 0, y1: 3.7, w: 2.1, depth: 1.1, back: hall, joinery: null }])
  for (const o of [-1.0, -0.42, 0.42, 1.0]) m.box(U(o) - 0.05, U(o) + 0.05, 0, 3.7, -0.7, -0.62, column)
  for (const [y0, y1] of [[0, 0.9], [2.35, 2.5], [3.4, 3.7]] as const) m.box(U(-1.05), U(1.05), y0, y1, -0.7, -0.62, column)
  for (const [i, hex] of [0x54452a, 0x22323f, 0x57461f, 0x3c1d18].entries()) m.arch(c, 2.5, 0.08 + i * 0.085, 0.16 + i * 0.17, 0.075, -0.68, -0.66, paint(hex, 'glow'), 8)
  for (let i = 1; i < 6; i += 1) { const t = (i / 6) * Math.PI; m.quad([c - 0.015, 2.5, -0.65], [c + 0.015, 2.5, -0.65], [c + Math.cos(t) * 0.42 + 0.015, 2.5 + Math.sin(t) * 0.86, -0.65], [c + Math.cos(t) * 0.42 - 0.015, 2.5 + Math.sin(t) * 0.86, -0.65], column) }
  for (const s of [-1, 1]) m.mould(U(s * 0.88) - 0.17, U(s * 0.88) + 0.17, 3.1, [[0, 0], [0.1, 0.1], [0.2, 0.45], [0.24, 0.62], [0, 0.62]], CREAM, 0.34)
  m.disc(c, 4.95, 0.74, 0.37, paint(0x3a2f26, 'glow'))
  for (let i = 0; i < 9; i += 1) { const t = (i / 8) * Math.PI; m.quad([c, 4.95, 0.39], [U(Math.cos(t - 0.05) * 0.72), 4.95 + Math.sin(t - 0.05) * 0.72, 0.39], [U(Math.cos(t + 0.05) * 0.72), 4.95 + Math.sin(t + 0.05) * 0.72, 0.39], [U(Math.cos(t + 0.05) * 0.72), 4.95 + Math.sin(t + 0.05) * 0.72, 0.39], CREAM) }
  m.ring(c, 4.95, 0.74, 0.34, 0.34, 0.5, CREAM)
  m.statue(c, 4.08, 0.62, 1.15, CREAM)
  for (let i = 0; i < 7; i += 1) { const t = ((i + 0.5) / 7) * Math.PI, at = (k: number, e: number): Spot => [c + Math.cos(t + e) * k, 5.02 + Math.sin(t + e) * k, 0.62]; m.quad(at(0.16, -0.2), at(0.42, 0), at(0.42, 0), at(0.16, 0.2), CREAM) }
  carve(m, U(-1.2), U(1.2), 3.8, 4.2, 0.4, CREAM, 12, 0.16)
  m.arch(c, 5.45, 1.32, 1.2, 0.28, 0.34, 0.62, CREAM, 14)
  for (const s of [-1, 1]) m.ring(U(s * 1.42), 5.42, 0.09, 0.1, 0.34, 0.66, CREAM)
  m.relief(c, 7.1, 1.0, 1.15, 0.62, CREAM, 8)
  for (const s of [-1, 1]) carve(m, Math.min(U(s * 0.45), U(s * 1.45)), Math.max(U(s * 0.45), U(s * 1.45)), 6.85, 7.35, 0.42, CREAM, 5, 0.2)

  // First cornice, and the balcony with its pierced parapet.
  m.cornice(0, L, 7.7, 0.75, 0.5, CREAM, 0.08, true)
  m.mould(U(-3.02), U(3.02), 7.72, [[1.0, 0], [1.0, 0.12], [1.12, 0.2], [1.12, 0.34], [1.3, 0.5], [1.34, 0.72], [0, 0.76]], CREAM)
  for (const [p, q, d0, d1] of [[-2.95, 2.95, 1.08, 1.24], [-2.95, -2.79, 0, 1.1], [2.79, 2.95, 0, 1.1]] as const) { m.box(U(p), U(q), floor, floor + 0.12, d0, d1, CREAM); m.box(U(p) - 0.04, U(q) + 0.04, floor + 0.8, floor + 0.98, d0 - 0.04, d1 + 0.05, CREAM) }
  for (const o of [-2.8, -0.95, 0.95, 2.8]) m.box(U(o) - 0.16, U(o) + 0.16, floor + 0.1, floor + 0.82, 1.06, 1.27, CREAM)
  for (const [p, q] of [[-2.64, -1.11], [-0.79, 0.79], [1.11, 2.64]] as const) for (let i = 0; i < 3; i += 1) {
    const u = U(p + ((i + 0.5) * (q - p)) / 3), r = (q - p) / 6 - 0.05
    m.arch(u, floor + 0.46, r, 0.3, 0.06, 1.12, 1.2, CREAM, 6)
    m.arch(u, floor + 0.46, -r, -0.3, -0.06, 1.12, 1.2, CREAM, 6)
    carve(m, u - 0.12, u + 0.12, floor + 0.3, floor + 0.62, 1.14, CREAM, 1, 0.08)
  }
  m.flood = high
  flag(m, c, floor + 0.6, 1.2)

  // The noble floor: five arched windows, a pair at each side of the caryatids.
  const top = 13.15, bays = [[-5.25, 1.18], [-3.35, 1.18], [0, 1.4], [3.35, 1.18], [5.25, 1.18]] as const
  const lights = bays.map(([o, w]): Opening => ({ u: U(o), y0: 9.2, y1: 11.95, w, arch: w / 2, depth: 0.42, back: lamp, joinery: sash }))
  m.wall(0, L, floor, top, 0.06, FIELD, lights)
  for (const o of lights) {
    const spring = o.y1 - o.w / 2, [l, r] = [o.u - o.w / 2, o.u + o.w / 2]
    m.arch(o.u, spring, o.w / 2, o.w / 2, 0.3, 0.06, 0.24, CREAM)
    m.mould(o.u - 0.17, o.u + 0.17, 11.98, [[0.2, 0], [0.34, 0.12], [0.3, 0.5], [0.42, 0.66], [0, 0.72]], CREAM, 0.06)
    carve(m, o.u - 0.2, o.u + 0.2, 12.1, 12.65, 0.4, CREAM, 2, 0.12)
    // Pierced panel under the sill, fretwork in the fanlight.
    m.box(l, r, 9.08, 9.2, 0, 0.2, CREAM)
    carve(m, l + 0.05, r - 0.05, floor + 0.12, 9.05, 0.08, CREAM, 5, 0.09)
    m.box(l, r, spring - 0.32, spring - 0.12, -0.34, -0.2, sash)
    for (let i = 0; i < 4; i += 1) m.arch(l + (i + 0.5) * (o.w / 4), spring - 0.02, 0.09, 0.2, 0.03, -0.32, -0.27, sash, 4)
  }
  // Imposts across every pier.
  for (const [p, q] of [[-7.5, -5.84], [-4.66, -3.94], [-2.76, -0.7], [0.7, 2.76], [3.94, 4.66], [5.84, 7.5]] as const) {
    m.mould(U(p), U(q), 11.05, [[0, 0], [0.12, 0.08], [0.1, 0.2], [0.18, 0.3], [0, 0.32]], CREAM, 0.06)
    m.box(U(p), U(q), floor, 9.2, 0, 0.16, CREAM)
  }
  for (const [p, q] of [[-6.5, -5.75], [-4.65, -3.95], [-1.5, -0.6], [0.6, 1.5], [3.95, 4.65], [5.75, 6.5]] as const) carve(m, U(p), U(q), 12.0, 12.62, 0.06, CREAM, 4, 0.1)
  for (const s of [-1, 1]) {
    const u = U(s * 1.98), pier = (o: number, w: number, y0: number, y1: number, d: number): void => m.box(U(s * o) - w / 2, U(s * o) + w / 2, y0, y1, 0, d, CREAM)
    // A caryatid on a fluted post.
    pier(1.98, 0.62, floor, 10.7, 0.5)
    for (let i = 0; i < 4; i += 1) m.box(u - 0.24 + i * 0.14, u - 0.17 + i * 0.14, 9.5, 10.5, 0.5, 0.53, CREAM)
    pier(1.98, 0.74, 10.7, 10.88, 0.58)
    m.statue(u, 10.88, 0.42, 2.15, CREAM)
    pier(1.98, 0.6, 12.95, top, 0.55)
    // The corner: twin strips with fruit hanging between them.
    pier(8.32, 1.76, floor, 9.25, 0.42)
    m.mould(Math.min(U(s * 7.4), U(s * 9.2)), Math.max(U(s * 7.4), U(s * 9.2)), 9.2, [[0.5, 0], [0.5, 0.12], [0.34, 0.26], [0, 0.26]], CREAM)
    m.box(Math.min(U(s * 7.47), U(s * 9.2)), Math.max(U(s * 7.47), U(s * 9.2)), 9.4, top, 0, 0.2, FIELD)
    for (const o of [7.72, 8.94]) { pier(o, 0.46, 9.45, top - 0.5, 0.36); m.mould(U(s * o) - 0.27, U(s * o) + 0.27, top - 0.55, [[0.36, 0], [0.46, 0.12], [0.4, 0.3], [0.56, 0.5], [0, 0.55]], CREAM) }
    carve(m, U(s * 8.33) - 0.25, U(s * 8.33) + 0.25, 9.7, 12.7, 0.2, CREAM, 11, 0.15)
  }
  // Entablature with its fret, cornice, and a segmental gable over the door.
  m.box(0, L, top, 13.55, 0, 0.42, FIELD)
  for (let u = 0.25; u < L - 0.4; u += 0.46) { m.box(u, u + 0.3, 12.78, 12.84, 0.06, 0.13, CREAM); m.box(u + 0.24, u + 0.3, 12.84, 13.04, 0.06, 0.13, CREAM) }
  m.cornice(0, L, 13.5, 0.85, 0.65, CREAM, 0.36, true)
  m.box(0, L, 14.35, 14.55, -0.5, 0.3, CREAM)
  for (const u of [0.85, L - 0.85]) { m.box(u - 0.85, u + 0.85, 14.35, 15.05, -0.6, 0.5, CREAM); m.cornice(u - 0.9, u + 0.9, 14.95, 0.2, 0.14, CREAM, 0.5) }
  const half = 3.05, rise = 1.15, steps = 12, bow = (t: number): Point => { const o = -half + 2 * half * t; return [U(o), 14.4 + rise * (1 - (o / half) ** 2)] }
  for (let i = 0; i < steps; i += 1) {
    const [ua, ya] = bow(i / steps), [ub, yb] = bow((i + 1) / steps)
    m.quad([ua, 14.35, 0.45], [ub, 14.35, 0.45], [ub, yb, 0.45], [ua, ya, 0.45], CREAM)
    m.quad([ub, 14.35, -0.5], [ua, 14.35, -0.5], [ua, ya, -0.5], [ub, yb, -0.5], CREAM)
    rake(m, ua, ya - 0.02, ub, yb - 0.02, 0.34, -0.5, 1.0, CREAM)
    m.box((ua + ub) / 2 - 0.09, (ua + ub) / 2 + 0.09, Math.min(ya, yb) - 0.2, Math.min(ya, yb), 0.45, 0.8, CREAM)
  }
  m.turned(c, 0.7, 15.5, [[0.3, 0], [0.34, 0.3], [0.16, 0.5], [0.34, 0.85], [0.1, 1.15], [0, 1.3]], CREAM, 8)
}

// --- Palacio Almudí, on the Plano de San Francisco -----------------------------------------------------
export function almudi(m: Mason, plan: readonly Point[]): void {
  const all = sides(plan), front = all.filter((side) => facing(side)[1] > 0.8 && lengthOf(side) > 15)
  // The two halves of the front are one wall to the eye: its bend is a hand's breadth.
  const a = front.reduce((p, [q]) => (q[0] < p[0] ? q : p), front[0]![0]), b = front.reduce((p, [, q]) => (q[0] > p[0] ? q : p), front[0]![1])
  const plaster = paint(0xc9baa0, 'plaster'), top = 13.2
  const plain: Skin = {
    wall: plaster, trim: paint(0xc4b08a), joinery: DARK_WOOD, bay: 5.2, frame: 0.16,
    storeys: [{ y: 0, h: 6, sill: 2.4, head: 4.4, w: 1.3 }, { y: 6, h: 6.3, sill: 1, head: 3.4, w: 1.4 }],
    cornice: { h: 0.6, out: 0.55 }, base: { h: 1.1, paint: paint(0x9d9588) }, flood: flood(WARM, 0.3),
  }
  for (const side of all) {
    if (front.includes(side)) continue
    const [ox, oz] = facing(side)
    // The back looks onto Calle Almudí; the others lean on their neighbours.
    if ((oz < -0.8 && side[0][0] > -384 && lengthOf(side) > 20) || (ox > 0.8 && side[0][0] > -368)) { facade(m, side[0], side[1], plain); continue }
    m.flood = UNLIT
    m.panel(0, m.at(side[0], side[1]), 0, top, 0, plaster)
  }
  m.slab(plan, top - 0.2, TILE)
  roof(m, [a, [-414, 82.3], [-372, 100.8], b], top, 2, TILE, 0.16)
  roof(m, [[-383.9, 81.1], [-389.8, 92.3], [-365, 103.7], [-359.7, 92.7]], top, 1.7, TILE, 0.2)
  // Grey sheet over the old patio.
  const patio: Four = [[-382.3, 91.1], [-370.2, 96.9], [-375.6, 105.5], [-386.9, 99.8]]
  m.flood = UNLIT
  walls(m, patio, top, top + 2.4, plaster)
  roof(m, patio, top + 2.4, 1.1, SHEET)
  almudiFront(m, a, b)
}
function almudiFront(m: Mason, a: Point, b: Point): void {
  const L = m.at(a, b), stone = paint(0xbca680), pale = paint(0xd9c8a4, 'plaster'), wall = paint(0xbfae8d, 'plaster'), white = paint(0xe4dfd3, 'plaster')
  const door = 34.9, seam = 24.6, floor = 6.35, top = 12.45, step = 0.16
  m.flood = flood(WARM, 0.72, [0, floor], 10)
  const pane = (u: number, w: number): Opening => ({ u, y0: floor + 0.4, y1: 10.05, w, depth: 0.45, joinery: DARK_WOOD })
  /** A window of the noble floor: balusters in the opening, a frame, and its hood on two strips when it has a gable. */
  const noble = (o: Opening, gable: boolean, d: number): void => {
    const l = o.u - o.w / 2, r = o.u + o.w / 2
    m.panel(l, r, o.y0 + 0.1, o.y0 + 0.66, d - 0.12, { ...stone, kind: 6 })
    m.box(l, r, o.y0, o.y0 + 0.1, d - 0.25, d + 0.06, pale)
    m.box(l, r, o.y0 + 0.64, o.y0 + 0.76, d - 0.24, d + 0.02, pale)
    m.surround(o, 0.24, d, 0.09, pale, false)
    m.box(l - 0.3, r + 0.3, o.y0 - 0.34, o.y0, d, d + 0.12, pale)
    m.box(l - (gable ? 0.62 : 0.3), r + (gable ? 0.62 : 0.3), 10.3, 10.66, d, d + 0.14, pale)
    if (gable) {
      for (const u of [l - 0.45, r + 0.45]) m.pilaster(u, 0.32, floor + 0.05, 10.62, d, 0.13, pale, 0.42)
      m.cornice(l - 0.75, r + 0.75, 10.62, 0.22, 0.32, pale, d, true)
      m.pediment(l - 0.85, r + 0.85, 10.85, 0.92, d + 0.05, 0.34, pale, pale)
    } else m.cornice(l - 0.42, r + 0.42, 10.62, 0.36, 0.34, pale, d, true)
  }

  // --- The wing in plaster
  const wing = [2, 6.5, 11.5, 16.6, 21.8]
  const small = wing.filter((_, i) => i !== 2).map((u): Opening => ({ u, y0: 2.3, y1: 4.65, w: 1.65, depth: 0.4, joinery: DARK_WOOD }))
  m.wall(0, seam, 1.25, floor, 0, wall, small)
  for (const o of small) m.surround(o, 0.08, 0, 0.03, pale, false)
  m.wall(0, seam, 0, 1.25, 0.07, white, [6.7, 9.9, 13.2, 17.2, 21.3].map((u): Opening => ({ u, y0: 0.04, y1: 1.08, w: 0.85, depth: 0.25, back: DARK_WOOD, joinery: null })))
  m.box(0, seam, 1.25, 1.31, 0, 0.09, white)
  for (const u of [8.3, 14.8, 24.1]) for (const s of [-0.27, 0.27]) m.pilaster(u + s, 0.36, 1.3, 5.5, 0, 0.1, pale, 0.28)
  const upper = wing.map((u) => pane(u, 1.7))
  m.wall(0, seam, floor, top, 0, wall, upper)
  for (const [i, o] of upper.entries()) noble(o, i > 0 && i < 4, 0)
  // The Matrona: a woman who feeds another's child, between two giants with ribbons, under the eagle.
  const w = 11.5, y = 3.55
  m.box(w - 1.55, w + 1.55, 2.2, 2.42, 0, 0.2, stone)
  m.panel(w - 1.5, w + 1.5, 2.42, 5.0, 0.04, paint(0x9c8a68))
  figure(m, w, 2.5, 1.55, 0.05, 0.42, pale, 0, SEATED)
  figure(m, w + 0.3, 3.05, 0.72, 0.26, 0.2, pale, 0.25)
  figure(m, w - 0.34, 2.5, 0.7, 0.24, 0.2, pale, -0.15)
  // Her arms round the child, and the lap that holds the other.
  leaf(m, w + 0.2, 3.32, 0.5, 0.62, 0.16, 0.4, 0.06, pale)
  leaf(m, w - 0.2, 3.2, -0.9, 0.6, 0.16, 0.38, 0.06, pale)
  for (const o of [-0.4, -0.15, 0.12, 0.38]) leaf(m, w + o, 2.78, Math.PI / 2 + o * 0.5, 0.62, 0.14, 0.4, 0.05, pale)
  for (const s of [-1, 1]) {
    figure(m, w + s * 1.28, 2.45, 1.8, 0.05, 0.26, pale, -s * 0.16)
    leaf(m, w + s * 0.98, 3.78, s * -0.5 + (s > 0 ? Math.PI : 0), 0.62, 0.15, 0.24, 0.07, pale)
    // Ribbon, half a pillar with its crown, and a wing of the eagle.
    m.arch(w + s * 0.88, 2.95, -0.3, -0.34, -0.12, 0.05, 0.24, pale, 8)
    m.arch(w + s * 0.98, 3.95, 0.24, 0.26, 0.1, 0.05, 0.22, pale, 6)
    m.box(w + s * 0.66 - 0.09, w + s * 0.66 + 0.09, 2.6, 3.95, 0.04, 0.16, pale)
    m.box(w + s * 0.66 - 0.15, w + s * 0.66 + 0.15, 3.95, 4.12, 0.04, 0.22, pale)
    for (let i = 0; i < 4; i += 1) leaf(m, w + s * (0.34 + i * 0.13), y + 1.12 + i * 0.05, Math.PI / 2 - s * (0.95 - i * 0.16), 0.62, 0.2, 0.06, 0.2, pale)
  }
  leaf(m, w, y + 0.98, 0, 0.75, 0.46, 0.08, 0.32, pale)
  m.box(w - 1.25, w + 1.25, 5.05, 5.7, 0, 0.1, stone)
  m.panel(w - 1.12, w + 1.12, 5.14, 5.61, 0.11, paint(0xb3a07c, 'plaster'))

  // --- The portal and its two windows, all of stone
  const barred = [28.6, 41.2].map((u): Opening => ({ u, y0: 0.95, y1: 3.95, w: 1.8, depth: 0.4, back: VOID, joinery: null }))
  m.wall(seam, L, 0, floor, step, stone, [...barred, { u: door, y0: 0, y1: 5, w: 3.5, arch: 1.75, depth: 0.75, back: paint(0x4d2f20, 'wood'), joinery: null }])
  for (const o of barred) {
    const l = o.u - 0.9, r = o.u + 0.9
    m.railing(l + 0.02, r - 0.02, 0.98, 2.94, step - 0.1, step + 0.1)
    for (const h of [1.7, 2.45, 3.2]) m.box(l, r, h, h + 0.05, step + 0.09, step + 0.13, IRON)
    for (let i = 0; i < 8; i += 1) { const wide = i % 2 ? 0.62 : 0.42, h = 0.7 + i * 0.44; m.box(l - wide, l, h, h + 0.4, step, step + 0.08, stone); m.box(r, r + wide, h, h + 0.4, step, step + 0.08, stone) }
    for (let i = -2; i <= 2; i += 1) m.quad([o.u + i * 0.44 - 0.2, 4.0, step + 0.09], [o.u + i * 0.44 + 0.2, 4.0, step + 0.09], [o.u + i * 0.6 + 0.27, 4.9 + (i ? 0 : 0.1), step + 0.09], [o.u + i * 0.6 - 0.27, 4.9 + (i ? 0 : 0.1), step + 0.09], stone)
  }
  // Voussoirs, spread like a fan to a square head.
  for (let i = 0; i < 13; i += 1) {
    const t0 = ((i + 0.05) / 13) * Math.PI, t1 = ((i + 0.95) / 13) * Math.PI, at = (t: number, out: boolean): Point => {
      const x = Math.cos(t), s = Math.sin(t), reach = out ? Math.min(2.42 / Math.max(0.001, Math.abs(x)), 2.3 / Math.max(0.001, s)) : 1.76
      return [door + x * reach, 3.25 + s * reach]
    }
    const [p, q, r, v] = [at(t1, false), at(t0, false), at(t0, true), at(t1, true)]
    m.quad([...p, step + 0.12], [...q, step + 0.12], [...r, step + 0.12], [...v, step + 0.12], pale)
    m.quad([...p, step - 0.1], [...q, step - 0.1], [...q, step + 0.12], [...p, step + 0.12], pale)
  }
  for (const s of [-1, 1]) {
    rusticated(m, Math.min(door + s * 1.77, door + s * 2.42), Math.max(door + s * 1.77, door + s * 2.42), 0, 3.25, step, step + 0.12, stone, 0.54)
    const u = door + s * 2.95
    m.pilaster(u, 0.95, 0, 5.62, step, 0.2, stone, 0.36)
    // The long red cloths that have hung here in every picture.
    m.box(u - 0.44, u + 0.44, 1.15, 4.75, step + 0.24, step + 0.27, paint(0xa81824, 'plaster'))
  }
  // Studded leaves of the door, with the wicket open.
  for (let i = 0; i < 6; i += 1) for (let j = 0; j < 5; j += 1) {
    const u = door - 1.45 + i * 0.58, h = 0.25 + j * 0.9
    if (Math.hypot(u - door, Math.max(0, h + 0.7 - 3.25)) < 1.62) m.box(u - 0.22, u + 0.22, h, h + 0.72, step - 0.75, step - 0.69, paint(0x5a3826, 'wood'))
  }
  m.panel(door + 0.35, door + 1.25, 0, 2.05, step - 0.67, paint(0x1c150d, 'glow'))
  m.box(door - 0.03, door + 0.03, 0, 4.95, step - 0.74, step - 0.66, VOID)

  // --- String course along the whole front, breaking forward over the door
  m.cornice(0, seam, 5.72, 0.55, 0.42, pale, 0.02, true)
  m.cornice(seam, L, 5.72, 0.55, 0.42, pale, step, true)
  m.box(door - 3.5, door + 3.5, 5.12, 5.74, step, step + 0.3, paint(0x9c8668))
  m.cornice(door - 3.75, door + 3.75, 5.72, 0.62, 0.45, pale, step + 0.24, true)

  // --- Noble floor of the portal: arms of the king between two windows
  const great = [28.6, 41.2].map((u) => pane(u, 1.95))
  m.wall(seam, L, floor, top, step, stone, great)
  for (const o of great) noble(o, true, step)
  for (const s of [-1, 1]) {
    m.pilaster(door + s * 1.72, 0.46, floor + 0.05, 10.62, step, 0.2, pale, 0.5)
    // Half a pediment that breaks to let the arms through.
    const lo = door + s * 3.95, hi = door + s * 2.2
    if (s < 0) rake(m, lo, floor + 0.05, hi, floor + 0.95, 0.24, step, step + 0.62, pale)
    else rake(m, hi, floor + 0.95, lo, floor + 0.05, 0.24, step, step + 0.62, pale)
    m.quad([Math.min(lo, hi), floor, step + 0.4], [Math.max(lo, hi), floor, step + 0.4], [Math.max(lo, hi), floor + (s > 0 ? 0.05 : 0.95), step + 0.4], [Math.min(lo, hi), floor + (s > 0 ? 0.95 : 0.05), step + 0.4], pale)
    m.box(hi - 0.03, hi + 0.03, floor, floor + 1.0, step, step + 0.4, pale)
    // The city's arms, one at each side.
    const u = door + s * 3.15
    m.box(u - 0.42, u + 0.42, 7.75, 7.95, step, step + 0.24, pale)
    m.disc(u, 8.75, 0.42, step + 0.2, stone, 0.5, 12)
    m.ring(u, 8.75, 0.4, 0.12, step, step + 0.24, pale)
    wreath(m, u, 8.75, 0.5, 0.64, 11, step, pale, 0.22)
    leaf(m, u, 9.45, 0, 0.85, 0.42, step, 0.26, pale)
    carve(m, u - 0.24, u + 0.24, 8.5, 9.0, step + 0.2, pale, 2, 0.07)
  }
  m.box(door - 1.98, door + 1.98, 10.3, 10.66, step, step + 0.2, pale)
  m.cornice(door - 2.1, door + 2.1, 10.62, 0.22, 0.32, pale, step + 0.05, true)
  m.pediment(door - 2.2, door + 2.2, 10.85, 1.12, step + 0.1, 0.36, pale, pale)
  m.panel(door - 1.46, door + 1.46, 6.85, 10.28, step + 0.01, paint(0xa28f6b))
  m.panel(door - 0.72, door + 0.72, 8.15, 9.55, step + 0.22, pale)
  for (let i = 0; i < 8; i += 1) {
    const t0 = Math.PI * (1 + i / 8), t1 = Math.PI * (1 + (i + 1) / 8)
    m.quad([door, 8.15, step + 0.22], [door + Math.cos(t0) * 0.72, 8.15 + Math.sin(t0) * 0.75, step + 0.22], [door + Math.cos(t1) * 0.72, 8.15 + Math.sin(t1) * 0.75, step + 0.22], [door + Math.cos(t1) * 0.72, 8.15 + Math.sin(t1) * 0.75, step + 0.22], pale)
  }
  m.box(door - 0.74, door + 0.74, 9.55, 9.72, step, step + 0.32, pale)
  for (let i = 0; i < 7; i += 1) leaf(m, door - 0.66 + i * 0.22, 9.95, Math.PI / 2 - (i - 3) * 0.1, 0.5, 0.24, step + 0.1, 0.2, pale)
  // Quarters: castles and lions, bars and the lamb below.
  for (const [o, h] of [[-0.37, 9.02], [0.37, 9.02], [-0.33, 8.12], [0.33, 8.12]] as const) for (let i = 0; i < 6; i += 1) leaf(m, door + o + ((i % 3) - 1) * 0.19, h + (i < 3 ? 0.17 : -0.17) * (h > 8.5 ? 1.3 : 1), m.random() * 3, 0.32, 0.15, step + 0.22, 0.09, pale)
  m.box(door - 0.72, door + 0.72, 8.46, 8.52, step + 0.22, step + 0.26, pale)
  leaf(m, door, 7.0, 0, 0.6, 0.3, step, 0.2, pale)
  m.box(door - 0.03, door + 0.03, 7.5, 9.55, step + 0.22, step + 0.26, pale)
  // The collar of the Fleece.
  for (let i = 0; i < 15; i += 1) { const t = Math.PI * (0.94 + (i / 14) * 1.12), u = door + Math.cos(t) * 1.08, h = 8.35 + Math.sin(t) * 1.12; m.box(u - 0.11, u + 0.11, h - 0.11, h + 0.11, step, step + 0.16, i % 2 ? pale : stone) }
  m.cornice(0, L, top, 0.85, 0.8, pale, step * 0.5)
  for (const u of [0.35, seam + 0.2]) m.pilaster(u, 0.5, floor, top, u > 1 ? step : 0, 0.1, pale, 0.3)
}

// --- Market of Verónicas --------------------------------------------------------------------------------
const STUCCO = paint(0xe3ddcd, 'plaster'), BRICK = paint(0xa07e60, 'brick'), ASHLAR = paint(0xddd6c4), SOCLE = paint(0xa9957c)
export function veronicas(m: Mason, plan: readonly Point[]): void {
  for (const side of sides(plan)) if (lengthOf(side) < 30) marketGable(m, side[0], side[1]); else marketSide(m, side[0], side[1])
  // Two long slopes of sheet, and the raised lantern that airs the stalls.
  const long = sides(plan).filter((side) => lengthOf(side) > 30), [[a, b], [c, d]] = [long[0]!, long[1]!]
  const width = lengthOf([b, c]), length = lengthOf([a, b]), out: Point = [(b[0] - c[0]) / width, (b[1] - c[1]) / width], run: Point = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  const axis = mid(a, d), at = (s: number, o: number): Point => [axis[0] + run[0] * s + out[0] * o, axis[1] + run[1] * s + out[1] * o]
  const half = width / 2, lantern = 2.7, eaves = 7.1, foot = 9.2, head = 10.35, ends = [4.2, length - 4.2] as const, cream = paint(0xcfcbb8, 'plaster'), green = paint(0x3f5148, 'iron')
  m.at([0, 0], [1, 0])
  m.flood = UNLIT
  for (const s of [-1, 1]) {
    plane(m, lift(at(0.3, s * half), eaves), lift(at(length - 0.3, s * half), eaves), lift(at(length - 0.3, s * lantern), foot), lift(at(0.3, s * lantern), foot), SHEET)
    // Beyond the lantern the slopes go on to the ridge.
    for (const [p, q] of [[0.3, ends[0]], [ends[1], length - 0.3]] as const) plane(m, lift(at(p, s * lantern), foot), lift(at(q, s * lantern), foot), lift(at(q, 0), foot + 0.75), lift(at(p, 0), foot + 0.75), SHEET)
    plane(m, lift(at(ends[0] - 0.5, s * (lantern + 0.5)), head - 0.12), lift(at(ends[1] + 0.5, s * (lantern + 0.5)), head - 0.12), lift(at(ends[1] + 0.5, 0), head + 0.75), lift(at(ends[0] - 0.5, 0), head + 0.75), SHEET)
  }
  for (const [p, q] of [[at(ends[0], lantern), at(ends[1], lantern)], [at(ends[1], lantern), at(ends[1], -lantern)], [at(ends[1], -lantern), at(ends[0], -lantern)], [at(ends[0], -lantern), at(ends[0], lantern)]] as const) {
    const l = m.at(p, q), n = Math.round(l / 1.3), short = l < 10
    m.panel(0, l, foot - 0.3, head, 0, cream)
    // Louvres with a line of light between the sheets.
    m.panel(0.2, l - 0.2, foot + 0.75, head - 0.12, 0.02, paint(0x3c3324, 'glow'))
    for (let i = 0; i <= n; i += 1) m.box((i * l) / n - 0.05, (i * l) / n + 0.05, foot - 0.2, head, 0, 0.07, i % 4 ? cream : green)
    if (short) m.quad([0, head, 0], [l, head, 0], [l / 2, head + 0.75, 0], [l / 2, head + 0.75, 0], cream)
  }
}
/** What crowns every pier: a bracketed block, a cap, a tapering foot and an artichoke. */
function pinnacle(m: Mason, u: number, d: number, y: number, r: number, h: number): void {
  taper(m, u, d, y, y + h * 0.27, r * 1.04, r * 1.04, STUCCO)
  for (const s of [-1, 1]) m.mould(u + s * r * 0.72 - 0.13, u + s * r * 0.72 + 0.13, y + h * 0.1, [[0, 0], [0.12, 0.1], [0.3, h * 0.17], [0, h * 0.17]], STUCCO, d + r * 1.04)
  m.disc(u, y + h * 0.15, r * 0.3, d + r * 1.04 + 0.05, STUCCO, 0.5, 12)
  taper(m, u, d, y + h * 0.27, y + h * 0.33, r * 1.3, r * 1.45, STUCCO)
  taper(m, u, d, y + h * 0.33, y + h * 0.4, r * 1.45, r * 0.95, STUCCO)
  taper(m, u, d, y + h * 0.4, y + h * 0.62, r * 0.9, r * 0.62, STUCCO)
  taper(m, u, d, y + h * 0.62, y + h * 0.67, r * 0.86, r * 0.8, STUCCO)
  m.turned(u, d, y + h * 0.67, [[r * 0.5, 0], [r * 0.24, h * 0.06], [r * 0.36, h * 0.13], [r * 0.2, h * 0.2], [r * 0.26, h * 0.23], [r * 0.08, h * 0.29], [0, h * 0.33]], STUCCO, 7)
}
function marketGable(m: Mason, a: Point, b: Point): void {
  const L = m.at(a, b), c = L / 2, corner = 1.2, inner = 2.3, outer = 3.3, low = 7.55, high = 9.35, shoulder = 9.75
  m.flood = flood(WHITE, 0.62, [0], 10)
  // The great arch, its iron blind and the hall behind it.
  const spring = 5.75, arch: Opening = { u: c, y0: 0, y1: spring + 2.15, w: 3.9, arch: 2.15, depth: 0.9, back: paint(0x17120c, 'glow'), joinery: null }
  m.wall(c - inner, c + inner, 0, shoulder, 0, BRICK, [arch])
  // The aisle goes down the hall between its stalls, each with a lit strip over the counter.
  beyond(m, c - 1.95, c + 1.95, 0, spring, -0.88, 0.2, [0x3b3122, 0x231a10, 0x17120c, 0x4a3b24])
  for (const s of [-1, 1]) for (const [k0, k1] of [[0.92, 0.66], [0.62, 0.46], [0.43, 0.33], [0.31, 0.24]] as const) for (const [y0, y1, hex] of [[0.15, 1.1, 0x4f3a22], [1.2, 2.1, 0x7a6034]] as const) {
    const at = (k: number, y: number): Spot => [c + s * 1.95 * k, 1.5 + (y - 1.5) * k, -0.87], p = paint(hex, 'glow')
    if (s > 0) m.quad(at(k1, y0), at(k0, y0), at(k0, y1), at(k1, y1), p)
    else m.quad(at(k0, y0), at(k1, y0), at(k1, y1), at(k0, y1), p)
  }
  for (let y = 0.3; y < 7.7; y += 0.24) {
    const w = y < spring ? 1.95 : 1.95 * Math.sqrt(Math.max(0, 1 - ((y - spring) / 2.15) ** 2))
    if (y > 2.6 || Math.round(y / 0.24) % 6 === 0) m.panel(c - w, c + w, y, y + (y > spring ? 0.11 : 0.09), -0.3, IRON)
  }
  for (const o of [-1.3, -0.65, 0, 0.65, 1.3]) m.box(c + o - 0.03, c + o + 0.03, 0, spring + 1.4, -0.34, -0.28, IRON)
  m.arch(c, spring - 0.55, 1.75, 0.35, 0.09, -0.3, -0.16, paint(0x6f7478, 'iron'), 10)
  m.box(c - 1.95, c + 1.95, spring - 0.6, spring - 0.5, -0.3, -0.16, paint(0x6f7478, 'iron'))
  for (const s of [-1, 1]) {
    const at = (p: number, q: number): [number, number] => s > 0 ? [c + p, c + q] : [c - q, c - p]
    m.box(...at(1.95, 2.32), 0, spring - 0.35, 0, 0.16, STUCCO)
    m.mould(...at(1.9, 2.42), spring - 0.4, [[0.16, 0], [0.28, 0.1], [0.24, 0.28], [0.34, 0.4], [0, 0.42]], STUCCO)
    // Piers: white blocks below, brick above.
    m.box(...at(inner, outer), 5.1, 9.5, -0.5, 0.3, BRICK)
    rusticated(m, ...at(inner - 0.02, outer + 0.03), 1.05, 5.1, 0, 0.36, STUCCO, 0.5)
    m.box(...at(c - corner, c), 4.6, 7.3, -0.5, 0.28, BRICK)
    rusticated(m, ...at(c - corner - 0.03, c + 0.03), 1.05, 4.6, -0.9, 0.34, STUCCO, 0.5)
    m.box(...at(inner - 0.05, c + 0.05), 0, 1.05, 0, 0.42, SOCLE)
    pinnacle(m, c + s * (outer + inner) / 2, -0.2, 9.45, 0.52, 3.1)
    pinnacle(m, c + s * (c - corner / 2), -0.3, 7.25, 0.62, 3.6)

    // The wing: brick under a raking coping, four slits between five little columns.
    const [l, r] = at(outer, c - corner), slits: Opening[] = [], pitch = 0.98, w = (l + r) / 2
    for (let i = 0; i < 4; i += 1) slits.push({ u: w + (i - 1.5) * pitch, y0: 4.85, y1: 6.75, w: 0.62, arch: 0.31, depth: 0.32, back: VOID, joinery: null })
    m.wall(l, r, 1.05, low, 0, BRICK, slits)
    const [yl, yr] = s > 0 ? [high, low] : [low, high]
    if (s > 0) m.quad([l, low, 0], [r, low, 0], [l, yl, 0], [l, yl, 0], BRICK)
    else m.quad([r, low, 0], [r, yr, 0], [l, low, 0], [l, low, 0], BRICK)
    rake(m, l, yl - 0.5, r, yr - 0.5, 0.2, 0, 0.14, STUCCO)
    rake(m, l, yl - 0.3, r, yr - 0.3, 0.42, -0.6, 0.34, STUCCO)
    m.box(w - 2.05, w + 2.05, 4.62, 4.85, 0, 0.2, STUCCO)
    for (const o of slits) {
      m.arch(o.u, 6.44, 0.31, 0.31, 0.24, 0, 0.03, paint(0x8d6546, 'brick'), 5)
      for (let i = 0; i < 6; i += 1) m.panel(o.u - 0.31, o.u + 0.31, 4.95 + i * 0.3, 5.12 + i * 0.3, -0.26, paint(0x6e7274, 'iron'))
    }
    for (let i = 0; i < 5; i += 1) {
      const u = w + (i - 2) * pitch, end = i === 0 || i === 4
      m.box(u - 0.16, u + 0.16, 4.25, 4.95, 0, 0.3, STUCCO)
      m.turned(u, 0.15, 4.95, [[0.14, 0], [0.105, 0.12], [0.095, 1.12], [0.15, 1.24]], STUCCO, 6)
      m.box(u - 0.17, u + 0.17, 6.19, 6.36, 0, 0.32, STUCCO)
      m.box(u - 0.14, u + 0.14, 6.36, end ? 6.95 : 7.05, 0, 0.22, STUCCO)
      if (!end) { m.disc(u, 7.27, 0.23, 0.26, STUCCO, 0.5, 12); m.box(u - 0.16, u + 0.16, 7.11, 7.43, 0, 0.24, STUCCO) }
    }
  }
  m.arch(c, spring, 1.95, 2.15, 0.42, 0, 0.18, STUCCO, 16)
  m.arch(c, spring, 2.2, 2.4, 0.17, 0, 0.26, STUCCO, 16)
  // Shoulders in two steps, and the arms of the city between them under their own little gable.
  m.box(c - inner - 0.05, c + inner + 0.05, 9.7, 9.95, -0.5, 0.2, STUCCO)
  for (const s of [-1, 1]) { m.box(c + s * 1.95 - 0.42, c + s * 1.95 + 0.42, 9.95, 10.2, -0.45, 0.16, STUCCO); m.box(c + s * 1.4 - 0.45, c + s * 1.4 + 0.45, 9.95, 10.65, -0.45, 0.16, STUCCO) }
  m.box(c - 1.1, c + 1.1, 8.75, 10.75, -0.5, 0.26, STUCCO)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) m.box(c + s * 0.86 - 0.17 + i * 0.13, c + s * 0.86 - 0.09 + i * 0.13, 8.95, 10.55, 0.26, 0.34, STUCCO)
    m.box(c + s * 0.86 - 0.24, c + s * 0.86 + 0.24, 8.7, 8.92, 0.2, 0.4, STUCCO)
    m.disc(c + s * 0.62, 8.5, 0.21, 0.4, STUCCO, 0.5, 12)
  }
  m.box(c - 0.2, c + 0.2, 8.05, 8.75, 0.1, 0.46, STUCCO)
  for (let i = 0; i < 8; i += 1) { const t = Math.PI * (1.02 + (i / 7) * 0.96); leaf(m, c + Math.cos(t) * 0.34, 10.05 + Math.sin(t) * 0.3, t + 1.5, 0.34, 0.2, 0.28, 0.16, STUCCO) }
  figure(m, c, 8.98, 1.0, 0.27, 0.16, STUCCO, 0, [[0, 0, 0], [0, 0.2, 0.18], [0, 0.32, 0.5], [0, 0.34, 0.9], [0, 0.2, 1]])
  for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) leaf(m, c + s * (0.4 - i * 0.05), 9.15 + i * 0.36, Math.PI / 2 + s * 0.5, 0.42, 0.18, 0.28, 0.13, STUCCO)
  for (const o of [-1.05, -0.62, -0.2, 0.2, 0.62, 1.05]) m.mould(c + o - 0.1, c + o + 0.1, 10.68, [[0, 0], [0.12, 0.08], [0.34, 0.3], [0, 0.3]], STUCCO, 0.26)
  m.box(c - 1.4, c + 1.4, 10.98, 11.2, -0.6, 0.72, STUCCO)
  m.pediment(c - 1.4, c + 1.4, 11.2, 0.55, 0.5, 0.24, STUCCO, STUCCO)
  taper(m, c, 0, 11.2, 11.9, 0.6, 0.6, STUCCO)
  taper(m, c, 0, 11.75, 12.35, 0.5, 0.36, STUCCO)
  taper(m, c, 0, 12.35, 12.55, 0.42, 0.54, STUCCO)
  m.turned(c, 0, 12.55, [[0.3, 0], [0.2, 0.12], [0.27, 0.3], [0.13, 0.5], [0.16, 0.6], [0.05, 0.85], [0, 1.15]], STUCCO, 7)
}
function marketSide(m: Mason, a: Point, b: Point): void {
  const L = m.at(a, b), n = 21, bay = L / n, spring = 4.35, r = 1.85, wall = 6.75
  m.flood = flood(WHITE, 0.5, [0], 9)
  const slat = paint(0xcac6b6, 'plaster')
  const arches = Array.from({ length: n }, (_, i): Opening => ({ u: (i + 0.5) * bay, y0: 3.15, y1: spring + r, w: r * 2, arch: r, depth: 0.28, joinery: null }))
  m.wall(0, L, 1.05, wall, 0, BRICK, arches)
  m.box(0, L, 0, 1.05, 0, 0.12, SOCLE)
  m.cornice(0, L, wall - 0.05, 0.5, 0.36, STUCCO)
  for (const { u } of arches) {
    m.arch(u, spring, r, r, 0.32, 0, 0.12, STUCCO, 8)
    m.box(u - r - 0.3, u + r + 0.3, 2.98, 3.15, 0, 0.16, STUCCO)
    // Tin louvres to the spring of the arch and a little over it, glass above.
    m.box(u - r, u + r, 3.15, spring + 0.2, -0.27, -0.2, slat)
    for (let k = 0; k < 4; k += 1) m.panel(u - r, u + r, 3.32 + k * 0.28, 3.42 + k * 0.28, -0.19, paint(0x5d5a50, 'plaster'))
    for (const o of [-1.1, -0.37, 0.37, 1.1]) m.panel(u + o - 0.045, u + o + 0.045, 3.15, spring + Math.sqrt(r * r - o * o), -0.17, slat)
  }
  for (let i = 1; i < n; i += 1) {
    const u = i * bay
    m.box(u - 0.4, u + 0.4, 1.05, 4.6, 0, 0.26, ASHLAR)
    m.box(u - 0.37, u + 0.37, 4.6, wall, 0, 0.22, BRICK)
    taper(m, u, 0, wall, wall + 0.42, 0.44, 0.44, STUCCO)
    taper(m, u, 0, wall + 0.42, wall + 0.6, 0.6, 0.52, STUCCO)
    m.turned(u, 0, wall + 0.6, [[0.46, 0], [0.4, 0.32], [0.12, 0.54], [0.13, 0.7], [0, 0.85]], STUCCO, 6)
  }
}

// --- Teatro Circo ------------------------------------------------------------------------------------------
export function circo(m: Mason, plan: readonly Point[]): void {
  const brick = paint(0xc2a076, 'brick'), pine = paint(0x966a40, 'wood'), seam = paint(0x4a2812, 'wood'), eaves = 12.2, apron = paint(0xa98660, 'brick')
  const light = flood(WHITE, 0.55, [0], 11)
  /** Boards laid flat across a blind opening, under an arch of brick on edge. */
  const boarded = (o: Opening): void => {
    const top = o.y1 - (o.arch ?? 0), half = (y: number): number => y <= top ? o.w / 2 : (o.w / 2) * Math.sqrt(Math.max(0, 1 - ((y - top) / (o.arch ?? 1)) ** 2))
    for (let y = o.y0 + 0.28; y < o.y1 - 0.08; y += 0.28) m.panel(o.u - half(y), o.u + half(y), y, y + 0.022, -0.215, seam)
    if (o.y1 - o.y0 > 5) { m.panel(o.u - 0.68, o.u - 0.655, 1.9, 3.2, -0.214, seam); m.panel(o.u + 0.655, o.u + 0.68, 1.9, 3.2, -0.214, seam) }
    m.arch(o.u, top, o.w / 2, o.arch ?? 0, 0.24, 0, 0.025, apron, 10)
  }
  const hole = (u: number, y0: number, y1: number, w: number, arch: number): Opening => ({ u, y0, y1, w, arch, depth: 0.22, back: pine, joinery: null })
  const heart: Point = [28.6, -417.4], ring = 4.3, drum = 17
  for (const side of sides(plan)) {
    const [a, b] = side, length = m.at(a, b), [ox] = facing(side)
    m.flood = light
    // Three faces look onto the lane; the others hide behind the houses that grew round them.
    const lane = ox < -0.6
    if (!lane) m.panel(0, length, 0, eaves, 0, brick)
    else {
      const gate = length / 2, holes: Opening[] = [hole(gate, 0.12, 9.2, 2.6, 1.3)]
      for (const u of [1.75, length - 1.75]) holes.push(hole(u, 0.3, 2.55, 1.25, 0.16), hole(u, 3.3, 5.5, 1.3, 0.2), hole(u, 6.2, 8.2, 1.25, 0.18), hole(u, 9.2, 11.2, 1.1, 0.12))
      const pair = [hole(gate - 0.76, 9.95, 11.3, 1.05, 0.1), hole(gate + 0.76, 9.95, 11.3, 1.05, 0.1)]
      // Openings stand one over another, so the wall goes up in columns: a hole, and brick between it and the next.
      const columns = [holes.filter((o) => o.u < gate), [holes[0]!], holes.filter((o) => o.u > gate)] as const
      let from = 0
      for (const stack of columns) {
        const { u, w } = stack.reduce((p, q) => (q.w > p.w ? q : p)), l = u - w / 2, r = u + w / 2
        let y = 0
        m.panel(from, l, 0, from ? 9.6 : eaves, 0, brick)
        for (const o of stack) { m.panel(l, r, y, o.y0, 0, brick); m.panel(l, o.u - o.w / 2, o.y0, o.y1, 0, brick); m.panel(o.u + o.w / 2, r, o.y0, o.y1, 0, brick); m.wall(o.u - o.w / 2, o.u + o.w / 2, o.y0, o.y1, 0, brick, [o]); y = o.y1 }
        m.panel(l, r, y, stack.length > 1 ? eaves : 9.6, 0, brick)
        from = r
      }
      m.panel(from, length, 0, eaves, 0, brick)
      const [p, q] = [1.75 + 0.65, length - 1.75 - 0.65]
      m.panel(p, q, 9.6, 9.95, 0, brick)
      m.panel(p, q, 11.3, eaves, 0, brick)
      m.panel(p, pair[0]!.u - 0.525, 9.95, 11.3, 0, brick)
      m.panel(pair[1]!.u + 0.525, q, 9.95, 11.3, 0, brick)
      m.wall(pair[0]!.u - 0.525, pair[1]!.u + 0.525, 9.95, 11.3, 0, brick, pair)
      for (const o of [...holes, ...pair]) boarded(o)
    }
    // Corbelled eaves, and the slope up to the lantern.
    m.mould(-0.05, length + 0.05, eaves - 0.42, [[0, 0], [0.1, 0.06], [0.1, 0.16], [0.2, 0.2], [0.2, 0.32], [0.42, 0.42], [0.42, 0.5], [0, 0.5]], apron)
    m.at([0, 0], [1, 0])
    m.flood = UNLIT
    const inner = (p: Point): Point => { const l = lengthOf([heart, p]); return [heart[0] + ((p[0] - heart[0]) / l) * ring, heart[1] + ((p[1] - heart[1]) / l) * ring] }
    const lip = (p: Point): Point => { const l = lengthOf([heart, p]); return [p[0] + ((p[0] - heart[0]) / l) * 0.45, p[1] + ((p[1] - heart[1]) / l) * 0.45] }
    const parts = Math.max(1, Math.round(length / 6))
    for (let i = 0; i < parts; i += 1) {
      const p = mid(a, b, i / parts), q = mid(a, b, (i + 1) / parts)
      plane(m, lift(lip(p), eaves + 0.05), lift(lip(q), eaves + 0.05), lift(inner(q), drum), lift(inner(p), drum), TILE)
      if (i) continue
      // A hip where two slopes meet.
      const [e, f] = [lip(p), inner(p)], t = 0.16, turn: Point = [-(f[1] - e[1]) / lengthOf([e, f]) * t, ((f[0] - e[0]) / lengthOf([e, f])) * t]
      plane(m, [e[0] - turn[0], eaves + 0.14, e[1] - turn[1]], [e[0] + turn[0], eaves + 0.14, e[1] + turn[1]], [f[0] + turn[0], drum + 0.1, f[1] + turn[1]], [f[0] - turn[0], drum + 0.1, f[1] - turn[1]], paint(0x7e4532, 'plaster'))
    }
  }
  // What was added against its south-west side: a smooth wall that turns, and grey sheet on the lane.
  const annexe: readonly Point[] = [[14.2, -406.6], [10, -404.1], [10.1, -398.35], [19, -398.35], [16.6, -402.4]], grey = paint(0x6b6a68, 'plaster')
  m.flood = flood(WHITE, 0.3, [0], 9)
  let turned = m.at(annexe[0]!, annexe[1]!)
  m.panel(0, turned, 0, 11.6, 0, paint(0xa88a66, 'plaster'))
  for (const y of [4.6, 9.2]) m.panel(turned / 2 - 0.15, turned / 2 + 0.15, y, y + 1.3, 0.01, VOID)
  turned = m.at(annexe[1]!, annexe[2]!)
  m.panel(0, turned, 0, 11.6, 0, grey)
  for (let u = 0.6; u < turned; u += 0.6) m.panel(u - 0.015, u + 0.015, 0, 11.6, 0.012, VOID)
  m.slab(annexe, 11.6, ROOF)
  // The lantern over the ring: louvres all round and a tent of tile.
  m.at(heart, [heart[0] + 1, heart[1]])
  m.flood = UNLIT
  const twelve = 12, post = paint(0x5a4636, 'wood')
  m.turned(0, 0, drum - 0.9, [[ring + 0.1, 0], [ring + 0.1, 1.3]], paint(0xb89066, 'plaster'), twelve, 0.0001)
  m.turned(0, 0, drum + 0.4, [[ring - 0.1, 0], [ring - 0.1, 1.5]], paint(0x3c2a18, 'glow'), twelve, 0.0001)
  for (let k = 0; k < twelve; k += 1) for (let i = 0; i < 4; i += 1) {
    const t = ((k + i / 4) / twelve) * Math.PI * 2, r = (ring + 0.02) * (i ? Math.cos(Math.PI / twelve) / Math.cos(((i / 4) * 2 - 1) * (Math.PI / twelve)) : 1)
    m.turned(Math.cos(t) * r, Math.sin(t) * r, drum + 0.4, [[i ? 0.05 : 0.13, 0], [i ? 0.05 : 0.13, 1.5]], post, 4)
  }
  m.turned(0, 0, drum + 1.9, [[ring + 0.1, 0], [ring + 0.6, 0.08], [ring + 0.6, 0.2]], post, twelve, 0.0001)
  m.turned(0, 0, drum + 2.1, [[ring + 0.6, 0], [0.35, 1.9]], TILE, twelve, 0.0001)
  m.turned(0, 0, drum + 4, [[0.4, 0], [0.3, 0.3], [0.12, 0.45], [0.05, 1.5], [0, 1.6]], IRON, 7)
  entrance(m)
}
/** The way in is not on its own lot: a black front with a red canopy, under the flats of Calle Enrique Villar. */
function entrance(m: Mason): void {
  // Clear of the wall behind, which is the city's, and low enough to pass under its balconies.
  const L = m.at([23.1, -380.65], [35.55, -380.8]), d = 0.5, top = 3.95, black = paint(0x17181a, 'plaster'), red = paint(0xb81c18, 'plaster')
  m.flood = flood(WHITE, 0.6, [0], 6)
  const doors = [[2.45, 5.95], [7.75, 10.85]] as const
  m.wall(0, L, 0, top, d, black, doors.map(([p, q]): Opening => ({ u: (p + q) / 2, y0: 0.02, y1: 2.9, w: q - p, depth: 0.26, back: paint(0x2a120a, 'glow'), joinery: null })))
  for (const u of [0, L]) m.box(u - 0.02, u + 0.02, 0, top, 0, d, black)
  m.quad([0, top, d], [L, top, d], [L, top, 0], [0, top, 0], black)
  for (const [p, q] of doors) {
    beyond(m, p, q, 0.02, 2.9, d - 0.25, 0.55, [0x33211a, 0x421a10, 0x54301c, 0x5c2a16])
    for (let i = 0; i <= 4; i += 1) { const u = p + ((q - p) * i) / 4; m.box(u - 0.035, u + 0.035, 0, 2.9, d - 0.15, d - 0.04, black) }
    m.box(p, q, 2.2, 2.28, d - 0.15, d - 0.04, black)
    m.box(p, q, 0, 0.14, d - 0.15, d - 0.04, black)
    for (const t of [0.12, 0.38, 0.62, 0.88]) m.turned(p + (q - p) * t, d - 0.09, 2.42, [[0, 0], [0.1, 0.07], [0.1, 0.17], [0, 0.24]], paint(0xe8c890, 'glow'), 7)
  }
  // Blank squares where the letters are, a lit board between the doors and a poster at each end.
  for (let i = 0, u = 2.5; i < 17; i += 1) { if (i === 6 || i === 11) u += 0.18; m.box(u, u + 0.36, 3.12, 3.54, d, d + 0.05, paint(0x7a1512, 'glow')); u += 0.4 }
  m.box(6.2, 7.5, 0.1, 2.9, d, d + 0.05, paint(0x5a5c5c, 'glow'))
  m.panel(0.25, 2.1, 0.8, 3.4, d + 0.02, paint(0x8e2a20, 'plaster'))
  m.panel(11.05, L - 0.2, 0.6, 3.5, d + 0.02, paint(0x2f6a70, 'plaster'))
  const deep = d + 1.1
  m.quad([-0.1, 3.8, d], [L + 0.1, 3.8, d], [L + 0.1, 3.96, deep], [-0.1, 3.96, deep], paint(0x6a1210, 'glow'))
  m.quad([-0.1, 3.86, d], [L + 0.1, 3.86, d], [L + 0.1, 4.0, deep], [-0.1, 4.0, deep], red)
  m.box(-0.1, L + 0.1, 3.92, 4.06, deep - 0.03, deep, red)
}
