/**
 * The parish churches of the old town and El Carmen, each with its own front
 * and towers. Measured on their plans, the aerial survey and frontal
 * photographs, and drawn in their own axes: `u` along the front from its left
 * end as seen from the street, `b` back from it.
 */
import { type Flood, GLASS, IRON, type Mason, type Opening, paint, type Paint, type Point, sides } from './mason'

type Rect = readonly [u0: number, u1: number, b0: number, b1: number]
type Local = readonly [number, number, number]

const TILE = paint(0x9c7350, 'tile'), BLUE = paint(0x3c5c94, 'tile'), RIB = paint(0xd9d3c4)
const VOID = paint(0x0b0a0a, 'plaster'), WOOD = paint(0x4a2a1a, 'wood'), OAK = paint(0x43261a, 'wood'), BRONZE = paint(0x5b4a2c, 'plaster')
const LEAD = paint(0x8d9296, 'plaster'), CLOCK = paint(0xf2eede, 'glow')

const lamp = (power: number, from: readonly number[] = [0], reach = 9, white = 0): Flood =>
  ({ colour: [power, power * (0.73 + 0.14 * white), power * (0.44 + 0.27 * white)], from, reach })

// --- The ground a church stands on -----------------------------------------------------------------
interface Ground { m: Mason; length: number; put: (u: number, b: number) => Point; local: (p: Point) => Point }

function axes(m: Mason, a: Point, z: Point): Ground {
  const length = Math.hypot(z[0] - a[0], z[1] - a[1]), ux = (z[0] - a[0]) / length, uz = (z[1] - a[1]) / length
  return {
    m, length,
    put: (u, b) => [a[0] + ux * u + uz * b, a[1] + uz * u - ux * b],
    local: (p) => [(p[0] - a[0]) * ux + (p[1] - a[1]) * uz, (p[0] - a[0]) * uz - (p[1] - a[1]) * ux],
  }
}
/** Its front is the side of the plan that runs from `a` to `z`, more or less. */
function ground(m: Mason, plan: readonly Point[], a: Point, z: Point): Ground {
  const off = ([p, q]: readonly [Point, Point]): number => Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(q[0] - z[0], q[1] - z[1])
  return axes(m, ...sides(plan).reduce((best, side) => (off(side) < off(best) ? side : best)))
}
const front = (g: Ground, b = 0): number => g.m.at(g.put(0, b), g.put(g.length, b))

// --- Pieces ---------------------------------------------------------------------------------------
/** The four walls of a block: front, right, back and left. */
function faces(g: Ground, [u0, u1, b0, b1]: Rect, draw: (length: number, side: number) => void): void {
  const c = [g.put(u0, b0), g.put(u1, b0), g.put(u1, b1), g.put(u0, b1)] as const
  for (let i = 0; i < 4; i += 1) draw(g.m.at(c[i]!, c[(i + 1) % 4]!), i)
}
/** The same for a round or many-sided one, with a side to the street. */
function turns(g: Ground, u: number, b: number, r: number, n: number, draw: (length: number, side: number) => void): void {
  const at = (k: number): Point => { const a = (k / n) * Math.PI * 2; return g.put(u + Math.sin(a) * r, b - Math.cos(a) * r) }
  for (let i = 0; i < n; i += 1) draw(g.m.at(at(i - 0.5), at(i + 0.5)), i)
}
/** Any slope of a roof, by its corners in (u, b, y). */
function sheet(g: Ground, corners: readonly [Local, Local, Local, Local], p: Paint): void {
  front(g)
  const [a, b, c, d] = corners.map(([u, back, y]): Local => [u, y, -back]) as [Local, Local, Local, Local]
  const up = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0
  if (up) g.m.quad(a, b, c, d, p)
  else g.m.quad(d, c, b, a, p)
}
/** A round-headed light too high up to be worth hollowing out of its wall. */
function light(m: Mason, u: number, y0: number, y1: number, w: number, p: Paint, tone = 0.4, d = 0.03): void {
  const h = w / 2, at = (i: number): Local => { const a = (i / 8) * Math.PI; return [u + Math.cos(a) * h, y1 - h + Math.sin(a) * h, d] }
  m.panel(u - h, u + h, y0, y1 - h, d, p, tone)
  for (let i = 0; i < 8; i += 2) m.quad([u, y1 - h, d], at(i), at(i + 1), at(i + 2), p, tone)
}
/** A painted band round a window, flush with the wall. */
function border(m: Mason, o: Opening, w: number, p: Paint): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2
  for (const [a, b, y0, y1] of [[l - w, l, o.y0 - w, o.y1 + w], [r, r + w, o.y0 - w, o.y1 + w], [l, r, o.y1, o.y1 + w], [l, r, o.y0 - w, o.y0]] as const) m.panel(a, b, y0, y1, 0.04, p)
}
/** Brick corbels and a lip of tiles. */
function eaves(m: Mason, u0: number, u1: number, y: number, trim: Paint, tile = TILE, out = 0.5): void {
  m.mould(u0, u1, y - 0.36, [[0, 0], [out * 0.35, 0.14], [out * 0.7, 0.24], [out * 0.7, 0.36]], trim)
  m.quad([u0 - 0.1, y, 0], [u1 + 0.1, y, 0], [u1 + 0.1, y, out], [u0 - 0.1, y, out], trim, 0.5, 0.7)
  m.panel(u0 - 0.1, u1 + 0.1, y, y + 0.17, out, tile)
  m.quad([u0 - 0.1, y + 0.17, out], [u1 + 0.1, y + 0.17, out], [u1 + 0.1, y + 0.42, 0], [u0 - 0.1, y + 0.42, 0], tile)
}
/** The outer walls on the plan's own sides, and the low roof over all of it. */
function skirt(g: Ground, plan: readonly Point[], y: number, wall: Paint, trim: Paint, tile: Paint, skip: (a: Point, z: Point) => boolean, holes?: (length: number, a: Point, z: Point) => Opening[], foot = trim): void {
  for (const [p, q] of sides(plan)) {
    const a = g.local(p), z = g.local(q)
    if (skip(a, z)) continue
    const l = g.m.at(p, q), n = Math.max(1, Math.round(l / 6))
    g.m.wall(0, l, 0, y, 0, wall, holes?.(l, a, z) ?? (l > 5 ? Array.from({ length: n }, (_, i) => ({ u: ((i + 0.5) * l) / n, y0: y * 0.6, y1: y * 0.6 + 1.5, w: 0.95, joinery: null })) : []))
    g.m.box(0, l, 0, 1.1, 0, 0.1, foot)
    eaves(g.m, 0, l, y, trim, tile)
  }
  g.m.slab(plan, y + 0.35, tile)
}
/** A nave or a transept: walls from the low roofs up, and two slopes of tile. */
function nave(g: Ground, r: Rect, y0: number, eave: number, ridge: number, wall: Paint, trim: Paint, across = false, lights = 0, tile = TILE): void {
  const [u0, u1, b0, b1] = r, m = g.m
  faces(g, r, (l, side) => {
    const gable = (side % 2 === 0) !== across, n = lights ? Math.max(1, Math.round(l / lights)) : 0
    m.panel(0, l, y0, eave, 0, wall)
    if (!gable) for (let i = 0; i < n; i += 1) light(m, ((i + 0.5) * l) / n, eave - 2.2, eave - 0.9, 1.7, GLASS)
    if (gable) m.quad([0, eave, 0], [l, eave, 0], [l / 2, ridge, 0], [l / 2, ridge, 0], wall)
    else eaves(m, 0, l, eave, trim, tile)
  })
  const o = 0.35
  if (across) {
    const b = (b0 + b1) / 2
    for (const e of [b0, b1]) sheet(g, [[u0 - o, e, eave + 0.4], [u1 + o, e, eave + 0.4], [u1 + o, b, ridge + 0.1], [u0 - o, b, ridge + 0.1]], tile)
  } else {
    const u = (u0 + u1) / 2
    for (const e of [u0, u1]) sheet(g, [[e, b0 - o, eave + 0.4], [u, b0 - o, ridge + 0.1], [u, b1 + o, ridge + 0.1], [e, b1 + o, eave + 0.4]], tile)
  }
}
/** The buttresses that stand on the aisles, capped with tile. */
function fins(g: Ground, at: readonly number[], u0: (b: number) => number, u1: number, y0: number, low: number, high: number, wall: Paint, thick = 1.1): void {
  for (const b of at) {
    const from = u0(b), [l, r] = from < u1 ? [from, u1] : [u1, from], [yl, yr] = from < u1 ? [low, high] : [high, low]
    front(g, b)
    g.m.quad([l, y0, 0], [r, y0, 0], [r, yr, 0], [l, yl, 0], wall)
    g.m.quad([r, y0, -thick], [l, y0, -thick], [l, yl, -thick], [r, yr, -thick], wall)
    g.m.at(...(from < u1 ? [g.put(from, b + thick), g.put(from, b)] as const : [g.put(from, b), g.put(from, b + thick)] as const))
    g.m.panel(0, thick, y0, low, 0, wall)
    eaves(g.m, 0, thick, low, wall, TILE, 0.22)
    sheet(g, [[l, b - 0.15, yl + 0.18], [r, b - 0.15, yr + 0.18], [r, b + thick + 0.15, yr + 0.18], [l, b + thick + 0.15, yl + 0.18]], TILE)
  }
}
/** A four-sided roof by steps of (inwards, up): straight, or sagging like a pagoda's. */
function cap(g: Ground, r: Rect, y: number, steps: readonly Point[], tile: Paint, trim: Paint): void {
  faces(g, r, (l) => {
    for (let i = 0; i + 1 < steps.length; i += 1) {
      const [a, h0] = steps[i]!, [z, h1] = steps[i + 1]!
      g.m.quad([a, y + h0, -a], [l - a, y + h0, -a], [l - z, y + h1, -z], [z, y + h1, -z], tile)
    }
    const [a, h] = steps[0]!
    g.m.panel(a, l - a, y + h - 0.16, y + h, -a, trim)
    g.m.quad([0, y + h - 0.16, 0], [l, y + h - 0.16, 0], [l - a, y + h - 0.16, -a], [a, y + h - 0.16, -a], trim, 0.5, 0.7)
  })
}
/** A dome or a many-sided roof: a profile of (radius, up). */
function vault(g: Ground, u: number, b: number, n: number, y: number, profile: readonly Point[], tile: Paint, rib?: Paint): void {
  const half = Math.PI / n, s = Math.sin(half), k = Math.cos(half), r0 = profile[0]![0]
  turns(g, u, b, r0, n, (l) => {
    for (let j = 0; j + 1 < profile.length; j += 1) {
      const low = profile[j]!, high = profile[j + 1]!
      const at = ([r, h]: Point, side: number, lift = 0): Local => [l / 2 + side * r * s, y + h + lift, -(r0 - r) * k + lift]
      const slope = Math.atan2(low[0] - high[0], high[1] - low[1]), bend = (side: number): Local => [side * s * Math.cos(slope), Math.sin(slope), k * Math.cos(slope)]
      g.m.quad(at(low, -1), at(low, 1), at(high, 1), at(high, -1), tile, 0.5, 1, n > 12 ? [bend(-1), bend(1), bend(1), bend(-1)] : undefined)
      if (!rib) continue
      for (const side of [-1, 1]) {
        const inner = ([r, h]: Point): Local => { const p = at([r, h], side, 0.12); return [p[0] - side * Math.min(0.2, r * s), p[1], p[2]] }
        if (side < 0) g.m.quad(at(low, -1, 0.12), inner(low), inner(high), at(high, -1, 0.12), rib)
        else g.m.quad(inner(low), at(low, 1, 0.12), at(high, 1, 0.12), inner(high), rib)
      }
    }
  })
}
function bell(m: Mason, u: number, d: number, y: number, r: number): void {
  m.turned(u, d, y, [[r, 0], [r * 0.9, r * 0.3], [r * 0.66, r * 1.1], [r * 0.5, r * 1.8], [0, r * 2.1]], BRONZE, 8)
  m.box(u - r * 1.1, u + r * 1.1, y + r * 2.1, y + r * 2.6, d - 0.12, d + 0.12, WOOD)
}
/** An iron cross on its ball. */
function cross(g: Ground, u: number, b: number, y: number, h: number, p = IRON): void {
  front(g, b)
  g.m.turned(u, 0, y - 0.1, [[0, 0], [h * 0.13, h * 0.1], [h * 0.13, h * 0.2], [0, h * 0.3]], p, 6)
  g.m.box(u - h * 0.035, u + h * 0.035, y, y + h, -h * 0.035, h * 0.035, p)
  g.m.box(u - h * 0.26, u + h * 0.26, y + h * 0.62, y + h * 0.7, -h * 0.03, h * 0.03, p)
}
/** The wall under a line of points, from left to right. */
function under(m: Mason, line: readonly Point[], y0: number, d: number, p: Paint): void {
  for (let i = 0; i + 1 < line.length; i += 1) { const a = line[i]!, z = line[i + 1]!; m.quad([a[0], y0, d], [z[0], y0, d], [z[0], z[1], d], [a[0], a[1], d], p) }
}
/** A moulding that follows it. */
function ribbon(m: Mason, line: readonly Point[], h: number, d0: number, d1: number, p: Paint): void {
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [ua, ya] = line[i]!, [uz, yz] = line[i + 1]!
    m.quad([ua, ya - h, d1], [uz, yz - h, d1], [uz, yz, d1], [ua, ya, d1], p)
    m.quad([ua, ya, d1], [uz, yz, d1], [uz, yz, d0], [ua, ya, d0], p)
    m.quad([ua, ya - h, d0], [uz, yz - h, d0], [uz, yz - h, d1], [ua, ya - h, d1], p)
  }
  const a = line[0]!, z = line[line.length - 1]!
  m.quad([a[0], a[1] - h, d0], [a[0], a[1] - h, d1], [a[0], a[1], d1], [a[0], a[1], d0], p)
  m.quad([z[0], z[1] - h, d1], [z[0], z[1] - h, d0], [z[0], z[1], d0], [z[0], z[1], d1], p)
}
const mirror = (c: number, line: readonly Point[]): Point[] => line.map(([u, y]): Point => [2 * c - u, y]).reverse()
/** A quarter of an ellipse, from `a` to `z`; `sag` hangs it like a chain. */
function bow(a: Point, z: Point, sag: boolean, steps = 7): Point[] {
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const t = ((i / steps) * Math.PI) / 2, [p, q] = sag ? [Math.sin(t), 1 - Math.cos(t)] : [1 - Math.cos(t), Math.sin(t)]
    return [a[0] + (z[0] - a[0]) * p, a[1] + (z[1] - a[1]) * q]
  })
}
/** The two arcs of a pointed arch. */
function lancet(u: number, y: number, half: number, rise: number, steps = 6): Point[] {
  const x = (rise * rise - half * half) / (2 * half), r = x + half, end = Math.acos(x / r)
  const left = Array.from({ length: steps + 1 }, (_, i): Point => { const a = (i / steps) * end; return [u + x - r * Math.cos(a), y + r * Math.sin(a)] })
  return [...left, ...mirror(u, left).slice(1)]
}
/** A band between two such lines, standing out from the wall. */
function hoop(m: Mason, inner: readonly Point[], outer: readonly Point[], d0: number, d1: number, p: Paint): void {
  for (let i = 0; i + 1 < inner.length; i += 1) {
    const [a, b, c, d] = [inner[i]!, inner[i + 1]!, outer[i + 1]!, outer[i]!]
    m.quad([...a, d1], [...b, d1], [...c, d1], [...d, d1], p)
    m.quad([...d, d1], [...c, d1], [...c, d0], [...d, d0], p)
    m.quad([...a, d0], [...b, d0], [...b, d1], [...a, d1], p, 0.5, 0.7)
  }
}
const ellipse = (u: number, y: number, rx: number, ry: number, steps = 20): Point[] =>
  Array.from({ length: steps + 1 }, (_, i): Point => { const a = Math.PI - (i / steps) * Math.PI * 2; return [u + Math.cos(a) * rx, y + Math.sin(a) * ry] })
