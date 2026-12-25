/** What the parish churches are built with: their naves, roofs, domes, lanterns and small carving, each church in its own axes. */
import { type Flood, GLASS, IRON, type Mason, paint, type Paint, type Point, sides } from './mason'

export type Rect = readonly [u0: number, u1: number, b0: number, b1: number]
export type Local = readonly [number, number, number]

export const TILE = paint(0x9c7350, 'tile'), VOID = paint(0x0b0a0a, 'plaster'), WOOD = paint(0x4a2a1a, 'wood'), BRONZE = paint(0x5b4a2c, 'plaster'), LEAD = paint(0x8d9296, 'plaster')

/** Warm sodium at 0, close to daylight at 1.5. */
export const lamp = (power: number, from: readonly number[] = [0], reach = 9, white = 0): Flood =>
  ({ colour: [power, power * (0.73 + 0.14 * white), power * (0.44 + 0.27 * white)], from, reach })

// --- The ground a church stands on -----------------------------------------------------------------
export interface Ground { m: Mason; length: number; put: (u: number, b: number) => Point; local: (p: Point) => Point }
export function axes(m: Mason, a: Point, z: Point): Ground {
  const length = Math.hypot(z[0] - a[0], z[1] - a[1]), ux = (z[0] - a[0]) / length, uz = (z[1] - a[1]) / length
  return {
    m, length,
    put: (u, b) => [a[0] + ux * u + uz * b, a[1] + uz * u - ux * b],
    local: (p) => [(p[0] - a[0]) * ux + (p[1] - a[1]) * uz, (p[0] - a[0]) * uz - (p[1] - a[1]) * ux],
  }
}
/** Its front is the side of the plan that runs from `a` to `z`, more or less. */
export function ground(m: Mason, plan: readonly Point[], a: Point, z: Point): Ground {
  const off = ([p, q]: readonly [Point, Point]): number => Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(q[0] - z[0], q[1] - z[1])
  return axes(m, ...sides(plan).reduce((best, side) => (off(side) < off(best) ? side : best)))
}
export const front = (g: Ground, b = 0): number => g.m.at(g.put(0, b), g.put(g.length, b))

