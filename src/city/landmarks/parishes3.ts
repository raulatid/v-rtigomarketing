/**
 * The west of the old town: San Andrés and the church of Jesús side by side on
 * their square, the convent of the Agustinas behind them, and San Antolín.
 * Measured on their plans, the aerial survey and frontal photographs, and drawn
 * in their own axes: `u` along the front from its left end as seen from the
 * street, `b` back from it.
 */
import { type Flood, GLASS, IRON, type Mason, type Opening, paint, type Paint, type Point, sides } from './mason'

type Rect = readonly [u0: number, u1: number, b0: number, b1: number]
type Local = readonly [number, number, number]

const TILE = paint(0x9c7350, 'tile'), ORANGE = paint(0xb8794f, 'tile')
const VOID = paint(0x0b0a0a, 'plaster'), WOOD = paint(0x43251f, 'wood'), BRONZE = paint(0x5b4a2c, 'plaster'), GREEN = paint(0x4f7a6c, 'wood'), GILT = paint(0xd8b25a)
const GREY = paint(0x8f8d88, 'plaster'), LATTICE = paint(0x2f5650, 'wood')

/** Warm sodium at 0, close to daylight at 1.5. */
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
/** Tiles shed part of their snow: a slope says it is steeper than it is, and shows through in patches. */
const shed = ([x, y, z]: Local): Local => { const flat = Math.hypot(x, z); if (y < 0.67 || flat < 0.02) return [x, y, z]; const k = 0.742 / flat; return [x * k, 0.67, z * k] }
const four = (n: Local): [Local, Local, Local, Local] => [n, n, n, n]
/** Any slope of a roof, by its corners in (u, b, y). */
function sheet(g: Ground, corners: readonly [Local, Local, Local, Local], p: Paint): void {
  front(g)
  const [a, b, c, d] = corners.map(([u, back, y]): Local => [u, y, -back]) as [Local, Local, Local, Local]
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const, size = Math.hypot(...n) * Math.sign(n[1]), normals = four(shed([n[0] / size, n[1] / size, n[2] / size]))
  if (n[1] > 0) g.m.quad(a, b, c, d, p, 0.5, 1, normals)
  else g.m.quad(d, c, b, a, p, 0.5, 1, normals)
}
/** A round-headed light too high up to be worth hollowing out of its wall. */
function light(m: Mason, u: number, y0: number, y1: number, w: number, p: Paint, tone = 0.4, d = 0.03): void {
  const h = w / 2, at = (i: number): Local => { const a = (i / 8) * Math.PI; return [u + Math.cos(a) * h, y1 - h + Math.sin(a) * h, d] }
  m.panel(u - h, u + h, y0, y1 - h, d, p, tone)
  for (let i = 0; i < 8; i += 2) m.quad([u, y1 - h, d], at(i), at(i + 1), at(i + 2), p, tone)
}
/** A painted band round a window, flush with the wall. */
function border(m: Mason, u: number, y0: number, y1: number, w: number, band: number, p: Paint, d = 0.03): void {
  const l = u - w / 2, r = u + w / 2
  for (const [a, b, c, e] of [[l - band, l, y0, y1], [r, r + band, y0, y1], [l - band, r + band, y1, y1 + band * 1.4], [l - band, r + band, y0 - band, y0]] as const) m.panel(a, b, c, e, d, p)
}
/** A moulding whose ends nobody sees: round a drum, or from corner to corner. */
function course(m: Mason, u0: number, u1: number, y: number, profile: readonly Point[], p: Paint, base = 0): void {
  for (let i = 0; i + 1 < profile.length; i += 1) { const [d0, h0] = profile[i]!, [d1, h1] = profile[i + 1]!; m.quad([u0, y + h0, base + d0], [u1, y + h0, base + d0], [u1, y + h1, base + d1], [u0, y + h1, base + d1], p) }
}
/** Corbels and a lip of tiles. */
function eaves(m: Mason, u0: number, u1: number, y: number, trim: Paint, tile = TILE, out = 0.5): void {
  course(m, u0, u1, y - 0.36, [[0, 0], [out * 0.35, 0.14], [out * 0.7, 0.24], [out * 0.7, 0.36]], trim)
  m.quad([u0 - 0.1, y, 0], [u1 + 0.1, y, 0], [u1 + 0.1, y, out], [u0 - 0.1, y, out], trim, 0.5, 0.7)
  m.panel(u0 - 0.1, u1 + 0.1, y, y + 0.17, out, tile)
  m.quad([u0 - 0.1, y + 0.17, out], [u1 + 0.1, y + 0.17, out], [u1 + 0.1, y + 0.42, 0], [u0 - 0.1, y + 0.42, 0], tile, 0.5, 1, four([0, 0.67, 0.742]))
}
/** A nave or a wing: walls from the low roofs up, and two slopes of tile. */
function nave(g: Ground, r: Rect, y0: number, eave: number, ridge: number, wall: Paint, trim: Paint, across = false, lights = 0, tile = TILE): void {
  const [u0, u1, b0, b1] = r, m = g.m, o = 0.35
  faces(g, r, (l, side) => {
    const gable = (side % 2 === 0) !== across, n = lights ? Math.max(1, Math.round(l / lights)) : 0
    m.panel(0, l, y0, eave, 0, wall)
    if (!gable) for (let i = 0; i < n; i += 1) light(m, ((i + 0.5) * l) / n, eave - 2.2, eave - 0.9, 1.5, GLASS)
    if (gable) m.quad([0, eave, 0], [l, eave, 0], [l / 2, ridge, 0], [l / 2, ridge, 0], wall)
    else eaves(m, 0, l, eave, trim, tile)
  })
  if (across) {
    const b = (b0 + b1) / 2
    for (const e of [b0, b1]) sheet(g, [[u0 - o, e, eave + 0.4], [u1 + o, e, eave + 0.4], [u1 + o, b, ridge + 0.1], [u0 - o, b, ridge + 0.1]], tile)
  } else {
    const u = (u0 + u1) / 2
    for (const e of [u0, u1]) sheet(g, [[e, b0 - o, eave + 0.4], [u, b0 - o, ridge + 0.1], [u, b1 + o, ridge + 0.1], [e, b1 + o, eave + 0.4]], tile)
  }
}
/** A block with one cornice all round it and a roof of four slopes. `open` leaves its front wall to whoever hollows it out. */
function hipped(g: Ground, r: Rect, y0: number, eave: number, rise: number, wall: Paint, trim: Paint, tile = TILE, out = 0.5, open = false): void {
  const m = g.m, half = Math.min(r[1] - r[0], r[3] - r[2]) / 2
  faces(g, r, (l, side) => {
    if (side || !open) m.panel(0, l, y0, eave, 0, wall)
    eaves(m, 0, l, eave, trim, tile, out)
    m.quad([0, eave + 0.42, 0], [l, eave + 0.42, 0], [l - half, eave + rise, -half], [half, eave + rise, -half], tile, 0.5, 1, four(shed([0, half / Math.hypot(half, rise), rise / Math.hypot(half, rise)])))
  })
}
/** Walls under a flat roof. */
function low(g: Ground, r: Rect, y: number, wall: Paint, roof: Paint): void {
  faces(g, r, (l) => g.m.panel(0, l, 0, y, 0, wall))
  sheet(g, [[r[0], r[2], y], [r[1], r[2], y], [r[1], r[3], y], [r[0], r[3], y]], roof)
}
/** The buttresses that stand on the aisles, capped with tile, from `u0` in to the nave at `u1`. */
function fins(g: Ground, at: readonly number[], u0: number, u1: number, y0: number, lowest: number, highest: number, wall: Paint, thick = 1.1): void {
  for (const b of at) {
    const [l, r] = u0 < u1 ? [u0, u1] : [u1, u0], [yl, yr] = u0 < u1 ? [lowest, highest] : [highest, lowest]
    front(g, b)
    for (const d of [0, -thick]) g.m.quad([l, y0, d], [r, y0, d], [r, yr, d], [l, yl, d], wall, 0.5, 1, d ? [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]] : undefined)
    g.m.at(...(u0 < u1 ? [g.put(u0, b + thick), g.put(u0, b)] as const : [g.put(u0, b), g.put(u0, b + thick)] as const))
    g.m.panel(0, thick, y0, lowest, 0, wall)
    eaves(g.m, 0, thick, lowest, wall, TILE, 0.22)
    sheet(g, [[l, b - 0.15, yl + 0.18], [r, b - 0.15, yr + 0.18], [r, b + thick + 0.15, yr + 0.18], [l, b + thick + 0.15, yl + 0.18]], TILE)
  }
}
/** A dome or a many-sided roof: a profile of (radius, up). `tile` may change from one course and side to the next. */
function vault(g: Ground, u: number, b: number, n: number, y: number, profile: readonly Point[], tile: Paint | ((course: number, side: number) => Paint), rib?: Paint): void {
  const half = Math.PI / n, s = Math.sin(half), k = Math.cos(half), r0 = profile[0]![0]
  turns(g, u, b, r0, n, (l, i) => {
    for (let j = 0; j + 1 < profile.length; j += 1) {
      const from = profile[j]!, to = profile[j + 1]!
      const at = ([r, h]: Point, side: number, lift = 0): Local => [l / 2 + side * r * s, y + h + lift, -(r0 - r) * k + lift]
      const slope = Math.atan2(from[0] - to[0], to[1] - from[1]), up = Math.sin(slope), ny = up > 0.5 ? 0.5 + (up - 0.5) * 0.36 : up, out = Math.sqrt(1 - ny * ny), bend = (side: number): Local => (n > 12 ? [side * s * out, ny, k * out] : [0, ny, out])
      g.m.quad(at(from, -1), at(from, 1), at(to, 1), at(to, -1), typeof tile === 'function' ? tile(j, i) : tile, 0.5, 1, [bend(-1), bend(1), bend(1), bend(-1)])
      if (!rib) continue
      for (const side of [-1, 1]) {
        const inner = ([r, h]: Point): Local => { const p = at([r, h], side, 0.1); return [p[0] - side * Math.min(0.2, r * s), p[1], p[2]] }
        if (side < 0) g.m.quad(at(from, -1, 0.1), inner(from), inner(to), at(to, -1, 0.1), rib)
        else g.m.quad(inner(from), at(from, 1, 0.1), at(to, 1, 0.1), inner(to), rib)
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
/** A segment of a circle from side to side, `rise` high. */
function crown(c: number, half: number, y: number, rise: number, steps = 10): Point[] {
  const r = (half * half + rise * rise) / (2 * rise), end = Math.asin(Math.min(1, half / r))
  return Array.from({ length: steps + 1 }, (_, i): Point => { const a = -end + (2 * end * i) / steps; return [c + Math.sin(a) * r, y + rise - r + Math.cos(a) * r] })
}
/** Carving seen from the street: a crowd of smooth bosses. */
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
/** Half a scallop: a fan of ridges and furrows. */
function scallop(m: Mason, u: number, y: number, rx: number, ry: number, d: number, p: Paint, ribs = 7): void {
  const n = ribs * 2, rim = (i: number): Local => { const a = Math.PI * (i / n); return [u + Math.cos(a) * rx, y + Math.sin(a) * ry, d + (i % 2 ? 0.16 : 0.02)] }
  for (let i = 0; i < n; i += 1) m.quad(rim(i), rim(i + 1), [u, y, d], [u, y, d], p)
}
function urn(m: Mason, u: number, d: number, y: number, h: number, p: Paint): void {
  m.turned(u, d, y, [[h * 0.2, 0], [h * 0.1, h * 0.14], [h * 0.26, h * 0.4], [h * 0.22, h * 0.62], [h * 0.08, h * 0.74], [h * 0.11, h * 0.86], [0, h]], p, 7)
}
/** A thin shaft with its base and its capital. */
function shaft(m: Mason, u: number, d: number, y0: number, y1: number, r: number, p: Paint, body = p): void {
  m.turned(u, d, y0, [[r, 0], [r * 0.9, y1 - y0]], body, 7)
  m.box(u - r * 1.6, u + r * 1.6, y0, y0 + r * 1.2, d - r * 1.6, d + r * 1.6, p)
  m.box(u - r * 1.8, u + r * 1.8, y1 - r * 1.8, y1, d - r * 1.8, d + r * 1.8, p)
}
/** A plain arch over a small opening. */
function brow(m: Mason, u: number, y: number, half: number, rise: number, width: number, out: number, p: Paint, steps = 6): void {
  const at = (i: number, w: number, d: number): Local => { const a = Math.PI * (1 - i / steps); return [u + Math.cos(a) * (half + w), y + Math.sin(a) * (rise + w), d] }
  for (let i = 0; i < steps; i += 1) { m.quad(at(i, 0, out), at(i + 1, 0, out), at(i + 1, width, out), at(i, width, out), p); m.quad(at(i, width, out), at(i + 1, width, out), at(i + 1, width, 0), at(i, width, 0), p) }
}
/** A fluted column on a plain base, with leaves for a capital. */
function pillar(m: Mason, u: number, d: number, y0: number, y1: number, r: number, p: Paint): void {
  const cap = r * 2.2
  m.box(u - r * 1.4, u + r * 1.4, y0, y0 + r * 0.4, d - r * 1.4, d + r * 1.4, p)
  m.turned(u, d, y0 + r * 0.4, [[r * 1.3, 0], [r * 1.3, r * 0.3], [r * 1.02, r * 0.55]], p, 10)
  m.turned(u, d, y0 + r * 0.95, [[r, 0], [r * 0.87, y1 - y0 - cap - r * 0.95]], p, 16, 0.09)
  m.turned(u, d, y1 - cap, [[r * 0.95, 0], [r * 1.12, cap * 0.42], [r * 1.02, cap * 0.5], [r * 1.4, cap * 0.87]], p, 8, 0.16)
  m.box(u - r * 1.4, u + r * 1.4, y1 - cap * 0.14, y1, d - r * 1.4, d + r * 1.4, p)
}
/** A window barred by a cage that stands out from the wall, sometimes under a crest of scrolls. */
function cage(m: Mason, u: number, y0: number, y1: number, w: number, crest = 0): void {
  m.railing(u - w / 2 - 0.14, u + w / 2 + 0.14, y0 - 0.12, y1 - y0 + 0.24, 0, 0.24)
  for (const y of [y0 - 0.12, (y0 + y1) / 2, y1 + 0.08]) m.box(u - w / 2 - 0.16, u + w / 2 + 0.16, y, y + 0.05, 0.2, 0.27, IRON)
  if (!crest) return
  const curl = bow([u - w / 2, y1 + 0.12], [u, y1 + crest], true, 4)
  for (const line of [curl, mirror(u, curl)]) for (let i = 0; i < 4; i += 1) m.quad([line[i]![0], line[i]![1] - 0.07, 0.23], [line[i + 1]![0], line[i + 1]![1] - 0.07, 0.23], [...line[i + 1]!, 0.23], [...line[i]!, 0.23], IRON)
  m.box(u - 0.03, u + 0.03, y1 + 0.1, y1 + crest + 0.2, 0.2, 0.24, IRON)
}
/** Rows of nails on a door. */
function nails(m: Mason, u: number, y0: number, y1: number, w: number, d: number, p: Paint, step = 0.36): void {
  const n = Math.max(2, Math.round(w / step))
  for (let i = 0; i < n; i += 1) for (let y = y0; y < y1; y += step) m.panel(u - w / 2 + ((i + 0.5) * w) / n - 0.05, u - w / 2 + ((i + 0.5) * w) / n + 0.05, y, y + 0.1, d, p)
}

// --- San Andrés: a wide front of golden stone, a portal of red marble and a bell in a steel frame ----------
export function sanAndres(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-842.1, -200.2], [-847.8, -225.6]), L = g.length, c = L / 2
  const stone = paint(0xc09e7e), pale = paint(0xcfb193), marble = paint(0x9c6c5e), brick = paint(0xb0805a, 'brick'), plinth = paint(0xa88a6c)
  m.flood = lamp(0.45, [0], 8)
  for (const [p, q] of sides(plan)) {
    const a = g.local(p), z = g.local(q)
    if (a[1] < 0.5 && z[1] < 0.5) continue
    const l = m.at(p, q), n = Math.round(l / 6)
    m.wall(0, l, 0, 7.6, 0, brick, a[1] > 40 && z[1] > 40 ? Array.from({ length: n }, (_, i) => ({ u: ((i + 0.5) * l) / n, y0: 4.4, y1: 5.9, w: 1, joinery: null })) : [])
    m.box(0, l, 0, 1, 0, 0.1, plinth)
    eaves(m, 0, l, 7.6, brick)
  }
  m.slab(plan, 7.95, TILE)
  nave(g, [5.9, 19.2, 2.3, 40], 7.8, 14.4, 17, brick, brick, false, 6)
  fins(g, [8.3, 14.8, 20.1, 26.1, 32.4], 3.1, 5.9, 7.8, 10.6, 13.2, brick, 1.1)
  fins(g, [8.9, 14.9, 20.5], 22.9, 19.2, 7.8, 10.6, 13.2, brick, 1.1)
  nave(g, [0.4, 25.5, 38.8, 52.3], 7.8, 13.6, 15.4, brick, brick, true)
  nave(g, [19, 25.6, 27, 38.8], 7.8, 11.6, 13, brick, brick)
  nave(g, [7.2, 18.4, 52.3, 58.6], 7.8, 10.6, 11.8, brick, brick)
  // The dome hides under a round roof of plain tile.
  turns(g, 12.8, 45.4, 6.7, 16, (l, i) => { m.panel(0, l, 13.4, 16.8, 0, brick); if (i % 4 === 2) light(m, l / 2, 14.6, 16.2, 1.1, GLASS); eaves(m, 0, l, 16.8, brick) })
  vault(g, 12.8, 45.4, 16, 17.1, [[7.1, 0], [5.6, 1.2], [3.7, 2.2], [1.6, 2.9], [0.4, 3]], TILE)
  front(g, 45.4)
  urn(m, 12.8, 0, 20, 1.2, pale)

  // The front is a slab of stone far taller than what it hides; its middle stands a little back.
  m.flood = lamp(0.95, [0, 7.7], 11, 0.6)
  faces(g, [0, L, 0, 2.4], (l, side) => { if (side) m.panel(0, l, 0, 18.2, 0, side === 2 ? brick : stone); if (side % 2) m.cornice(-0.7, l, 16.7, 1, 0.7, stone) })
  sheet(g, [[0, -0.1, 18.2], [L, -0.1, 18.2], [L, 2.4, 18.2], [0, 2.4, 18.2]], pale)
  front(g)
  const s0 = c - 5.55, s1 = c + 5.55, d = -0.3, side = 9
  const bay = (o: number, w: number, arch = 0): Opening => ({ u: c + o, y0: 8, y1: 10.8, w, arch, depth: 0.45, joinery: WOOD, back: paint(0x2b3038, 'glass') })
  for (const k of [-1, 1]) {
    const [l, r] = k < 0 ? [0, s0] : [s1, L], u = c + k * side, sideWindow = bay(k * side, 1.6, 0.3)
    m.wall(l, r, 0, 7.6, 0, stone)
    m.wall(l, r, 7.6, 16.2, 0, stone, [sideWindow])
    // The reveal towards the middle, and the flat strip at the outer corner.
    const e = k < 0 ? s0 : s1
    if (k < 0) m.quad([e, 0, 0], [e, 0, d], [e, 16.9, d], [e, 16.9, 0], stone)
    else m.quad([e, 0, d], [e, 0, 0], [e, 16.9, 0], [e, 16.9, d], stone)
    m.box(k < 0 ? 0 : L - 0.8, k < 0 ? 0.8 : L, 0, 16.3, 0, 0.07, stone)
    // A door, a barred window or its blind twin, and over the balcony a pediment that breaks before an urn.
    m.panel(u - 0.62, u + 0.62, 0, 2.1, 0.02, WOOD)
    m.panel(u - 0.62, u + 0.62, 2.9, 4.75, 0.02, k < 0 ? GLASS : paint(0xa98661))
    if (k < 0) m.railing(u - 0.62, u + 0.62, 2.9, 1.85, 0.02, 0.05)
    m.surround({ u, y0: 2.9, y1: 4.75, w: 1.24 }, 0.24, 0, 0.07, pale)
    m.surround(sideWindow, 0.3, 0, 0.1, pale, false)
    m.box(u - 1, u + 1, 11.15, 11.45, 0, 0.12, pale)
    const half = bow([u - 1.25, 11.55], [u - 0.42, 12.6], false, 5)
    for (const run of [half, mirror(u, half)]) { under(m, run, 11.4, 0.1, pale); ribbon(m, run, 0.2, 0, 0.42, pale) }
    m.cornice(u - 1.3, u + 1.3, 11.35, 0.24, 0.3, pale)
    urn(m, u, 0.16, 11.6, 1.5, pale)
  }
  const [low0, high0] = [bay(-4.2, 1.6), bay(4.2, 1.6)]
  const niche: Opening = { u: c, y0: 8.5, y1: 11.1, w: 1.15, arch: 0.57, depth: 0.55, back: paint(0x9c7f62), joinery: null }
  m.wall(s0, s1, 0, 7.6, d, stone, [{ u: c, y0: 0.25, y1: 5.15, w: 2.9, depth: 0.6, back: WOOD, joinery: null }])
  m.wall(s0, s1, 7.6, 16.2, d, stone, [low0, niche, high0])
  for (const o of [low0, high0]) {
    m.surround(o, 0.3, d, 0.12, pale, false)
    for (const k of [-1, 1]) carving(m, o.u + k * 1.05, 10.9, 0.3, 0.8, d + 0.05, pale, 4)
    m.cornice(o.u - 1.35, o.u + 1.35, 11.3, 0.3, 0.32, pale, d)
    m.pediment(o.u - 1.4, o.u + 1.4, 11.6, 0.95, d, 0.36, pale, pale)
  }
  for (const [o, base] of [[-side, 0], [-4.2, d], [4.2, d], [side, 0]] as const) { m.balcony(c + o, 2.4, 8, 0.62, base, pale, 1); for (const k of [-0.95, 0.95]) m.box(c + o + k - 0.14, c + o + k + 0.14, 7.05, 7.75, base, base + 0.3, pale) }
  for (const [l, r, base] of [[0, s0, 0], [s0, c - 3.4, d], [c + 3.4, s1, d], [s1, L, 0]] as const) {
    m.box(l, r, 0, 1.1, base, base + 0.09, plinth)
    m.mould(l, r, 7.4, [[0, 0], [0.12, 0.08], [0.16, 0.24], [0, 0.34]], pale, base)
  }
  for (const [l, r, base] of [[-0.15, s0 + 0.1, 0], [s0 + 0.1, s1 - 0.1, d], [s1 - 0.1, L + 0.15, 0]] as const) {
    m.mould(l, r, 15.7, [[0, 0], [0.12, 0.06], [0.12, 0.3], [0.2, 0.42], [0, 0.5]], stone, base)
    m.panel(l, r, 16.1, 16.9, base + 0.02, stone)
    m.cornice(l - (base ? 0 : 0.5), r + (base ? 0 : 0.2), 16.7, 1, 0.8, stone, base, true)
    m.box(l, r, 17.7, 18.2, base - 0.5, base + 0.1, pale)
  }
  // The round light over the niche.
  m.ring(c, 14.1, 0.72, 0.42, d, d + 0.2, pale)
  m.ring(c, 14.1, 0.5, 0.22, d, d + 0.08, stone)
  m.disc(c, 14.1, 0.52, d + 0.03, paint(0x24405e, 'glow'), 0.5, 16)
  for (let i = 0; i < 4; i += 1) { const a = (i / 4) * Math.PI, [x, h] = [Math.cos(a) * 0.5, Math.sin(a) * 0.5], [px, py] = [-Math.sin(a) * 0.025, Math.cos(a) * 0.025]; m.quad([c - x - px, 14.1 - h - py, d + 0.05], [c + x - px, 14.1 + h - py, d + 0.05], [c + x + px, 14.1 + h + py, d + 0.05], [c - x + px, 14.1 - h + py, d + 0.05], VOID) }

  // The portal.
  m.box(c - 1.95, c + 1.95, 5.15, 6.3, d, d + 0.16, stone)
  m.surround({ u: c, y0: 0.25, y1: 5.15, w: 2.9 }, 0.38, d, 0.24, pale, false)
  m.box(c - 0.03, c + 0.03, 0.25, 5.1, d - 0.58, d - 0.54, VOID)
  for (const k of [-1, 1]) {
    for (const [y, h] of [[0.5, 1.3], [2.1, 2.7]] as const) m.box(c + k * 0.75 - 0.5, c + k * 0.75 + 0.5, y, y + h, d - 0.58, d - 0.53, paint(0x55322a, 'wood'))
    const u = c + k * 2.7
    m.box(c + k * 2.15 - 0.3, c + k * 2.15 + 0.3, 0, 6, d, d + 0.3, stone)
    m.box(u - 0.5, u + 0.5, 0, 1.2, d, d + 1.05, plinth)
    m.turned(u, d + 0.55, 1.2, [[0.36, 0], [0.36, 0.12], [0.29, 0.2], [0.29, 0.3], [0.25, 3.9]], marble, 14)
    m.turned(u, d + 0.55, 5.05, [[0.26, 0], [0.3, 0.05], [0.28, 0.25], [0.38, 0.38], [0.32, 0.5], [0.46, 0.7]], pale, 8, 0.16)
    m.box(u - 0.42, u + 0.42, 5.75, 6.45, d, d + 0.95, stone)
    m.cornice(u - 0.55, u + 0.55, 6.4, 0.55, 0.42, stone, d + 0.85, true)
    m.box(u - 0.34, u + 0.34, 6.95, 7.7, d, d + 0.6, stone)
  }
  // Its cornice dips at both sides and climbs over the shield.
  const wave: Point[] = [[c - 2.5, 6.95], [c - 2.05, 6.7], [c - 1.7, 6.75], ...crown(c, 1.45, 6.85, 0.85, 8), [c + 1.7, 6.75], [c + 2.05, 6.7], [c + 2.5, 6.95]]
  under(m, wave, 6.2, d + 0.2, stone)
  ribbon(m, wave, 0.34, d, d + 0.75, stone)
  carving(m, c, 6.45, 1, 1.15, d + 0.2, pale, 11)
  // The niche of the saint: two thin columns of marble under a broken arch, held by scrolls.
  m.box(c - 1.55, c + 1.55, 7.75, 8.3, d, d + 0.5, stone)
  m.surround(niche, 0.2, d, 0.14, pale)
  scallop(m, c, 10.53, 0.55, 0.52, d - 0.5, paint(0xb08e5e), 6)
  m.box(c - 0.36, c + 0.36, 8.5, 8.95, d - 0.45, d + 0.02, pale)
  m.statue(c, 8.95, d - 0.2, 1.5, paint(0xbfae97))
  for (const k of [-1, 1]) {
    const u = c + k * 1.12
    m.box(u - 0.26, u + 0.26, 8.3, 11.5, d, d + 0.12, stone)
    shaft(m, u, d + 0.3, 8.3, 11.4, 0.14, pale, marble)
    m.box(u - 0.27, u + 0.27, 11.4, 11.9, d, d + 0.5, stone)
    m.ring(c + k * 1.95, 8.6, 0.2, 0.16, d, d + 0.16, pale)
    ribbon(m, k < 0 ? bow([c - 1.75, 9], [c - 1.38, 10.4], true, 4) : mirror(c, bow([c - 1.75, 9], [c - 1.38, 10.4], true, 4)), 0.2, d, d + 0.14, pale)
    const half = bow([c - 1.45, 12.1], [c - 0.6, 13.05], false, 5), run = k < 0 ? half : mirror(c, half)
    under(m, run, 12, d + 0.2, stone)
    ribbon(m, run, 0.2, d, d + 0.55, stone)
  }
  m.box(c - 0.9, c + 0.9, 11.4, 11.9, d, d + 0.16, stone)
  m.cornice(c - 1.5, c + 1.5, 11.8, 0.34, 0.36, stone, d + 0.16, true)
  m.box(c - 0.42, c + 0.42, 12.1, 12.85, d, d + 0.18, pale)

  // The attic: the Virgin of the Arrixaca between marble pilasters, two sweeping wings and two obelisks.
  m.flood = lamp(0.85, [0, 17.7], 9, 0.6)
  front(g, 0.35)
  m.wall(c - 2.45, c + 2.45, 18.2, 23.6, 0, stone, [{ u: c, y0: 19.8, y1: 22.6, w: 1.5, arch: 0.75, depth: 0.25, back: pale, joinery: null }])
  carving(m, c, 21.4, 1.2, 1.5, -0.2, pale, 13)
  m.surround({ u: c, y0: 19.8, y1: 22.6, w: 1.5, arch: 0.75 }, 0.18, 0, 0.1, pale)
  for (const k of [-1, 1]) {
    m.pilaster(c + k * 1.3, 0.42, 18.5, 23.1, 0, 0.12, marble, 0.05)
    m.box(c + k * 1.3 - 0.26, c + k * 1.3 + 0.26, 22.75, 23.2, 0, 0.2, pale)
    m.pilaster(c + k * 2.05, 0.5, 18.5, 23.2, 0, 0.12, stone, 0.45)
    const wing = bow([c - 4.5, 19.3], [c - 2.45, 22.4], true), run = k < 0 ? wing : mirror(c, wing)
    under(m, run, 18.2, -0.05, stone)
    ribbon(m, run, 0.24, -0.6, 0.12, pale)
    m.box(c + k * 5.05 - 0.58, c + k * 5.05 + 0.58, 18.2, 20.2, -0.75, 0.2, stone)
    m.box(c + k * 5.05 - 0.68, c + k * 5.05 + 0.68, 20.1, 20.35, -0.85, 0.3, pale)
    m.turned(c + k * 5.05, -0.28, 20.35, [[0.62, 0], [0.62, 0.15], [0.5, 0.2], [0.06, 1.55], [0, 1.6]], pale, 4)
    m.turned(c + k * 2.5, 0.05, 24.2, [[0.14, 0], [0.12, 0.15], [0.3, 0.4], [0.26, 0.6], [0.08, 0.7], [0, 0.95]], pale, 8)
  }
  faces(g, [c - 2.45, c + 2.45, 0.35, 1.3], (l, i) => { if (i) m.panel(0, l, 18.2, 23.6, 0, stone); m.cornice(-0.4, l + 0.4, 23.4, 0.7, 0.5, stone) })
  front(g, 0.35)
  m.pediment(c - 2.15, c + 2.15, 24.1, 1, 0.1, 0.4, stone, stone)
  cross(g, c, 0.4, 25.2, 1.9)

  // The bell has hung from this steel frame since the towers were lost.
  const f0 = c - 10.2, f1 = c - 7.5, steel = paint(0x23262b, 'iron')
  for (const [u, b, top] of [[f0, 1, 25.3], [f1, 1, 25.3], [f0, 3.6, 21.6], [f1, 3.6, 21.6]] as const) { front(g, b); m.box(u - 0.09, u + 0.09, 17, top, -0.09, 0.09, steel) }
  for (const y of [18.3, 21.5, 23.2]) { front(g, 1); m.box(f0, f1, y, y + 0.17, -0.08, 0.08, steel); if (y > 22) continue; front(g, 3.6); m.box(f0, f1, y, y + 0.17, -0.08, 0.08, steel); for (const u of [f0, f1]) { m.at(g.put(u, 1), g.put(u, 3.6)); m.box(0, 2.6, y, y + 0.17, -0.08, 0.08, steel) } }
  front(g, 1)
  // Gone from afar with its posts, or it would hang from nothing.
  m.least = 1
  for (const [a, z] of [[f0, f1], [f1, f0]] as const) m.quad([a, 18.4, 0], [a, 18.55, 0], [z, 21.6, 0], [z, 21.45, 0], steel)
  m.least = 0
  front(g, 2.2)
  bell(m, c - 8.85, 0, 18.9, 0.55)
  m.box(f0, f1, 20.1, 20.35, -0.12, 0.12, steel)
}

// --- The church of Jesús and the Salzillo museum: a long blue wall, two portals of stone and a chequered dome -
export function museoSalzillo(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-847.8, -225.6], [-855.9, -261.8]), L = g.length, eave = 10
  const blue = paint(0xafcddf, 'plaster'), white = paint(0xe4e6e6, 'plaster'), cream = paint(0xe7cf9f, 'plaster'), gold = paint(0xc2a07a), plinth = paint(0xc2ab8c), modern = paint(0xcfccc9, 'plaster'), shade = paint(0x3f5f55, 'wood')
  // The low mass, by levels: the houses, and the yard behind the chapel.
  m.flood = lamp(0.4, [0], 8, 1)
  const yard: Point[] = [[0, 25.4], [11.7, 25.4], [11.7, 41], [18.1, 41.1], [-0.1, 53.5]], body: Point[] = [[0, 0], [L, 0], [35.9, 29.9], [33.9, 30.3], [33.8, 41.6], [18.1, 41.1], [11.7, 41], [11.7, 25.4], [0, 25.4]]
  const city = (ring: readonly Point[]): Point[] => ring.map(([u, b]) => g.put(u, b))
  m.slab(city(body), 8.4, paint(0xb7b2a8, 'plaster'))
  m.slab(city(yard), 0.1, GREY)
  for (const [p, q] of sides(plan)) {
    const a = g.local(p), z = g.local(q), l = m.at(p, q)
    if (a[1] < 0.5 && z[1] < 0.5) continue
    if (a[1] < 0.5 || a[0] > 35) continue
    // San Andrés stands against it, and its wall is the yard's too: only what is higher than its aisle.
    if (a[0] < 1 && z[0] < 1) { m.panel(l - 25.4, l, 7.6, 8.4, 0, white); continue }
    const outer = a[0] > 30, top = outer ? 9.2 : a[1] > 40 && z[0] < 1 ? 3.4 : 8.4
    m.panel(0, l, 0, top, 0, outer ? modern : white)
    if (outer) { m.panel(0, l, 6.7, 8.2, 0.03, paint(0x24323a, 'glass'), 0.3); m.box(0, l, top - 0.35, top, 0, 0.12, modern) }
  }
  m.at(g.put(11.7, 41), g.put(11.7, 25.4))
  m.panel(0, 15.6, 0, 8.4, 0, white)

  // Behind: the chapel of the Arrixaca under a fan of tiles, and the arm that joins it to San Andrés.
  const brown = paint(0xc9b79c, 'plaster')
  nave(g, [12.2, 21.8, 25.6, 34.2], 0, 9.6, 11.6, brown, brown)
  turns(g, 17, 34.6, 5.9, 8, (l, i) => { m.panel(0, l, 0, 9.6, 0, brown); if (i % 2 === 0) light(m, l / 2, 7.2, 8.9, 1.1, GLASS); eaves(m, 0, l, 9.6, brown) })
  vault(g, 17, 34.6, 8, 10, [[6, 0], [0.1, 1.75]], TILE)
  nave(g, [0.2, 12.4, 26, 33.6], 0, 8.2, 9.8, brown, brown, true)

  // The round church: a low ring, a drum with green shutters and the dome in blue and white.
  const cu = 10.2, cb = 12.3
  m.flood = lamp(0.55, [9, 13], 6, 1)
  turns(g, cu, cb, 9.6, 24, (l) => { m.panel(0, l, 8.4, 12, 0, white); eaves(m, 0, l, 12, cream, ORANGE) })
  vault(g, cu, cb, 24, 12.3, [[9.7, 0], [7.4, 1.25]], ORANGE)
  turns(g, cu, cb, 7.75, 24, (l) => { course(m, -0.02, l + 0.02, 13.2, [[0, 0], [0.12, 0.14], [0.12, 0.42], [0.3, 0.7]], cream); m.quad([0, 13.95, 0.42], [l, 13.95, 0.42], [l, 14.3, -0.45], [0, 14.3, -0.45], ORANGE, 0.5, 1, four([0, 0.67, 0.742])); m.panel(0, l, 13.85, 13.96, 0.42, ORANGE) })
  turns(g, cu, cb, 7.35, 24, (l, i) => {
    m.panel(0, l, 13.4, 16.7, 0, white)
    m.panel(0, l, 14.1, 14.55, 0.03, cream)
    course(m, -0.02, l + 0.02, 16.35, [[0, 0], [0.12, 0.1], [0.3, 0.3], [0.3, 0.36]], cream)
    m.panel(-0.02, l + 0.02, 16.7, 16.88, 0.46, TILE)
    if (i % 3) return
    light(m, l / 2, 14.2, 16.3, 1.6, cream, 0.5, 0.05)
    light(m, l / 2, 14.4, 16.1, 1.22, shade, 0.5, 0.08)
    m.box(l / 2 - 0.03, l / 2 + 0.03, 14.4, 16.05, 0.08, 0.12, VOID)
  })
  // Two tiles across each cell, so that the chequer still reads from the square.
  const dark = paint(0x35425e, 'tile'), pale = paint(0xd2d7da, 'tile')
  const bowl = Array.from({ length: 13 }, (_, i): Point => { const t = 0.925 - (i / 12) * 0.85; return [9.7 * Math.sin(t), 9.7 * (Math.cos(t) - Math.cos(0.925))] })
  vault(g, cu, cb, 72, 16.8, bowl, (course, side) => ((course + side) % 2 ? dark : pale))
  turns(g, cu, cb, 0.8, 8, (l) => { m.panel(0, l, 20.4, 21.6, 0, paint(0x7f8f98, 'plaster')); course(m, -0.05, l + 0.05, 21.5, [[0, 0], [0.14, 0.1], [0.14, 0.22], [0, 0.24]], pale) })
  vault(g, cu, cb, 8, 21.7, [[0.95, 0], [0.5, 0.35], [0.1, 0.5]], pale)

  // The new gallery: a white box with a long window, and two bells in a frame of concrete.
  m.flood = lamp(0.3, [9], 6, 1.5)
  const box: Rect = [25.6, 34.2, 3.4, 10]
  faces(g, box, (l, i) => {
    m.panel(0, l, 8.4, 14, 0, modern)
    if (i === 0) { m.panel(0.45, l - 0.45, 10.4, 13.4, 0.03, paint(0x24323a, 'glass'), 0.4); for (let k = 0; k <= 5; k += 1) { const u = 0.45 + (k * (l - 0.9)) / 5; m.box(u - 0.05, u + 0.05, 10.4, 13.4, 0, 0.1, IRON) } m.box(0, l, 13.4, 14, 0, 0.3, modern); m.box(0, l, 9.8, 10.4, 0, 0.3, modern) }
    if (i === 1) { m.disc(1.8, 12, 0.7, 0.03, IRON, 0.5, 12); m.disc(1.8, 12, 0.6, 0.05, GLASS, 0.2, 12) }
  })
  sheet(g, [[box[0], box[2], 14], [box[1], box[2], 14], [box[1], box[3], 14], [box[0], box[3], 14]], modern)
  front(g, 4.6)
  for (const [u0, u1, y0, y1] of [[30.6, 30.95, 14, 16.2], [32.05, 32.35, 14, 16.2], [33.45, 33.8, 14, 16.2], [30.6, 33.8, 16.2, 16.6]] as const) m.box(u0, u1, y0, y1, -0.4, 0.05, modern)
  for (const u of [31.5, 32.9]) bell(m, u, -0.18, 14.5, 0.36)

  // The long wall on the square.
  m.flood = lamp(0.95, [0], 10, 1.1)
  front(g)
  const jesus = 10, museum = 26.9, lows = [1.9, 17.6, 23.3, 30.6], highs = [[2.2, 1.3], [7.7, 0.9], [12.4, 0.9], [17.7, 1.3], [23.3, 1.3], [30.3, 1.3]] as const
  const green = paint(0x23302c, 'glass')
  m.wall(0, L, 0, eave, 0, blue, [
    ...lows.map((u): Opening => ({ u, y0: 1.85, y1: 4.6, w: 1.45, joinery: shade, back: green })),
    { u: jesus, y0: 0.1, y1: 5, w: 2.4, depth: 0.5, back: VOID, joinery: null }, { u: museum, y0: 0.1, y1: 4.3, w: 1.9, depth: 0.45, back: GREEN, joinery: null },
  ])
  for (const u of lows) cage(m, u, 1.85, 4.6, 1.45, 0.9)
  for (const [u, w] of highs) { m.panel(u - w / 2, u + w / 2, 7.95, 9.25, 0.02, green, 0.2); border(m, u, 7.95, 9.25, w - 0.12, 0.08, shade, 0.04); m.box(u - 0.04, u + 0.04, 7.95, 9.25, 0.02, 0.06, shade); if (w > 1) cage(m, u, 7.95, 9.25, w) }
  // `mitre` is where it turns a corner: its left end or its right one.
  const slope = (u0: number, u1: number, length: number, mitre: -1 | 0 | 1 = 0): void => {
    const l = u0 - (mitre < 0 ? 0.75 : 0.1), r = u1 + (mitre > 0 ? 0.75 : 0.1)
    m.box(u0, u1, eave - 0.16, eave, 0, 0.55, paint(0x5b4030, 'wood'))
    m.panel(l, r, eave, eave + 0.18, 0.75, ORANGE)
    m.quad([u0, eave, 0], [u1, eave, 0], [r, eave, 0.75], [l, eave, 0.75], paint(0x5b4030, 'wood'), 0.5, 0.7)
    m.quad([l, eave + 0.18, 0.75], [r, eave + 0.18, 0.75], [mitre > 0 ? u1 - length : r, eave + 0.9, -length], [mitre < 0 ? u0 + length : l, eave + 0.9, -length], ORANGE, 0.5, 1, four([0, 0.67, 0.742]))
    // And closed towards the yard, over the low mass behind.
    m.panel(mitre < 0 ? u0 + length : u0, mitre > 0 ? u1 - length : u1, 8.4, eave + 0.9, -length, white)
    // Curled irons carry the eaves.
    for (let u = u0 + 0.9; u < u1; u += 2.35) { m.quad([u, eave - 1.15, 0.03], [u, eave - 1, 0.12], [u, eave - 0.1, 0.62], [u, eave - 0.22, 0.62], IRON); m.box(u - 0.025, u + 0.025, eave - 1.3, eave - 0.2, 0, 0.06, IRON) }
  }
  slope(0, jesus - 1.75, 3)
  slope(jesus + 1.75, L, 3, 1)
  m.panel(jesus - 1.75, jesus + 1.75, 8.4, eave + 0.9, -3, white)
  m.quad([jesus - 1.7, eave + 0.3, -0.1], [jesus + 1.7, eave + 0.3, -0.1], [jesus + 1.7, eave + 0.9, -3], [jesus - 1.7, eave + 0.9, -3], ORANGE, 0.5, 1, four([0, 0.67, 0.742]))
  for (const [l, r] of [[0, jesus - 4], [jesus + 4, museum - 2.3], [museum + 2.3, L]] as const) { m.box(l, r, 0, 1.25, 0, 0.1, plinth); m.mould(l, r, 1.25, [[0.1, 0], [0.16, 0.06], [0.16, 0.16], [0, 0.24]], plinth) }
  for (const [u, y, w, h, p] of [[2.1, 5.9, 1.5, 1.1, paint(0xd8d0c2, 'plaster')], [17.6, 6.3, 0.9, 0.9, paint(0xa06c48, 'plaster')], [20.6, 5.2, 1, 0.75, plinth], [20.6, 3.2, 0.8, 0.65, plinth]] as const) m.box(u - w / 2, u + w / 2, y - h / 2, y + h / 2, 0, 0.05, p)
  m.railing(33.4, 35.4, 0.3, 0.7, 0.1, 0.12)

  jesusPortal(m, jesus, gold)
  cross(g, jesus, -0.2, 12.7, 1.5)
  front(g)
  // The museum's own door, under a balcony.
  const c = museum
  m.surround({ u: c, y0: 0.1, y1: 4.3, w: 1.9 }, 0.42, 0, 0.3, gold, false)
  nails(m, c, 0.45, 4.1, 1.75, -0.42, paint(0x2c443c, 'wood'))
  m.box(c - 0.02, c + 0.02, 0.1, 4.3, -0.44, -0.4, VOID)
  m.box(c - 2.1, c + 2.1, 4.75, 7.1, 0, 0.3, gold)
  m.panel(c - 1.25, c + 1.25, 6.2, 6.65, 0.32, white)
  for (const k of [-1, 1]) {
    const u = c + k * 1.82
    m.box(u - 0.45, u + 0.45, 0, 1.45, 0, 1, plinth)
    m.box(u - 0.42, u + 0.42, 1.45, 5.9, 0, 0.24, gold)
    pillar(m, u, 0.6, 1.45, 5.9, 0.26, gold)
    m.box(u - 0.42, u + 0.42, 5.9, 7, 0, 0.95, gold)
    m.cornice(u - 0.46, u + 0.46, 6.8, 0.4, 0.26, gold, 0.92)
  }
  m.cornice(c - 2.3, c + 2.3, 6.8, 0.4, 0.3, gold, 0.3, true)
  m.balcony(c, 5.2, 7.4, 1.2, 0, gold, 1.05)
  m.panel(c - 0.72, c + 0.72, 7.4, 9.7, 0.03, GREEN)
  for (const k of [-1, 1]) m.panel(c + k * 0.34 - 0.22, c + k * 0.34 + 0.22, 8.2, 9.5, 0.05, GLASS, 0.3)

  // Round the corner: the same wall for two windows, then the tall wing with the front of a lost palace.
  const n = ground(m, plan, [-855.9, -261.8], [-884.8, -254.2]), N = n.length, tall = 8.8, s0 = 12.4
  m.flood = lamp(0.75, [0], 11, 1)
  front(n)
  m.wall(0, tall, 0, eave, 0, blue, [3, 6.7].map((u): Opening => ({ u, y0: 1.85, y1: 4.6, w: 1.45, joinery: shade, back: green })))
  for (const u of [3, 6.7]) { cage(m, u, 1.85, 4.6, 1.45); m.panel(u - 0.65, u + 0.65, 7.95, 9.25, 0.02, green, 0.2); cage(m, u, 7.95, 9.25, 1.3) }
  slope(0, tall, 3, -1)
  m.box(0, N, 0, 1.25, 0, 0.1, plinth)
  m.mould(0, s0, 1.25, [[0.1, 0], [0.16, 0.06], [0.16, 0.16], [0, 0.24]], plinth)
  hipped(n, [tall, N, 0, 6.8], 0, 16.1, 1.9, blue, paint(0x8a6a50, 'wood'), ORANGE, 0.75, true)
  low(n, [tall, N, 6.8, 12], 11, white, modern)
  front(n)
  m.panel(tall, s0, 0, 16.1, 0.01, blue)
  riquelme(m, s0, N)
}
/** Two pairs of fluted columns, three scallops and the Nazarene behind his glass. */
function jesusPortal(m: Mason, c: number, gold: Paint): void {
  const door: Opening = { u: c, y0: 0.1, y1: 5.05, w: 2.35, arch: 1.17, depth: 0.55, back: paint(0x5d8073, 'wood'), joinery: null }
  const d = 0.35, foot = paint(0xb8996e), deep = paint(0xa1835f)
  m.wall(c - 1.85, c + 1.85, 0, 6.05, d, gold, [door])
  m.surround(door, 0.32, d, 0.12, gold, false)
  nails(m, c, 0.5, 4.2, 2.2, d - 0.52, paint(0x24413a, 'wood'), 0.4)
  m.box(c - 0.02, c + 0.02, 0.1, 5, d - 0.54, d - 0.5, VOID)
  for (const k of [-1, 1]) m.box(c + k * 1.36 - 0.24, c + k * 1.36 + 0.24, 3.75, 4, d, d + 0.2, gold)
  m.box(c - 1.9, c + 1.9, 6, 6.6, 0, 0.55, gold)
  m.panel(c - 1.15, c + 1.15, 6.08, 6.5, 0.57, paint(0xe6e2d8, 'plaster'))
  m.cornice(c - 1.9, c + 1.9, 6.5, 0.36, 0.34, gold, 0.5)
  for (const k of [-1, 1]) {
    const o = c + k * 2.95, l = o - 1.15, r = o + 1.15
    m.box(l, r, 0, 1.45, 0, 1.2, foot)
    m.box(l - 0.06, r + 0.06, 1.3, 1.5, 0, 1.28, gold)
    m.box(l + 0.05, r - 0.05, 1.5, 5.75, 0, 0.35, gold)
    m.panel(o - 0.24, o + 0.24, 1.9, 4.9, 0.37, deep)
    m.box(o - 0.18, o + 0.18, 4.95, 5.5, 0.35, 0.6, gold)
    for (const e of [-0.66, 0.66]) pillar(m, o + e, 0.75, 1.5, 5.75, 0.27, gold)
    m.box(l, r, 5.75, 6.55, 0, 1.12, gold)
    m.cornice(l - 0.05, r + 0.05, 6.4, 0.48, 0.32, gold, 1.08, true)
    const arc = crown(o, 1.4, 6.9, 1.2, 9)
    under(m, crown(o, 1.15, 6.9, 0.98, 8), 6.85, 0.55, deep)
    scallop(m, o, 6.92, 1, 0.82, 0.58, gold, 7)
    ribbon(m, arc, 0.24, 0, 1.25, gold)
    ribbon(m, crown(o, 1.16, 6.9, 0.96, 9), 0.1, 0.5, 0.95, gold)
    m.box(o - 0.42, o + 0.42, 8.05, 8.2, 0.3, 0.95, gold)
    m.turned(o, 0.62, 8.2, [[0.24, 0], [0.16, 0.18], [0.34, 0.42], [0.36, 0.5], [0, 0.55]], gold, 8)
  }
  // The upper body.
  const niche: Opening = { u: c, y0: 7.55, y1: 10.05, w: 1.4, arch: 0.7, depth: 0.5, back: paint(0x4a4260, 'plaster'), joinery: null }
  m.wall(c - 1.8, c + 1.8, 6.85, 10.7, d, gold, [niche])
  for (const u of [c - 1.8, c + 1.8]) { const s = u < c ? -1 : 1; m.box(Math.min(u, u - s * 0.02), Math.max(u, u - s * 0.02), 6.85, 11, -1, d, gold) }
  m.surround(niche, 0.14, d, 0.1, gold)
  m.statue(c - 0.05, 7.6, d - 0.25, 1.75, paint(0x5d4f78, 'plaster'))
  m.turned(c - 0.05, d - 0.2, 9, [[0, 0], [0.15, 0.08], [0.15, 0.24], [0, 0.34]], paint(0x5c4030, 'plaster'), 7)
  m.quad([c - 0.6, 8.9, d - 0.06], [c - 0.5, 8.75, d - 0.06], [c + 0.5, 9.45, d - 0.06], [c + 0.4, 9.6, d - 0.06], WOOD)
  for (const o of [-1.52, -1.05, 1.05, 1.52]) m.pilaster(c + o, 0.36, 7.05, 10.7, d, o * o > 2 ? 0.12 : 0.2, gold, 0.4)
  m.cornice(c - 1.95, c + 1.95, 10.55, 0.65, 0.5, gold, d, true)
  under(m, crown(c, 1.3, 11.2, 1.1, 9), 11.1, d, deep)
  scallop(m, c, 11.22, 1.12, 0.94, d + 0.03, gold, 8)
  ribbon(m, crown(c, 1.55, 11.15, 1.35, 10), 0.26, -0.5, d + 0.55, gold)
  ribbon(m, crown(c, 1.29, 11.15, 1.1, 9), 0.1, d, d + 0.25, gold)
  for (const k of [-1, 1]) urn(m, c + k * 1.75, d + 0.15, 11.2, 0.9, gold)
  m.box(c - 0.38, c + 0.38, 12.45, 12.72, -0.1, d + 0.3, gold)
}
/** The front of the Riquelme palace, saved and set into the museum: wild men over twisted columns. */
function riquelme(m: Mason, s0: number, s1: number): void {
  const stone = paint(0xbba084), pale = paint(0xcdb798), carved = paint(0xb39a80, 'plaster'), c = s0 + 7.1, r = s0 + 14.5
  const tall: Opening = { u: c, y0: 10.3, y1: 13.9, w: 2.3, arch: 0.5, depth: 0.4, back: GLASS, joinery: null }
  m.flood = lamp(0.95, [0], 13, 0.5)
  m.wall(s0, s1, 0, 9.6, 0.06, stone, [{ u: c, y0: 0.2, y1: 4.7, w: 2.1, arch: 1.05, depth: 0.5, back: GREEN, joinery: null }, { u: r, y0: 4.2, y1: 6.7, w: 1.6, depth: 0.35, joinery: null }])
  // It starts lower, behind the other, so that the shade at the foot of a wall does not show.
  m.wall(s0, s1, 8.2, 15.75, 0.05, stone, [tall, { u: r, y0: 10.2, y1: 12.5, w: 1.3, depth: 0.35, joinery: null }])
  m.box(s0, s0 + 0.06, 0, 15.7, 0, 0.07, pale)
  nails(m, c, 0.5, 4, 1.95, -0.4, paint(0x2c443c, 'wood'))
  m.arch(c, 3.65, 1.05, 1.05, 1.15, 0.06, 0.12, pale, 11)
  for (const k of [-1, 1]) {
    const u = c + k * 3
    m.turned(u, 0.35, 0, [[0.5, 0], [0.5, 0.3], [0.42, 0.4], [0.42, 3.2]], pale, 12)
    m.turned(u, 0.35, 3.2, [[0.46, 0], [0.46, 0.15], [0.4, 0.2], [0.4, 2.7]], carved, 12, 0.2)
    m.box(u - 0.55, u + 0.55, 5.9, 6.3, 0, 0.95, stone)
    m.cornice(u - 0.6, u + 0.6, 6.4, 0.7, 0.4, pale, 0.9)
    m.box(u - 0.5, u + 0.5, 6.3, 6.8, 0, 0.95, stone)
    m.statue(u, 7.1, 0.5, 3.7, carved)
    m.turned(u + k * 0.62, 0.55, 8.4, [[0.07, 0], [0.09, 1.6], [0.24, 2.4], [0.2, 2.9], [0, 3.1]], carved, 6)
    carving(m, c + k * 1.65, 8.6, 1.1, 2, 0.1, stone, 9)
    shaft(m, c + k * 1.42, 0.25, 10.1, 14.2, 0.16, pale)
    m.box(c + k * 1.42 - 0.3, c + k * 1.42 + 0.3, 9.7, 10.1, 0, 0.55, pale)
  }
  m.cornice(c - 3, c + 3, 6.4, 0.7, 0.4, pale, 0.3)
  m.ring(c, 8.7, 0.85, 0.28, 0.06, 0.4, pale)
  carving(m, c, 8.7, 1.5, 1.6, 0.12, pale, 14)
  m.box(c - 1.5, c + 1.5, 9.95, 10.25, 0, 0.35, pale)
  for (const o of [-0.38, 0.38]) shaft(m, c + o, -0.05, 10.3, 13.6, 0.08, pale)
  m.railing(c - 1.15, c + 1.15, 10.3, 3.3, -0.3, -0.25)
  m.cornice(c - 1.75, c + 1.75, 14.1, 0.45, 0.4, pale, 0.06)
  carving(m, c, 15, 1, 0.9, 0.08, pale, 8)
  m.surround({ u: r, y0: 4.2, y1: 6.7, w: 1.6 }, 0.28, 0.06, 0.16, pale)
  m.railing(r - 0.8, r + 0.8, 4.2, 2.5, 0.05, 0.08)
  const hood = crown(r, 1.4, 7.1, 0.7, 7)
  under(m, hood, 6.95, 0.12, stone)
  ribbon(m, hood, 0.2, 0.06, 0.45, pale)
  carving(m, r, 7.35, 0.5, 0.6, 0.35, pale, 5)
  m.surround({ u: r, y0: 10.2, y1: 12.5, w: 1.3 }, 0.24, 0.06, 0.16, pale)
  shaft(m, r, -0.05, 10.2, 12.5, 0.08, pale)
  m.pediment(r - 1.15, r + 1.15, 12.8, 0.7, 0.06, 0.32, pale, pale)
  carving(m, r, 9.6, 0.9, 0.6, 0.06, pale, 7)
  carving(m, s1 - 0.7, 11.2, 0.7, 1.4, 0.06, pale, 8)
}

// --- San Antolín: rebuilt in marble after the war, with its fresco, seven stained lights and a clock tower ----
export function sanAntolin(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-718.6, -16.9], [-721.7, -32.8]), L = g.length, t = 4.85, p0 = 14.6, c = (t + p0) / 2
  const marble = paint(0xc3bcae), light0 = paint(0xd8cfbd), slate = paint(0xa5a3a0), cream = paint(0xdfcda8, 'plaster'), white = paint(0xdcd8cc, 'plaster'), wall = paint(0xc9b795, 'plaster'), brick = paint(0xa9694a, 'brick')
  // Aisles, nave and the parish house behind.
  m.flood = lamp(0.4, [0], 8, 0.4)
  for (const [p, q] of sides(plan)) {
    const a = g.local(p), z = g.local(q), l = m.at(p, q)
    if (Math.max(a[1], z[1]) < 0.5 || l < 1.5) continue
    const house = Math.min(a[1], z[1]) > 20, top = house ? 10.4 : 8.2, n = Math.max(1, Math.round(l / (house ? 3.3 : 4.6)))
    const holes = Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * l) / n, y0: house ? 1.2 : 4.6, y1: house ? 3 : 6.8, w: house ? 1.1 : 1.3, joinery: house ? WOOD : null }))
    if (l < 8) holes.length = 0
    m.wall(0, l, 0, top, 0, house ? brick : wall, holes)
    for (const o of holes) {
      if (!house) { border(m, o.u, 4.6, 6.8, 1.3, 0.16, light0); continue }
      border(m, o.u, 1.2, 3, 1.1, 0.12, cream)
      for (const y of [4.6, 7.8]) { m.panel(o.u - 0.55, o.u + 0.55, y, y + 1.7, 0.02, GLASS, m.random()); border(m, o.u, y, y + 1.7, 1.1, 0.12, cream) }
    }
    m.box(0, l, 0, 1, 0, 0.1, slate)
    eaves(m, 0, l, top, cream, ORANGE)
  }
  const city = (ring: readonly Point[]): Point[] => ring.map(([u, b]) => g.put(u, b))
  m.slab(city([[0.1, 7], [16.9, 7], [18.9, 24], [0, 24.2]]), 8.5, GREY)
  m.slab(city([[-6.9, 24.2], [19, 24.2], [21.4, 43.3], [20.7, 44], [-6.8, 43.1]]), 8.5, GREY)
  nave(g, [5.3, 15.6, 6.4, 39.8], 8.3, 14.6, 16.9, wall, brick, false, 4.6, ORANGE)
  nave(g, [-6.4, 4.8, 26, 42.6], 8.4, 10.4, 12, brick, brick, true, 0, ORANGE)
  nave(g, [-6.4, 20.6, 40, 43.4], 8.4, 11, 12, brick, brick, true, 0, ORANGE)
  cross(g, 10.4, 6.2, 17, 1.7, paint(0xc9c2b2))
  sheet(g, [[t, 0.2, 15.6], [L, 0.2, 15.6], [L, 6.6, 15.6], [t, 6.6, 15.6]], GREY)
  m.at(g.put(L, 0), g.put(L + 0.8, 6.5))
  m.panel(0, 6.5, 0, 15.6, 0, marble)

  m.flood = lamp(0.95, [0], 13, 1)
  front(g)
  // The portico: a tall arch between two blind ones, and bronze doors with their nails.
  const holes: Opening[] = [
    { u: c - 3.45, y0: 1.3, y1: 5.7, w: 1.8, arch: 0.9, depth: 0.45, back: paint(0xa8a295), joinery: null }, { u: c, y0: 0.55, y1: 6.7, w: 3.7, arch: 1.85, depth: 0.7, back: paint(0x6c6e6a, 'plaster'), joinery: null },
    { u: c + 3.45, y0: 1.3, y1: 5.7, w: 1.8, arch: 0.9, depth: 0.45, back: paint(0xa8a295), joinery: null },
  ]
  m.wall(t, p0, 0, 7.6, 0, marble, holes)
  for (const o of holes) { const s = o.y1 - o.arch!; m.arch(o.u, s, o.w / 2, o.arch!, 0.5, 0, 0.05, light0, 12); m.box(o.u - 0.18, o.u + 0.18, o.y1 + 0.02, o.y1 + 0.55, 0, 0.1, light0) }
  for (const [u, w] of [[t + 0.35, 0.7], [c - 2.2, 0.72], [c + 2.2, 0.72], [p0 - 0.35, 0.7]] as const) { m.box(u - w / 2, u + w / 2, 0, 4.75, 0, 0.12, marble); m.box(u - w / 2 - 0.06, u + w / 2 + 0.06, 4.72, 4.95, 0, 0.2, light0) }
  nails(m, c, 1, 5, 3.4, -0.67, paint(0x2f302e, 'plaster'), 0.62)
  for (const k of [0, -1.1, 1.1]) m.box(c + k - 0.02, c + k + 0.02, 0.55, k ? 4.6 : 6.6, -0.69, -0.64, VOID)
  for (const [out, y] of [[2.4, 0.18], [1.9, 0.36], [1.4, 0.54]] as const) m.box(t - 0.4 + (2.4 - out), L - (2.4 - out), 0, y, 0, out, slate)
  // Marble of two greys, laid by courses.
  m.wall(p0, L, 0, 15.6, -0.02, marble)
  const patch = (from: Point, to: Point, u0: number, u1: number, y0: number, y1: number, d: number, count: number, clear = 0): void => {
    // The shader lays its blocks from the city's origin: these are some of them, in another grey.
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), start = -(from[0] * (to[0] - from[0]) + from[1] * (to[1] - from[1])) / l, long = 1.02, high = 0.47
    for (let i = 0; i < count; i += 1) {
      const row = Math.floor((y0 + m.random() * (y1 - y0 - high)) / high) + 1, half = row % 2 ? 0.5 : 0
      const k = Math.floor((start - u0 - m.random() * (u1 - u0)) / long + half), left = Math.max(u0, start - (k + 1 - half) * long), right = Math.min(u1, start - (k - half) * long)
      if (right - left < 0.2 || (clear && left < (u0 + u1) / 2 + clear && right > (u0 + u1) / 2 - clear)) continue
      m.panel(left, right, row * high, (row + 1) * high, d + 0.012, m.random() > 0.4 ? slate : light0)
    }
  }
  patch(g.put(0, 0), g.put(L, 0), p0, L, 0, 15, -0.02, 26)
  m.mould(t - 0.02, L, 7.5, [[0, 0], [0.16, 0.06], [0.16, 0.2], [0, 0.28]], light0)

  fresco(m, t + 0.05, p0 - 0.05, 7.85, 12.2)

  // Seven lights of blue glass under the great eave.
  const bay = (p0 - t - 0.5) / 7
  const lights = Array.from({ length: 7 }, (_, i): Opening => ({ u: t + 0.25 + (i + 0.5) * bay, y0: 12.55, y1: 15.05, w: 0.92, arch: 0.46, depth: 0.32, back: paint(0x122750, 'glow'), joinery: null }))
  const tints = [0x5f80a6, 0x8d8250, 0x7f93a8, 0xa89c70, 0x86543c, 0x8d8250, 0x6a8cab]
  m.wall(t, p0, 10.9, 15.9, 0, cream, lights)
  lights.forEach((o, i) => {
    const d = -0.3, robe = paint(tints[i]!, 'glow'), halo = paint(0xa87c28, 'glow')
    m.disc(o.u, 14.42, 0.21, d, halo, 0.5, 10)
    m.disc(o.u, 14.4, 0.11, d + 0.01, paint(0x97694c, 'glow'), 0.5, 6)
    m.quad([o.u - 0.32, 12.6, d], [o.u + 0.32, 12.6, d], [o.u + 0.17, 14.22, d], [o.u - 0.17, 14.22, d], robe)
    m.quad([o.u - 0.1, 12.6, d + 0.01], [o.u + 0.08, 12.6, d + 0.01], [o.u + 0.03, 14.1, d + 0.01], [o.u - 0.05, 14.1, d + 0.01], paint(0x3f1f2b, 'glow'))
    m.box(o.u - bay / 2 - 0.16, o.u - bay / 2 + 0.16, 14.5, 14.62, 0, 0.06, light0)
  })
  const lid = (y0: number, y1: number, d0: number, d1: number): void => m.quad([t - 0.15, y0, d0], [p0 + 0.05, y0, d0], [p0 + 0.35, y1, d1], [t - 0.45, y1, d1], cream, 0.5, 0.9)
  lid(15.35, 15.95, 0, 1.45)
  m.box(t - 0.45, p0 + 0.35, 15.95, 16.22, -0.2, 1.47, cream)
  m.quad([t - 0.45, 16.22, 1.47], [p0 + 0.35, 16.22, 1.47], [p0 + 0.35, 16.6, -0.6], [t - 0.45, 16.6, -0.6], ORANGE)

  // The tower.
  const r: Rect = [0, t, 0, 5.2]
  m.flood = lamp(0.9, [0, 15.6], 15, 1)
  faces(g, r, (l, i) => {
    const e = l / 2
    m.wall(0, l, 0, 7.6, 0, marble)
    // The clock looks only to the square; the other sides have a window at its height.
    const [y0, y1] = i ? [18.4, 21.2] : [12.3, 15.7]
    m.wall(0, l, 7.6, 22.4, 0, marble, [{ u: e, y0, y1, w: 1.25, arch: 0.62, depth: 0.5, back: VOID, joinery: null }])
    m.surround({ u: e, y0, y1: y1 - 0.62, w: 1.25 }, 0.2, 0, 0.1, light0)
    brow(m, e, y1 - 0.62, 0.62, 0.62, 0.22, 0.1, light0, 8)
    if (i < 2 || i === 3) { const at = [g.put(0, 0), g.put(t, 0), g.put(t, 5.2), g.put(0, 5.2)] as const; patch(at[i]!, at[(i + 1) % 4]!, 0, l, 0, 22, 0, i ? 40 : 60, 1.2) }
    m.mould(-0.02, l + 0.02, 7.5, [[0, 0], [0.12, 0.06], [0.12, 0.2], [0, 0.28]], light0)
    // A shallow strip climbs to the clock.
    for (const k of [-1, 1]) m.box(e + k * 1.05 - 0.03, e + k * 1.05 + 0.03, 7.8, 21.6, 0, 0.05, slate)
    m.mould(-0.02, l + 0.02, 22.3, [[0, 0], [0.08, 0.04], [0.08, 0.16], [0, 0.2]], light0)
    if (i) return
    m.disc(e, 19.9, 0.8, 0.06, paint(0xe9ead9, 'glow'), 0.5, 20)
    m.ring(e, 19.9, 0.8, 0.26, 0, 0.14, paint(0xa88f6c))
    for (let k = 0; k < 12; k += 1) { const a = (k / 12) * Math.PI * 2, [x, y] = [Math.sin(a), Math.cos(a)]; m.quad([e + x * 0.6 - y * 0.03, 19.9 + y * 0.6 + x * 0.03, 0.08], [e + x * 0.6 + y * 0.03, 19.9 + y * 0.6 - x * 0.03, 0.08], [e + x * 0.72 + y * 0.03, 19.9 + y * 0.72 - x * 0.03, 0.08], [e + x * 0.72 - y * 0.03, 19.9 + y * 0.72 + x * 0.03, 0.08], VOID) }
    m.box(e - 0.025, e + 0.025, 19.9, 20.5, 0.08, 0.1, VOID)
    m.quad([e, 19.86, 0.09], [e + 0.4, 19.66, 0.09], [e + 0.4, 19.73, 0.09], [e, 19.94, 0.09], VOID)
  })
  const top: Rect = [0.12, t - 0.12, 0.12, 5.08]
  faces(g, top, (l) => {
    const e = l / 2, arcs = [-1.4, 0, 1.4].map((o): Opening => ({ u: e + o, y0: 23.7, y1: 26.8, w: 0.95, arch: 0.47, depth: 0.4, back: paint(0x9a8255, 'glow'), joinery: null }))
    m.wall(0, l, 21, 32.6, 0, white, arcs)
    for (const o of arcs) { brow(m, o.u, 26.33, 0.47, 0.47, 0.12, 0.07, cream); m.box(o.u - 0.6, o.u + 0.6, 23.55, 23.7, 0, 0.12, cream) }
    bell(m, e, 0.02, 24.7, 0.33)
    m.disc(e, 29.8, 0.62, 0.03, paint(0x9a8255, 'glow'), 0.5, 16)
    m.ring(e, 29.8, 0.62, 0.16, 0, 0.08, cream)
    m.panel(-0.25, l + 0.25, 32.6, 32.78, 0.28, ORANGE)
    m.quad([-0.25, 32.6, 0], [l + 0.25, 32.6, 0], [l + 0.25, 32.6, 0.28], [-0.25, 32.6, 0.28], cream, 0.5, 0.7)
    m.quad([-0.28, 32.78, 0.28], [l + 0.28, 32.78, 0.28], [l / 2, 33.9, -l / 2], [l / 2, 33.9, -l / 2], ORANGE)
  })
  front(g, 2.6)
  m.box(t / 2 - 0.3, t / 2 + 0.3, 33.6, 34.2, -0.3, 0.3, light0)
  m.statue(t / 2, 34.2, 0, 1.9, paint(0x4b5450))
}
/** The fresco: Christ on his throne within an almond of gold, and five saints on each hand. */
function fresco(m: Mason, u0: number, u1: number, y0: number, y1: number): void {
  const flat = (hex: number): Paint => paint(hex, 'plaster'), ochre = flat(0xb9812f), gold = flat(0xd9a02c), skin = flat(0xd3a07c)
  const c = (u0 + u1) / 2, l = u0 + 0.36, r = u1 - 0.36, b = y0 + 0.34, t = y1 - 0.3, d = 0.06, h = t - b
  m.box(u0, u1, y0, y1, 0, 0.05, ochre)
  for (const [a, z, e, f] of [[u0, u1, y0, y0 + 0.12], [u0, u1, y1 - 0.12, y1], [u0, u0 + 0.12, y0, y1], [u1 - 0.12, u1, y0, y1]] as const) m.box(a, z, e, f, 0.05, 0.14, ochre)
  // A pale sky that darkens to violet over a floor of gold.
  m.panel(l, r, b, t, d, flat(0xc9c1b5))
  m.panel(l, r, b, b + h * 0.5, d + 0.004, flat(0xaa9aa0))
  m.panel(l, r, b, b + h * 0.1, d + 0.008, flat(0xc9a14e))
  const figure = (u: number, foot: number, tall: number, robe: Paint, tunic: Paint, wide = 0.27): void => {
    const e = d + 0.02, head = foot + tall * 0.9
    m.disc(u, head, tall * 0.105, e, gold, 0.5, 12)
    m.quad([u - wide, foot, e], [u + wide, foot, e], [u + wide * 0.75, foot + tall * 0.62, e], [u - wide * 0.75, foot + tall * 0.62, e], robe)
    m.quad([u - wide * 0.75, foot + tall * 0.62, e], [u + wide * 0.75, foot + tall * 0.62, e], [u + wide * 0.3, foot + tall * 0.83, e], [u - wide * 0.3, foot + tall * 0.83, e], robe)
    m.quad([u - wide * 0.35, foot, e + 0.006], [u + wide * 0.45, foot, e + 0.006], [u + wide * 0.2, foot + tall * 0.6, e + 0.006], [u - wide * 0.1, foot + tall * 0.6, e + 0.006], tunic)
    m.disc(u, head, tall * 0.06, e + 0.006, skin, 0.5, 8)
  }
  const almond = (w: number, k: number): Local[] => Array.from({ length: 17 }, (_, i): Local => { const a = (i / 16) * Math.PI * 2, s = Math.sin(a); return [c + s * Math.abs(s) ** 0.15 * w, b + h * 0.53 - Math.cos(a) * h * k, d + 0.012] })
  for (const [w, k, p] of [[1.12, 0.5, gold], [0.9, 0.42, flat(0xd4ccbf)]] as const) { const rim = almond(w, k), z = p === gold ? 0 : 0.004; for (let i = 0; i < 16; i += 2) m.quad([c, b + h * 0.53, d + 0.012 + z], [rim[i]![0], rim[i]![1], rim[i]![2] + z], [rim[i + 1]![0], rim[i + 1]![1], rim[i + 1]![2] + z], [rim[i + 2]![0], rim[i + 2]![1], rim[i + 2]![2] + z], p) }
  m.panel(c - 0.95, c + 0.95, b + h * 0.05, b + h * 0.14, d + 0.02, flat(0xa9b4c6))
  figure(c, b + h * 0.12, h * 0.82, flat(0x93322a), flat(0xe0c98c), 0.52)
  m.quad([c - 0.5, b + h * 0.16, d + 0.03], [c + 0.5, b + h * 0.16, d + 0.03], [c + 0.4, b + h * 0.42, d + 0.03], [c - 0.4, b + h * 0.42, d + 0.03], flat(0xe3cf97))
  for (const k of [-1, 1]) {
    m.quad([c + k * 0.3, b + h * 0.47, d + 0.031], [c + k * 0.3 + 0.24, b + h * 0.47, d + 0.031], [c + k * 0.58 + 0.12, b + h * 0.64, d + 0.031], [c + k * 0.58 - 0.12, b + h * 0.64, d + 0.031], flat(0x93322a))
    m.disc(c + k * 0.6, b + h * 0.69, 0.1, d + 0.032, skin, 0.5, 6)
  }
  const left = [[0x8e3a33, 0xd9cdbb], [0xb0503f, 0xe0d5c4], [0xc99a55, 0xd6b983], [0xa33f3a, 0xe3d8c6], [0xd9b45e, 0xe8ddc4]] as const, right = [[0xd39f33, 0xe6d7b5], [0xddd3c0, 0xc9bda8], [0x6e557f, 0xb08a57], [0xb5482c, 0xe5dac8], [0xb8584a, 0xd8a05a]] as const
  const step = (c - 1.2 - l) / 5
  left.forEach(([robe, tunic], i) => figure(l + (i + 0.5) * step, b + h * 0.09, h * 0.74, flat(robe), flat(tunic)))
  right.forEach(([robe, tunic], i) => figure(c + 1.2 + (i + 0.5) * step, b + h * 0.09, h * 0.74, flat(robe), flat(tunic)))
}