/** An oval, or round, light in its frame. */
function oval(m: Mason, u: number, y: number, rx: number, ry: number, d: number, back: Paint, frame: Paint, width = 0.2, out = 0.14, tone = 0.3): void {
  const line = ellipse(u, y, rx, ry, 16)
  for (let i = 0; i < 16; i += 2) m.quad([u, y, d + 0.03], [...line[i + 2]!, d + 0.03], [...line[i + 1]!, d + 0.03], [...line[i]!, d + 0.03], back, tone)
  hoop(m, line, ellipse(u, y, rx + width, ry + width, 16), d, d + out, frame)
}
/** The alternate stones of a corner; `side` is the way they run. */
function quoins(m: Mason, u: number, side: 1 | -1, y0: number, y1: number, p: Paint, step = 0.62, long = 1.05): void {
  for (let y = y0, i = 0; y < y1 - 0.2; y += step, i += 1) { const w = i % 2 ? long * 0.62 : long; m.panel(Math.min(u, u + side * w), Math.max(u, u + side * w), y, Math.min(y1, y + step), 0.025, p) }
}
/** Carving seen from the street: a crowd of smooth bosses, far lighter than the mason's own. */
function carving(m: Mason, u: number, y: number, w: number, h: number, d: number, p: Paint, lobes = 14): void {
  const boss = (cu: number, cy: number, rx: number, ry: number): void => {
    const out = Math.min(rx, ry) * 0.65
    const rim = (k: number): Local => { const a = (k / 6) * Math.PI * 2; return [cu + Math.cos(a) * rx, cy + Math.sin(a) * ry, d] }
    const bend = (k: number): Local => { const a = (k / 6) * Math.PI * 2; return [Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.5] }
    for (let k = 0; k < 6; k += 2) m.quad([cu, cy, d + out], rim(k), rim(k + 1), rim(k + 2), p, 0.5, 1, [[0, 0, 1], bend(k), bend(k + 1), bend(k + 2)])
  }
  boss(u, y, w * 0.2, h * 0.24)
  for (let i = 0; i < lobes; i += 1) {
    const a = (i / lobes) * Math.PI * 2, s = 0.6 + 0.4 * m.random(), r = Math.min(w, h) * (0.09 + 0.08 * m.random())
    boss(u + Math.cos(a) * w * 0.42 * s, y + Math.sin(a) * h * 0.42 * s, r, r * (0.8 + 0.7 * m.random()))
  }
}
function urn(m: Mason, u: number, d: number, y: number, h: number, p: Paint): void {
  m.turned(u, d, y, [[h * 0.2, 0], [h * 0.1, h * 0.14], [h * 0.26, h * 0.4], [h * 0.22, h * 0.62], [h * 0.08, h * 0.74], [h * 0.11, h * 0.86], [0, h]], p, 7)
}
/** A thin shaft with its base and its capital. */
function shaft(m: Mason, u: number, d: number, y0: number, y1: number, r: number, p: Paint): void {
  m.turned(u, d, y0, [[r, 0], [r * 0.9, y1 - y0]], p, 6)
  m.box(u - r * 1.6, u + r * 1.6, y0, y0 + r * 1.2, d - r * 1.6, d + r * 1.6, p)
  m.box(u - r * 1.8, u + r * 1.8, y1 - r * 1.8, y1, d - r * 1.8, d + r * 1.8, p)
}

/** One body of a tower. */
interface Stage {
  y0: number; y1: number; wall: Paint; trim: Paint
  /** Openings on every side, at these offsets from its middle. */
  arch?: { at?: readonly number[]; y0: number; y1: number; w: number; blind?: Paint; bell?: boolean; rail?: boolean; frame?: number }
  /** Width of the corner posts, and what they are made of. */
  post?: number; posts?: Paint
  quoins?: Paint
  crown?: readonly [h: number, out: number]
}
function stage(g: Ground, r: Rect, s: Stage): void {
  const m = g.m
  faces(g, r, (l) => {
    const c = l / 2, a = s.arch, holes = a ? (a.at ?? [0]).map((o): Opening => ({ u: c + o, y0: a.y0, y1: a.y1, w: a.w, arch: a.w / 2, depth: a.blind ? 0.12 : 0.55, back: a.blind ?? VOID, joinery: null })) : []
    m.wall(0, l, s.y0, s.y1, 0, s.wall, holes)
    for (const o of holes) {
      if (a!.frame !== 0) m.surround(o, a!.frame ?? 0.22, 0, 0.08, s.trim)
      if (a!.bell) bell(m, o.u, -0.42, o.y0 + (o.y1 - o.y0) * 0.38, o.w * 0.33)
      if (a!.rail) m.balcony(o.u, o.w + 0.5, o.y0, 0.45, 0, s.trim, 0.9)
    }
    if (s.post) for (const u of [s.post / 2, l - s.post / 2]) m.pilaster(u, s.post, s.y0, s.y1 - (s.crown?.[0] ?? 0) * 0.3, 0, 0.12, s.posts ?? s.trim, 0.4)
    if (s.quoins) { quoins(m, 0, 1, s.y0, s.y1, s.quoins); quoins(m, l, -1, s.y0, s.y1, s.quoins) }
    if (s.crown) m.cornice(-s.crown[1], l + s.crown[1], s.y1 - s.crown[0] * 0.3, s.crown[0], s.crown[1], s.trim)
  })
}

// --- Santa Catalina: a small neo-Gothic front in ochre plaster --------------------------------------------
export function santaCatalina(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-351, -82.4], [-346.9, -65.5]), L = g.length, c = L / 2
  const wall = paint(0xd9a765, 'plaster'), trim = paint(0xc9995c, 'plaster'), red = paint(0x9c5138, 'plaster'), plinth = paint(0xb08e63, 'plaster')
  m.flood = lamp(0.62, [0], 8)
  skirt(g, plan, 8.8, wall, trim, TILE, (a, z) => a[1] < 0.5 && z[1] < 0.5)
  nave(g, [3.6, 13.8, 0.4, 28], 9, 11.4, 13.6, wall, trim, false, 5.4)
  front(g)
  m.flood = lamp(0.95, [0], 9)
  m.wall(0, L, 0, 9.8, 0, wall)
  m.box(-0.05, L + 0.05, 0, 1.3, 0, 0.14, plinth)
  m.mould(0, L, 5.1, [[0, 0], [0.1, 0.06], [0.1, 0.22], [0, 0.3]], trim)
  m.cornice(-0.2, L + 0.2, 9.6, 0.45, 0.3, trim)
  for (const k of [-1, 1]) for (const y of [2.8]) m.box(c + k * 7 - 1.05, c + k * 7 + 1.05, y, y + 1.25, 0, 0.05, paint(0xe4ddce, 'plaster'))
  // The body that carries the front, between four stepped buttresses.
  const d = 0.55
  for (const k of [-1, 1]) m.box(c + (k < 0 ? -5.45 : 2.9), c + (k < 0 ? -2.9 : 5.45), 0, 12, 0, d, wall)
  m.box(c - 2.9, c + 2.9, 0, 12.6, 0, d, wall)
  m.box(c - 5.6, c + 5.6, 0, 1.4, 0, d + 0.12, plinth)
  for (const y of [7.35, 8.15]) m.mould(c - 5.5, c + 5.5, y, [[0, 0], [0.16, 0.08], [0.16, 0.2], [0, 0.32]], trim, d)
  for (const o of [-5, -2.85, 2.85, 5]) {
    const top = Math.abs(o) > 4 ? 12.1 : 13
    m.box(c + o - 0.42, c + o + 0.42, 0, 7.9, 0, d + 0.42, wall)
    m.quad([c + o - 0.46, 7.9, d + 0.46], [c + o + 0.46, 7.9, d + 0.46], [c + o + 0.46, 8.7, d + 0.2], [c + o - 0.46, 8.7, d + 0.2], trim)
    m.box(c + o - 0.36, c + o + 0.36, 8, top - 0.5, 0, d + 0.22, wall)
    m.cornice(c + o - 0.42, c + o + 0.42, top - 0.6, 0.7, 0.26, trim, d + 0.2)
    m.pediment(c + o - 0.55, c + o + 0.55, top + 0.1, 0.4, d + 0.1, 0.3, trim, trim)
  }
  // The door: three pointed orders, the middle one painted.
  const spring = 4.15
  under(m, lancet(c, spring, 1.3, 1.75), 0, d + 0.02, WOOD)
  m.box(c - 0.04, c + 0.04, 0, spring, d, d + 0.07, VOID)
  m.box(c - 1.3, c + 1.3, spring - 0.12, spring + 0.08, d, d + 0.08, VOID)
  for (const k of [-0.95, -0.38, 0.38, 0.95]) under(m, lancet(c + k, 3.1, 0.2, 0.4, 3), 1.7, d + 0.04, VOID)
  m.ring(c, 4.85, 0.24, 0.05, d, d + 0.06, paint(0xd8b25a))
  for (const [from, to, rise, out, p] of [[1.3, 1.62, 1.75, 0.12, trim], [1.62, 1.95, 2.15, 0.2, red], [1.95, 2.35, 2.6, 0.32, wall]] as const) {
    hoop(m, lancet(c, spring, from, rise), lancet(c, spring, to, rise + 0.42), d, d + out, p)
    for (const k of [-1, 1]) m.box(c + (k < 0 ? -to : from), c + (k < 0 ? -from : to), 0, spring, d, d + out, p === red ? wall : p)
  }
  for (const k of [-1, 1]) m.box(c + (k < 0 ? -2.4 : 1.3), c + (k < 0 ? -1.3 : 2.4), spring - 0.2, spring + 0.02, d, d + 0.4, trim)
  // Stained lancets below, blind ones above.
  for (const k of [-1, 1]) {
    const u = c + k * 3.92
    under(m, lancet(u, 4.5, 0.32, 0.6), 2.9, d + 0.02, paint(0x7fa6c4, 'glass'))
    under(m, lancet(u, 4.5, 0.32, 0.6), 2.9, d + 0.03, GLASS)
    hoop(m, lancet(u, 4.5, 0.32, 0.6), lancet(u, 4.5, 0.56, 0.95), d, d + 0.12, trim)
    for (const e of [-0.44, 0.44]) m.box(u + e - 0.12, u + e + 0.12, 2.8, 4.5, d, d + 0.12, trim)
    under(m, lancet(u, 10.5, 0.4, 0.65), 8.6, d + 0.015, trim)
    for (const e of [-0.5, 0.5]) shaft(m, u + e, d + 0.08, 8.5, 10.4, 0.08, wall)
    hoop(m, lancet(u, 10.4, 0.42, 0.68), lancet(u, 10.4, 0.6, 0.95), d, d + 0.14, trim)
  }
  // The rose, with twelve petals of blue and green.
  m.disc(c, 10.1, 0.95, d + 0.04, paint(0x4e86a8, 'glow'), 0.5, 24)
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2, s = 0.045; m.quad([c, 10.1, d + 0.05], [c + Math.cos(a - s) * 0.95, 10.1 + Math.sin(a - s) * 0.95, d + 0.05], [c + Math.cos(a + s) * 0.95, 10.1 + Math.sin(a + s) * 0.95, d + 0.05], [c, 10.1, d + 0.05], VOID) }
  m.ring(c, 10.1, 0.95, 0.2, d, d + 0.12, trim)
  m.ring(c, 10.1, 1.15, 0.36, d, d + 0.08, red)
  m.ring(c, 10.1, 1.51, 0.24, d, d + 0.24, trim)
  // The low gable with its little crests, and the cross.
  const line: Point[] = [[c - 3.1, 13], [c, 14], [c + 3.1, 13]]
  under(m, line, 12.5, d, wall)
  ribbon(m, line, 0.5, -0.6, d + 0.38, trim)
  for (const k of [-1, 1]) { m.cornice(c + (k < 0 ? -5.5 : 3.1), c + (k < 0 ? -3.1 : 5.5), 11.6, 0.5, 0.32, trim, d); for (const o of [3.7, 4.3]) m.pediment(c + k * o - 0.26, c + k * o + 0.26, 12.1, 0.3, d, 0.2, trim, trim) }
  for (const o of [-2.2, -1.4, -0.7, 0.7, 1.4, 2.2]) m.pediment(c + o - 0.26, c + o + 0.26, 14 - Math.abs(o) * 0.33 - 0.05, 0.32, d, 0.2, trim, trim)
  m.box(c - 0.32, c + 0.32, 13.8, 14.4, -0.2, d + 0.2, trim)
  cross(g, c, -d * 0.6, 14.4, 1.35, paint(0xd8cdb8))
}