// --- Pieces ---------------------------------------------------------------------------------------
/** The four walls of a block: front, right, back and left. */
export function faces(g: Ground, [u0, u1, b0, b1]: Rect, draw: (length: number, side: number) => void): void {
  const c = [g.put(u0, b0), g.put(u1, b0), g.put(u1, b1), g.put(u0, b1)] as const
  for (let i = 0; i < 4; i += 1) draw(g.m.at(c[i]!, c[(i + 1) % 4]!), i)
}
/** The same for a round or many-sided one, with a side to the street. */
export function turns(g: Ground, u: number, b: number, r: number, n: number, draw: (length: number, side: number) => void): void {
  const at = (k: number): Point => { const a = (k / n) * Math.PI * 2; return g.put(u + Math.sin(a) * r, b - Math.cos(a) * r) }
  for (let i = 0; i < n; i += 1) draw(g.m.at(at(i - 0.5), at(i + 0.5)), i)
}
/** Any slope of a roof, by its corners in (u, b, y). */
export function sheet(g: Ground, corners: readonly [Local, Local, Local, Local], p: Paint): void {
  front(g)
  const [a, b, c, d] = corners.map(([u, back, y]): Local => [u, y, -back]) as [Local, Local, Local, Local]
  const up = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0
  // A slope that ends in a point repeats its last corner, so the first three must be the good ones.
  if (up) g.m.quad(a, b, c, d, p)
  else g.m.quad(b, a, d, c, p)
}
/** A round-headed light too high up to be worth hollowing out of its wall. */
export function light(m: Mason, u: number, y0: number, y1: number, w: number, p: Paint, tone = 0.4, d = 0.03, rise = w / 2): void {
  const h = w / 2, at = (i: number): Local => { const a = (i / 8) * Math.PI; return [u + Math.cos(a) * h, y1 - rise + Math.sin(a) * rise, d] }
  m.panel(u - h, u + h, y0, y1 - rise, d, p, tone)
  for (let i = 0; i < 8; i += 2) m.quad([u, y1 - rise, d], at(i), at(i + 1), at(i + 2), p, tone)
}
/** Brick corbels and a lip of tiles. */
export function eaves(m: Mason, u0: number, u1: number, y: number, trim: Paint, tile = TILE, out = 0.5): void {
  m.mould(u0, u1, y - 0.36, [[0, 0], [out * 0.35, 0.14], [out * 0.7, 0.24], [out * 0.7, 0.36]], trim)
  m.quad([u0 - 0.1, y, 0], [u1 + 0.1, y, 0], [u1 + 0.1, y, out], [u0 - 0.1, y, out], trim, 0.5, 0.7)
  m.panel(u0 - 0.1, u1 + 0.1, y, y + 0.17, out, tile)
  m.quad([u0 - 0.1, y + 0.17, out], [u1 + 0.1, y + 0.17, out], [u1 + 0.1, y + 0.42, 0], [u0 - 0.1, y + 0.42, 0], tile)
}
/** A nave or a transept: walls from the low roofs up, a window every `lights` metres, and two slopes of tile. */
export function nave(g: Ground, r: Rect, y0: number, eave: number, ridge: number, wall: Paint, trim: Paint, across = false, lights = 0, tile = TILE): void {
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
/** A four-sided roof by steps of (inwards, up): straight, or sagging like a pagoda's. */
export function cap(g: Ground, r: Rect, y: number, steps: readonly Point[], tile: Paint, trim: Paint): void {
  faces(g, r, (l) => {
    for (let i = 0; i + 1 < steps.length; i += 1) {
      const [a, h0] = steps[i]!, [z, h1] = steps[i + 1]!, end = Math.min(z, l / 2)
      g.m.quad([a, y + h0, -a], [l - a, y + h0, -a], [l - end, y + h1, -z], [end, y + h1, -z], tile)
    }
    const [a, h] = steps[0]!
    g.m.panel(a, l - a, y + h - 0.16, y + h, -a, trim)
    g.m.quad([0, y + h - 0.16, 0], [l, y + h - 0.16, 0], [l - a, y + h - 0.16, -a], [a, y + h - 0.16, -a], trim, 0.5, 0.7)
  })
}
/** A dome or a many-sided roof: a profile of (radius, up), and ribs that stand `proud` of its edges. */
export function vault(g: Ground, u: number, b: number, n: number, y: number, profile: readonly Point[], tile: Paint, rib?: Paint, proud = 0.12): void {
  const half = Math.PI / n, s = Math.sin(half), k = Math.cos(half), r0 = profile[0]![0]
  turns(g, u, b, r0, n, (l) => {
    for (let j = 0; j + 1 < profile.length; j += 1) {
      const low = profile[j]!, high = profile[j + 1]!
      const at = ([r, h]: Point, side: number, lift = 0): Local => [l / 2 + side * r * s, y + h + lift, -(r0 - r) * k + lift]
      const slope = Math.atan2(low[0] - high[0], high[1] - low[1]), bend = (side: number): Local => [side * s * Math.cos(slope), Math.sin(slope), k * Math.cos(slope)]
      g.m.quad(at(low, -1), at(low, 1), at(high, 1), at(high, -1), tile, 0.5, 1, n > 12 ? [bend(-1), bend(1), bend(1), bend(-1)] : undefined)
      if (!rib) continue
      for (const side of [-1, 1]) {
        const inner = ([r, h]: Point): Local => { const p = at([r, h], side, proud); return [p[0] - side * Math.min(0.2, r * s), p[1], p[2]] }
        if (side < 0) g.m.quad(at(low, -1, proud), inner(low), inner(high), at(high, -1, proud), rib)
        else g.m.quad(inner(low), at(low, 1, proud), at(high, 1, proud), inner(high), rib)
      }
    }
  })
}
export function bell(m: Mason, u: number, d: number, y: number, r: number, beam = WOOD): void {
  m.turned(u, d, y, [[r, 0], [r * 0.9, r * 0.3], [r * 0.66, r * 1.1], [r * 0.5, r * 1.8], [0, r * 2.1]], BRONZE, 8)
  m.box(u - r * 1.1, u + r * 1.1, y + r * 2.1, y + r * 2.6, d - 0.12, d + 0.12, beam)
}
/** An iron cross on its ball. */
export function cross(g: Ground, u: number, b: number, y: number, h: number, p = IRON): void {
  front(g, b)
  g.m.turned(u, 0, y - 0.1, [[0, 0], [h * 0.13, h * 0.1], [h * 0.13, h * 0.2], [0, h * 0.3]], p, 6)
  g.m.box(u - h * 0.035, u + h * 0.035, y, y + h, -h * 0.035, h * 0.035, p)
  g.m.box(u - h * 0.26, u + h * 0.26, y + h * 0.62, y + h * 0.7, -h * 0.03, h * 0.03, p)
}

// --- Lines drawn on a wall, and what follows them ----------------------------------------------------
export const mirror = (c: number, line: readonly Point[]): Point[] => line.map(([u, y]): Point => [2 * c - u, y]).reverse()
/** A quarter of an ellipse, from `a` to `z`; `sag` hangs it like a chain. */
export function bow(a: Point, z: Point, sag: boolean, steps = 7): Point[] {
  return Array.from({ length: steps + 1 }, (_, i): Point => {
    const t = ((i / steps) * Math.PI) / 2, [p, q] = sag ? [Math.sin(t), 1 - Math.cos(t)] : [1 - Math.cos(t), Math.sin(t)]
    return [a[0] + (z[0] - a[0]) * p, a[1] + (z[1] - a[1]) * q]
  })
}
export const ellipse = (u: number, y: number, rx: number, ry: number, steps = 20): Point[] =>
  Array.from({ length: steps + 1 }, (_, i): Point => { const a = Math.PI - (i / steps) * Math.PI * 2; return [u + Math.cos(a) * rx, y + Math.sin(a) * ry] })
/** The wall under a line of points, from left to right. */
export function under(m: Mason, line: readonly Point[], y0: number, d: number, p: Paint): void {
  for (let i = 0; i + 1 < line.length; i += 1) { const a = line[i]!, z = line[i + 1]!; m.quad([a[0], y0, d], [z[0], y0, d], [z[0], z[1], d], [a[0], a[1], d], p) }
}
/** A moulding that follows it. */
export function ribbon(m: Mason, line: readonly Point[], h: number, d0: number, d1: number, p: Paint): void {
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
/** A band between two such lines, standing out from the wall. */
export function hoop(m: Mason, inner: readonly Point[], outer: readonly Point[], d0: number, d1: number, p: Paint): void {
  for (let i = 0; i + 1 < inner.length; i += 1) {
    const [a, b, c, d] = [inner[i]!, inner[i + 1]!, outer[i + 1]!, outer[i]!]
    m.quad([...a, d1], [...b, d1], [...c, d1], [...d, d1], p)
    m.quad([...d, d1], [...c, d1], [...c, d0], [...d, d0], p)
    m.quad([...a, d0], [...b, d0], [...b, d1], [...a, d1], p, 0.5, 0.7)
  }
}

// --- Small work ------------------------------------------------------------------------------------
/** Carving seen from the street: a crowd of smooth bosses, far lighter than the mason's own. */
export function carving(m: Mason, u: number, y: number, w: number, h: number, d: number, p: Paint, lobes = 14): void {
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
export function urn(m: Mason, u: number, d: number, y: number, h: number, p: Paint): void {
  m.turned(u, d, y, [[h * 0.2, 0], [h * 0.1, h * 0.14], [h * 0.26, h * 0.4], [h * 0.22, h * 0.62], [h * 0.08, h * 0.74], [h * 0.11, h * 0.86], [0, h]], p, 7)
}
/** A thin shaft with its base and its capital. */
export function shaft(m: Mason, u: number, d: number, y0: number, y1: number, r: number, p: Paint, body = p, n = 6): void {
  m.turned(u, d, y0, [[r, 0], [r * 0.9, y1 - y0]], body, n)
  m.box(u - r * 1.6, u + r * 1.6, y0, y0 + r * 1.2, d - r * 1.6, d + r * 1.6, p)
  m.box(u - r * 1.8, u + r * 1.8, y1 - r * 1.8, y1, d - r * 1.8, d + r * 1.8, p)
}