// --- The Agustinas: a front of pale brick with a round gable, a blue dome and a convent as long as a street ---
export function agustinas(m: Mason, plan: readonly Point[]): void {
  const g = ground(m, plan, [-833, -396.6], [-836.4, -412.3]), L = g.length, c = 8.05
  const brick = paint(0xc4a58b, 'brick'), pale = paint(0xd3b89f, 'brick'), old = paint(0x9f836b, 'brick'), worn = paint(0x937862, 'brick'), lime = paint(0xddd0b4, 'plaster'), foot = paint(0xb5a78d)
  // The church runs a touch askew behind its front, along the street to the north.
  const n = axes(m, g.put(0, 0), g.put(L * 0.999, -L * 0.046))
  m.flood = lamp(0.55, [0], 9, 0.6)
  const aisle = m.at(n.put(L, 0), n.put(L, 21.8))
  m.wall(0, aisle, 0, 8.6, 0, old, [2.6, 8.6, 13.4, 18.6].map((u): Opening => ({ u, y0: 6.5, y1: 7.7, w: 1.2, depth: 0.25, back: LATTICE, joinery: null })))
  m.box(0, aisle, 0, 0.7, 0, 0.1, foot)
  m.mould(0, aisle, 5.2, [[0, 0], [0.1, 0.05], [0.1, 0.24], [0, 0.3]], old)
  for (const u of [0.6, 5.6, 11, 16.1, 21.2]) m.box(u - 0.45, u + 0.45, 0, 8.3, 0, 0.12, old)
  eaves(m, 0, aisle, 8.6, old)
  sheet(n, [[L, 1.6, 9], [L, 21.8, 9], [13.2, 21.8, 10], [13.2, 1.6, 10]], TILE)
  low(n, [0.2, 4.8, 1.7, 22], 8.6, old, TILE)
  nave(n, [4.6, 13.4, 1.7, 22.4], 8.6, 13.3, 15.4, old, old)
  fins(n, [5.2, 10.5, 15.6], L - 0.1, 13.4, 8.6, 10.9, 12.5, old, 1.25)
  // Arm, chancel and the low room in their corner, all under heavy eaves of brick.
  hipped(n, [2.2, L, 21.8, 31.4], 0, 14, 1.9, old, old, TILE, 0.7)
  hipped(n, [4.4, 13, 30, 36.8], 0, 14, 1.8, old, old, TILE, 0.7)
  hipped(n, [12.4, L + 0.1, 31.4, 36.85], 0, 9.2, 1.2, old, old, TILE, 0.55)
  const north = (b0: number, b1: number): number => m.at(n.put(L + 0.01, b0), n.put(L + 0.01, b1))
  let l = north(21.8, 31.4)
  m.box(0, l, 0, 0.7, 0, 0.1, foot)
  for (const y of [5.2, 12.6]) m.mould(-0.05, l + 0.05, y, [[0, 0], [0.12, 0.06], [0.12, 0.26], [0, 0.32]], old)
  for (const u of [0.45, l - 0.45]) m.box(u - 0.45, u + 0.45, 5.5, 12.7, 0, 0.1, old)
  m.panel(l / 2 - 0.85, l / 2 + 0.85, 9.6, 12.05, 0.04, GLASS, 0.3)
  m.railing(l / 2 - 0.85, l / 2 + 0.85, 9.6, 2.45, 0.04, 0.1)
  m.surround({ u: l / 2, y0: 9.6, y1: 12.05, w: 1.7, arch: 0.3 }, 0.3, 0, 0.12, lime)
  for (const [y0, y1] of [[5.9, 6.7], [6.95, 8]] as const) m.box(l / 2 - 0.6, l / 2 + 0.6, y0, y1, 0, 0.05, worn)
  l = north(31.4, 36.85)
  m.at(n.put(L + 0.11, 31.4), n.put(L + 0.11, 36.85))
  corner(m, l, old, worn, lime)
  l = m.at(n.put(L + 0.1, 36.86), n.put(4.4, 36.86))
  corner(m, 3.6, old, worn, lime)
  m.box(3.6, l, 0, 0.7, 0, 0.1, foot)
  for (const y of [5.2, 12.6]) m.mould(3.6, l, y, [[0, 0], [0.12, 0.06], [0.12, 0.26], [0, 0.32]], old)
  m.surround({ u: 8, y0: 9.8, y1: 11.7, w: 1.1, arch: 0.4 }, 0.16, 0, 0.08, lime)
  m.panel(7.45, 8.55, 9.8, 11.4, 0.03, paint(0xcdb795, 'plaster'))
  m.panel(7.5, 8.5, 6.2, 7.4, 0.03, LATTICE)
  // Drum and dome.
  const du = 9, db = 26.6
  m.flood = lamp(0.75, [13.8, 21], 7, 0.5)
  turns(n, du, db, 5.7, 8, (w, i) => {
    m.panel(0, w, 13.6, 18.4, 0, paint(0xe0cda9, 'plaster'))
    for (const u of [0.28, w - 0.28]) m.box(u - 0.28, u + 0.28, 13.6, 18, 0, 0.1, brick)
    m.box(0, w, 17.4, 17.7, 0, 0.12, brick)
    if (i % 2 === 0) { m.panel(w / 2 - 0.6, w / 2 + 0.6, 15.2, 16.8, 0.03, GLASS, 0.3) } else light(m, w / 2, 15.2, 16.9, 1.2, lime)
    ribbon(m, crown(w / 2, 1.05, 16.75, 0.4, 6), 0.32, 0, 0.14, brick)
    for (const k of [-1, 1]) m.box(w / 2 + k * 0.85 - 0.2, w / 2 + k * 0.85 + 0.2, 15, 16.5, 0, 0.1, brick)
    eaves(m, 0, w, 18.4, brick, TILE, 0.6)
  })
  vault(n, du, db, 8, 18.7, [[6.1, 0], [5.6, 1.1], [4.5, 2.35], [3, 3.25], [1.15, 3.8]], paint(0x40608f, 'tile'), paint(0xd9c9a0))
  turns(n, du, db, 1.05, 8, (w) => { m.quad([-0.12, 22.3, 0.2], [w + 0.12, 22.3, 0.2], [w, 23.9, -0.1], [0, 23.9, -0.1], lime); course(m, -0.1, w + 0.1, 23.8, [[0, 0], [0.14, 0.14], [0.14, 0.3], [0, 0.32]], lime, -0.08) })
  vault(n, du, db, 8, 24.1, [[1.05, 0], [0.3, 0.4], [0.12, 0.9]], lime)
  cross(n, du, db, 24.9, 2.3)

  agustinasFront(g, c, brick, pale, lime)
  convent(g, plan, old, worn, lime, foot)
}
/** The low room on the corner of the street. */
function corner(m: Mason, l: number, old: Paint, worn: Paint, lime: Paint): void {
  m.box(0, l, 0, 0.7, 0, 0.1, paint(0xb5a78d))
  m.mould(-0.05, l + 0.05, 5.2, [[0, 0], [0.12, 0.06], [0.12, 0.26], [0, 0.32]], old)
  for (const u of [0.4, l - 0.4]) for (const [y0, y1] of [[0.7, 5.2], [5.5, 8.7]] as const) m.box(u - 0.4, u + 0.4, y0, y1, 0, 0.1, old)
  for (const y of [3, 6.9]) { m.panel(l / 2 - 0.65, l / 2 + 0.65, y, y + 1.1, 0.03, LATTICE); m.box(l / 2 - 0.85, l / 2 + 0.85, y + 1.1, y + 1.45, 0, 0.07, worn); m.box(l / 2 - 0.65, l / 2 + 0.65, y - 0.15, y, 0, 0.07, lime) }
}
function agustinasFront(g: Ground, c: number, brick: Paint, pale: Paint, lime: Paint): void {
  const m = g.m, L = g.length, u0 = 3.05, u1 = 13.05, clay = paint(0xc08a62, 'plaster'), rose = paint(0xd6b392, 'plaster')
  m.flood = lamp(0.95, [0, 7], 10, 0.5)
  front(g)
  const door: Opening = { u: c, y0: 0.15, y1: 4.95, w: 2.7, arch: 1.35, depth: 0.9, back: VOID, joinery: null }
  m.wall(0, L, 0, 6.3, 0, brick, [{ u: 1.9, y0: 3.4, y1: 4.4, w: 0.9, depth: 0.25, back: LATTICE, joinery: null }, door, { u: 14.2, y0: 1.8, y1: 2.8, w: 0.95, depth: 0.25, back: LATTICE, joinery: null }])
  m.box(0, L, 0, 0.7, 0, 0.12, paint(0xc3b08f))
  m.arch(c, 3.6, 1.35, 1.35, 0.62, 0, 0.08, pale, 14)
  m.railing(c - 1.35, c + 1.35, 0.15, 3.45, -0.4, -0.35)
  m.box(c - 1.35, c + 1.35, 3.55, 3.68, -0.42, -0.34, IRON)
  const posts: readonly Point[] = [[0.42, 0.8], [3.5, 0.85], [5.65, 0.75], [10.45, 0.75], [12.6, 0.85], [L - 0.42, 0.8]]
  for (const [u, w] of posts) m.box(u - w / 2, u + w / 2, 0.7, 6.2, 0, 0.18, pale)
  for (const [u, y0, y1, w] of [[1.9, 3.4, 4.4, 0.9], [14.2, 3.4, 4.7, 1.4]] as const) { m.box(u - w / 2 - 0.3, u - w / 2 - 0.12, y0 - 0.9, y1 + 0.3, 0, 0.06, pale); m.box(u + w / 2 + 0.12, u + w / 2 + 0.3, y0 - 0.9, y1 + 0.3, 0, 0.06, pale); m.box(u - w / 2 - 0.3, u + w / 2 + 0.3, y1 + 0.1, y1 + 0.4, 0, 0.08, pale) }
  // Cornices of brick are laid like steps; each breaks forward over its pilasters.
  const ledge = (l: number, r: number, y: number, h: number, out: number, d = 0): void => m.mould(l, r, y, h < 0.6 ? [[0, 0], [out * 0.45, h * 0.12], [out * 0.45, h * 0.5], [out, h * 0.62], [out, h], [0, h * 1.12]] : [[0, 0], [out * 0.25, h * 0.08], [out * 0.25, h * 0.3], [out * 0.6, h * 0.36], [out * 0.6, h * 0.6], [out, h * 0.68], [out, h], [0, h * 1.12]], pale, d)
  m.mould(0, L, 5.7, [[0, 0], [0.08, 0.04], [0.08, 0.18], [0, 0.22]], pale)
  ledge(-0.05, L + 0.35, 6.2, 0.85, 0.45)
  for (const [u, w] of posts) ledge(u - w / 2 - 0.05, u + w / 2 + 0.05, 6.2, 0.86, 0.45, 0.17)
  const windows: Opening[] = [4.75, 11.3].map((u) => ({ u, y0: 9, y1: 10.5, w: 1, depth: 0.25, back: LATTICE, joinery: null }))
  const saint: Opening = { u: c, y0: 8.3, y1: 10.75, w: 1.05, arch: 0.52, depth: 0.55, back: clay, joinery: null }
  m.wall(u0, u1, 7.1, 13.9, 0, brick, [windows[0]!, saint, windows[1]!, ...[6.65, 9.45].map((u): Opening => ({ u, y0: 9, y1: 10.3, w: 0.66, arch: 0.33, depth: 0.25, back: rose, joinery: null }))])
  scallop(m, c, 10.2, 0.5, 0.48, -0.5, clay, 6)
  m.box(c - 0.4, c + 0.4, 8.3, 8.5, -0.5, 0, clay)
  m.statue(c, 8.5, -0.2, 1.75, clay)
  m.disc(c, 10.15, 0.22, -0.34, GILT, 0.5, 8)
  ledge(u0, u1, 7.95, 0.3, 0.2)
  for (const u of [3.5, 12.6]) { m.box(u - 0.43, u + 0.43, 7.1, 13.5, 0, 0.18, pale); ledge(u - 0.45, u + 0.45, 7.95, 0.3, 0.2, 0.17); m.box(u - 0.46, u + 0.46, 12.7, 12.85, 0, 0.24, pale) }
  for (const u of [4.75, 11.3]) { m.box(u - 0.5, u + 0.5, 8.4, 8.8, 0, 0.06, pale); for (const k of [-1, 1]) m.quad([u + k * 0.25 - 0.4, 10.55, 0.03], [u + k * 0.25 + 0.4, 10.55, 0.03], [u + k * 0.3 + 0.42, 10.95, 0.03], [u + k * 0.3 - 0.42, 10.95, 0.03], pale) }
  // The altarpiece in brick: two posts, two slips, a lintel with its little pyramids and a window over it.
  for (const u of [5.7, 10.4]) { m.box(u - 0.36, u + 0.36, 7.1, 11.4, 0, 0.28, pale); ledge(u - 0.4, u + 0.4, 11.3, 0.36, 0.2, 0.27); m.box(u - 0.26, u + 0.26, 11.65, 11.9, 0, 0.4, pale); m.turned(u, 0.2, 11.9, [[0.3, 0], [0.32, 0.12], [0.2, 0.24], [0.3, 0.36], [0, 0.6]], lime, 6) }
  for (const u of [7.25, 8.85]) m.box(u - 0.12, u + 0.12, 8.2, 11, 0, 0.1, pale)
  ledge(5.35, 10.75, 11.05, 0.5, 0.24)
  m.panel(c - 0.52, c + 0.52, 11.7, 13, 0.03, LATTICE)
  for (const k of [-1, 1]) { m.box(c + k * 0.68 - 0.16, c + k * 0.68 + 0.16, 11.6, 13.1, 0, 0.14, pale); const w = bow([c - 1.6, 11.65], [c - 0.85, 12.7], true, 4); under(m, k < 0 ? w : mirror(c, w), 11.6, 0.06, pale) }
  const hood = [[c - 1.05, 13.12], [c - 0.6, 13.2], ...crown(c, 0.55, 13.25, 0.35, 5), [c + 0.6, 13.2], [c + 1.05, 13.12]] as Point[]
  under(m, hood, 13, 0.1, pale)
  ribbon(m, hood, 0.16, 0, 0.26, pale)
  // The side bays end in a curve that climbs to the nave.
  for (const k of [-1, 1]) {
    const [l, r] = k < 0 ? [0, u0] : [u1, L], u = k < 0 ? 1.9 : 14.2, edge = k < 0 ? 0.42 : L - 0.42
    m.wall(l, r, 7.1, 10.1, 0, brick, [{ u, y0: 8.1, y1: 9.05, w: 0.95, depth: 0.25, back: LATTICE, joinery: null }])
    for (const s of [-1, 1]) m.box(u + s * 0.72 - 0.1, u + s * 0.72 + 0.1, 7.4, 9.4, 0, 0.06, pale)
    m.box(u - 0.82, u + 0.82, 9.2, 9.5, 0, 0.08, pale)
    ledge(l, r, 9.8, 0.36, 0.22)
    m.box(edge - 0.42, edge + 0.42, 7.1, 11.1, -0.85, 0.18, pale)
    ledge(edge - 0.47, edge + 0.47, 9.8, 0.36, 0.22, 0.17)
    ledge(edge - 0.47, edge + 0.47, 11, 0.4, 0.24, 0.17)
    m.turned(edge, -0.3, 11.4, [[0.5, 0], [0.12, 0.45], [0.12, 0.5], [0.32, 0.75], [0.32, 0.95], [0, 1.2]], lime, 8)
    const curve = bow([0.85, 10.55], [u0, 13.2], true, 8), run = k < 0 ? curve : mirror(L / 2, curve)
    under(m, run, 10.1, -0.05, brick)
    ribbon(m, run, 0.3, -0.7, 0.14, pale)
  }
  // The great cornice, and the segment of a circle above it.
  ledge(u0 - 0.15, u1 + 0.15, 13.4, 1.1, 0.62)
  for (const u of [3.5, 12.6]) ledge(u - 0.48, u + 0.48, 13.4, 1.12, 0.62, 0.14)
  const gable = crown(c, 5.1, 14.5, 3, 16), inner = crown(c, 4, 14.5, 2.05, 14)
  under(m, gable, 14.4, 0, brick)
  ribbon(m, gable, 0.5, -0.9, 0.42, pale)
  ribbon(m, gable.map(([u, y]): Point => [c + (u - c) * 0.93, y - 0.42]), 0.24, 0, 0.26, pale)
  ribbon(m, inner, 0.28, 0, 0.16, pale)
  m.panel(c - 0.48, c + 0.48, 15, 15.95, 0.03, LATTICE)
  for (const k of [-1, 1]) m.box(c + k * 0.62 - 0.12, c + k * 0.62 + 0.12, 14.6, 16.2, 0, 0.1, pale)
  for (const u of [u0 + 0.1, u1 - 0.1]) { m.box(u - 0.42, u + 0.42, 14.4, 17, -1.6, -0.75, pale); m.turned(u, -1.17, 17, [[0.5, 0], [0.55, 0.2], [0.42, 0.55], [0, 0.8]], lime, 8) }
  m.box(c - 0.42, c + 0.42, 17.3, 18.3, -0.6, 0.2, lime)
  m.box(c - 0.52, c + 0.52, 18.25, 18.45, -0.7, 0.3, lime)
  cross(g, c, 0.2, 18.5, 1.5)
  // The bell gable rides on the wall between church and convent.
  front(g, 1.3)
  const e = 1.35, bells = [-0.82, 0.82].map((o): Opening => ({ u: e + o, y0: 11.4, y1: 13.2, w: 0.85, arch: 0.42, depth: 0.7, back: VOID, joinery: null }))
  m.box(e - 1.95, e + 1.95, 8.6, 11, -0.7, 0, brick)
  m.wall(e - 1.85, e + 1.85, 11, 13.8, 0, lime, bells)
  m.box(e - 1.85, e + 1.85, 11, 13.8, -0.75, -0.7, lime)
  for (const u of [e - 1.85, e + 1.85]) m.box(u - 0.02, u + 0.02, 11, 13.8, -0.75, 0, lime)
  for (const o of bells) bell(m, o.u, -0.2, 11.9, 0.3)
  for (const o of [-1.65, 0, 1.65]) m.box(e + o - 0.2, e + o + 0.2, 11, 13.8, 0, 0.12, pale)
  m.cornice(e - 1.95, e + 1.95, 13.7, 0.35, 0.3, lime)
  const top = [...bow([e - 1.9, 14.05], [e - 0.8, 15.2], true, 4), ...crown(e, 0.8, 15.6, 0.45, 6), ...mirror(e, bow([e - 1.9, 14.05], [e - 0.8, 15.2], true, 4))]
  under(m, top, 14, -0.1, lime)
  light(m, e, 14.4, 15.4, 0.55, VOID, 0.4, -0.06)
  ribbon(m, top, 0.18, -0.75, 0.14, lime)
  m.box(e - 0.2, e + 0.2, 16, 16.5, -0.5, 0, lime)
  cross(g, e, 1.55, 16.5, 1.1)
}
/** Three storeys of old brick round two cloisters, with its door on the lane. */
function convent(g: Ground, plan: readonly Point[], old: Paint, worn: Paint, lime: Paint, foot: Paint): void {
  const m = g.m, eave = 11.2, tile = TILE
  const w = ground(m, plan, [-872.8, -406.2], [-854.9, -301.1]), s = ground(m, plan, [-854.9, -301.1], [-816.6, -319.4]), e = ground(m, plan, [-820, -344], [-827.3, -397.6])
  // Wings, cloister walks and the roofs between them. `cut` is how far a wing's inner wall falls short of its outer one, at either end: two of them meet in a sharp corner.
  const wing = (at: Ground, u0: number, u1: number, depth: number, ridge: number, cut0 = 0, cut1 = 0): void => {
    m.flood = lamp(0.4, [0], 8, 0.5)
    front(at)
    m.panel(u0, u1, 0, eave, 0, old)
    eaves(m, u0 - (cut0 ? 0.3 : 0), u1 + (cut1 ? 0.3 : 0), eave, old, tile)
    m.flood = lamp(0.16, [0], 7, 0.4)
    const inner = m.at(at.put(u1 - cut1, depth), at.put(u0 + cut0, depth))
    m.panel(0, inner, 0, eave, 0, old)
    eaves(m, 0, inner, eave, old, tile)
    for (const [u, k, cut] of [[u0, -1, cut0], [u1, 1, cut1]] as const) {
      if (cut) continue
      const l = k > 0 ? m.at(at.put(u, 0), at.put(u, depth)) : m.at(at.put(u, depth), at.put(u, 0))
      m.panel(0, l, 0, eave, 0, old)
      m.quad([0, eave, 0], [l, eave, 0], [l / 2, ridge, 0], [l / 2, ridge, 0], old)
    }
    const l0 = cut0 ? 0 : 0.35, l1 = cut1 ? 0 : 0.35
    for (const b of [0, 1]) sheet(at, [[u0 - l0 + cut0 * b, depth * b, eave + 0.4], [u1 + l1 - cut1 * b, depth * b, eave + 0.4], [u1 + l1 - cut1 / 2, depth / 2, ridge + 0.1], [u0 - l0 + cut0 / 2, depth / 2, ridge + 0.1]], tile)
  }
  wing(w, 14.6, 61, 10.4, 13.2)
  wing(w, 61, w.length, 6.6, 12.7, 0, 8.73)
  wing(s, 0, s.length, 6.6, 12.7, 8.73)
  wing(e, 0, e.length, 7.4, 12.8)
  m.flood = lamp(0.16, [0], 7, 0.4)
  low(g, [-45, 1.8, 19.6, 28.6], 8.4, worn, ORANGE)
  low(g, [-3, 2.4, 3.6, 20], 7.4, worn, ORANGE)
  low(g, [-25, -15.9, 2.6, 20], 7.4, worn, ORANGE)
  low(g, [-16, -3, 2, 6], 7.4, worn, ORANGE)
  nave(g, [-45, -34, 6.6, 32.2], 0, 8.6, 10.2, worn, worn, false, 0, tile)

  const row = (from: number, to: number, pitch: number, draw: (u: number, i: number) => void): void => { const n = Math.round((to - from) / pitch); for (let i = 0; i < n; i += 1) draw(from + ((i + 0.5) * (to - from)) / n, i) }
  // To the west and to the south: small windows edged with lime, over blind panels.
  m.flood = lamp(0.6, [0], 9, 0.6)
  for (const [wall, from] of [[w, 14.6], [s, 0]] as const) {
    const l = front(wall), panels = paint(0xc9b899, 'plaster')
    m.box(from, l, 0, 0.6, 0, 0.09, foot)
    m.mould(from, l, 4.5, [[0, 0], [0.1, 0.05], [0.1, 0.22], [0, 0.28]], old)
    row(from + 0.4, l - 0.6, 3.5, (u, i) => {
      m.panel(u - 0.5, u + 0.5, 2.4, 3.5, 0.03, GLASS, m.random() * 0.8)
      border(m, u, 2.4, 3.5, 1, 0.16, lime)
      m.panel(u - 0.66, u + 0.66, 0.9, 1.9, 0.03, panels)
      m.panel(u - 0.42, u + 0.42, 5.6, 6.9, 0.03, i % 3 ? GLASS : worn, m.random() * 0.8)
      border(m, u, 5.6, 6.9, 0.84, 0.12, i % 2 ? lime : worn)
      m.panel(u - 0.42, u + 0.42, 8.5, 9.8, 0.03, i % 4 ? GLASS : lime, m.random() * 0.8)
      border(m, u, 8.5, 9.8, 0.84, 0.12, lime)
    })
  }
  // The end of the wing on the lane looks over the orchard, shut off from the street by a wall under tiles.
  for (const [from, to] of [[s.put(s.length, 0), s.put(s.length, 6.6)], [e.put(0, 7.4), e.put(0, 0)]] as const) {
    const l = m.at(from, to)
    m.box(0, l, 0, 0.7, 0, 0.08, foot)
    for (const u of [l * 0.3, l * 0.72]) for (const [y0, y1, k] of [[5.9, 7.5, 0.9], [8.7, 10, 0.84]] as const) { m.panel(u - k / 2, u + k / 2, y0, y1, 0.03, LATTICE); border(m, u, y0, y1, k, 0.16, lime) }
  }
  const orchard = m.at([-819.8, -325.6], [-820, -344])
  m.box(0, orchard, 0, 4.1, -0.4, 0, worn)
  m.box(0, orchard, 0, 0.7, 0, 0.08, foot)
  for (let u = 0.35; u < orchard; u += 4.4) m.box(u - 0.35, u + 0.35, 0.7, 3.95, 0, 0.1, old)
  course(m, 0, orchard, 3.95, [[0, 0], [0.12, 0.08], [0.12, 0.2], [0.2, 0.24], [0.2, 0.32]], old)
  for (const [d0, d1] of [[0.2, -0.2], [-0.6, -0.2]] as const) m.quad([0, 4.27, d0], [orchard, 4.27, d0], [orchard, 4.55, d1], [0, 4.55, d1], tile, 0.5, 1, four([0, 0.67, d0 > 0 ? 0.742 : -0.742]))
  // The lane: taller windows, two and two, and the door the sisters never use.
  const l = front(e), door = l - 10.6
  m.flood = lamp(0.75, [0], 9, 0.6)
  m.box(0, l, 0, 0.8, 0, 0.12, paint(0xcfc2a6))
  m.mould(0, l, 4.7, [[0, 0], [0.1, 0.05], [0.1, 0.24], [0, 0.3]], worn)
  m.box(l - 0.5, l, 0, eave - 0.3, 0, 0.05, lime)
  row(0.3, l - 0.9, 3.15, (u, i) => {
    if (Math.abs(u - door) < 2.6) return
    m.panel(u - 0.55, u + 0.55, 2, 3.6, 0.03, LATTICE)
    border(m, u, 2, 3.6, 1.1, 0.16, lime)
    m.quad([u - 0.6, 3.82, 0.035], [u + 0.6, 3.82, 0.035], [u + 0.3, 4.02, 0.035], [u - 0.3, 4.02, 0.035], lime)
    m.panel(u - 0.7, u + 0.7, 0.9, 1.75, 0.03, lime)
    m.panel(u - 0.45, u + 0.45, 5.9, 7.5, 0.03, i % 2 ? GLASS : LATTICE, 0.3)
    border(m, u, 5.9, 7.5, 0.9, 0.18, lime)
    if (i % 2) for (const y of [5.4, 6.8]) m.panel(u - 1.95, u - 1.2, y, y + 1.15, 0.03, lime)
    m.panel(u - 0.42, u + 0.42, 8.7, 10.1, 0.03, i % 3 ? LATTICE : paint(0xcbb999, 'plaster'))
    border(m, u, 8.7, 10.1, 0.84, 0.16, lime)
  })
  m.panel(door - 1.15, door + 1.15, 0, 4.4, 0.06, paint(0x3a5a72, 'wood'))
  for (const k of [-1, 1]) {
    m.box(door + k * 1.65 - 0.42, door + k * 1.65 + 0.42, 0, 4.6, 0, 0.34, old)
    m.box(door + k * 1.3 - 0.36, door + k * 1.3 + 0.36, 5.5, 8.7, 0, 0.26, old)
    m.turned(door + k * 1.85, 0.2, 5.4, [[0.26, 0], [0.12, 0.7], [0.18, 0.8], [0, 1.1]], lime, 6)
  }
  m.box(door - 1.25, door + 1.25, 4.4, 4.9, 0, 0.3, old)
  m.cornice(door - 2.15, door + 2.15, 4.75, 0.65, 0.42, old, 0.3)
  light(m, door, 5.9, 8, 1.15, paint(0xb99873, 'plaster'), 0.5, 0.05)
  m.cornice(door - 1.75, door + 1.75, 8.6, 0.45, 0.32, old, 0.24)
  const cap0 = crown(door, 1.35, 9.05, 0.7, 6)
  under(m, cap0, 9, 0.12, old)
  ribbon(m, cap0, 0.16, 0, 0.4, lime)
  // The end of that wing looks on to the forecourt under a round gable edged with lime.
  const warm = paint(0xb29277, 'brick'), end = m.at(g.put(-0.2, -5.8), g.put(-0.02, 0)), mid = end / 2, arc = crown(mid, mid, eave, 1.9, 10)
  m.flood = lamp(0.9, [0], 10, 0.3)
  m.panel(0, end, 0, eave, 0.04, warm)
  under(m, arc, eave - 0.05, 0.04, warm)
  ribbon(m, arc, 0.22, -0.7, 0.3, lime)
  m.mould(0, end, eave - 0.3, [[0, 0], [0.12, 0.06], [0.12, 0.2], [0, 0.26]], old, 0.04)
  m.mould(0, end, 4.7, [[0, 0], [0.1, 0.05], [0.1, 0.24], [0, 0.3]], worn, 0.04)
  for (const u of [0.22, end - 0.22]) m.box(u - 0.22, u + 0.22, 0, eave - 0.3, 0.04, 0.09, lime)
  for (const [y0, y1, k] of [[8.4, 9.8, 0.8], [5.4, 7.2, 1.15]] as const) { m.panel(mid - k / 2, mid + k / 2, y0, y1, 0.07, k > 1 ? LATTICE : GLASS, 0.2); border(m, mid, y0, y1, k, 0.18, lime, 0.08) }
  m.panel(mid - 1.3, mid + 1.3, 3.9, 4.15, 0.07, lime)
  m.panel(1, 2.1, 0, 2.2, 0.07, paint(0xd9d4c8, 'wood'))

  // Railings on a low wall close the forecourt, with a gate before the church.
  const run: readonly Point[] = [[-0.2, -5.9], [2.3, -6.1], [4.8, -6.3], [6.6, -6.45], [9.6, -6.7], [12.6, -6.7], [15, -5], [16, -2.6], [16.1, -0.2]]
  m.flood = lamp(0.5, [0], 6)
  run.forEach(([u, b], i) => {
    const post = axes(m, g.put(u - 0.32, b), g.put(u + 0.32, b))
    if (i > 0 && i < run.length - 1) { faces(post, [0, 0.64, 0, 0.64], (k) => { m.panel(0, k, 0, 2.1, 0, old); m.panel(-0.06, k + 0.06, 2.1, 2.25, 0.06, lime); m.quad([-0.06, 2.25, 0.06], [k + 0.06, 2.25, 0.06], [k / 2, 2.55, -k / 2], [k / 2, 2.55, -k / 2], lime) }) }
    const next = run[i + 1]
    if (!next) return
    const span = m.at(g.put(u, b + 0.3), g.put(...next.map((v, k) => (k ? v + 0.3 : v)) as [number, number])), gate = i === 3
    if (!gate) { m.box(0.3, span - 0.3, 0, 0.85, -0.3, 0, old); m.box(0.3, span - 0.3, 0.85, 0.97, -0.36, 0.06, foot) }
    m.railing(0.3, span - 0.3, gate ? 0.1 : 0.97, gate ? 2 : 1.05, -0.15, -0.15)
    m.box(0.3, span - 0.3, gate ? 2.1 : 1.95, gate ? 2.16 : 2.01, -0.18, -0.12, IRON)
  })
}