// --- San Pedro: grey stone, two orders and a brick tower on the turn of the street ------------------------
export function sanPedro(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-416.9, 4.5], [-410.8, 19.7]), L = g.length, c = L / 2
  const stone = paint(0xb3a591), pale = paint(0xcbbfac), brick = paint(0xb08a70, 'brick'), dark = paint(0x908472), door = paint(0x3d1f1b, 'wood')
  m.flood = lamp(0.55, [0], 8)
  skirt(g, plan, 8.3, brick, stone, TILE, (a, z) => a[1] < 0.5 && z[1] < 0.5, (l, a) => a[0] > 16 && a[1] < 1 ? [{ u: 1.7, y0: 5, y1: 6.9, w: 1.3, joinery: null, back: paint(0x8b857a, 'wood') }] : l > 9 ? [{ u: l * 0.3, y0: 5.4, y1: 6.9, w: 1.1 }, { u: l * 0.72, y0: 5.4, y1: 6.9, w: 1.1 }] : [])
  // The stretch towards the tower is still stone, with a balcony and an oculus.
  m.at(g.put(L, 0), g.put(23.1, 4.7))
  m.panel(0, 3.2, 0, 7.9, 0.03, stone)
  m.balcony(1.7, 1.9, 5, 0.4, 0.03, stone)
  m.panel(1.05, 2.35, 5, 6.9, 0.05, paint(0x8b857a, 'wood'))
  oval(m, 1.9, 2.9, 0.42, 0.5, 0.04, VOID, stone, 0.2, 0.2)
  // The side door, on the square of the flowers: an arch between two pilasters and a bishop over it.
  const a = g.local(plan[0]!), z = g.put(a[0], a[1] - 16)
  m.at(plan[0]!, z)
  const s = 10.6, warm = paint(0xc99a5e)
  m.box(s - 2, s + 2, 0, 5.1, 0, 0.22, warm)
  m.wall(s - 1.3, s + 1.3, 0, 4.6, 0.3, warm, [{ u: s, y0: 0.4, y1: 4, w: 2, arch: 1, depth: 0.25, back: paint(0x6d7884, 'wood'), joinery: null }])
  for (const k of [-1, 1]) { m.pilaster(s + k * 1.65, 0.55, 0.3, 4.8, 0.2, 0.18, warm); urn(m, s + k * 1.8, 0.2, 5.5, 0.9, warm) }
  m.cornice(s - 2.2, s + 2.2, 4.9, 0.5, 0.4, warm, 0.2)
  m.box(s - 0.85, s + 0.85, 5.4, 7.4, 0, 0.2, warm)
  m.panel(s - 0.5, s + 0.5, 5.6, 7.1, 0.22, dark)
  m.statue(s, 5.6, 0.35, 1.4, warm)
  m.cornice(s - 1, s + 1, 7.3, 0.35, 0.3, warm, 0.1)

  nave(g, [3.5, 13.2, 0.5, 15], 8.5, 12.4, 14.8, brick, stone, false, 3.4)
  fins(g, [3.3, 6.8, 10.2], () => 0.4, 3.5, 8.5, 10.4, 12, brick, 0.9)
  fins(g, [5.6, 8.9, 12.2], () => 15.9, 13.2, 8.5, 10.4, 12, brick, 0.9)
  nave(g, [2.6, 14.2, 16, 27], 8.5, 12, 13.8, brick, stone, true)
  turns(g, 8.4, 21.6, 6.1, 8, (l) => { m.panel(0, l, 11.5, 14.4, 0, brick); light(m, l / 2, 12.6, 14, 1.1, GLASS); eaves(m, 0, l, 14.4, stone, BLUE) })
  vault(g, 8.4, 21.6, 8, 14.6, [[6.4, 0], [5.4, 1.3], [4, 2.6], [2.2, 3.6], [0.35, 4.1]], BLUE, RIB)
  front(g, 21.6)
  urn(m, 8.4, 0, 18.6, 1.3, stone)

  m.flood = lamp(0.95, [0, 8.8], 9, 0.7)
  front(g)
  m.wall(0, L, 0, 8.1, 0, stone, [
    { u: c - 5.65, y0: 5.4, y1: 6.7, w: 0.95, depth: 0.4, back: WOOD, joinery: null }, { u: c, y0: 0.3, y1: 4.8, w: 2.6, arch: 1.3, depth: 0.7, back: door, joinery: null },
    { u: c + 5.65, y0: 5.4, y1: 6.7, w: 0.95, depth: 0.4, back: WOOD, joinery: null },
  ])
  m.box(-0.15, L + 0.15, 0, 1.4, 0, 0.16, dark)
  m.box(c - 1.8, c + 1.8, 0, 0.3, 0, 1.1, dark)
  m.surround({ u: c, y0: 0.3, y1: 4.8, w: 2.6, arch: 1.3 }, 0.4, 0, 0.2, pale, false)
  m.box(c - 0.03, c + 0.03, 0.3, 4.7, -0.68, -0.62, VOID)
  // Its broken hood and the keys of the saint.
  for (const k of [-1, 1]) {
    const run = bow([c - 2, 5.4], [c - 0.75, 7.5], true, 5)
    ribbon(m, k < 0 ? run : mirror(c, run), 0.28, 0, 0.34, pale)
    m.box(c + k * 2 - 0.16, c + k * 2 + 0.16, 3.6, 5.2, 0, 0.26, pale)
    m.box(c + k * 0.75 - 0.16, c + k * 0.75 + 0.16, 6.4, 7.6, 0, 0.36, pale)
  }
  carving(m, c, 6.6, 1.4, 2.2, 0.1, pale, 14)
  for (const k of [-1, 1]) {
    const u = c + k * 5.65
    for (const o of [2.75, 3.75]) { m.box(c + k * o - 0.42, c + k * o + 0.42, 0, 1.6, 0, 0.36, stone); m.pilaster(c + k * o, 0.62, 1.6, 8, 0, 0.24, stone, 0.7) }
    m.box(c + k * 7.5 - 0.7, c + k * 7.5 + 0.7, 0, 1.7, 0, 0.42, stone)
    m.pilaster(c + k * 7.5, 1.1, 1.7, 8, 0, 0.3, stone, 0.8)
    m.surround({ u, y0: 5.4, y1: 6.7, w: 0.95 }, 0.2, 0, 0.12, pale, false)
    m.turned(u, 0, 4.65, [[0, 0], [0.3, 0.16], [0.6, 0.6]], pale, 8)
    m.balcony(u, 1.5, 5.4, 0.5, 0, pale, 0.8)
    m.box(u - 1.1, u + 1.1, 2.95, 4.4, 0, 0.1, dark)
    m.panel(u - 0.85, u + 0.85, 3.2, 4.15, 0.12, paint(0xd9d2c4, 'plaster'))
    oval(m, u, 2.25, 0.48, 0.34, 0, VOID, stone, 0.18, 0.16)
  }
  m.cornice(-0.5, L + 0.5, 7.9, 1, 0.75, stone, 0, true)
  for (const o of [-7.5, -3.25, 3.25, 7.5]) m.box(c + o - (Math.abs(o) > 5 ? 0.75 : 1.05), c + o + (Math.abs(o) > 5 ? 0.75 : 1.05), 7.9, 8.5, 0, 0.55, stone)
  // The upper order and the two sweeping wings.
  const y = 8.9, d = -0.25
  m.wall(c - 4.9, c + 4.9, y, 13.7, d, stone, [{ u: c, y0: 9.5, y1: 12, w: 1.75, depth: 0.45, joinery: null }])
  m.railing(c - 0.87, c + 0.87, 9.5, 2.5, d - 0.4, d - 0.1)
  m.surround({ u: c, y0: 9.5, y1: 12, w: 1.75 }, 0.28, d, 0.16, pale)
  ribbon(m, [...bow([c - 2, 12.3], [c, 13.1], true, 4), ...bow([c, 13.1], [c + 2, 12.3], false, 4).slice(1)], 0.26, d, d + 0.4, pale)
  for (const k of [-1, 1]) {
    carving(m, c + k * 1.75, 12.2, 0.7, 0.9, d + 0.1, pale, 7)
    for (const o of [3.05, 4.15]) { m.box(c + k * o - 0.44, c + k * o + 0.44, y, y + 0.7, d, d + 0.4, stone); m.pilaster(c + k * o, 0.66, y + 0.7, 13.6, d, 0.24, stone, 0.6) }
    const wing = bow([c - 7.3, 9.4], [c - 4.9, 12.8], true)
    under(m, k < 0 ? wing : mirror(c, wing), y, d, stone)
    ribbon(m, k < 0 ? wing : mirror(c, wing), 0.3, d - 0.6, d + 0.2, pale)
    m.box(c + k * 7.5 - 0.55, c + k * 7.5 + 0.55, y, 9.9, d - 0.7, d + 0.45, stone)
    m.statue(c + k * 7.5, 9.9, d - 0.1, 1.9, pale)
  }
  m.cornice(c - 5.2, c + 5.2, 13.5, 0.7, 0.6, stone, d, true)
  m.pediment(c - 5.6, c + 5.6, 14.15, 1.95, d, 0.62, stone, stone)
  m.box(c - 0.4, c + 0.4, 15.9, 16.9, d - 0.6, d + 0.2, pale)
  cross(g, c, 0.4, 16.9, 1.7)
  // The tower, square to the side street.
  const t = axes(m, g.put(19.1, 1.9), g.put(23.1, 4.7)), r: Rect = [0, 4.9, 0, 4.9], white = paint(0xd6cbb8, 'plaster')
  m.flood = lamp(0.7, [0, 8.5], 11)
  stage(t, r, { y0: 0, y1: 14.2, wall: brick, trim: stone, quoins: stone, crown: [0.5, 0.35] })
  stage(t, [0.1, 4.8, 0.1, 4.8], { y0: 14.3, y1: 17.2, wall: brick, trim: brick, arch: { at: [-0.95, 0.95], y0: 14.9, y1: 16.7, w: 0.95 }, crown: [0.5, 0.35] })
  stage(t, r, { y0: 17.3, y1: 22.4, wall: brick, trim: white, post: 1, posts: white, arch: { y0: 18.2, y1: 20.9, w: 1.25, bell: true }, crown: [0.9, 0.7] })
  cap(t, r, 23, [[-0.85, 0], [0.8, 0.75], [2.45, 1.7]], TILE, white)
  front(t, 2.45)
  m.turned(2.45, 0, 24.3, [[0.55, 0], [0.55, 0.6], [0.35, 0.8], [0.45, 1.2], [0.12, 2.5], [0, 2.8]], LEAD, 6)
}

// --- San Nicolás: brick, two carved doors and a dome of speckled tile ----------------------------------------
export function sanNicolas(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-585.6, -149.4], [-575.5, -131]), L = g.length, c = 9.7, depth = 35.8
  const brick = paint(0xc99f78, 'brick'), stone = paint(0xd2bd98), grey = paint(0xb9ab94), white = paint(0xe2dccf, 'plaster')
  const south = (b: number): number => L - (b * 4.1) / depth
  m.flood = lamp(0.6, [0], 8)
  const isFront = (a: Point, z: Point): boolean => Math.abs(a[1]) < 0.7 && Math.abs(z[1]) < 0.7, isSquare = (a: Point, z: Point): boolean => a[0] > 20 && z[1] > 30
  skirt(g, plan, 8.7, brick, brick, TILE, (a, z) => isFront(a, z) || isSquare(a, z))
  nave(g, [3.6, 15.8, 0.5, 20], 9, 13, 15.4, brick, brick, false, 4.8)
  fins(g, [4.6, 9.3, 14], () => 0.3, 3.6, 9, 11.4, 12.6, brick, 1.3)
  fins(g, [6, 11, 16], (b) => south(b) - 0.5, 15.8, 9, 11.6, 12.7, brick, 1.5)
  nave(g, [0, 17.6, 19.6, 31], 8.7, 12.4, 14.2, brick, brick, true)
  nave(g, [2.5, 14.5, 30, 35.6], 8.7, 11.2, 12.8, brick, brick)
  // Drum, dome and lantern.
  m.flood = lamp(0.55, [13], 7)
  turns(g, 8.1, 25.2, 6.5, 8, (l) => {
    m.panel(0, l, 12.4, 17, 0, brick)
    light(m, l / 2, 14.3, 16.3, 1.2, white, 0.5)
    m.arch(l / 2, 15.7, 0.6, 0.6, 0.34, 0, 0.12, brick)
    for (const u of [0.25, l - 0.25]) m.box(u - 0.25, u + 0.25, 12.4, 16.8, 0, 0.1, brick)
    eaves(m, 0, l, 17.1, brick, TILE, 0.6)
  })
  vault(g, 8.1, 25.2, 16, 17.3, [[6.8, 0], [5.4, 1.35], [3.6, 2.6], [1.7, 3.5], [1.2, 3.6]], paint(0xa9a294, 'tile'))
  turns(g, 8.1, 25.2, 1.35, 8, (l) => { m.panel(0, l, 20.6, 23, 0, paint(0xa35b3e, 'brick')); light(m, l / 2, 21.2, 22.6, 0.5, VOID); m.cornice(-0.1, l + 0.1, 22.9, 0.3, 0.2, brick) })
  vault(g, 8.1, 25.2, 8, 23.2, [[1.6, 0], [0.75, 0.6], [0.4, 1.4], [0.12, 2.6], [0, 2.8]], LEAD)
  cross(g, 8.1, 25.2, 25.8, 1.9)

  // The long side, over the square with the fountain.
  m.flood = lamp(0.95, [0], 9)
  const l = m.at(g.put(L, 0), g.put(16.9, depth))
  const holes = [4.4, 11.6, 22].map((u): Opening => ({ u, y0: 5.7, y1: 7.3, w: 1.15, back: WOOD, joinery: null, depth: 0.35 }))
  m.wall(0, l, 0, 8.7, 0, brick, [...holes, { u: 34.2, y0: 5.4, y1: 6.7, w: 0.9, back: WOOD, joinery: null }])
  for (const o of holes) { m.surround(o, 0.16, 0, 0.05, white, false); m.balcony(o.u, 1.6, 5.7, 0.32, 0, white, 0.85) }
  m.box(0, l, 0, 0.95, 0, 0.16, paint(0x8d8373))
  m.mould(0, l, 0.95, [[0.16, 0], [0.2, 0.05], [0.2, 0.3], [0, 0.38]], stone)
  eaves(m, 0, 23.6, 8.7, brick)
  eaves(m, 31.8, l, 8.7, brick)
  // The arm of the transept comes flush with it, under a low gable.
  const gable: Point[] = [[23.6, 11.9], [27.7, 13.9], [31.8, 11.9]]
  under(m, gable, 8.7, 0, brick)
  ribbon(m, gable, 0.35, -1.6, 0.4, brick)
  sheet(g, [[south(19.6), 19.6, 12.1], [south(23.7), 23.7, 14], [14, 25.2, 14.2], [14, 19.6, 12.6]], TILE)
  sheet(g, [[south(31), 31, 12.1], [south(27.5), 27.5, 14], [14, 25.2, 14.2], [14, 31, 12.6]], TILE)
  m.at(g.put(L, 0), g.put(16.9, depth))
  m.panel(26.85, 28.55, 9, 11.2, 0.03, GLASS, 0.4)
  for (const k of [-1, 1]) m.pilaster(27.7 + k * 1.15, 0.36, 8.8, 11.4, 0, 0.16, brick, 0.3)
  m.railing(26.85, 28.55, 9, 2.2, 0.03, 0.07)
  m.box(26.2, 29.2, 8.5, 8.8, 0, 0.3, brick)
  ribbon(m, [...bow([26.1, 11.6], [27.7, 12.4], false, 4), ...bow([27.7, 12.4], [29.3, 11.6], true, 4).slice(1)], 0.24, 0, 0.3, brick)
  carved(m, 17.6, 0, stone, OAK)
  // Stone at the corner of the front, with its urn.
  m.pilaster(0.6, 1.1, 0, 9, 0, 0.14, grey, 0.8)
  m.pilaster(l - 0.5, 0.8, 0, 9, 0, 0.14, stone, 0.8)

  // The front, in a narrow street: brick below, a stone gable above.
  front(g)
  m.wall(0, L, 0, 8.9, 0, brick)
  m.box(0, L, 0, 1.2, 0, 0.2, grey)
  for (const u of [0.6, 5.3, 14.1, L - 0.6]) m.pilaster(u, 1.1, 0, 8.9, 0, 0.18, grey, 0.8)
  for (const u of [3, 16.6]) oval(m, u, 4.6, 0.42, 0.62, 0, VOID, grey, 0.2, 0.12)
  m.cornice(-0.4, L + 0.4, 8.6, 0.8, 0.6, grey, 0, true)
  const top: Point[] = [...bow([3.3, 10.6], [5.2, 13.4], true, 5), [c, 16.1], ...bow([2 * c - 5.2, 13.4], [2 * c - 3.3, 10.6], false, 5)]
  under(m, top, 9.2, -0.2, grey)
  ribbon(m, top, 0.36, -0.9, 0.3, stone)
  m.panel(c - 0.85, c + 0.85, 12, 14, -0.17, GLASS, 0.5)
  m.railing(c - 0.85, c + 0.85, 12, 2, -0.17, -0.12)
  m.surround({ u: c, y0: 12, y1: 14, w: 1.7 }, 0.3, -0.2, 0.22, stone)
  m.pediment(c - 1.5, c + 1.5, 14.3, 0.6, -0.2, 0.36, stone, stone)
  for (const k of [-1, 1]) carving(m, c + k * 1.6, 12.6, 0.7, 1.5, -0.1, stone, 7)
  for (const u of [0.7, L - 0.7]) { m.box(u - 0.5, u + 0.5, 9.4, 10.2, -0.6, 0.4, grey); urn(m, u, -0.1, 10.2, 1.5, stone) }
  carved(m, c, 0, stone, OAK)

  // The tower: a clock, the bells and a spire of lead.
  const r: Rect = [-5, -0.2, 0.1, 4.9]
  m.flood = lamp(0.75, [0, 17.6], 11, 0.5)
  stage(g, r, { y0: 0, y1: 17.4, wall: brick, trim: grey, quoins: stone, crown: [0.8, 0.5] })
  faces(g, r, (side) => { m.disc(side / 2, 15.3, 0.85, 0.06, paint(0x4a463f, 'plaster'), 0.5, 20); m.ring(side / 2, 15.3, 0.72, 0.16, 0.03, 0.1, paint(0xe9dfc4, 'glow')); m.box(side / 2 - 0.04, side / 2 + 0.04, 15.3, 15.85, 0.06, 0.1, white); m.box(side / 2, side / 2 + 0.42, 15.26, 15.34, 0.06, 0.1, white) })
  stage(g, [-4.75, -0.45, 0.35, 4.65], { y0: 17.9, y1: 23.2, wall: brick, trim: stone, quoins: white, arch: { y0: 19.5, y1: 22, w: 1.3, bell: true, frame: 0.3 }, crown: [0.8, 0.7] })
  cap(g, [-4.75, -0.45, 0.35, 4.65], 23.7, [[-0.8, 0], [0.2, 0.45], [1.25, 1.5]], paint(0x7d7f7c, 'tile'), stone)
  vault(g, -2.6, 2.5, 8, 25.1, [[1.35, 0], [1.4, 0.5], [0.95, 0.9], [0.6, 2], [0.85, 2.25], [0.85, 2.6], [0.45, 3.2], [0.55, 3.45], [0.16, 4.7], [0, 4.8]], LEAD)
  cross(g, -2.6, 2.5, 29.8, 2.3)
}
/** The door both fronts of San Nicolás share: pilasters, a medallion and a broken pediment. */
function carved(m: Mason, c: number, d: number, stone: Paint, wood: Paint): void {
  m.panel(c - 1.25, c + 1.25, 0, 5, d + 0.05, VOID)
  for (const k of [-1, 1]) for (let y = 0.5; y < 4.6; y += 1.15) m.box(c + k * 0.63 - 0.52, c + k * 0.63 + 0.52, y - 0.1, y + 0.93, d, d + 0.1, wood)
  m.box(c - 1.85, c + 1.85, 5, 8.6, d, d + 0.28, stone)
  m.surround({ u: c, y0: 0, y1: 5, w: 2.5 }, 0.42, d, 0.4, stone, false)
  m.ring(c, 7, 0.82, 0.3, d + 0.28, d + 0.5, stone)
  m.disc(c, 7, 0.82, d + 0.32, paint(0xa8936f))
  carving(m, c, 7, 1.2, 1.3, d + 0.36, stone, 11)
  for (const k of [-1, 1]) {
    const u = c + k * 2.35
    m.box(u - 0.62, u + 0.62, 0, 1.5, d, d + 0.72, stone)
    m.pilaster(u, 0.95, 1.5, 7.7, d, 0.5, stone, 0.2)
    carving(m, u, 7.05, 0.9, 0.8, d + 0.5, stone, 7)
    m.box(u - 0.55, u + 0.55, 7.6, 8.4, d, d + 0.72, stone)
    m.cornice(u - 0.6, u + 0.6, 8.3, 0.4, 0.3, stone, d + 0.7)
    // Half of the curve that breaks before the shield.
    const run = bow([c - 3.1, 8.75], [c - 1.35, 10.2], false, 5)
    under(m, k < 0 ? run : mirror(c, run), 8.6, d + 0.4, stone)
    ribbon(m, k < 0 ? run : mirror(c, run), 0.3, d, d + 1, stone)
    urn(m, u + k * 0.1, d + 0.4, 9.9, 0.8, stone)
  }
  const crown: Point[] = [...bow([c - 1.5, 8.7], [c - 0.75, 10.4], true, 3), ...bow([c - 0.75, 10.4], [c, 11.3], false, 3).slice(1)]
  const whole = [...crown, ...mirror(c, crown).slice(1)]
  under(m, whole, 8.5, d + 0.35, stone)
  ribbon(m, whole, 0.22, d - 0.2, d + 0.55, stone)
  carving(m, c, 9.8, 1.3, 1.6, d + 0.4, stone, 12)
  m.box(c - 0.07, c + 0.07, 11.3, 12.2, d + 0.1, d + 0.24, stone)
  m.box(c - 0.28, c + 0.28, 11.72, 11.86, d + 0.1, d + 0.24, stone)
}

// --- San Bartolomé: a Lombard front in lilac plaster and white mouldings --------------------------------------
export function sanBartolome(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-211.8, -113.6], [-206, -91.7]), L = g.length, c = 11
  const lilac = paint(0xaaa3ad, 'plaster'), pale = paint(0xe6e0d2, 'plaster'), back = paint(0xb9a894, 'plaster'), lattice = paint(0xc9c2b8, 'plaster'), gate = paint(0x17130f, 'wood'), stud = paint(0xdba83c)
  const blue = paint(0x55718a, 'tile')
  m.flood = lamp(0.45, [0], 8)
  skirt(g, plan, 9.4, back, back, TILE, (a, z) => a[1] < 0.5 && z[1] < 0.5)
  nave(g, [6, 16.2, 0.4, 28.5], 9.6, 14.2, 16.8, back, back, false, 5.5)
  fins(g, [9.5, 15, 20.5], () => 0.8, 6, 9.6, 11.6, 13.6, back, 1)
  fins(g, [9.5, 15, 20.5], () => 21.2, 16.2, 9.6, 11.6, 13.6, back, 1)
  nave(g, [1.5, 20.6, 29, 40.4], 9.6, 13.4, 15.6, back, back, true)
  turns(g, 10.9, 34.7, 6.8, 8, (l) => { m.panel(0, l, 13.2, 16.8, 0, back); light(m, l / 2, 14.3, 16.1, 1.2, GLASS); eaves(m, 0, l, 16.9, pale, blue) })
  vault(g, 10.9, 34.7, 8, 17.1, [[7.1, 0], [5.9, 1.6], [4.2, 3], [2.2, 4], [0.35, 4.5]], blue, RIB)
  front(g, 34.7)
  urn(m, 10.9, 0, 21.5, 1.5, pale)

  m.flood = lamp(0.95, [0, 8.2], 10, 0.75)
  front(g)
  // The plain wings: the tower's foot on the left, two round lights on the right.
  m.wall(0, 5.1, 0, 14.4, 0, lilac)
  m.wall(16.9, L, 0, 15.2, 0, lilac); m.back(16.9, L, 9, 15.2, -0.35, lilac)
  m.at(g.put(L, 0), g.put(L - 0.4, 8))
  m.wall(0, 8, 9.4, 15.2, 0, lilac)
  front(g)
  m.box(16.9, L + 0.1, 14.9, 15.25, -0.5, 0.14, lilac)
  for (const y of [7.1, 13.9]) { m.mould(16.9, L, y, [[0, 0], [0.1, 0.05], [0.1, 0.24], [0, 0.32]], lilac); m.mould(0, 5.1, y, [[0, 0], [0.1, 0.05], [0.1, 0.24], [0, 0.32]], lilac) }
  for (const y of [4.4, 12]) oval(m, 19.7, y, 0.46, 0.46, 0, VOID, pale, 0.26, 0.12)
  m.box(0, L, 0, 0.9, 0, 0.12, paint(0x8e8a92, 'plaster'))
  m.box(1.2, 3.9, 3.4, 4.7, 0, 0.05, paint(0xd8c79a, 'plaster'))
  // Three doors behind iron gates with gilt studs.
  const d = 0.4, u0 = c - 5.9, u1 = c + 5.9
  m.wall(u0, u1, 0, 7.3, d, lilac, [
    { u: c - 4.05, y0: 0.6, y1: 5, w: 1.75, arch: 0.87, depth: 0.9, back: gate, joinery: null }, { u: c, y0: 0.6, y1: 6.1, w: 2.95, arch: 1.47, depth: 0.9, back: gate, joinery: null },
    { u: c + 4.05, y0: 0.6, y1: 5, w: 1.75, arch: 0.87, depth: 0.9, back: gate, joinery: null },
  ])
  m.box(c - 2.4, c + 2.4, 0, 0.6, 0, d + 1.2, paint(0xa8a4a4))
  for (let i = -3; i <= 3; i += 1) for (let y = 3.2 + (i % 2 ? 0.28 : 0); y < 5.7 - i * i * 0.1; y += 0.56) m.panel(c + i * 0.38 - 0.06, c + i * 0.38 + 0.06, y, y + 0.12, d - 0.87, stud)
  m.arch(c, 4.63, 1.47, 1.47, 0.36, d, d + 0.22, pale, 14)
  for (const k of [-1, 1]) {
    m.arch(c + k * 4.05, 4.13, 0.87, 0.87, 0.28, d, d + 0.18, pale, 10)
    m.arch(c + k * 4.05, 4.4, 1.45, 1.25, 0.12, d, d + 0.12, lilac, 10)
    m.box(c + k * 2.35 - 0.72, c + k * 2.35 + 0.72, 3.85, 4.5, d, d + 0.34, pale)
    m.box(c + k * 2.35 - 0.6, c + k * 2.35 + 0.6, 0, 3.85, d, d + 0.2, lilac)
    m.box(c + k * 5.5 - 0.75, c + k * 5.5 + 0.75, 3.75, 4.4, d, d + 0.62, pale)
  }
  // Upper wall: a ledge on corbels, five lights, the rose and a hanging arcade.
  const y = 8.1
  m.box(c - 3.3, c + 3.3, 7.1, 7.35, d, d + 0.35, pale)
  for (let i = 0; i < 10; i += 1) { const u = c - 3.05 + i * 0.68; m.box(u - 0.13, u + 0.13, 7.3, 7.75, d, d + 0.62, pale); m.quad([u - 0.13, 6.95, d], [u + 0.13, 6.95, d], [u + 0.13, 7.3, d + 0.6], [u - 0.13, 7.3, d + 0.6], pale) }
  m.cornice(c - 3.4, c + 3.4, 7.7, 0.45, 0.3, pale, d + 0.6)
  m.quad([c - 3.6, 8.12, d + 0.9], [c + 3.6, 8.12, d + 0.9], [c + 3.6, y, d], [c - 3.6, y, d], pale)
  m.wall(c - 3.15, c + 3.15, y, 14, d, lilac, Array.from({ length: 5 }, (_, i) => ({ u: c + (i - 2) * 0.8, y0: 8.9, y1: 10.75, w: 0.56, arch: 0.28, depth: 0.35, joinery: null })))
  m.box(c - 2.35, c + 2.35, 8.6, 8.9, d, d + 0.3, pale)
  for (let i = 0; i < 6; i += 1) shaft(m, c + (i - 2.5) * 0.8, d + 0.14, 8.9, 10.5, 0.1, pale)
  for (let i = 0; i < 5; i += 1) m.arch(c + (i - 2) * 0.8, 10.47, 0.28, 0.28, 0.13, d, d + 0.2, pale, 6)
  for (const k of [-1, 1]) under(m, k < 0 ? [[c - 2.1, 12.6], [c - 1.65, 11.5], [c, 10.95]] : [[c, 10.95], [c + 1.65, 11.5], [c + 2.1, 12.6]], 10.88, d + 0.06, pale)
  const rose = 12.7
  m.disc(c, rose, 1.12, d + 0.1, GLASS, 0.3, 24)
  for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI + Math.PI / 4; const [x, h] = [Math.cos(a) * 1.1, Math.sin(a) * 1.1], [px, py] = [-Math.sin(a) * 0.05, Math.cos(a) * 0.05]; m.quad([c - x - px, rose - h - py, d + 0.13], [c + x - px, rose + h - py, d + 0.13], [c + x + px, rose + h + py, d + 0.13], [c - x + px, rose - h + py, d + 0.13], pale) }
  m.ring(c, rose, 0.45, 0.07, d + 0.1, d + 0.16, pale)
  m.ring(c, rose, 1.12, 0.2, d, d + 0.3, pale)
  m.ring(c, rose, 1.32, 0.36, d, d + 0.2, lattice)
  for (let i = 0; i < 24; i += 1) { const a = (i / 24) * Math.PI * 2; m.turned(c + Math.cos(a) * 1.8, d + 0.12, rose + Math.sin(a) * 1.8 - 0.17, [[0, 0], [0.19, 0.1], [0.19, 0.24], [0, 0.34]], pale, 5) }
  const gable: Point[] = [[c - 3.6, 17.3], [c, 19.2], [c + 3.6, 17.3]]
  under(m, [[c - 3.15, 17], [c, 18.7], [c + 3.15, 17]], 14, d, lilac)
  for (let i = -3; i <= 3; i += 1) shaft(m, c + i * 0.84, d + 0.12, 15.6 - Math.abs(i) * 0.42 + 0.4, 17.1 - Math.abs(i) * 0.42 + 0.35, 0.09, pale)
  for (let i = -3; i < 3; i += 1) m.arch(c + (i + 0.5) * 0.84, 17.25 - Math.abs(i + 0.5) * 0.42 + 0.2, 0.32, 0.32, 0.14, d, d + 0.2, pale, 6)
  ribbon(m, gable, 0.55, -1.2, d + 0.6, pale)
  ribbon(m, gable.map(([u, h]): Point => [u, h - 0.5]), 0.24, d, d + 0.3, pale)
  cross(g, c, 0, 19.1, 1.9, paint(0x7fb0d6))
  front(g)
  for (const k of [-1, 1]) {
    const [l, r] = k < 0 ? [u0, c - 3.15] : [c + 3.15, u1], u = c + k * 4.25
    m.wall(l, r, 7.3, 14.1, 0.2, lilac, [{ u, y0: 9.4, y1: 11.1, w: 0.62, arch: 0.31, depth: 0.3, joinery: null }])
    m.mould(l, r, 7, [[0, 0], [0.2, 0.1], [0.24, 0.35], [0, 0.45]], pale, 0.2)
    for (const e of [-0.46, 0.46]) shaft(m, u + e, 0.32, 9.2, 10.9, 0.1, pale)
    m.box(u - 0.65, u + 0.65, 9.05, 9.25, 0.2, 0.5, pale)
    m.arch(u, 10.85, 0.36, 0.36, 0.26, 0.2, 0.44, pale, 8)
    m.mould(l, r, 13.6, [[0, 0], [0.18, 0.1], [0.24, 0.45], [0, 0.55]], pale, 0.2)
    // The half lunette with its trellis, and the cornice that climbs over it.
    const arc = bow([c - 5.35, 14.2], [c - 3.15, 16.6], false, 6), rise: Point[] = [[c - 5.4, 15.9], [c - 3.15, 17.2]]
    under(m, k < 0 ? rise : mirror(c, rise), 14, 0.2, lilac)
    under(m, k < 0 ? arc : mirror(c, arc), 14.1, 0.24, lattice)
    for (let i = 0; i < 5; i += 1) for (const s of [-1, 1]) { const x = c + k * (3.3 + i * 0.4), h = Math.min(0.75, 2.2 - i * 0.42); m.quad([x - 0.03, 14.2, 0.26], [x + 0.03, 14.2, 0.26], [x + s * h * 0.6 + 0.03, 14.2 + h * 1.4, 0.26], [x + s * h * 0.6 - 0.03, 14.2 + h * 1.4, 0.26], pale) }
    ribbon(m, k < 0 ? arc : mirror(c, arc), 0.22, 0.2, 0.42, pale)
    ribbon(m, k < 0 ? rise : mirror(c, rise), 0.4, -1, 0.6, pale)
    // The corner pillar and its turret.
    const p = c + k * 5.75
    m.box(p - 0.6, p + 0.6, 0, 16, -0.4, 0.8, lilac)
    for (const [h0, h1] of [[6.95, 7.4], [13.6, 14.1], [15.8, 16.2]] as const) m.box(p - 0.72, p + 0.72, h0, h1, -0.4, 0.95, pale)
    for (const e of [-0.5, 0.5]) shaft(m, p + e, 0.78, 14.1, 15.8, 0.1, pale)
    m.box(p - 0.5, p + 0.5, 16.2, 17.6, -0.3, 0.7, lilac)
    m.arch(p, 17, 0.26, 0.26, 0.12, 0.7, 0.8, pale, 6)
    m.box(p - 0.68, p + 0.68, 17.6, 18, -0.45, 0.88, pale)
    for (const e of [-0.52, 0, 0.52]) m.pediment(p + e - 0.2, p + e + 0.2, 18, 0.35, 0.75, 0.1, pale, pale)
    m.turned(p, 0.2, 18, [[0.5, 0], [0.06, 1.6], [0, 1.7]], LEAD, 8)
    cross(g, p, -0.2, 19.6, 0.7)
    front(g)
  }
  // The tower.
  const r: Rect = [0.05, 5, 0.05, 5], bells: Rect = [0.15, 4.9, 0.15, 4.9]
  m.flood = lamp(0.8, [0, 14], 10, 0.75)
  stage(g, r, { y0: 9.4, y1: 16.6, wall: lilac, trim: pale })
  stage(g, bells, { y0: 16.6, y1: 21.7, wall: lilac, trim: lilac, post: 0.8, posts: lilac, arch: { y0: 17.9, y1: 20.6, w: 1.35, bell: true, rail: true, frame: 0.12 }, crown: [0.8, 0.6] })
  faces(g, bells, (l) => { m.mould(-0.05, l + 0.05, 16.5, [[0, 0], [0.14, 0.1], [0.14, 0.3], [0, 0.4]], pale) })
  cap(g, bells, 22.3, [[-0.7, 0], [0.9, 0.7], [2.3, 1.35]], BLUE, pale)
  front(g, 2.5)
  m.turned(2.5, 0, 23.5, [[0.5, 0], [0.42, 0.5], [0.22, 1.9], [0.1, 2.7], [0, 2.8]], pale, 8)
  cross(g, 2.5, 2.5, 26.2, 1.1)
}

// --- San Lorenzo: one giant order before a round church with its dome and two white towers -------------------
export function sanLorenzo(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [59.8, -224], [64, -208.3]), L = g.length, c = 7.6, half = 5.4
  const stone = paint(0xdcc49a), brick = paint(0xb98d66, 'brick'), dark = paint(0x9c7a60, 'brick'), white = paint(0xece8df, 'plaster'), cream = paint(0xe5dcc6, 'plaster'), marble = paint(0x6d6a6b)
  m.flood = lamp(0.6, [0], 8)
  const rows = (l: number): Opening[] => l > 5 ? Array.from({ length: Math.round(l / 4.4) }, (_, i) => (i + 0.5) * (l / Math.round(l / 4.4))).map((u) => ({ u, y0: 5.2, y1: 7, w: 1.05, joinery: null })) : []
  skirt(g, plan, 10.6, brick, white, TILE, (a, z) => (a[1] < 3 && z[1] < 3 && a[0] > -1) || (a[0] > 15 && z[0] > 15), rows, paint(0x8f8678))
  // The houses of the parish, along the side street: three rows of windows framed in white.
  for (const [p, q] of sides(plan)) {
    const a = g.local(p), z = g.local(q)
    if (!(a[0] > 15 && z[0] > 15)) continue
    const l = m.at(p, q), n = Math.round(l / 4.4), wall = a[1] < 1 ? dark : brick
    for (const [y0, y1, sill, head] of [[0, 4.4, 1.7, 3.5], [4.4, 7.7, 5, 6.9], [7.7, 10.6, 8.3, 9.7]] as const) {
      const holes = Array.from({ length: n }, (_, i) => ({ u: ((i + 0.5) * l) / n, y0: sill, y1: head, w: 1.05, joinery: WOOD })).filter((_, i) => y0 > 0 || a[1] > 1 || i !== 1)
      m.wall(0, l, y0, y1, 0, wall, holes)
      for (const o of holes) border(m, o, 0.18, white)
    }
    m.box(0, l, 0, 1, 0, 0.12, paint(0x8f8678))
    m.cornice(-0.3, l + 0.3, 10.2, 0.7, 0.5, white)
    // The round corner at the back is dressed stone below and plaster above.
    if (z[1] > 40) { m.turned(l - 0.4, -0.6, 0, [[1.2, 0], [1.2, 6]], stone, 16); m.turned(l - 0.4, -0.6, 6, [[1.2, 0], [1.2, 4.3]], cream, 16) }
    if (a[1] > 1) continue
    const s = (1.5 * l) / n
    m.panel(s - 0.95, s + 0.95, 0, 3.2, 0.06, WOOD)
    m.surround({ u: s, y0: 0, y1: 3.2, w: 1.9 }, 0.38, 0, 0.16, stone, false)
    m.cornice(s - 1.5, s + 1.5, 3.5, 0.3, 0.25, stone)
    m.arch(s, 3.85, 0.85, 0.75, 0.16, 0, 0.14, stone)
    carving(m, s, 4.1, 1, 0.5, 0.03, stone, 7)
  }
  nave(g, [2.4, 12.8, 0.4, 18], 10.8, 14.1, 16.6, brick, brick, false, 5)
  // The body under the dome, eight-sided in brick.
  turns(g, 7.6, 24.5, 11.6, 8, (l) => { m.panel(0, l, 10, 14.8, 0, brick); light(m, l / 2, 12, 13.6, 1.9, GLASS); m.arch(l / 2, 12.65, 0.95, 0.95, 0.2, 0, 0.08, white, 8); m.mould(0, l, 13.9, [[0, 0], [0.12, 0.1], [0.12, 0.3], [0.3, 0.7], [0.3, 0.9]], brick); eaves(m, 0, l, 14.9, brick, TILE, 0.6) })
  vault(g, 7.6, 24.5, 8, 15.1, [[11.9, 0], [8, 1.7]], TILE)
  // Ring, dome and lantern.
  m.flood = lamp(0.7, [15.5, 23], 8, 0.6)
  turns(g, 7.7, 23.7, 8.1, 24, (l, i) => {
    m.wall(0, l, 15.4, 20, 0, cream)
    if (i % 2 === 0) { m.panel(l / 2 - 0.76, l / 2 + 0.76, 17.56, 19.14, 0.03, white); m.panel(l / 2 - 0.62, l / 2 + 0.62, 17.7, 19, 0.05, paint(0x9fb4c4, 'plaster')) }
    m.mould(-0.02, l + 0.02, 19.6, [[0, 0], [0.12, 0.1], [0.4, 0.45], [0.4, 0.6]], cream)
    m.panel(-0.02, l + 0.02, 20.2, 20.4, 0.55, TILE)
    m.quad([-0.02, 20.4, 0.55], [l + 0.02, 20.4, 0.55], [l, 20.65, 0], [0, 20.65, 0], TILE)
  })
  vault(g, 7.7, 23.7, 24, 20.6, [[8.1, 0], [7.5, 0.7], [6.5, 1.5], [5.2, 2.2], [3.8, 2.7], [2.4, 3]], paint(0x5670a6, 'tile'))
  turns(g, 7.7, 23.7, 2.3, 8, (l) => {
    m.panel(0, l, 23.2, 27.4, 0, cream)
    light(m, l / 2, 24, 26.5, 0.85, VOID)
    m.box(-0.17, 0.17, 23.4, 27.2, -0.1, 0.1, white)
    m.cornice(-0.1, l + 0.1, 27.2, 0.5, 0.35, cream)
  })
  vault(g, 7.7, 23.7, 16, 27.7, [[2.6, 0], [2.2, 0.4], [1.4, 0.9], [0.5, 1.2], [0.2, 1.4]], paint(0x5670a6, 'tile'))
  cross(g, 7.7, 23.7, 29, 2.2, paint(0x6d4a38, 'iron'))
  // The towers.
  for (const u of [2.2, 11.4]) {
    const r: Rect = [u - 2.35, u + 2.35, 4.7, 9.4]
    m.flood = lamp(0.8, [0, 14.5], 10, 0.7)
    stage(g, r, { y0: 10.6, y1: 17.6, wall: white, trim: white })
    stage(g, r, { y0: 17.6, y1: 22.8, wall: white, trim: white, post: 0.75, posts: white, arch: { y0: 18.5, y1: 21.5, w: 1.4, bell: true, rail: true, frame: 0.16 }, crown: [0.7, 0.55] })
    cap(g, r, 23.3, [[-0.7, 0], [1, 0.75], [2.35, 1.5]], BLUE, cream)
    front(g, 7.05)
    m.turned(u, 0, 24.6, [[0.35, 0], [0.18, 0.4], [0.4, 0.75], [0.36, 1.1], [0, 1.4]], white, 8)
    cross(g, u, 7.05, 25.9, 1.4)
  }
  // The rest of the front's width, in brick.
  m.flood = lamp(0.95, [0, 9], 11)
  front(g)
  m.wall(0, c - half, 0, 10.6, 0, brick)
  m.wall(c + half, L, 0, 10.6, 0, dark, [{ u: 14.6, y0: 5, y1: 6.9, w: 1.05, joinery: WOOD }, ...([] as Opening[])])
  m.surround({ u: 14.6, y0: 5, y1: 6.9, w: 1.05 }, 0.16, 0, 0.05, white, false)
  m.panel(14.1, 15.1, 8.3, 9.7, 0.03, GLASS, 0.7)
  m.surround({ u: 14.6, y0: 8.3, y1: 9.7, w: 1 }, 0.16, 0, 0.05, white, false)
  m.box(c + half, L, 0, 1, 0, 0.12, stone)
  m.cornice(c + half, L + 0.5, 10.2, 0.7, 0.5, white)
  const d = 0.8
  m.wall(c - half, c + half, 0, 13.4, d, stone, [{ u: c, y0: 0.2, y1: 4.4, w: 2.4, depth: 0.6, back: WOOD, joinery: null }, ...([] as Opening[])])
  m.panel(c - 0.85, c + 0.85, 8.6, 10.9, d + 0.03, GLASS, 0.35)
  m.railing(c - 0.85, c + 0.85, 8.6, 2.3, d + 0.03, d + 0.08)
  m.surround({ u: c, y0: 8.6, y1: 10.9, w: 1.7 }, 0.3, d, 0.12, stone)
  m.cornice(c - 1.4, c + 1.4, 11.3, 0.4, 0.35, stone, d)
  for (const u of [c - half, c + half]) m.quad([u, 0, 0], [u, 0, d], [u, 14.2, d], [u, 14.2, 0], stone, 0.5, 1, [[u < c ? -1 : 1, 0, 0], [u < c ? -1 : 1, 0, 0], [u < c ? -1 : 1, 0, 0], [u < c ? -1 : 1, 0, 0]])
  m.box(c - half - 0.12, c + half + 0.12, 0, 1.3, 0, d + 0.2, paint(0xa89c88))
  for (const k of [-1, 1]) for (const [o, w, out] of [[4.45, 1.75, 0.42], [2.75, 1, 0.2]] as const) {
    const u = c + k * o
    m.box(u - w / 2 - 0.12, u + w / 2 + 0.12, 0, 1.7, d, d + out + 0.14, stone)
    m.box(u - w / 2, u + w / 2, 1.7, 13.4, d, d + out, stone)
    m.mould(u - w / 2 - 0.08, u + w / 2 + 0.08, 11.5, [[out, 0], [out + 0.1, 0.05], [out + 0.1, 0.16], [out, 0.2]], stone, d)
    // Brackets for capitals.
    for (const e of w > 1.2 ? [-0.55, 0, 0.55] : [0]) { m.box(u + e - 0.2, u + e + 0.2, 12.1, 13.3, d, d + out + 0.24, stone); m.turned(u + e, d + out + 0.16, 12, [[0, 0], [0.22, 0.16], [0.22, 0.34], [0, 0.5]], stone, 6) }
    m.mould(u - w / 2 - 0.12, u + w / 2 + 0.12, 13.1, [[out, 0], [out + 0.3, 0.2], [out + 0.3, 0.36], [out, 0.4]], stone, d)
  }
  for (const [y, h, out] of [[13.4, 0.55, 0.42], [13.95, 0.6, 0.36]] as const) m.box(c - half - 0.1, c + half + 0.1, y, y + h, 0, d + out, stone)
  m.cornice(c - half - 0.7, c + half + 0.7, 14.45, 0.65, 0.65, stone, d + 0.36, true)
  m.pediment(c - half - 0.7, c + half + 0.7, 15.05, 2.7, d + 0.3, 0.72, stone, stone)
  oval(m, c, 16.1, 0.5, 0.5, d + 0.3, VOID, stone, 0.2, 0.16)
  m.quad([c - half - 0.6, 15, d], [c + half + 0.6, 15, d], [c + half + 0.6, 14.5, -1], [c - half - 0.6, 14.5, -1], TILE)
  for (const u of [c - half, c, c + half]) { m.turned(u, d + 0.2, u === c ? 18 : 15.6, [[0.34, 0], [0.18, 0.4], [0.36, 0.7], [0.34, 1], [0, 1.3]], white, 8); if (u !== c) cross(g, u, -d, 16.7, 1.1) }
  front(g)
  // The door, in dark marble under a curved pediment.
  for (const k of [-1, 1]) { m.box(c + k * 1.6 - 0.4, c + k * 1.6 + 0.4, 0, 4.6, d, d + 0.42, marble); m.box(c + k * 1.6 - 0.28, c + k * 1.6 + 0.28, 3.9, 4.9, d, d + 0.62, marble) }
  m.box(c - 2.1, c + 2.1, 4.4, 5.1, d, d + 0.5, marble)
  m.cornice(c - 2.3, c + 2.3, 5, 0.32, 0.3, marble, d + 0.45)
  m.arch(c, 5.3, 2, 1, 0.3, d, d + 0.8, marble, 12)
  under(m, Array.from({ length: 9 }, (_, i): Point => { const a = Math.PI * (1 - i / 8); return [c + Math.cos(a) * 2, 5.3 + Math.sin(a)] }), 5.2, d + 0.35, marble)
  carving(m, c, 5.8, 1.5, 0.6, d + 0.36, marble, 8)
}

// --- La Merced: a carved altarpiece of stone in a wall of brick, by the University -----------------------------
export function laMerced(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [118, -353.2], [121, -332.6]), L = g.length, c = 10.3
  const stone = paint(0xc7a582), field = paint(0xd2b390), brick = paint(0xb99a7b, 'brick'), plate = paint(0xd5cbbd, 'plaster'), plinth = paint(0x8a93a0, 'plaster'), gold = paint(0xdcc08c, 'plaster')
  const rose = paint(0xc7a29c, 'plaster'), chalk = paint(0xd9cbc0, 'plaster')
  const south = (b: number): number => L - (b * 5.1) / 19.7
  m.flood = lamp(0.55, [0], 8)
  const side = (a: Point, z: Point): boolean => a[0] > 20 && z[1] > 15 && z[1] < 21
  skirt(g, plan, 9.4, brick, brick, TILE, (a, z) => (a[1] < 0.5 && z[1] < 0.5) || side(a, z))
  // Along the little square: courses of rose and white between buttresses.
  const l = m.at(g.put(L, 0), g.put(15.7, 19.7))
  for (let y = 0, i = 0; y < 10.2; y += 0.6, i += 1) m.wall(0, l, y, Math.min(10.2, y + 0.6), 0, i % 2 ? rose : chalk)
  m.panel(0, l, 0, 2.2, 0.03, plinth)
  for (let u = 0; u < l - 1; u += 4) {
    m.box(u, u + 1.15, 0, 10.2, 0, 0.4, brick)
    if (u + 2.6 < l && u !== 4 && u !== 12) { m.panel(u + 2.1, u + 3, 5.6, 6.7, 0.04, VOID); m.box(u + 1.95, u + 3.15, 5.35, 5.6, 0, 0.1, brick) }
    if (u === 4 || u === 12) { m.arch(u + 2.6, 5.1, 1.15, 0.9, 0.35, 0, 0.08, brick); if (u === 12) m.panel(u + 1.8, u + 3.4, 0, 4.2, 0.05, WOOD) }
  }
  eaves(m, 0, l, 10.2, brick)
  sheet(g, [[L, 0, 10.6], [15.7, 19.7, 10.6], [14.6, 19.7, 11.6], [15.6, 0, 11.6]], TILE)
  fins(g, [0.2, 4.2, 8.2, 12.2, 16.2, 20.4, 24.6], south, 15.4, 9.6, 13.4, 14.8, brick)
  fins(g, [8.4, 13, 17.6, 22.2, 26.6], (b) => (b < 38 ? (-6.5 * b) / 38 : 0) + 0.4, 4.9, 9.6, 12.4, 14.6, brick)
  nave(g, [4.9, 15.5, 0.3, 32], 9.6, 15, 17.8, brick, brick, false, 4.4)
  nave(g, [-4.4, 14.6, 30.2, 38], 9.4, 15.6, 17.9, brick, brick, true, 6)
  nave(g, [-5, 13, 37, 50], 9.4, 13, 15.2, brick, brick)

  // The front: a plain screen, higher than its aisles, with a pediment on it.
  m.flood = lamp(1, [0, 9.4], 9, 0.2)
  front(g)
  const top = 15.6
  m.wall(0, L, 0, top, 0, brick)
  for (const [u, k] of [[L, 1], [0, -1]] as const) {
    m.at(...(k > 0 ? [g.put(u, 0), g.put(u, 1)] as const : [g.put(u, 1), g.put(u, 0)] as const))
    m.wall(0, 1, 9, top, 0, brick)
  }
  front(g, 1)
  m.quad([0, 9, 0], [L, 9, 0], [L, top, 0], [0, top, 0], brick, 0.5, 1, [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]])
  front(g)
  m.panel(c - 5.9, c + 5.9, 0, top, 0.05, field)
  for (const k of [-1, 1]) for (let y = 2.9; y < 14.4; y += 1.78) { const u = c + k * 8.3 + (k < 0 ? -0.2 : 0.1); m.box(u - 1.3, u + 1.3, y, y + 1.42, 0, 0.05, plate) }
  m.panel(0, L, 0, 2.3, 0.07, plinth)
  m.cornice(-0.4, L + 0.4, top - 0.1, 0.75, 0.6, stone, 0)
  m.quad([0, top + 0.68, 0.3], [L, top + 0.68, 0.3], [L, top + 0.68, -1], [0, top + 0.68, -1], stone)
  m.pediment(c - 5.9, c + 5.9, top + 0.65, 3.3, -0.1, 0.55, stone, gold)
  // Door, columns in pairs with a friar between them, and the scrolls at their sides.
  const plinths = 2.15
  under(m, [[c - 1.6, 4.6], ...ellipse(c, 4.6, 1.6, 1.6, 20).slice(1, 10), [c + 1.6, 4.6]], 0, 0.1, paint(0x4c5a64, 'wood'))
  for (let y = 0.5; y < 5.4; y += 0.55) for (let i = 0; i < 8; i += 1) { const u = c - 1.33 + i * 0.38; if (Math.abs(u - c) < Math.sqrt(Math.max(0, 2.4 - Math.max(0, y - 4.6) ** 2 * 1.4))) m.panel(u - 0.045, u + 0.045, y, y + 0.09, 0.13, VOID) }
  m.box(c - 0.03, c + 0.03, 0, 6.1, 0.1, 0.15, VOID)
  m.arch(c, 4.6, 1.6, 1.6, 0.48, 0.05, 0.42, stone, 14)
  carving(m, c, 7.5, 2.4, 1.6, 0.25, stone, 18)
  m.box(c - 0.55, c + 0.55, 6.9, 8.3, 0.05, 0.62, stone)
  for (const k of [-1, 1]) {
    m.box(c + k * 1.84 - 0.24, c + k * 1.84 + 0.24, 0, 4.6, 0.05, 0.42, stone)
    const [l0, l1] = k < 0 ? [c - 4.75, c - 2.05] : [c + 2.05, c + 4.75]
    m.box(l0, l1, 0, plinths, 0.05, 1.25, paint(0x7d7a78))
    m.box(l0, l1, plinths, 8.6, 0.05, 0.4, stone)
    for (const o of [2.5, 4.3]) {
      m.column(c + k * o, 0.82, plinths, 8.1, 0.31, stone, 12, 0.08)
      carving(m, c + k * o, 3.2, 0.62, 1.7, 0.98, stone, 7)
    }
    m.panel(c + k * 3.4 - 0.42, c + k * 3.4 + 0.42, 4, 6.4, 0.42, paint(0x7c6650))
    m.arch(c + k * 3.4, 6.4, 0.42, 0.42, 0.14, 0.4, 0.58, stone, 8)
    m.statue(c + k * 3.4, 4.2, 0.68, 2.25, stone)
    carving(m, c + k * 3.4, 3.5, 0.8, 1, 0.5, stone, 8)
    carving(m, c + k * 3.4, 7.4, 0.9, 0.9, 0.45, stone, 8)
    // Foliage outside the columns.
    for (const [y, w] of [[2.9, 1.2], [4.2, 0.95], [5.6, 0.85], [7, 0.7]] as const) carving(m, c + k * (4.95 + w * 0.42), y, w, 1.35, 0.12, stone, 9)
    // Entablature, broken forward over each pair.
    m.box(l0 - 0.1, l1 + 0.1, 8.1, 9, 0.05, 1.2, stone)
    m.cornice(l0 - 0.1, l1 + 0.1, 8.9, 0.55, 0.42, stone, 1.15)
    carving(m, c + k * 3.4, 8.7, 0.9, 0.8, 1.2, stone, 7)
    // Second body: reliefs under the windows.
    m.box(l0 + 0.1, l1 - 0.2, 9.4, 10.3, 0.05, 0.6, stone)
    carving(m, c + k * 3.35, 11.1, 2, 1.7, 0.3, stone, 15)
    m.statue(c + k * 3.3, 10.3, 0.45, 1.5, stone)
    m.panel(c + k * 3.35 - 0.62, c + k * 3.35 + 0.62, 12.3, 13.5, 0.09, GLASS, k > 0 ? 0.7 : 0.4)
    m.railing(c + k * 3.35 - 0.62, c + k * 3.35 + 0.62, 12.3, 1.2, 0.09, 0.13)
    m.surround({ u: c + k * 3.35, y0: 12.3, y1: 13.5, w: 1.24 }, 0.24, 0.05, 0.16, stone)
    m.pediment(c + k * 3.35 - 1.15, c + k * 3.35 + 1.15, 13.85, 0.65, 0.05, 0.42, stone, stone)
  }
  m.box(c - 2.1, c + 2.1, 8.5, 9.3, 0.05, 0.62, stone)
  m.balustrade(c - 1.2, c + 1.2, 9.4, 0.6, 0.62, stone, 1.2)
  m.box(c - 1.9, c + 1.9, 9.3, 13.4, 0.05, 0.3, stone)
  m.panel(c - 0.66, c + 0.66, 10, 11.9, 0.33, paint(0x7c6650))
  m.arch(c, 11.9, 0.66, 0.66, 0.2, 0.3, 0.55, stone, 10)
  m.statue(c, 10, 0.68, 2.2, stone)
  for (const k of [-1, 1]) { m.box(c + k * 1.45 - 0.34, c + k * 1.45 + 0.34, 9.3, 10, 0.05, 0.85, stone); m.column(c + k * 1.45, 0.6, 10, 13.1, 0.2, stone, 10, 0.08) }
  carving(m, c, 12.9, 1.3, 0.7, 0.4, stone, 9)
  m.box(c - 1.9, c + 1.9, 13.1, 13.6, 0.05, 0.8, stone)
  m.pediment(c - 2.05, c + 2.05, 13.6, 1.05, 0.05, 0.85, stone, stone)
  // The bell tower behind the left corner.
  const r: Rect = [-0.1, 5, 1, 6.1]
  m.flood = lamp(1, [0, 15.6], 9, 0.1)
  stage(g, r, { y0: 9, y1: 16.6, wall: gold, trim: stone })
  stage(g, r, { y0: 16.6, y1: 21, wall: gold, trim: stone, post: 0.8, posts: gold, arch: { y0: 17.3, y1: 20.2, w: 1.35, bell: true, rail: true, frame: 0.18 }, crown: [0.7, 0.6] })
  cap(g, r, 21.5, [[-0.8, 0], [1, 0.8], [2.55, 1.7]], TILE, stone)
  front(g, 3.55)
  m.turned(2.45, 0, 23, [[0.3, 0], [0.16, 0.4], [0.32, 0.7], [0.3, 0.95], [0, 1.2]], stone, 8)
  cross(g, 2.45, 3.55, 24.1, 1.6)
}

// --- San Juan de Dios: red sandstone, cream plaster and blue tile round an oval nave ---------------------------
export function sanJuan(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [47.5, 113.1], [26.8, 122.8]), c = 10.6, wide: Rect = [1.4, 19.8, 0, 6]
  const stone = paint(0xa67a62), cream = paint(0xe9dcc0, 'plaster'), trim = paint(0xc79f80), brick = paint(0xb99473, 'brick'), base = paint(0x957462), blue = paint(0x41629c, 'tile')
  m.flood = lamp(0.55, [0], 8)
  // The low rooms around it, with panels of brick framed in plaster.
  skirt(g, plan, 6.4, cream, trim, blue, (a, z) => a[1] < 0.5 && z[1] < 0.5, () => [])
  for (const [p, q] of sides(plan)) { const a = g.local(p), z = g.local(q), l = m.at(p, q); if ((a[1] < 0.5 && z[1] < 0.5) || l < 3) continue; const n = Math.max(1, Math.round(l / 5)); for (let i = 0; i < n; i += 1) { m.panel((i * l) / n + 0.5, ((i + 1) * l) / n - 0.5, 1.5, 5.6, 0.03, brick); m.panel((i + 0.5) * (l / n) - 0.35, (i + 0.5) * (l / n) + 0.35, 2.6, 3.5, 0.05, VOID) } }
  front(g)
  for (const [l, r] of [[0, wide[0]], [wide[1], g.length]] as const) { m.wall(l, r, 0, 6.4, 0, cream); m.panel(l + 0.25, r - 0.25, 1.5, 5.6, 0.03, brick); m.box(l, r, 0, 1.3, 0, 0.1, base); eaves(m, l, r, 6.4, trim, blue) }
  // The oval: eight sides, a scroll at every corner and a roof of blue tile.
  const [u, b, R] = [10.8, 9.7, 9.2]
  turns(g, u, b, R, 8, (l) => {
    m.wall(0, l, 6, 14.2, 0, cream, [{ u: l / 2, y0: 10.6, y1: 12.6, w: 1.3, depth: 0.4 }])
    m.surround({ u: l / 2, y0: 10.6, y1: 12.6, w: 1.3 }, 0.22, 0, 0.08, trim)
    for (const e of [0.4, l - 0.4]) m.box(e - 0.4, e + 0.4, 6.4, 13.8, 0, 0.22, trim)
    m.cornice(-0.35, l + 0.35, 13.7, 0.95, 0.75, trim, 0)
    // The scrolls lean on it from the lower roofs.
    const run = bow([0, 0], [1.7, 3.6], true, 5)
    for (const e of [0.05, l - 0.6]) for (let i = 0; i + 1 < run.length; i += 1) {
      const [p, h] = run[i]!, [q, k] = run[i + 1]!
      m.quad([e, 7.8 + h, 1.7 - p], [e + 0.55, 7.8 + h, 1.7 - p], [e + 0.55, 7.8 + k, 1.7 - q], [e, 7.8 + k, 1.7 - q], trim)
      for (const f of [e, e + 0.55]) m.quad([f, 6.4, 1.7 - p], [f, 6.4, 1.7 - q], [f, 7.8 + k, 1.7 - q], [f, 7.8 + h, 1.7 - p], cream, 0.5, 1, [[f === e ? -1 : 1, 0, 0], [f === e ? -1 : 1, 0, 0], [f === e ? -1 : 1, 0, 0], [f === e ? -1 : 1, 0, 0]])
    }
  })
  vault(g, u, b, 8, 14.6, [[R + 0.8, 0], [R - 0.9, 1], [R - 3.2, 2.5], [R - 6, 3.8], [0.5, 4.8]], blue, RIB)
  front(g, b)
  urn(m, u, 0, 19.3, 1.6, trim)

  // Lower order: dressed stone, and plaster panels with brick in them under each tower.
  m.flood = lamp(1, [0, 9.6], 9, 0.7)
  front(g)
  m.wall(wide[0], wide[1], 0, 9, 0, stone)
  m.box(wide[0] - 0.1, wide[1] + 0.1, 0, 1.6, 0, 0.18, base)
  for (const k of [-1, 1]) {
    const t = c + k * 6.3
    m.box(t - 1.45, t + 1.45, 2, 8.2, 0, 0.05, cream)
    for (const y of [2.6, 5.6]) for (const [w, i] of [[1.02, 0], [0.86, 0.16]] as const) m.panel(t - w, t + w, y + (0.16 - i), y + 2.15 - (0.16 - i), 0.06 + i * 0.05, brick)
    m.box(t - 0.55, t + 0.55, 4.85, 5.45, 0, 0.08, paint(0xd8d0c0))
    // Clustered pilasters beside the door, on pedestals of grey stone.
    m.box(c + k * 2.65 - 1.05, c + k * 2.65 + 1.05, 0, 1.7, 0, 1.05, paint(0x857868))
    m.box(c + k * 2.65 - 0.9, c + k * 2.65 + 0.9, 1.7, 8.6, 0, 0.5, stone)
    m.pilaster(c + k * 3.05, 0.95, 1.7, 8.6, 0.5, 0.4, stone, 0.7)
    m.pilaster(c + k * 1.95, 0.5, 1.7, 8.6, 0.4, 0.3, stone, 0.7)
    m.box(c + k * 2.65 - 1.1, c + k * 2.65 + 1.1, 8.5, 9.2, 0, 1.1, stone)
    m.cornice(c + k * 2.65 - 1.15, c + k * 2.65 + 1.15, 9.1, 0.65, 0.55, stone, 1.05)
    m.box(c + k * 2.65 - 0.95, c + k * 2.65 + 0.95, 9.7, 10.7, -0.2, 0.9, stone)
    for (const e of [-0.45, 0.45]) urn(m, c + k * 2.65 + e, 0.45, 10.7, 1.1, stone)
  }
  for (const [l, r] of [[wide[0] - 0.4, c - 3.6], [c + 3.6, wide[1] + 0.4]] as const) { m.box(l + 0.3, r, 8.5, 9.1, 0, 0.25, stone); m.cornice(l, r, 9, 0.75, 0.75, stone, 0.1, true) }
  m.panel(c - 1.25, c + 1.25, 0.7, 5.6, 0.08, paint(0x3b4138, 'wood'))
  m.box(c - 0.03, c + 0.03, 0.7, 5.6, 0.05, 0.13, VOID)
  for (let i = 0; i < 4; i += 1) m.box(c - 1.9, c + 1.9, i * 0.18, (i + 1) * 0.18, 0, 1.9 - i * 0.35, base)
  m.surround({ u: c, y0: 0.7, y1: 5.6, w: 2.5 }, 0.32, 0, 0.3, stone, false)
  carving(m, c, 6.05, 1.5, 0.6, 0.25, stone, 9)
  // The oval of the holy souls breaks the cornice.
  oval(m, c, 7.75, 0.98, 1.3, 0.3, paint(0xd9c9a6), paint(0x4c4a46), 0.2, 0.34)
  carving(m, c, 7.75, 1.4, 1.9, 0.4, paint(0xe2d4b4), 14)
  // Between the towers: the window in its frame and the parapet that swings down from it.
  m.wall(c - 3.9, c + 3.9, 9.4, 13.4, -0.4, cream)
  m.panel(c - 0.75, c + 0.75, 10, 12.4, -0.2, paint(0x4d7f78, 'glass'), 0.7)
  m.railing(c - 0.75, c + 0.75, 10, 2.4, -0.2, -0.14)
  m.surround({ u: c, y0: 10, y1: 12.4, w: 1.5 }, 0.42, -0.4, 0.42, stone)
  for (const k of [-1, 1]) {
    m.pilaster(c + k * 1.45, 0.42, 9.6, 12.9, -0.4, 0.5, stone, 0.5)
    const run = bow([c - 3.8, 11.7], [c - 1.6, 13.2], true, 6), line = k < 0 ? run : mirror(c, run)
    under(m, line, 9.6, -0.1, cream)
    ribbon(m, line, 0.26, -0.5, 0.14, trim)
    for (let i = 0; i + 1 < line.length; i += 1) { const p = line[i]!, q = line[i + 1]!; m.quad([p[0], p[1] + 0.02, -0.1], [q[0], q[1] + 0.02, -0.1], [q[0], q[1] - 0.3, -1.2], [p[0], p[1] - 0.3, -1.2], blue) }
  }
  ribbon(m, [...bow([c - 1.9, 13], [c, 14.1], false, 5), ...bow([c, 14.1], [c + 1.9, 13], true, 5).slice(1)], 0.42, -0.6, 0.35, stone)
  carving(m, c, 13.2, 1.3, 0.8, 0, stone, 9)
  urn(m, c, 0, 14.05, 0.9, stone)
  // The towers.
  for (const k of [-1, 1]) {
    const t = c + k * 6.3, r: Rect = [t - 2.75, t + 2.75, 0.15, 5.6], upper: Rect = [t - 2.45, t + 2.45, 0.45, 5.3]
    m.flood = lamp(0.9, [0, 9.7, 16.6], 8, 0.7)
    stage(g, r, { y0: 9, y1: 16, wall: cream, trim, arch: { y0: 11.9, y1: 14.5, w: 1.5, blind: cream, frame: 0.3 }, crown: [0.75, 0.6] })
    faces(g, r, (l) => { for (const e of [0.48, l - 0.48]) { m.box(e - 0.48, e + 0.48, 9.8, 15.8, 0, 0.1, stone); m.box(e - 0.56, e + 0.56, 9.7, 10.7, 0, 0.2, stone) } })
    stage(g, upper, { y0: 16.5, y1: 21.2, wall: cream, trim, post: 0.6, posts: trim, arch: { y0: 17.6, y1: 20, w: 1.2, bell: true, frame: 0.28 }, crown: [0.95, 0.75] })
    cap(g, upper, 21.9, [[-0.85, 0], [0.3, 0.45], [1.5, 1.25], [2.4, 2.3]], paint(0x7a8fae, 'tile'), trim)
    front(g, 2.9)
    m.turned(t, 0, 24, [[0.32, 0], [0.4, 0.3], [0.2, 0.55], [0.34, 0.95], [0.3, 1.3], [0.06, 1.7], [0, 1.8]], LEAD, 8)
    cross(g, t, 2.9, 25.6, 1.3)
  }
}

// --- El Carmen: two towers over the head of the Floridablanca garden ---------------------------------------------
export function elCarmen(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-112.7, 542], [-132, 544.3]), L = g.length, c = L / 2
  const brick = paint(0xc9a083, 'brick'), white = paint(0xe8dcc4, 'plaster'), stone = paint(0xcda06a), field = paint(0xd3ab7e), dark = paint(0xb48a5c), cream = paint(0xdcc398, 'plaster'), old = paint(0xb5977a, 'brick')
  m.flood = lamp(0.55, [0], 8)
  const annexe = (a: Point, z: Point): boolean => a[0] < -8 && z[0] < 0.5 && a[1] < 3 && z[1] < 3
  skirt(g, plan, 8.6, brick, dark, TILE, (a, z) => (a[1] < 0.6 && z[1] < 0.6 && a[0] > -1) || annexe(a, z) || (a[0] > 19 && z[1] > 50))
  nave(g, [4.6, 13.4, 3, 28], 8.8, 14, 16.2, brick, dark, false, 5)
  fins(g, [10.2, 15.6, 21], () => 18.9, 13.4, 8.8, 11.4, 13.2, brick, 1.1)
  fins(g, [10.2, 15.6, 21], () => 0.6, 4.6, 8.8, 11.4, 13.2, brick, 1.1)
  nave(g, [1.6, 16.9, 26, 36], 8.8, 13.4, 15.2, brick, dark, true)
  // Its long side: panels of plaster between brick piers, blind arches below and a light in each bay.
  const l = m.at(g.put(L, 0), g.put(15.7, 54.5))
  m.wall(0, l, 0, 8.6, 0, brick)
  m.box(0, l, 0, 1, 0, 0.1, dark)
  for (let i = 0; i < 4; i += 1) {
    const u = 8.4 + i * 4.8
    under(m, [[u - 1.25, 2.9], ...ellipse(u, 2.9, 1.25, 1.25, 16).slice(1, 8), [u + 1.25, 2.9]], 1, 0.03, cream)
    m.arch(u, 2.9, 1.25, 1.25, 0.35, 0, 0.06, dark, 8)
    for (const [y0, y1] of [[4.8, 6.1], [6.4, 7.7]] as const) for (const k of [-1, 1]) m.panel(u + k * 1.25 - 0.55, u + k * 1.25 + 0.55, y0, y1, 0.03, cream)
    m.panel(u - 0.42, u + 0.42, 5.8, 7.5, 0.05, GLASS, i % 2 ? 0.7 : 0.4)
    m.surround({ u, y0: 5.8, y1: 7.5, w: 0.84 }, 0.18, 0, 0.1, white)
  }
  for (const [y0, y1] of [[1.3, 3.6], [3.9, 6.2], [6.5, 8.8], [9.4, 11.7]] as const) m.panel(27.2, 34.8, y0, y1, 0.04, cream)
  m.wall(26, 36, 8.6, 13.4, -0.02, brick)
  eaves(m, 0, 26, 8.6, dark)
  eaves(m, 36, l, 8.6, dark)
  nave(g, [4.8, 13, 36, 47], 8.8, 12.4, 14.4, brick, dark)
  turns(g, 7.9, 30.8, 6.2, 8, (l) => { m.panel(0, l, 13, 16.8, 0, brick); light(m, l / 2, 14.2, 16, 1.2, GLASS); eaves(m, 0, l, 16.9, white, BLUE) })
  vault(g, 7.9, 30.8, 8, 17.1, [[6.5, 0], [5.6, 1.6], [4.2, 3.1], [2.3, 4.3], [0.4, 4.9]], BLUE, RIB)
  front(g, 30.8)
  urn(m, 7.9, 0, 21.8, 1.6, white)
  // The old hall beside it, now a museum: a plain gable with a lunette.
  const h = axes(m, [-104, 542.3], [-112.6, 543.4]), H = h.length, q = H / 2
  nave(h, [0, H, 0, 47], 0, 9.2, 12.2, old, dark)
  front(h)
  m.box(0, H, 0, 1, 0, 0.12, dark)
  ribbon(m, [[-0.4, 9.2], [q, 12.4], [H + 0.4, 9.2]], 0.45, -0.3, 0.4, dark)
  m.panel(q - 1.5, q + 1.5, 0, 3.9, 0.05, WOOD)
  m.surround({ u: q, y0: 0, y1: 3.9, w: 3 }, 0.34, 0, 0.12, white, false)
  m.panel(q - 0.9, q + 0.9, 5.1, 7.9, 0.04, GLASS, 0.7)
  m.surround({ u: q, y0: 5.1, y1: 7.9, w: 1.8 }, 0.3, 0, 0.1, white, false)
  m.balcony(q, 2.6, 5.1, 0.5, 0, dark)
  under(m, [[q - 1.1, 9.4], ...ellipse(q, 9.4, 1.1, 0.95).slice(1, 10), [q + 1.1, 9.4]], 9.4, 0.05, VOID)
  m.arch(q, 9.4, 1.1, 0.95, 0.2, 0, 0.12, white, 10)
  for (const o of [-0.36, 0.36]) m.box(q + o - 0.1, q + o + 0.1, 9.4, 10.3, 0, 0.12, white)

  // The front: brick and white strips under the towers, stone in the middle.
  m.flood = lamp(1, [0, 9.6], 9, 0.35)
  front(g)
  const top = 15.4, bay = 4.05
  m.wall(0, c - bay, 0, top, 0, brick, [{ u: c - 6.95, y0: 6.1, y1: 8.2, w: 1.55, depth: 0.4 }])
  m.wall(c + bay, L, 0, top, 0, brick, [{ u: c + 6.95, y0: 6.1, y1: 8.2, w: 1.55, depth: 0.4 }])
  m.wall(c - bay, c + bay, 0, top, 0, field, [{ u: c, y0: 0, y1: 5.2, w: 3, arch: 1.5, depth: 0.8, back: paint(0x45658c, 'wood'), joinery: null }])
  m.box(-0.1, L + 0.1, 0, 1.3, 0, 0.2, dark)
  for (const k of [-1, 1]) {
    const u = c + k * 6.95
    m.surround({ u, y0: 6.1, y1: 8.2, w: 1.55 }, 0.2, 0, 0.08, white)
    m.railing(u - 0.77, u + 0.77, 6.1, 2.1, -0.3, 0.02)
    oval(m, u, 2.7, 0.66, 0.98, 0, VOID, white, 0.18, 0.12)
    for (const [o, w] of [[4.6, 0.95], [9.2, 0.95]] as const) { m.box(c + k * o - w / 2, c + k * o + w / 2, 1.3, top, 0, 0.14, white); m.box(c + k * o - w / 2 - 0.06, c + k * o + w / 2 + 0.06, 0, 1.5, 0, 0.26, dark) }
    m.box(u - 0.4, u + 0.4, 9.7, top, 0, 0.12, white)
    m.mould(k < 0 ? -0.1 : c + bay, k < 0 ? c - bay : L + 0.1, 9.2, [[0.1, 0], [0.24, 0.08], [0.24, 0.34], [0.1, 0.44]], white)
    m.panel(u - 0.55, u + 0.55, 4.5, 5, 0.03, white)
  }
  oval(m, c + 6.95, 13.6, 0.68, 0.68, 0.12, CLOCK, paint(0x3e4a5c), 0.12, 0.1)
  m.box(c + 6.92, c + 6.98, 13.6, 14.1, 0.16, 0.22, VOID)
  m.box(c + 6.6, c + 6.95, 13.57, 13.63, 0.16, 0.22, VOID)
  // The portal: fluted pairs, a carved frieze; over it a great window between two saints.
  m.surround({ u: c, y0: 0, y1: 5.2, w: 3, arch: 1.5 }, 0.42, 0, 0.26, stone, false)
  for (const k of [-1, 1]) {
    m.box(c + k * 1.75 - 0.3, c + k * 1.75 + 0.3, 3.55, 3.85, 0, 0.36, stone)
    m.box(c + k * 3.1 - 1, c + k * 3.1 + 1, 0, 1.7, 0, 0.62, dark)
    carving(m, c + k * 3.1, 0.9, 0.9, 0.7, 0.62, stone, 7)
    for (const o of [2.55, 3.55]) { m.pilaster(c + k * o, 0.66, 1.7, 5.9, 0, 0.4, stone, 0.5); for (const e of [-0.18, 0, 0.18]) m.box(c + k * o + e - 0.03, c + k * o + e + 0.03, 2.2, 5.2, 0.4, 0.45, stone) }
  }
  m.box(c - bay, c + bay, 5.9, 6.7, 0, 0.45, stone)
  for (let i = 0; i < 9; i += 1) carving(m, c - 3.4 + i * 0.85, 6.3, 0.7, 0.45, 0.45, dark, 3)
  m.cornice(c - bay - 0.05, c + bay + 0.05, 6.65, 0.5, 0.45, stone, 0.4, true)
  m.box(c - bay, c + bay, 7.1, 7.7, 0, 0.34, stone)
  m.panel(c - 0.82, c + 0.82, 8.3, 10.6, 0.05, GLASS, 0.75)
  under(m, [[c - 0.82, 10.6], ...ellipse(c, 10.6, 0.82, 0.55).slice(1, 10), [c + 0.82, 10.6]], 10.6, 0.05, GLASS)
  m.railing(c - 0.82, c + 0.82, 8.3, 2.7, 0.05, 0.09)
  m.surround({ u: c, y0: 8.3, y1: 11.15, w: 1.64, arch: 0.55 }, 0.26, 0, 0.2, stone)
  for (const k of [-1, 1]) {
    m.pilaster(c + k * 1.45, 0.42, 7.9, 11.6, 0, 0.42, stone, 0.5)
    const u = c + k * 2.95
    m.box(u - 0.75, u + 0.75, 7.6, 10.2, 0, 0.22, stone)
    m.panel(u - 0.42, u + 0.42, 7.9, 9.6, 0.24, paint(0x7d5f3e))
    m.statue(u, 7.9, 0.42, 1.75, stone)
    for (const e of [-0.6, 0.6]) m.box(u + e - 0.12, u + e + 0.12, 7.8, 9.8, 0.2, 0.36, stone)
    m.pediment(u - 0.95, u + 0.95, 10.1, 0.5, 0, 0.5, stone, stone)
  }
  m.cornice(c - 1.9, c + 1.9, 11.5, 0.4, 0.4, stone, 0.3)
  ribbon(m, [...bow([c - 1.9, 11.95], [c, 12.7], false, 5), ...bow([c, 12.7], [c + 1.9, 11.95], true, 5).slice(1)], 0.32, 0, 0.75, stone)
  under(m, [...bow([c - 1.8, 11.95], [c, 12.6], false, 5), ...bow([c, 12.6], [c + 1.8, 11.95], true, 5).slice(1)], 11.8, 0.25, stone)
  carving(m, c, 7.4, 1.2, 0.5, 0.34, stone, 8)
  // The Virgin of Carmel in her cloud, under the swinging cornice.
  oval(m, c, 14.4, 0.72, 0.9, 0.05, field, stone, 0.2, 0.26)
  m.statue(c, 13.6, 0.24, 1.6, stone)
  carving(m, c, 14.3, 3.1, 2.1, 0.12, stone, 16)
  const run: Point[] = [...bow([c - bay - 0.3, 15.9], [c - 2, 16.6], true, 5), ...bow([c - 2, 16.6], [c, 17.7], false, 5).slice(1)]
  const whole = [...run, ...mirror(c, run).slice(1)]
  under(m, whole, top - 0.1, 0, field)
  ribbon(m, whole, 0.3, -0.7, 0.85, stone)
  ribbon(m, whole.map(([p, y]): Point => [p, y - 0.28]), 0.4, 0, 0.45, stone)
  for (const [l, r] of [[-0.6, c - bay - 0.1], [c + bay + 0.1, L + 0.6]] as const) m.cornice(l, r, top - 0.2, 0.8, 0.8, stone, 0.12, true)
  for (const k of [-1, 1]) urn(m, c + k * 2.9, 0, 16.1, 0.9, stone)
  m.box(c - 0.4, c + 0.4, 17.6, 18, -0.4, 0.4, stone)
  m.box(c - 0.09, c + 0.09, 18, 20, -0.09, 0.09, stone)
  m.box(c - 0.75, c + 0.75, 19.1, 19.28, -0.09, 0.09, stone)
  // Bells, and the two little white temples on them.
  for (const k of [-1, 1]) {
    const t = c + k * 6.85, r: Rect = [t - 2.8, t + 2.8, 0.1, 5.7]
    m.flood = lamp(0.9, [0, 15.6], 9, 0.55)
    stage(g, r, { y0: 8.8, y1: 16.2, wall: brick, trim: white })
    stage(g, r, { y0: 16.2, y1: 21, wall: brick, trim: white, post: 0.9, posts: white, arch: { y0: 17.5, y1: 19.9, w: 1.35, bell: true, frame: 0.2 }, crown: [1.2, 0.75] })
    faces(g, r, (l) => { m.box(-0.08, l + 0.08, 16, 16.9, 0, 0.16, white) })
    cap(g, r, 22, [[-0.75, 0], [0.4, 0.25], [0.8, 0.3]], TILE, white)
    m.flood = lamp(0.8, [22], 6, 0.6)
    faces(g, [t - 2, t + 2, 0.9, 4.9], (l) => { m.panel(0, l, 22, 22.7, 0, white); m.quad([0, 22.7, 0], [l, 22.7, 0], [l - 0.7, 22.9, -0.7], [0.7, 22.9, -0.7], white) })
    turns(g, t, 2.9, 1.75, 8, (l) => { m.panel(0, l, 22.7, 24.2, 0, white); light(m, l / 2, 23, 23.9, 0.7, dark); m.cornice(-0.15, l + 0.15, 24.1, 0.35, 0.28, white) })
    turns(g, t, 2.9, 1.3, 8, (l) => { m.panel(0, l, 24.3, 25.9, 0, white); light(m, l / 2, 24.6, 25.6, 0.55, VOID); eaves(m, 0, l, 26, white, paint(0x8a3d2c, 'tile'), 0.32) })
    vault(g, t, 2.9, 8, 26.15, [[1.5, 0], [0.8, 0.45], [0.15, 0.65]], TILE)
    cross(g, t, 2.9, 26.7, 1.7)
  }
}
