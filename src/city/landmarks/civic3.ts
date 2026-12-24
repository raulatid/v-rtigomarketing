/** The two museums, the government's palace in San Esteban and the law school in the Merced, measured on their photographs, the cadastre and the aerial. */
import { type Flood, IRON, type Mason, type Opening, paint, type Paint, type Point, RAIL, sides } from './mason'

const WARM = [1.0, 0.72, 0.42] as const, WHITE = [1.0, 0.86, 0.66] as const
const flood = (colour: Flood['colour'], power: number, from: readonly number[] = [0], reach = 9): Flood =>
  ({ colour: [colour[0] * power, colour[1] * power, colour[2] * power], from, reach })
const UNLIT = flood(WHITE, 0)

const FLAT = paint(0x8d8578), METAL = paint(0xb9bcb8, 'plaster'), TILE = paint(0x9a5a3e, 'tile'), PALE_TILE = paint(0xa67c5c, 'tile')
const PANE = paint(0x10161c, 'glass'), VOID = paint(0x0b0a0a, 'plaster')

type Spot = readonly [number, number, number]
type Side = readonly [Point, Point]
/** Corners from the north-west round by the east. */
type Four = readonly [Point, Point, Point, Point]
type Courts = readonly (readonly Point[])[]
const mid = (a: Point, b: Point, t = 0.5): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const lift = (p: Point, y: number): Spot => [p[0], y, p[1]]
const lengthOf = ([a, b]: Side): number => Math.hypot(b[0] - a[0], b[1] - a[1])
/** Where a side looks: its unit normal towards the street. */
const facing = ([a, b]: Side): Point => { const l = lengthOf([a, b]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }
const evenly = (n: number, from: number, to: number): number[] => Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n)

function corners(ring: readonly Point[]): Four {
  const best = (f: (p: Point) => number): Point => ring.reduce((a, b) => (f(b) > f(a) ? b : a))
  return [best((p) => -p[0] - p[1]), best((p) => p[0] - p[1]), best((p) => p[0] + p[1]), best((p) => p[1] - p[0])]
}
/** The same four corners pushed `d` metres out, along both of their sides. */
function grow([a, b, c, d]: Four, by: number): Four {
  const push = (p: Point, q: Point, r: Point): Point => {
    const l = lengthOf([p, q]), k = lengthOf([p, r])
    return [p[0] + ((p[0] - q[0]) / l + (p[0] - r[0]) / k) * by, p[1] + ((p[1] - q[1]) / l + (p[1] - r[1]) / k) * by]
  }
  return [push(a, d, b), push(b, a, c), push(c, b, d), push(d, c, a)]
}

// --- Roofs, said in the city's own axes ------------------------------------------------------------
/** One plane, turned to face the sky. Under snow every slope is the same white: a little more sky to the south-west tells them apart. */
function plane(m: Mason, a: Spot, b: Spot, c: Spot, d: Spot, p: Paint): void {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const
  const shade = 0.68 + (0.42 * Math.sign(n[1]) * (n[2] * 0.75 - n[0] * 0.66)) / (Math.hypot(...n) || 1)
  if (n[1] >= 0) m.quad(a, b, c, d, p, 0.5, shade)
  else m.quad(b, a, d, c, p, 0.5, shade)
}
/** Four slopes to a ridge that runs from the middle of `ab` to the middle of `cd`. */
function hip(m: Mason, [a, b, c, d]: Four, y: number, rise: number, p: Paint, cut = 0.24): void {
  m.at([0, 0], [1, 0])
  m.flood = UNLIT
  const e = mid(a, b), f = mid(c, d), r0 = lift(mid(e, f, cut), y + rise), r1 = lift(mid(e, f, 1 - cut), y + rise)
  plane(m, lift(b, y), lift(c, y), r1, r0, p)
  plane(m, lift(d, y), lift(a, y), r0, r1, p)
  plane(m, lift(a, y), lift(b, y), r0, r0, p)
  plane(m, lift(c, y), lift(d, y), r1, r1, p)
}
/** Tile round a court: every side climbs to its ridge and falls to the yard. */
function cloister(m: Mason, outer: Four, inner: Four, y: number, rise: number, p: Paint, skip: readonly number[] = []): void {
  m.at([0, 0], [1, 0])
  m.flood = UNLIT
  for (let i = 0; i < 4; i += 1) {
    if (skip.includes(i)) continue
    const j = (i + 1) % 4, a = outer[i]!, b = outer[j]!, r = lift(mid(a, inner[i]!), y + rise), s = lift(mid(b, inner[j]!), y + rise)
    plane(m, lift(a, y), lift(b, y), s, r, p)
    plane(m, r, s, lift(inner[j]!, y), lift(inner[i]!, y), p)
  }
}
/** What a yard shows of itself, side by side, `draw` standing in the middle of it. */
function within(m: Mason, court: readonly Point[], draw: (length: number, from: Point, to: Point) => void): void {
  for (const [a, b] of sides(court)) draw(m.at(b, a), b, a)
}

// --- Small work ------------------------------------------------------------------------------------------
const hole = (u: number, y0: number, y1: number, w: number, arch = 0, back: Paint = PANE, depth = 0.32): Opening => ({ u, y0, y1, w, arch, depth, back, joinery: null })
/** One height of wall with its openings, and no shadow of a ledge at its foot. The piers are cut where the sills are: the light is worked out at the corners of each piece, and pieces of other heights would show. */
function tier(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, holes: readonly Opening[] = []): void {
  const row = [...holes].sort((a, b) => a.u - b.u), sill = row[0]?.y0 ?? y0
  const pier = (l: number, r: number): void => { m.panel(l, r, sill, y1, d, p); if (sill > y0) m.panel(l, r, y0, sill, d, p) }
  let from = u0
  for (const o of row) {
    const l = o.u - o.w / 2, r = o.u + o.w / 2
    pier(from, l)
    m.panel(l, r, y0, o.y0, d, p)
    m.wall(l, r, o.y0, o.y1, d, p, [o])
    m.panel(l, r, o.y1, y1, d, p)
    from = r
  }
  pier(from, u1)
}
/** Two leaves and a transom in four flat strips: a hand behind the wall nobody tells them from the real thing. */
function sash(m: Mason, o: Opening, p: Paint, d = 0): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2, spring = o.y1 - (o.arch ?? 0), z = d - (o.depth ?? 0.34) + 0.04, bar = o.y0 + (spring - o.y0) * 0.74
  m.panel(l, l + 0.08, o.y0, spring, z, p)
  m.panel(r - 0.08, r, o.y0, spring, z, p)
  m.panel(o.u - 0.05, o.u + 0.05, o.y0, o.y1 - 0.04, z, p)
  m.panel(l, r, bar, bar + 0.08, z, p)
}
/** A frame painted or laid flat on the wall. */
function band(m: Mason, o: Opening, w: number, p: Paint, d = 0.03): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2
  m.panel(l - w, l, o.y0 - w, o.y1 + w, d, p)
  m.panel(r, r + w, o.y0 - w, o.y1 + w, d, p)
  m.panel(l, r, o.y1, o.y1 + w, d, p)
  m.panel(l, r, o.y0 - w, o.y0, d, p)
}
/** A raised frame without the faces nobody sees: front, outer edges and the top that keeps the snow. */
function frame(m: Mason, o: Opening, w: number, out: number, p: Paint, d = 0): void {
  const l = o.u - o.w / 2, r = o.u + o.w / 2, y = o.y1 + w, z = d + out
  m.panel(l - w, l, o.y0, y, z, p)
  m.panel(r, r + w, o.y0, y, z, p)
  m.panel(l, r, o.y1, y, z, p)
  m.quad([l - w, o.y0, d], [l - w, o.y0, z], [l - w, y, z], [l - w, y, d], p)
  m.quad([r + w, o.y0, z], [r + w, o.y0, d], [r + w, y, d], [r + w, y, z], p)
  m.quad([l - w, y, z], [r + w, y, z], [r + w, y, d], [l - w, y, d], p)
}
/** A sill, or any shelf seen from below and from above. */
function shelf(m: Mason, u: number, half: number, y0: number, y1: number, out: number, p: Paint): void {
  m.panel(u - half, u + half, y0, y1, out, p)
  m.quad([u - half, y1, out], [u + half, y1, out], [u + half, y1, 0], [u - half, y1, 0], p)
  m.quad([u - half, y0, 0], [u + half, y0, 0], [u + half, y0, out], [u - half, y0, out], p, 0.5, 0.8)
}
/** A pane seen from too far to have any depth, on a yard or a party wall. */
function flatWindow(m: Mason, u: number, y0: number, y1: number, w: number, frame: Paint, wood: Paint, d = 0): void {
  m.panel(u - w / 2 - 0.14, u + w / 2 + 0.14, y0 - 0.14, y1 + 0.14, d + 0.02, frame)
  m.panel(u - w / 2, u + w / 2, y0, y1, d + 0.03, PANE, m.random())
  m.panel(u - 0.05, u + 0.05, y0, y1, d + 0.04, wood)
}
/** A small light under a round head, drawn on the wall with its white arch. */
function lancet(m: Mason, u: number, y0: number, spring: number, half: number, frame: Paint, wood: Paint, w = 0.13, steps = 6): void {
  const at = (r: number, k: number, d: number): Spot => { const a = Math.PI * (1 - k / steps); return [u + Math.cos(a) * r, spring + Math.sin(a) * r, d] }, tone = m.random()
  m.panel(u - half, u + half, y0, spring, 0.02, PANE, tone)
  for (let k = 0; k < steps; k += 2) m.quad([u, spring, 0.02], at(half, k + 2, 0.02), at(half, k + 1, 0.02), at(half, k, 0.02), PANE, tone)
  m.panel(u - 0.04, u + 0.04, y0, spring + half, 0.03, wood)
  if (steps > 4) m.panel(u - half, u + half, spring - 0.04, spring + 0.04, 0.03, wood)
  for (const s of [-1, 1]) m.panel(u + s * (half + w / 2) - w / 2, u + s * (half + w / 2) + w / 2, y0, spring, 0.05, frame)
  for (let k = 0; k < steps; k += 1) m.quad(at(half, k, 0.05), at(half, k + 1, 0.05), at(half + w, k + 1, 0.05), at(half + w, k, 0.05), frame)
}
/** A strip that climbs from one height to another; in low relief, only its face. */
function rake(m: Mason, u0: number, y0: number, u1: number, y1: number, t: number, d0: number, d1: number, p: Paint): void {
  m.quad([u0, y0, d1], [u1, y1, d1], [u1, y1 + t, d1], [u0, y0 + t, d1], p)
  if (d1 - d0 < 0.15) return
  m.quad([u0, y0, d0], [u1, y1, d0], [u1, y1, d1], [u0, y0, d1], p)
  m.quad([u0, y0 + t, d1], [u1, y1 + t, d1], [u1, y1 + t, d0], [u0, y0 + t, d0], p)
}
/** The same line of (out from the middle, up) points at both sides of `u`. */
function both(m: Mason, u: number, y: number, line: readonly Point[], t: number, d0: number, d1: number, p: Paint): void {
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [a, h] = line[i]!, [b, k] = line[i + 1]!, [o, g, q, j] = a < b ? [a, h, b, k] : [b, k, a, h]
    rake(m, u + o, y + g, u + q, y + j, t, d0, d1, p)
    rake(m, u - q, y + j, u - o, y + g, t, d0, d1, p)
  }
}
/** The broken pediment of the forties: a shelf, two curved rakes that never meet and a shell between them. */
function broken(m: Mason, u: number, y: number, w: number, out: number, p: Paint, d = 0): void {
  const h = w / 2
  m.box(u - h, u + h, y, y + 0.16, d, d + out, p)
  both(m, u, y + 0.16, [[h, 0], [h * 0.66, w * 0.17], [h * 0.3, w * 0.24]], 0.13, d, d + out, p)
  m.disc(u, y + 0.16 + w * 0.12, w * 0.12, d + out * 0.6, p, 0.5, 10)
}
function quoins(m: Mason, u: number, inward: number, y0: number, y1: number, p: Paint, out = 0.1, pitch = 0.7, long = 0.95): void {
  const n = Math.round((y1 - y0) / pitch), h = (y1 - y0) / n
  for (let i = 0; i < n; i += 1) { const w = i % 2 ? long * 0.74 : long; m.box(Math.min(u, u + inward * w), Math.max(u, u + inward * w), y0 + i * h + 0.03, y0 + (i + 1) * h - 0.04, 0, out, p) }
}
/** Ashlar with deep level joints, which stop at every opening. */
function courses(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, holes: readonly Opening[], pitch = 0.56, out = 0.06): void {
  const n = Math.round((y1 - y0) / pitch), h = (y1 - y0) / n
  for (let i = 0; i < n; i += 1) {
    const low = y0 + i * h, high = low + h - 0.06
    let from = u0
    for (const o of holes) {
      if (o.y1 <= low + 0.05 || o.y0 >= high) continue
      const rise = o.arch ?? 0, up = Math.max(0, low - (o.y1 - rise)), half = (o.w / 2) * (rise ? Math.sqrt(Math.max(0, 1 - (up / rise) ** 2)) : 1)
      if (o.u - half - from > 0.05) m.box(from, o.u - half, low, high, d, d + out, p)
      from = o.u + half
    }
    if (u1 - from > 0.05) m.box(from, u1, low, high, d, d + out, p)
  }
}
/** The end of a wall above a flat roof: both faces and what lies on top. */
function parapet(m: Mason, [a, b]: Side, y0: number, y1: number, p: Paint, thick = 0.3): void {
  const L = m.at(a, b)
  m.panel(0, L, y0, y1, 0, p)
  m.quad([0, y1, 0], [L, y1, 0], [L, y1, -thick], [0, y1, -thick], p)
  m.at(b, a)
  m.panel(0, L, y0, y1, thick, p, 0.5, 0.5)
  m.at(a, b)
}
/** A box on a roof, where all of it shows. */
function crate(m: Mason, ring: readonly Point[], y0: number, y1: number, p: Paint): void {
  m.flood = UNLIT
  for (const [a, b] of sides(ring)) m.panel(0, m.at(a, b), y0, y1, 0, p)
  m.slab(ring, y1, p)
}
function flag(m: Mason, u: number, y: number, d: number, stripes: readonly number[]): void {
  m.panel(u - 0.03, u + 0.03, y - 0.5, y + 2.7, d, paint(0xc8c8c4, 'iron'))
  const n = stripes.length
  stripes.forEach((hex, i) => m.quad([u + (i * 0.5) / n, y + 0.1 - i * 0.1, d + 0.02], [u + ((i + 1) * 0.5) / n, y - i * 0.1, d + 0.06], [u + ((i + 1) * 0.5) / n, y + 2.2 - i * 0.35, d + 0.06], [u + (i * 0.5) / n, y + 2.5 - i * 0.35, d + 0.02], paint(hex, 'plaster')))
}

// --- Museo de Bellas Artes, on Obispo Frutos --------------------------------------------------------------
const SANDSTONE = paint(0xbd8f5a), GOLD_BRICK = paint(0xc39a62, 'brick'), PLINTH = paint(0xb07e42), PARAPET = paint(0xd2b48a, 'plaster')
export function mubam(m: Mason, plan: readonly Point[]): void {
  const heart = mid(corners(plan)[0], corners(plan)[2]), light = flood(WARM, 0.8, [0, 6.3], 9)
  for (const side of sides(plan)) {
    const L = m.at(side[0], side[1]), [, oz] = facing(side)
    // The end that is nearer the middle of the building is the inner corner.
    const outer = lengthOf([side[0], heart]) > lengthOf([side[1], heart]) ? 0 : L
    m.flood = light
    if (L > 20 && oz < 0) loggia(m, L)
    else if (L > 20) {
      // Nobody has photographed it: the same base, bands and cornice as the rest, with no windows made up.
      ashlarFoot(m, L, [])
      tier(m, 0, L, 6.4, 11.4, 0, GOLD_BRICK)
      for (const u of evenly(7, 0, L).slice(1).map((v) => v - L / 14)) m.box(u - 0.45, u + 0.45, 6.4, 11.4, 0, 0.12, SANDSTONE)
      for (const [u, s] of [[0, 1], [L, -1]] as const) quoins(m, u, s, 6.4, 11.4, SANDSTONE)
      medallions(m, L, 0)
    } else if (L > 10 || Math.abs(oz) > 0.7) bookend(m, L, outer, L > 10)
    else {
      // The return of a pavilion: bare brick between its quoins.
      m.box(0, L, 0, 1.3, 0, 0.1, PLINTH)
      tier(m, 0, L, 1.3, 6.2, 0, GOLD_BRICK)
      tier(m, 0, L, 6.2, 11.1, 0, GOLD_BRICK)
      quoins(m, outer, outer ? -1 : 1, 1.3, 11.1, SANDSTONE)
      m.cornice(0, L, 11.1, 0.8, 0.6, SANDSTONE)
      m.panel(0, L, 11.9, 14, 0, GOLD_BRICK)
    }
    parapet(m, side, 13.8, 14.4, PARAPET)
    m.mould(-0.1, L + 0.1, 14.2, [[0, 0], [0.16, 0.08], [0.16, 0.22], [0, 0.24]], PARAPET)
  }
  m.flood = UNLIT
  m.slab(plan, 13.7, FLAT)
  // Zinc over the picture rooms, a strip of machines behind the loggia and a terrace with its two light wells to the south.
  const [nw, ne, se, sw] = [plan[7]!, plan[2]!, plan[1]!, plan[0]!], from = (t: number, k: number): Point => mid(mid(nw, ne, t), mid(sw, se, t), k)
  hip(m, [from(0.03, 0.68), from(0.03, 0), from(0.97, 0), from(0.97, 0.68)], 13.9, 2.5, paint(0x8fa39b, 'plaster'), 0.12)
  for (const t of [0.12, 0.8]) { crate(m, [from(t, 0.76), from(t + 0.1, 0.76), from(t + 0.1, 0.9), from(t, 0.9)], 13.7, 14.05, FLAT); m.slab([from(t + 0.01, 0.78), from(t + 0.09, 0.78), from(t + 0.09, 0.88), from(t + 0.01, 0.88)], 14.08, PANE) }
  for (const t of [0.28, 0.4, 0.5, 0.68, 0.76]) crate(m, [from(t, -0.2), from(t + 0.05, -0.2), from(t + 0.05, -0.1), from(t, -0.1)], 13.7, 14.9, METAL)
}
/** Base, coursed ashlar and the band that ends it, six metres up. */
function ashlarFoot(m: Mason, L: number, holes: readonly Opening[]): void {
  m.box(-0.1, L + 0.1, 0, 1.3, 0, 0.12, PLINTH)
  tier(m, 0, L, 1.3, 5.9, 0, SANDSTONE, holes)
  courses(m, 0, L, 1.35, 5.9, 0, SANDSTONE, holes)
  m.mould(-0.1, L + 0.1, 5.9, [[0, 0], [0.14, 0.1], [0.14, 0.24], [0.3, 0.34], [0.3, 0.48], [0, 0.52]], SANDSTONE)
}
/** Frieze of round medals between two carved ends, modillions, and the cornice, a hand higher than the pavilions'. */
function medallions(m: Mason, L: number, n: number): void {
  m.panel(0, L, 11.4, 12.6, 0, SANDSTONE)
  m.mould(0, L, 11.38, [[0, 0], [0.08, 0.05], [0.08, 0.16], [0, 0.2]], SANDSTONE)
  const dark = paint(0x9a7040), end = L > 10 ? 1.1 : 0.35
  for (const u of evenly(n, end, L - end)) { m.disc(u, 12.06, 0.44, 0.05, PARAPET, 0.5, 12); m.disc(u, 12.06, 0.33, 0.06, dark, 0.5, 12); m.disc(u, 12.06, 0.16, 0.09, PARAPET, 0.5, 8) }
  if (n && L > 10) for (const u of [0.6, L - 0.6]) m.relief(u, 12.05, 0.85, 0.95, 0.05, PARAPET, 5)
  for (const u of evenly(Math.round(L / 0.72), 0, L)) m.box(u - 0.13, u + 0.13, 12.58, 12.86, 0, 0.5, SANDSTONE)
  m.mould(-0.7, L + 0.7, 12.8, [[0, 0], [0.62, 0.06], [0.62, 0.3], [0.8, 0.48], [0.8, 0.58], [0, 0.62]], SANDSTONE)
  m.panel(0, L, 13.4, 13.8, 0, PARAPET)
}
/** The blocks at both ends: one great double window over the ashlar. */
function bookend(m: Mason, L: number, outer: number, whole: boolean): void {
  const c = L / 2, low = hole(c, 2.7, 4.85, 2.3), pair = [hole(c - 0.86, 6.95, 9.25, 1.12, 0, paint(0xa59c8c, 'plaster')), hole(c + 0.86, 6.95, 9.25, 1.12, 0, paint(0xa59c8c, 'plaster'))]
  ashlarFoot(m, L, whole ? [low] : [])
  tier(m, 0, L, 6.4, 11.4, 0, GOLD_BRICK, whole ? pair : [])
  for (const [u, s] of [[0, 1], [L, -1]] as const) if (whole || u === outer) quoins(m, u, s, 6.4, 11.4, SANDSTONE)
  medallions(m, L, whole ? 8 : 2)
  if (!whole) return
  m.panel(low.u - 1.15, low.u + 1.15, low.y0, low.y1, 0.02, RAIL)
  m.box(low.u - 1.5, low.u + 1.5, 2.45, 2.7, 0, 0.24, SANDSTONE)
  for (const u of [c - 3.4, c + 3.4]) m.panel(u - 0.55, u + 0.55, 0.35, 1.0, 0.13, VOID)
  for (const s of [-1, 1]) m.box(c + s * 1.62 - 0.2, c + s * 1.62 + 0.2, 6.75, 9.5, 0, 0.16, SANDSTONE)
  m.turned(c, 0, 6.95, [[0.27, 0], [0.2, 0.15], [0.18, 1.8], [0.32, 2.05], [0.32, 2.3]], SANDSTONE, 8)
  m.box(c - 1.95, c + 1.95, 6.55, 6.8, 0, 0.3, SANDSTONE)
  m.box(c - 1.82, c + 1.82, 9.25, 9.95, 0, 0.18, SANDSTONE)
  m.mould(c - 2.1, c + 2.1, 9.95, [[0.1, 0], [0.2, 0.12], [0.5, 0.2], [0.55, 0.42], [0, 0.46]], SANDSTONE)
}
/** The front on the forecourt: between two pavilions, seven bays of glass behind eight pale columns. */
function loggia(m: Mason, L: number): void {
  const c = L / 2, wing = 4.75, from = wing, to = L - wing, back = -0.3, bay = (to - from) / 7, iron = paint(0x20242a, 'iron'), marble = paint(0xd6cfc4)
  for (const u of [wing / 2, L - wing / 2]) {
    const l = u - wing / 2, r = u + wing / 2, low = hole(u, 2.7, 4.85, 1.1), high = hole(u, 7.1, 9.35, 1.15), top = hole(u, 12.5, 13.2, 1.1)
    m.box(l - 0.08, r + 0.08, 0, 1.3, back, 0.12, PLINTH)
    m.panel(u - 0.4, u + 0.4, 0.4, 0.95, 0.13, VOID)
    tier(m, l, r, 1.3, 6.2, 0, GOLD_BRICK, [low])
    tier(m, l, r, 6.2, 11.1, 0, GOLD_BRICK, [high])
    tier(m, l, r, 11.9, 14, 0, GOLD_BRICK, [top])
    for (const [v, s] of [[l, 1], [r, -1]] as const) { quoins(m, v, s, 1.3, 11.1, SANDSTONE); m.box(Math.min(v, v + s * 0.7), Math.max(v, v + s * 0.7), 11.9, 14, back, 0.08, PARAPET) }
    for (const v of [l, r]) m.quad([v, 1.3, v < u ? back : 0], [v, 1.3, v < u ? 0 : back], [v, 11.1, v < u ? 0 : back], [v, 11.1, v < u ? back : 0], GOLD_BRICK)
    frame(m, low, 0.2, 0.08, SANDSTONE)
    shelf(m, u, 0.9, low.y0 - 0.2, low.y0, 0.2, SANDSTONE)
    m.mould(u - 0.95, u + 0.95, 5.15, [[0.08, 0], [0.3, 0.14], [0.3, 0.26], [0, 0.3]], SANDSTONE)
    m.panel(low.u - 0.55, low.u + 0.55, low.y0, low.y1, -0.05, RAIL)
    frame(m, high, 0.24, 0.09, SANDSTONE)
    shelf(m, u, 0.95, high.y0 - 0.22, high.y0, 0.14, SANDSTONE)
    sash(m, high, iron)
    m.cornice(l - 0.1, r + 0.1, 11.1, 0.8, 0.62, SANDSTONE)
  }
  // Coursed ashlar, a studded door under its arch and a barred window at each side.
  const door = hole(c, 0.75, 4.9, 2.35, 1.17, paint(0x35270f, 'glow'), 0.6), lights = [hole(c - 5, 2.6, 4.95, 1.25), hole(c + 5, 2.6, 4.95, 1.25)]
  m.box(from, to, 0, 1.3, back, back + 0.12, PLINTH)
  m.panel(c - 1.17, c + 1.17, 0.7, 1.32, back + 0.13, IRON)
  tier(m, from, to, 1.3, 5.9, back, SANDSTONE, [{ ...door, y0: 1.3 }, ...lights])
  courses(m, from, to, 1.35, 5.9, back, SANDSTONE, [lights[0]!, { ...door, y0: 1.3 }, lights[1]!])
  for (const o of lights) { m.panel(o.u - o.w / 2, o.u + o.w / 2, o.y0, o.y1, back + 0.02, RAIL); m.box(o.u - 1, o.u + 1, 2.35, 2.6, back, back + 0.3, SANDSTONE); m.panel(o.u - 0.5, o.u + 0.5, 0.4, 0.98, back + 0.13, VOID) }
  m.arch(c, 3.73, 1.17, 1.17, 0.6, back, back + 0.11, SANDSTONE, 10)
  m.mould(c - 0.22, c + 0.22, 4.75, [[0.1, 0], [0.24, 0.2], [0.34, 0.7], [0.34, 0.95], [0, 0.95]], SANDSTONE, back)
  for (const o of [-1.1, -0.58, 0, 0.58, 1.1]) m.panel(c + o - 0.05, c + o + 0.05, 1.3, Math.abs(o) > 1 ? 3.7 : 4.8 - Math.abs(o) * 0.3, back - 0.52, iron)
  for (const y of [1.3, 2.3, 3.62]) m.panel(c - 1.17, c + 1.17, y, y + 0.16, back - 0.51, iron)
  for (let i = 0; i < 4; i += 1) m.box(c - 2 - i * 0.16, c + 2 + i * 0.16, 0.56 - i * 0.18, 0.74 - i * 0.18, back, 0.45 + i * 0.32, paint(0x6d6a66))
  m.mould(from, to, 5.9, [[0, 0], [0.14, 0.1], [0.14, 0.24], [0.38, 0.36], [0.38, 0.6], [0, 0.66]], SANDSTONE, back)
  // The gallery is closed with glass, a pace behind the columns.
  const deep = back - 1.3
  m.panel(from, to, 6.5, 10.7, deep, paint(0x30261b, 'glow'))
  m.quad([from, 6.5, deep], [from, 6.5, back], [from, 10.7, back], [from, 10.7, deep], GOLD_BRICK, 0.5, 0.7)
  m.quad([to, 6.5, back], [to, 6.5, deep], [to, 10.7, deep], [to, 10.7, back], GOLD_BRICK, 0.5, 0.7)
  for (const y of [7.4, 8.5, 9.6]) m.panel(from, to, y, y + 0.09, deep + 0.08, iron)
  m.quad([from, 6.55, back], [to, 6.55, back], [to, 6.55, deep], [from, 6.55, deep], SANDSTONE, 0.5, 0.6)
  m.quad([from, 10.7, deep], [to, 10.7, deep], [to, 10.7, back], [from, 10.7, back], PARAPET, 0.5, 0.8)
  for (let i = 0; i <= 7; i += 1) {
    const u = from + i * bay + (i === 0 ? 0.3 : i === 7 ? -0.3 : 0)
    m.panel(u - 0.05, u + 0.05, 6.5, 10.7, deep + 0.08, iron)
    m.box(u - 0.33, u + 0.33, 6.55, 7.5, back - 0.62, back + 0.06, SANDSTONE)
    m.turned(u, back - 0.28, 7.5, [[0.33, 0], [0.33, 0.14], [0.24, 0.2], [0.2, 2.7], [0.31, 2.86]], marble, 8)
    m.box(u - 0.33, u + 0.33, 10.36, 10.5, back - 0.62, back + 0.06, marble)
    if (i === 7) break
    const l = from + i * bay + (i ? 0.33 : 0.63), r = from + (i + 1) * bay - (i < 6 ? 0.33 : 0.63)
    for (const [y0, y1] of [[6.55, 6.72], [7.26, 7.42]] as const) m.box(l, r, y0, y1, back - 0.4, back - 0.1, SANDSTONE)
    for (const [a, b] of [[l, (l + r) / 2], [(l + r) / 2, r]] as const) { m.quad([a, 6.72, back - 0.2], [a + 0.16, 6.72, back - 0.2], [b, 7.26, back - 0.2], [b - 0.16, 7.26, back - 0.2], SANDSTONE); m.quad([b - 0.16, 6.72, back - 0.19], [b, 6.72, back - 0.19], [a + 0.16, 7.26, back - 0.19], [a, 7.26, back - 0.19], SANDSTONE) }
  }
  m.box(from, to, 10.5, 11.2, back - 0.6, back + 0.04, SANDSTONE)
  m.cornice(from, to, 11.1, 0.8, 0.62, SANDSTONE, back, true)
  // The attic: a low light over every bay.
  tier(m, from, to, 11.9, 14, back, GOLD_BRICK, evenly(7, from, to).map((u) => hole(u, 12.5, 13.15, 1.35)))
  for (let i = 1; i < 7; i += 1) m.box(from + i * bay - 0.35, from + i * bay + 0.35, 11.9, 14, back, back + 0.07, PARAPET)
  m.box(from, to, 13.45, 14, back, back + 0.07, PARAPET)
}

// --- Museo Arqueológico, the old Casa de la Cultura, at the end of Alfonso X ----------------------------------
const CREAM = paint(0xe3dbc4, 'plaster'), ALBERO = paint(0xc0a077), RED_BRICK = paint(0x9a452e, 'brick'), SHUTTER = paint(0x1c2628, 'wood'), EAVES = paint(0x2a1b13, 'wood')
interface Order { bricks: number; eaves: number; bay: number; first: boolean; attic: boolean; corners?: readonly [boolean, boolean] }
/** Three floors: barred windows, a row under broken pediments, and a belt of brick beneath the eaves. */
function culture(m: Mason, L: number, { bricks, eaves, bay, first, attic, corners: ends = [false, false] }: Order): void {
  const n = L > 5 ? Math.max(1, Math.round(L / bay)) : 0, us = evenly(n, L > 30 ? 0.6 : 0.3, L - (L > 30 ? 0.6 : 0.3))
  const low = us.map((u) => hole(u, 1.7, 4.1, 1.2, 0, SHUTTER)), high = us.map((u) => hole(u, 7.1, 9.4, 1.22, 0, SHUTTER)), top = us.map((u) => hole(u, bricks + 0.42, bricks + 1.68, 1.18, 0, SHUTTER))
  tier(m, 0, L, 0, 5.4, 0, CREAM, low)
  tier(m, 0, L, 5.4, bricks, 0, CREAM, first ? high : [])
  tier(m, 0, L, bricks, bricks + 2.2, 0, RED_BRICK, attic ? top : [])
  m.panel(0, L, bricks + 2.2, eaves, 0, CREAM)
  m.box(-0.06, L + 0.06, 0, 0.95, 0, 0.1, ALBERO)
  m.box(-0.06, L + 0.06, 5.3, 5.52, 0, 0.1, ALBERO)
  m.box(-0.05, L + 0.05, bricks - 0.12, bricks + 0.02, 0, 0.07, ALBERO)
  m.box(-0.05, L + 0.05, bricks + 2.12, bricks + 2.24, 0, 0.07, ALBERO)
  for (const [u, s] of [[0, 1], [L, -1]] as const) if (ends[s > 0 ? 0 : 1]) quoins(m, u, s, 0.95, 5.3, ALBERO, 0.07, 0.62)
  for (const o of low) { frame(m, o, 0.2, 0.07, ALBERO); m.panel(o.u - 0.6, o.u + 0.6, o.y0, o.y1, 0.02, RAIL) }
  if (first) for (const o of high) {
    frame(m, o, 0.26, 0.1, ALBERO)
    m.panel(o.u - 0.03, o.u + 0.03, o.y0, o.y1, -0.27, IRON)
    m.box(o.u - 0.72, o.u + 0.72, o.y1 + 0.26, o.y1 + 0.62, 0, 0.14, ALBERO)
    broken(m, o.u, o.y1 + 0.62, 2.05, 0.4, ALBERO)
    shelf(m, o.u, 1.1, o.y0 - 0.2, o.y0, 0.36, ALBERO)
    m.box(o.u - 0.85, o.u + 0.85, o.y0 - 0.55, o.y0 - 0.2, 0, 0.2, ALBERO)
  }
  if (attic) for (const o of top) m.panel(o.u - 0.03, o.u + 0.03, o.y0, o.y1, -0.27, IRON)
  timber(m, L, eaves)
}
/** Eaves a metre deep on dark rafters, with an iron stay under every third. */
function timber(m: Mason, L: number, y: number, out = 1.05): void {
  // Mitred, so that two sides meet over the corner.
  m.quad([0, y, 0], [L, y, 0], [L + out, y + 0.06, out], [-out, y + 0.06, out], EAVES, 0.5, 0.5)
  m.panel(-out, L + out, y + 0.04, y + 0.16, out, EAVES)
  m.panel(0, L, y - 0.24, y, 0.06, EAVES)
  const n = Math.round(L / 1.15)
  evenly(n, 0, L).forEach((u, i) => {
    m.panel(u - 0.07, u + 0.07, y - 0.12, y + 0.05, out - 0.02, EAVES)
    m.quad([u - 0.07, y - 0.12, 0], [u + 0.07, y - 0.12, 0], [u + 0.07, y - 0.12, out - 0.02], [u - 0.07, y - 0.12, out - 0.02], EAVES)
    if (i % 3 === 1) for (const [y0, d0, y1, d1] of [[y - 1.35, 0.04, y - 0.8, 0.3], [y - 0.8, 0.3, y - 0.12, 0.74]] as const) { m.quad([u - 0.03, y0, d0], [u + 0.03, y0, d0], [u + 0.03, y1, d1], [u - 0.03, y1, d1], IRON); m.quad([u, y0 - 0.05, d0], [u, y0 + 0.05, d0], [u, y1 + 0.05, d1], [u, y1 - 0.05, d1], IRON) }
  })
}
export function arqueologico(m: Mason, plan: readonly Point[], courts: Courts): void {
  const light = flood(WHITE, 0.62, [0, 5.6], 9), front: Omit<Order, 'first' | 'attic'> = { bricks: 12.6, eaves: 15.7, bay: 3.1 }, rear = { bricks: 11.8, eaves: 14.8, bay: 3.35 }
  const turret: Side[] = []
  for (const side of sides(plan)) {
    const [a, b] = side, L = m.at(a, b), [ox, oz] = facing(side), x = (a[0] + b[0]) / 2
    m.flood = light
    if (ox > 0.8 && x > -174) {
      // On the avenue: a frontispiece of stone between two wings of three windows.
      if (x > -170.6 && L > 8 && L < 8.6) frontispiece(m, L)
      else if (L > 8.6) culture(m, L, { ...front, first: true, attic: true, corners: [a[1] > -580, b[1] < -600] })
      else m.panel(0, L, 0, 15.7, 0, CREAM)
    } else if (x > -183.6) {
      // The flanks of that block have no windows on the first floor: the banners hang there.
      if (L > 8) culture(m, L, { ...front, first: false, attic: false, corners: [oz < 0, oz > 0] })
      else { m.panel(0, L, 0, 12.6, 0, x > -170.8 ? ALBERO : CREAM); m.panel(0, L, 12.6, 14.8, 0, x > -170.8 ? ALBERO : RED_BRICK); m.panel(0, L, 14.8, 15.7, 0, x > -170.8 ? ALBERO : CREAM) }
    } else if (oz < 0.5 && x > -191.6 && x < -183.7 && a[1] < -597) turret.push(side)
    else culture(m, L, { ...rear, first: L > 5, attic: L > 5, corners: [L > 10, L > 10] })
  }
  // The round turret of the north side, with one window under its pediment.
  for (const [a, b] of turret) {
    const L = m.at(a, b), o = 0.8
    m.flood = light
    for (const [y0, y1, p] of [[0, 5.4, CREAM], [5.4, 11.8, CREAM], [11.8, 14, RED_BRICK], [14, 14.8, CREAM]] as const) m.panel(0, L, y0, y1, 0, p)
    for (const [y0, y1] of [[0, 0.95], [5.3, 5.52], [11.68, 11.82], [13.92, 14.04]] as const) m.box(-0.03, L + 0.03, y0, y1, 0, 0.08, ALBERO)
    m.quad([-o * 0.4, 14.8, 0], [L + o * 0.4, 14.8, 0], [L + o * 0.4, 14.86, o], [-o * 0.4, 14.86, o], EAVES, 0.5, 0.5)
    m.panel(-o * 0.4, L + o * 0.4, 14.86, 14.98, o, EAVES)
  }
  const middle = turret[Math.floor(turret.length / 2)]
  if (middle) {
    const u = m.at(middle[0], middle[1]) / 2
    m.panel(u - 0.45, u + 0.45, 7.2, 9.2, 0.06, SHUTTER)
    m.surround({ u, y0: 7.2, y1: 9.2, w: 0.9 }, 0.22, 0, 0.14, ALBERO)
    broken(m, u, 9.55, 1.6, 0.4, ALBERO)
  }
  roofsOfCulture(m, plan, courts[0])
}
function roofsOfCulture(m: Mason, plan: readonly Point[], court: readonly Point[] | undefined): void {
  const at = (i: number): Point => plan[i]!, y = 14.9
  // The block on the avenue, a hand higher than the rest.
  hip(m, grow([at(17), at(16), at(11), at(10)], 1.05), 15.76, 2.9, TILE, 0.2)
  // The wing round the patio; between the two, a light well and a pyramid over the hall.
  const north = mid(at(26), at(1), 0.1), south = mid(at(7), at(6), 0.11), ring: Four = [at(1), north, south, at(6)]
  const inner = court ? corners(court) : grow(ring, -11), out = grow(ring, 1.05)
  cloister(m, [out[0], [north[0], out[1][1]], [south[0], out[2][1]], out[3]], grow(inner, -0.5), y, 2.5, TILE)
  m.slab([[-195, -596.6], [-181, -598.4], [-178.6, -577.4], [-192, -576]], 14.2, FLAT)
  hip(m, [[-192.6, -591], [-180.4, -592.6], [-178.6, -579.4], [-190.8, -577.7]], 14.4, 3.4, TILE, 0.44)
  hip(m, [[-196.4, -601.7], [-191.7, -602.35], [-190.3, -592.4], [-195, -591.7]], y, 2, TILE, 0.3)
  hip(m, [[-193.4, -579.4], [-187.3, -580.3], [-187.1, -570.2], [-192, -569.6]], y, 2, TILE, 0.3)
  hip(m, [[-189, -573.6], [-190, -580.2], [-179.8, -581.6], [-178.9, -575]], y, 1.8, TILE, 0.3)
  // From the turret's cap up to the hall.
  m.at([0, 0], [1, 0])
  plane(m, [-192.6, y, -598.7], [-183.2, y, -599.8], [-180.4, y + 1.1, -592.4], [-192.6, y + 1.1, -590.8], TILE)
  m.quad([-180.4, y - 0.7, -592.4], [-192.6, y - 0.7, -590.8], [-192.6, y + 1.1, -590.8], [-180.4, y + 1.1, -592.4], CREAM)
  // A tile cap on the turret, and another on the bay towards the west.
  const heart: Point = [-187.4, -595]
  for (let i = 18; i < 25; i += 1) {
    const reach = (p: Point): Point => { const l = lengthOf([heart, p]); return [p[0] + ((p[0] - heart[0]) / l) * 0.85, p[1] + ((p[1] - heart[1]) / l) * 0.85] }
    m.at([0, 0], [1, 0])
    plane(m, lift(reach(at(i)), y + 0.1), lift(reach(at(i + 1)), y + 0.1), lift(heart, y + 1.9), lift(heart, y + 1.9), TILE)
  }
  hip(m, grow([at(3), [-222, -586], [-220.8, -577.9], at(4)], 1.05), y + 0.02, 1.9, TILE, 0.44)
  if (!court) return
  m.slab(court, 0.05, paint(0x9b8f7c))
  within(m, court, (L) => {
    m.flood = flood(WHITE, 0.24, [0], 9)
    m.panel(0, L, 0, y, 0, CREAM)
    m.box(0, L, 5.2, 5.4, 0, 0.12, ALBERO)
    for (const u of evenly(4, 0, L)) for (const [y0, y1] of [[0.4, 3.6], [6.6, 9.2], [11.4, 13]] as const) flatWindow(m, u, y0, y1, 1.5, ALBERO, SHUTTER)
    timber(m, L, y - 0.05, 0.5)
  })
}
/** Two pairs of columns carry a bowed balcony; over it, the window of the reading room and the arms of Spain on the gable. */
function frontispiece(m: Mason, L: number): void {
  const c = L / 2, pier = 1.2, top = 16.3, door = hole(c, 0.35, 5, 2.3, 0, VOID, 1.1), window = hole(c, 7.3, 10.6, 1.35, 0.3, SHUTTER, 0.55)
  tier(m, 0, L, 0, 6.6, 0.12, ALBERO, [door])
  m.panel(c - 1.05, c + 1.05, 0.35, 3.9, -0.95, paint(0x3c2c18, 'glow'))
  for (const o of [-1.08, 0, 1.08]) m.box(c + o - 0.05, c + o + 0.05, 0.35, 5, -0.95, -0.87, IRON)
  tier(m, pier, L - pier, 6.6, 12.9, 0.12, CREAM, [window])
  tier(m, 0, L, 12.9, top, 0.12, ALBERO, [-2.15, 0, 2.15].map((o) => hole(c + o, 13.2, 14.75, 1.2, 0, SHUTTER)))
  for (const s of [-1, 1]) {
    const u = c + s * (L / 2 - pier / 2)
    m.box(u - pier / 2, u + pier / 2, 0, top, -1, 0.3, ALBERO)
    courses(m, u - pier / 2, u + pier / 2, 0.9, top, 0.3, ALBERO, [], 0.6, 0.05)
    // Columns, an engaged pier behind each of them.
    m.box(c + s * 2.2 - 0.42, c + s * 2.2 + 0.42, 0, 0.7, 0.12, 1.3, ALBERO)
    m.turned(c + s * 2.2, 0.85, 0.7, [[0.4, 0], [0.4, 0.14], [0.31, 0.24], [0.3, 1.8], [0.26, 4.5], [0.38, 4.75]], ALBERO, 10)
    m.box(c + s * 2.2 - 0.42, c + s * 2.2 + 0.42, 5.45, 6.6, 0.12, 1.3, ALBERO)
    m.box(c + s * 1.55 - 0.2, c + s * 1.55 + 0.2, 0, 6.2, 0.12, 0.42, ALBERO)
    // What is left of a curved pediment at both ends of the balcony.
    both(m, c + s * 3.35, 7.1, [[0.7, 0], [0.62, 0.55], [0.3, 0.95], [0, 1.05]], 0.22, 0.12, 0.75, ALBERO)
    // A scroll with its vase, leaning on the window.
    m.mould(c + s * 1.42 - 0.17, c + s * 1.42 + 0.17, 7.15, [[0.5, 0], [0.5, 0.3], [0.2, 0.7], [0.34, 1.1], [0.1, 1.5], [0, 1.5]], ALBERO, 0.12)
    m.disc(c + s * 1.62, 7.6, 0.36, 0.5, ALBERO, 0.5, 12)
    m.turned(c + s * 1.45, 0.36, 8.65, [[0.1, 0], [0.08, 0.12], [0.24, 0.5], [0.28, 0.6]], ALBERO, 7)
  }
  m.box(0, L, 0, 0.9, 0.1, 0.36, ALBERO)
  for (let i = 0; i < 2; i += 1) m.box(c - 1.8 - i * 0.3, c + 1.8 + i * 0.3, 0.17 - i * 0.17, 0.34 - i * 0.17, 0.1, 1.5 + i * 0.35, paint(0x9d9486))
  // The balcony bows out in the middle.
  const bow = (u: number): number => 1.35 + 0.5 * Math.max(0, 1 - ((u - c) / 2.4) ** 2), steps = 8, l = c - 2.95, w = 5.9 / steps
  for (let i = 0; i < steps; i += 1) {
    const [u0, u1] = [l + i * w, l + (i + 1) * w], [d0, d1] = [bow(u0), bow(u1)]
    m.quad([u0, 6.75, d0], [u1, 6.75, d1], [u1, 7.05, d1], [u0, 7.05, d0], ALBERO)
    m.quad([u0, 6.55, 0.1], [u1, 6.55, 0.1], [u1, 6.75, d1], [u0, 6.75, d0], ALBERO, 0.5, 0.8)
    m.quad([u0, 7.05, d0], [u1, 7.05, d1], [u1, 7.05, 0.1], [u0, 7.05, 0.1], ALBERO)
    m.quad([u0, 7.05, d0 - 0.08], [u1, 7.05, d1 - 0.08], [u1, 8.05, d1 - 0.08], [u0, 8.05, d0 - 0.08], RAIL)
  }
  for (const u of [l, l + 5.9]) m.quad([u, 7.05, u < c ? 0.12 : 1.27], [u, 7.05, u < c ? 1.27 : 0.12], [u, 8.05, u < c ? 1.27 : 0.12], [u, 8.05, u < c ? 0.12 : 1.27], RAIL)
  sash(m, window, IRON, 0.12)
  m.surround(window, 0.36, 0.12, 0.16, ALBERO, false)
  for (const s of [-1, 1]) m.box(c + s * 1.05 - 0.17, c + s * 1.05 + 0.17, 7.05, 11, 0.12, 0.4, ALBERO)
  m.box(c - 1.22, c + 1.22, 10.95, 11.3, 0.12, 0.44, ALBERO)
  m.mould(c - 1.6, c + 1.6, 11.28, [[0.3, 0], [0.42, 0.1], [0.7, 0.18], [0.76, 0.36], [0, 0.4]], ALBERO, 0.12)
  both(m, c, 11.66, [[1.5, 0], [1.05, 0.28], [0.6, 0.95]], 0.17, 0.12, 0.6, ALBERO)
  m.relief(c, 12.35, 0.95, 1.1, 0.4, ALBERO, 6)
  // Entablature, gable and arms.
  m.box(-0.04, L + 0.04, 15.1, 15.3, -0.2, 0.42, ALBERO)
  m.cornice(-0.35, L + 0.35, top, 0.6, 0.6, ALBERO, 0.2)
  m.pediment(-0.4, L + 0.4, top + 0.6, 1.95, 0.25, 0.55, ALBERO, ALBERO)
  m.relief(c, 18.1, 1.5, 1.8, 0.5, ALBERO, 9)
  // The gable runs back over the eaves and dies on the ridge.
  m.quad([-0.4, top + 0.6, 0.2], [c, top + 2.95, 0.2], [c, top + 2.95, -5.4], [-0.4, top + 0.6, -3.2], TILE, 0.5, 0.6)
  m.quad([c, top + 2.95, 0.2], [L + 0.4, top + 0.6, 0.2], [L + 0.4, top + 0.6, -3.2], [c, top + 2.95, -5.4], TILE, 0.5, 0.8)
  for (const u of [0, L]) m.quad([u, 15, u ? 0.3 : -3], [u, 15, u ? -3 : 0.3], [u, 17, u ? -3 : 0.3], [u, 17, u ? 0.3 : -3], ALBERO)
}

// --- Palacio de San Esteban, the Jesuits' college, now the regional government's ---------------------------------
const LIME = paint(0xd9cfb3, 'plaster'), OCHRE = paint(0xb4966a), GREY_STONE = paint(0xa79d8d), CHESTNUT = paint(0x55341f, 'wood'), WHITEWASH = paint(0xe6dfcd, 'plaster')
const COLLEGE = 13.9
export function palacioSanEsteban(m: Mason, plan: readonly Point[], courts: Courts): void {
  const light = flood(WARM, 0.62, [0, 6.2], 9)
  for (const side of sides(plan)) {
    const [a, b] = side, L = m.at(a, b), [ox, oz] = facing(side)
    m.flood = light
    if (oz > 0.8 && L > 30) presidency(m, L)
    // Windows where the photographs have them: they are not in line from one floor to the next.
    else if (ox > 0.8 && L > 40) college(m, L, [0.081, 0.166, 0.229, 0.303, 0.358, 0.43, 0.505, 0.576, 0.672, 0.736, 0.8, 0.897], [0.303, 0.358, 0.43, 0.505, 0.576, 0.897], [0.446, 0.587, 0.897], [[0.243, 1.9, 3.5, false], [0.743, 2.8, 4.4, true]])
    else if (ox < -0.8 && L > 40) college(m, L, [3.2, 8.6, 14, 19.4, 24.6, 29.6, 33.6, 37.4, 43.6].map((u) => u / 49.2), [0.394, 0.5, 0.602, 0.683, 0.76], [0.285, 0.394, 0.5, 0.886], [[0.16, 2.9, 4.5, true], [0.7, 2.9, 4.5, true]])
    else if (oz < -0.8 && L > 40) college(m, L, evenly(12, 0.01, 0.99), [], evenly(12, 0.01, 0.99), [])
    else if (ox < -0.8 && L > 20) college(m, L, evenly(6, 0, 1), [], evenly(6, 0, 1), [])
    else if (oz > 0.8 && L > 7.5 && a[0] < -490) college(m, L, [0.3, 0.72], [], [0.3, 0.72], [])
    else {
      // Against the church and its yard.
      const y = a[0] > -462 && a[1] > -396.5 && a[1] < -372 ? 9 : COLLEGE
      m.flood = UNLIT
      m.panel(0, L, 0, y, 0, LIME)
    }
  }
  const [nw, sw0, sse, sne, church, jog, ne, nnw] = [plan[11]!, plan[0]!, plan[3]!, plan[2]!, plan[8]!, plan[1]!, plan[10]!, plan[9]!]
  const great = courts[0] && corners(courts[0]), small = courts[1] && corners(courts[1]), y = COLLEGE + 0.12
  const outer = grow([nw, ne, nnw, sw0], 0.55)
  if (great) cloister(m, outer, grow(great, -0.35), y, 2.7, PALE_TILE)
  // The southern half: a wing on the lane and another on the street, round the old cloister; to the east a lower roof.
  const inner = small ?? grow([jog, church, sse, sne], -9), west = grow([jog, church, sse, sne], 0.55)
  m.at([0, 0], [1, 0])
  m.flood = UNLIT
  const [i0, i1, i2, i3] = grow(inner, -0.35), start = lift(mid(jog, i0), y + 2.4), ridge = lift(mid(west[3], i3), y + 2.4), tip: Spot = [-452.4, y + 2.1, -371.4], over = lift(mid([ridge[0], ridge[2]], [tip[0], tip[2]], 0.46), y + 2.26)
  plane(m, lift(west[0], y), lift(west[3], y), ridge, start, PALE_TILE)
  plane(m, start, ridge, lift(i3, y), lift(i0, y), PALE_TILE)
  plane(m, lift(west[3], y), lift(west[2], y), tip, ridge, PALE_TILE)
  plane(m, ridge, over, lift(i2, y), lift(i3, y), PALE_TILE)
  plane(m, over, tip, lift(plan[7]!, y), lift(i2, y), PALE_TILE)
  for (const [p, q] of [[west[2], plan[4]!], [plan[4]!, plan[5]!], [plan[5]!, plan[6]!], [plan[6]!, plan[7]!]] as const) plane(m, lift(p, y), lift(q, y), tip, tip, PALE_TILE)
  plane(m, lift(jog, y), lift(church, y), lift([i1[0], i1[1]], y), lift(i0, y), PALE_TILE)
  // Where the wing on the lane starts, over the flat one: its end is tile too.
  m.quad(lift(i0, y), lift(west[0], y), start, start, PALE_TILE, 0.5, 0.8)
  // From the old cloister to the church it is a floor lower, and the wings on both sides look down on it.
  m.slab([i1, church, plan[7]!, i2], 9.05, FLAT)
  for (const [p, q] of [[i1, church], [plan[7]!, i2]] as const) m.panel(0, m.at(p, q), 9, y, 0, WHITEWASH, 0.5, 0.6)
  if (great && courts[0]) {
    m.slab(courts[0], 0.05, paint(0x6f6a50, 'plaster'))
    within(m, courts[0], (L) => {
      m.flood = flood(WHITE, 0.22, [0], 9)
      m.panel(0, L, 0, y, 0, WHITEWASH)
      for (const u of evenly(Math.round(L / 4.1), 0, L)) for (const [y0, y1] of [[1, 3.4], [6, 8.8], [10.2, 12.8]] as const) flatWindow(m, u, y0, y1, 1.35, OCHRE, CHESTNUT)
      m.box(-0.3, L + 0.3, y - 0.3, y - 0.02, 0, 0.35, OCHRE)
    })
    // The glazed pavilion the offices put in it, against its western side.
    const [a, , , d] = great
    m.at(mid(a, d, 0.1), mid(a, d, 0.9))
    m.flood = UNLIT
    for (const [p, q] of sides([mid(a, d, 0.12), mid(mid(a, d, 0.12), great[1], 0.16), mid(mid(a, d, 0.8), great[2], 0.16), mid(a, d, 0.8)])) m.panel(0, m.at(p, q), 0, 3.4, 0, paint(0x3a3226, 'glow'))
    m.slab([mid(a, d, 0.12), mid(mid(a, d, 0.12), great[1], 0.16), mid(mid(a, d, 0.8), great[2], 0.16), mid(a, d, 0.8)], 3.4, FLAT)
  }
  if (courts[1]) renaissance(m, courts[1], y - 0.1)
}
type Door = readonly [at: number, w: number, h: number, squared: boolean]
/** Three rows of plain windows in stone frames, `tall` naming those of the first floor that open to the floor. */
function college(m: Mason, L: number, us: readonly number[], tall: readonly number[], ground: readonly number[], doors: readonly Door[]): void {
  const w = 1.4, floor = (t: number): boolean => tall.some((v) => Math.abs(v - t) < 0.004)
  const low = [...ground.map((t) => hole(t * L, 1.3, 3.3, w)), ...doors.map(([t, wide, h]) => hole(t * L, 0.05, h, wide, wide / 2, CHESTNUT, 0.5))]
  const first = us.map((t) => hole(t * L, floor(t) ? 5.75 : 6.5, 8.75, w)), top = us.map((t) => hole(t * L, 10.4, 12.55, w))
  tier(m, 0, L, 0, 5.4, 0, LIME, low)
  tier(m, 0, L, 5.4, 9.6, 0, LIME, first)
  tier(m, 0, L, 9.6, COLLEGE, 0, LIME, top)
  m.box(-0.05, L + 0.05, 0, 0.75, 0, 0.07, OCHRE)
  for (const o of [...first, ...top]) { frame(m, o, 0.2, 0.06, OCHRE); shelf(m, o.u, 0.9, o.y0 - 0.2, o.y0, 0.1, OCHRE); sash(m, o, CHESTNUT) }
  for (const o of first) if (floor(o.u / L)) m.panel(o.u - w / 2, o.u + w / 2, o.y0, o.y0 + 1, 0.03, RAIL)
  for (const o of low.slice(0, ground.length)) { band(m, o, 0.2, OCHRE, 0.05); m.panel(o.u - w / 2, o.u + w / 2, o.y0, o.y1, 0.02, RAIL) }
  for (const [i, o] of low.slice(ground.length).entries()) {
    m.panel(o.u - o.w / 2 - 0.12, o.u + o.w / 2 + 0.12, 0, 0.78, 0.075, CHESTNUT)
    m.box(o.u - 0.03, o.u + 0.03, 0.05, o.y1 - 0.05, -0.5, -0.45, VOID)
    // The greater doors stand in a square of ashlar, the lesser one in a plain arch.
    if (doors[i]![3]) for (const [l, r, y0, y1] of [[-1, 0, 0, o.y1 + 0.8], [0, 1, 0, o.y1 + 0.8]] as const) { const half = o.w / 2; m.box(l ? o.u - half - 0.85 : o.u + half, r ? o.u + half + 0.85 : o.u - half, y0, y1, 0, 0.09, OCHRE) }
    if (doors[i]![3]) m.box(o.u - o.w / 2, o.u + o.w / 2, o.y1 + 0.38, o.y1 + 0.8, 0, 0.09, OCHRE)
    else for (const s of [-1, 1]) m.box(o.u + s * (o.w / 2 + 0.25) - 0.25, o.u + s * (o.w / 2 + 0.25) + 0.25, 0, o.y1 - o.w / 2, 0, 0.1, OCHRE)
    m.arch(o.u, o.y1 - o.w / 2, o.w / 2, o.w / 2, 0.5, 0, 0.13, OCHRE, 10)
  }
  cornicione(m, L)
}
/** A moulded cornice of stone right under the tiles. */
function cornicione(m: Mason, L: number): void {
  m.mould(-0.4, L + 0.4, COLLEGE - 0.45, [[0, 0], [0.12, 0.08], [0.12, 0.2], [0.4, 0.38], [0.46, 0.5], [0.5, 0.56]], OCHRE)
}
/** The front on Acisclo Díaz: grooved ashlar below, and the doorway the city knows from the news. */
function presidency(m: Mason, L: number): void {
  const us = evenly(10, 0, L), gate = us[3]!, pale = paint(0xcabfa9, 'plaster'), w = 1.45, stone = paint(0xc0a884)
  const low = us.filter((u) => u !== gate).map((u) => hole(u, 2.6, 5, w)), first = us.map((u) => hole(u, 7.75, 9.75, u === gate ? 1.55 : w)), top = us.map((u) => hole(u, 11.2, 13, w))
  const door = hole(gate, 0.02, 4.55, 3, 1.5, paint(0x4a2415, 'wood'), 0.75)
  tier(m, 0, L, 0, 6.3, 0, GREY_STONE, [...low, door])
  tier(m, 0, L, 6.3, 10.4, 0, GREY_STONE, first)
  tier(m, 0, L, 10.4, COLLEGE, 0, pale, top)
  m.box(0, gate - 2.7, 0, 2.2, 0, 0.1, GREY_STONE)
  m.box(gate + 2.7, L, 0, 2.2, 0, 0.1, GREY_STONE)
  courses(m, 0, gate - 2.7, 2.25, 6.3, 0, GREY_STONE, low.filter((o) => o.u < gate), 0.68)
  courses(m, gate + 2.7, L, 2.25, 6.3, 0, GREY_STONE, low.filter((o) => o.u > gate), 0.68)
  m.mould(0, L, 6.3, [[0, 0], [0.12, 0.06], [0.12, 0.26], [0, 0.3]], GREY_STONE)
  m.box(0, L, 10.3, 10.46, 0, 0.08, GREY_STONE)
  for (const o of low) { frame(m, o, 0.26, 0.12, GREY_STONE); shelf(m, o.u, 1.1, o.y0 - 0.24, o.y0, 0.2, GREY_STONE); m.panel(o.u - w / 2, o.u + w / 2, o.y0, o.y1, 0.02, RAIL) }
  for (const o of first) { frame(m, o, 0.24, 0.07, GREY_STONE); sash(m, o, CHESTNUT); if (o.u !== gate) m.box(o.u - 1.2, o.u + 1.2, 10, 10.16, 0, 0.14, GREY_STONE) }
  for (const o of top) { frame(m, o, 0.2, 0.06, GREY_STONE); shelf(m, o.u, 0.95, o.y0 - 0.2, o.y0, 0.16, GREY_STONE); sash(m, o, CHESTNUT); m.panel(o.u - w / 2, o.u + w / 2, o.y0, o.y0 + 0.7, 0.06, RAIL) }
  // Door in studded planks, an arch on its imposts, a Corinthian column at each side and a deep cornice.
  for (const s of [-1, 1]) {
    m.box(gate + s * 1.72 - 0.22, gate + s * 1.72 + 0.22, 0, 3.0, 0, 0.18, stone)
    m.box(gate + s * 1.72 - 0.27, gate + s * 1.72 + 0.27, 2.95, 3.15, 0, 0.28, stone)
    m.box(gate + s * 2.4 - 0.45, gate + s * 2.4 + 0.45, 0, 5.5, 0, 0.12, stone)
    m.column(gate + s * 2.38, 0.42, 0, 5.5, 0.34, stone, 12, 0.08)
    m.disc(gate + s * 1.5, 4.95, 0.22, 0.14, stone, 0.5, 12)
  }
  for (const y of [0.5, 1.05, 1.6, 2.15, 2.7, 3.25]) m.panel(gate - 1.45, gate + 1.45, y, y + 0.05, -0.72, IRON)
  m.box(gate - 0.03, gate + 0.03, 0, 4.5, -0.75, -0.7, IRON)
  m.arch(gate, 3.05, 1.5, 1.5, 0.42, 0, 0.2, stone, 14)
  m.mould(gate - 0.2, gate + 0.2, 4.5, [[0.2, 0], [0.4, 0.3], [0.44, 0.85], [0, 0.85]], stone)
  m.box(gate - 2.75, gate + 2.75, 5.45, 6.25, 0, 0.72, stone)
  m.box(gate - 2.8, gate + 2.8, 5.75, 5.83, 0, 0.77, stone)
  m.cornice(gate - 3.2, gate + 3.2, 6.25, 0.62, 0.62, stone, 0.62, true)
  // The arms of the region and of Spain at both sides of the window, and the flags.
  for (const s of [-1, 1]) m.box(gate + s * 2.05 - 0.9, gate + s * 2.05 + 0.9, 7.1, 9.3, 0, 0.07, GREY_STONE)
  frame(m, first[3]!, 0.34, 0.1, GREY_STONE, 0.05)
  both(m, gate, 10.08, [[1.15, 0], [0.5, 0.42]], 0.12, 0, 0.18, GREY_STONE)
  m.box(gate - 2.45, gate - 1.6, 7.75, 9.05, 0.05, 0.13, stone)
  m.relief(gate - 2.02, 8.4, 0.5, 0.85, 0.13, stone, 4)
  m.relief(gate + 2, 8.35, 0.85, 1.3, 0.1, stone, 7)
  for (const [o, stripes] of [[-1.25, [0x8c1535, 0x8c1535]], [-0.02, [0xb8141c, 0xe8b21c, 0xb8141c]], [1.2, [0x1f3c96, 0x1f3c96]]] as const) flag(m, gate + o, 7.5, 1.0, stripes)
  cornicione(m, L)
}
/** The cloister of the Jesuits: three round arches a side on marble, three flatter ones over them with iron between. */
function renaissance(m: Mason, court: readonly Point[], top: number): void {
  const stone = paint(0xcbb48c), marble = paint(0xd8d3ca), deep = -3, joists = paint(0x3a2618, 'wood')
  m.slab(corners(court).length ? grow(corners(court), 3) : court, 0.05, paint(0xb5a78c))
  const east = Math.max(...court.map(([x]) => x)) - 3
  within(m, court, (L, a, b) => {
    m.flood = flood(WARM, 0.5, [0, 5.2], 7)
    // Gallery walls and floors, seen between the columns.
    m.panel(deep, L - deep, 0, 4.8, deep, WHITEWASH, 0.5, 0.8)
    m.panel(deep, L - deep, 5.2, 8.6, deep, WHITEWASH, 0.5, 0.8)
    m.quad([0, 5.2, 0], [L, 5.2, 0], [L - deep, 5.2, deep], [deep, 5.2, deep], stone, 0.5, 0.6)
    for (const y of [4.8, 8.6]) m.quad([deep, y, deep], [L - deep, y, deep], [L, y, 0], [0, y, 0], joists, 0.5, 0.6)
    m.panel(L / 2 - 0.85, L / 2 + 0.85, 0.3, 3.4, deep + 0.03, CHESTNUT)
    arcade(m, L, 3, 0, 3, 1.35, 4.95, stone, marble)
    m.mould(0, L, 4.9, [[0, 0], [0.12, 0.08], [0.12, 0.24], [0, 0.3]], stone)
    m.panel(0, L, 5.2, 6.15, 0.02, RAIL)
    arcade(m, L, 3, 5.2, 7.5, 0.8, 8.8, stone, marble)
    m.mould(0, L, 8.75, [[0, 0], [0.2, 0.12], [0.2, 0.3], [0, 0.34]], stone)
    // Above, the plain wall of the floor that was added, on every side but the one by the church.
    if (a[0] > east && b[0] > east) return
    m.panel(0, L, 9.05, top, 0, WHITEWASH)
    for (const u of evenly(3, 0, L)) flatWindow(m, u, 10.6, 12.4, 1.2, OCHRE, CHESTNUT)
    m.box(-0.2, L + 0.2, top - 0.3, top, 0, 0.3, OCHRE)
  })
}
/** Arches on columns with nothing behind them: front, soffit and shafts. */
function arcade(m: Mason, L: number, n: number, y0: number, spring: number, rise: number, top: number, wall: Paint, shaft: Paint, thick = 0.4, r = 0.17): void {
  const bay = L / n, half = bay / 2 - r * 1.25, steps = 6, h = spring - y0
  for (let i = 0; i < n; i += 1) {
    const c = (i + 0.5) * bay, at = (k: number): Point => { const a = Math.PI * (1 - k / steps); return [c + Math.cos(a) * half, spring + Math.sin(a) * rise] }
    m.panel(i * bay, c - half, spring, top, 0, wall)
    m.panel(c + half, (i + 1) * bay, spring, top, 0, wall)
    for (let k = 0; k < steps; k += 1) {
      const a = at(k), b = at(k + 1)
      m.quad([...a, 0], [...b, 0], [b[0], top, 0], [a[0], top, 0], wall)
      m.quad([...a, -thick], [...b, -thick], [...b, 0], [...a, 0], wall, 0.5, 0.7)
    }
    const u = i * bay + (i ? 0 : r)
    m.turned(u, -thick / 2, y0, [[r * 1.1, 0], [r * 0.88, h - 0.3], [r * 1.5, h]], shaft, 6)
  }
}

// --- Universidad, the law school beside the Merced: rose plaster, white scrolls and a corner tower ------------------
const ROSE = paint(0xd6a08e, 'plaster'), SCROLL = paint(0xe9e5de, 'plaster'), SLATE = paint(0x7f8b93), OAK = paint(0x6e4224, 'wood'), IVORY = paint(0xe0d2b4, 'plaster')
const CROWN = 14.2, GROUND = 5.9
export function derecho(m: Mason, plan: readonly Point[], courts: Courts): void {
  const light = flood(WHITE, 0.72, [0, GROUND], 9), tower = 9.4, [north, south] = [plan[4]!, plan[0]!], corner = plan[5]!
  for (const side of sides(plan)) {
    const L = m.at(side[0], side[1]), [ox, oz] = facing(side)
    m.flood = light
    if (ox < -0.8) {
      // Santo Cristo: tower, seven bays, the door under its curved gable and three bays more up to the church.
      const bay = (L - tower) / 11, gate = tower + bay * 7.5
      university(m, tower, L, 11, [2, 2, 2, 2, 3, 3, 2, 0, 2, 3, 3], true, gate, bay)
      gateway(m, gate, bay)
      skyline(m, tower, gate - 4.9)
      skyline(m, gate + 4.9, L)
      cornerTower(m, 0, tower, true)
    } else if (oz < -0.8) {
      const from = L - 10.7
      university(m, 0, from, 12, [2, 3, 2, 2, 3, 2, 2, 3, 2, 2, 3, 2], false)
      skyline(m, 0, from)
      cornerTower(m, from, L, false)
    } else if (ox > 0.8) {
      // The side on the garden, which no photograph shows: the same bays without their scrolls.
      university(m, 0, L, 12, [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], false, undefined, 0, true)
      skyline(m, 0, L)
    } else {
      m.flood = UNLIT
      m.panel(0, L, 0, 12.4, 0, ROSE)
    }
  }
  // Roofs: tile behind the balustrade to the west, a long hipped one to the east, terraces to the north and over the galleries.
  const court = courts[0], inner = court && corners(court)
  if (!court || !inner) { m.slab(plan, CROWN, FLAT); return }
  const around = grow(inner, 4), terrace = paint(0xa5654a, 'plaster')
  const [anw, ane, ase, asw] = around, edge = (a: Point, b: Point, z: Point): Point => { const t = ((z[0] - a[0]) * (b[0] - a[0]) + (z[1] - a[1]) * (b[1] - a[1])) / lengthOf([a, b]) ** 2; return mid(a, b, t) }
  const wn = edge(corner, south, anw), ws = edge(corner, south, asw), en = edge(north, plan[3]!, ane), nn = edge(corner, north, ane)
  m.slab([corner, north, en, ane, anw, wn], CROWN + 0.1, terrace)
  m.slab([nn, north, en, ane], CROWN + 0.16, FLAT)
  hip(m, [mid(wn, anw, 0.09), anw, asw, mid(ws, asw, 0.09)], CROWN + 0.15, 2, PALE_TILE, 0.06)
  hip(m, [ane, mid(en, ane, 0.05), mid(plan[3]!, plan[2]!, 0.2), [153.6, -365.6]], CROWN + 0.15, 3.6, PALE_TILE, 0.2)
  // To the south, low roofs lean on the church.
  m.slab([ws, asw, ase, plan[1]!, south], 10.6, TILE)
  m.at([0, 0], [1, 0])
  plane(m, lift(ws, CROWN), lift(mid(ws, asw, 0.95), CROWN), lift(mid(south, plan[1]!, 0.26), 12.4), lift(south, 12.4), PALE_TILE)
  for (const u of [3, 7, 11.4, 15]) { m.at([133, -404.4], [152, -407.2]); m.box(u, u + 1.6, CROWN, CROWN + 1.2, -1, 0.3, paint(0xb9bcb8, 'plaster')) }
  belvedere(m, corner, plan)
  patio(m, court, around)
}
/** Bays of the long fronts: a caged window, one framed in white under its scroll, and a pair or three small arches. */
function university(m: Mason, u0: number, u1: number, n: number, groups: readonly number[], rich: boolean, gate = -99, reach = 0, plain = false): void {
  const us = evenly(n, u0, u1).filter((u) => Math.abs(u - gate) > reach / 2), w = 1.25
  const low = us.map((u) => hole(u, 1.75, 4.6, 1.55)), high = us.map((u) => hole(u, 6.8, 9.05, w))
  const span = (y0: number, y1: number, holes: readonly Opening[]): void => {
    if (reach) { tier(m, u0, gate - reach / 2, y0, y1, 0, ROSE, holes.filter((o) => o.u < gate)); tier(m, gate + reach / 2, u1, y0, y1, 0, ROSE, holes.filter((o) => o.u > gate)) } else tier(m, u0, u1, y0, y1, 0, ROSE, holes)
  }
  span(0, GROUND, low)
  span(GROUND, 11.4, high)
  span(11.4, CROWN, [])
  for (const [l, r] of reach ? [[u0, gate - 1.75], [gate + 1.75, u1]] as const : [[u0, u1]] as const) m.box(l, r, 0, 1.35, 0, 0.09, SLATE)
  for (const o of low) {
    // The cage of iron stands out from the wall and ends in a crest.
    m.railing(o.u - 1, o.u + 1, 1.5, 3.3, 0, 0.34)
    m.panel(o.u - 0.55, o.u + 0.55, 4.8, 5.25, 0.3, RAIL)
    if (rich) sash(m, o, OAK)
  }
  for (const o of high) {
    sash(m, o, OAK)
    if (plain) { band(m, o, 0.24, SCROLL, 0.05); m.box(o.u - 1, o.u + 1, 9.6, 9.8, 0, 0.26, SCROLL); continue }
    frame(m, o, 0.26, 0.07, SCROLL)
    m.panel(o.u - 1, o.u + 1, o.y1 + 0.04, o.y1 + 0.26, 0.075, SCROLL)
    m.panel(o.u - 1, o.u + 1, o.y0 - 0.3, o.y0, 0.07, SCROLL)
    m.disc(o.u, o.y0 - 0.36, 0.26, 0.07, SCROLL, 0.5, 8)
    m.box(o.u - 1.12, o.u + 1.12, 9.7, 9.94, 0, 0.32, SCROLL)
    both(m, o.u, 9.98, [[0.85, 0], [0.42, 0.14], [0.3, 0.56]], 0.11, 0, 0.1, SCROLL)
    m.disc(o.u, 10.5, 0.24, 0.1, SCROLL, 0.5, 8)
  }
  m.box(u0, reach ? gate - 1.5 : u1, 11.5, 11.66, 0, 0.14, SCROLL)
  if (reach) m.box(gate + 1.5, u1, 11.5, 11.66, 0, 0.14, SCROLL)
  const all = evenly(n, u0, u1)
  groups.forEach((k, i) => arches(m, all[i]!, k, 11.7, plain))
}
/** Small round-headed windows in a row, tied together by one wavy moulding. */
function arches(m: Mason, u: number, n: number, y: number, plain = false): void {
  const pitch = 1.16
  for (let i = 0; i < n; i += 1) lancet(m, u + (i - (n - 1) / 2) * pitch, y, y + 0.95, 0.36, SCROLL, OAK, plain ? 0.1 : 0.15, plain ? 4 : 6)
  if (plain || !n) return
  for (const s of [-1, 1]) { const v = u + s * (((n - 1) / 2) * pitch + 0.72); m.panel(v - 0.08, v + 0.08, y + 0.7, y + 1.2, 0.05, SCROLL); m.panel(v + (s > 0 ? 0 : -0.24), v + (s > 0 ? 0.24 : 0), y + 0.6, y + 0.74, 0.05, SCROLL) }
}
/** Cornice and balustrade of the long fronts. */
function skyline(m: Mason, u0: number, u1: number): void {
  m.mould(u0, u1, CROWN, [[0, 0], [0.12, 0.08], [0.12, 0.2], [0.55, 0.34], [0.62, 0.5], [0, 0.54]], SCROLL)
  m.back(u0, u1, CROWN, CROWN + 0.54, 0, SCROLL)
  const n = Math.max(1, Math.round((u1 - u0) / 5.4)), step = (u1 - u0) / n, y = CROWN + 0.5
  for (let i = 0; i < n; i += 1) {
    const l = u0 + i * step
    m.block(l, l + 1.5, y, y + 0.95, -0.1, 0.12, SCROLL)
    m.block(l + 1.5, l + step, y, y + 0.16, -0.1, 0.08, SCROLL)
    m.block(l + 1.5, l + step, y + 0.78, y + 0.95, -0.1, 0.1, SCROLL)
    m.panel(l + 1.5, l + step, y + 0.16, y + 0.78, 0, { rgb: SCROLL.rgb, kind: 6 })
  }
}
/** The gate: a doorway of grey stone, a swelling balcony and, over the cornice, a gable that curls up to the crowned arms. */
function gateway(m: Mason, c: number, bay: number): void {
  const half = bay / 2, door = hole(c, 0.05, 4.4, 2.15, 0, OAK, 0.4), french = hole(c, 6.05, 9.05, 1.35), eye = hole(c, 11.85, 13.35, 0.9, 0.45)
  tier(m, c - half, c + half, 0, GROUND, 0, ROSE, [door])
  tier(m, c - half, c + half, GROUND, 11.4, 0, ROSE, [french])
  tier(m, c - half, c + half, 11.4, CROWN, 0, ROSE, [eye])
  for (const s of [-1, 1]) {
    m.box(c + s * 1.4 - 0.33, c + s * 1.4 + 0.33, 0, 4.5, 0, 0.22, SLATE)
    m.box(c + s * 0.54 - 0.4, c + s * 0.54 + 0.4, 0.4, 2.3, -0.4, -0.35, OAK)
    m.box(c + s * 0.54 - 0.4, c + s * 0.54 + 0.4, 2.55, 3.2, -0.4, -0.35, OAK)
    m.box(c + s * 0.54 - 0.4, c + s * 0.54 + 0.4, 3.45, 4.1, -0.4, -0.35, OAK)
    // White scrolls climb both sides of the balcony window.
    m.box(c + s * 0.95 - 0.2, c + s * 0.95 + 0.2, 6.05, 9.3, 0, 0.14, SCROLL)
    m.disc(c + s * 1.35, 6.5, 0.36, 0.1, SCROLL, 0.5, 12)
    m.disc(c + s * 1.3, 9.5, 0.3, 0.14, SCROLL, 0.5, 12)
    m.turned(c + s * 1.25, 0.1, 9.75, [[0.08, 0], [0.2, 0.25], [0, 0.9]], SCROLL, 5)
    // The moulding that ties the arches to the arms.
    both(m, c + s * 1.75, 12.6, [[0.6, 0], [0.45, 0.3], [0, 0.45]], 0.12, 0, 0.08, SCROLL)
  }
  m.panel(c - 0.05, c + 0.05, 0.05, 4.4, -0.34, VOID)
  m.box(c - 1.73, c + 1.73, 4.5, 5.5, 0, 0.2, SLATE)
  m.panel(c - 1.35, c + 1.35, 4.72, 5.28, 0.21, paint(0xa7adb0))
  m.disc(c, 4.5, 0.34, 0.26, SLATE, 0.5, 10)
  // The balcony bows out.
  const bow = (u: number): number => 0.75 + 0.35 * Math.max(0, 1 - ((u - c) / 1.7) ** 2), steps = 6, l = c - 2.35, w = 4.7 / steps
  for (let i = 0; i < steps; i += 1) {
    const [a, b] = [l + i * w, l + (i + 1) * w], [d, e] = [bow(a), bow(b)]
    m.quad([a, 5.78, d], [b, 5.78, e], [b, 6.0, e], [a, 6.0, d], SLATE)
    m.quad([a, 5.5, 0.05], [b, 5.5, 0.05], [b, 5.78, e], [a, 5.78, d], SLATE, 0.5, 0.8)
    m.quad([a, 6, d], [b, 6, e], [b, 6, 0], [a, 6, 0], SLATE)
    m.quad([a, 6, d - 0.05], [b, 6, e - 0.05], [b, 7, e - 0.05], [a, 7, d - 0.05], RAIL)
  }
  for (const s of [-1, 1]) { const [p, q] = s < 0 ? [0, 0.7] : [0.7, 0]; m.quad([c + s * 2.35, 6, p], [c + s * 2.35, 6, q], [c + s * 2.35, 7, q], [c + s * 2.35, 7, p], RAIL) }
  sash(m, french, OAK)
  both(m, c, 9.3, [[1.15, 0], [0.8, 0.55], [0, 0.85]], 0.26, 0, 0.16, SCROLL)
  m.surround(eye, 0.26, 0, 0.12, SCROLL)
  sash(m, eye, OAK)
  for (const [o, stripes] of [[-1.5, [0x1f3c96, 0x1f3c96]], [-0.75, [0xb8141c, 0xe8b21c, 0xb8141c]], [0.95, [0x8c1535, 0x8c1535]]] as const) flag(m, c + o, 6.7, 1.25, stripes)
  // The gable, its cornice curling at both ends.
  const line = [[4.9, 0.3], [4.1, 0.42], [3.2, 0.8], [2.3, 1.75], [1.3, 2.55], [0, 2.8]] as const
  for (let i = 0; i + 1 < line.length; i += 1) for (const s of [-1, 1]) {
    const [a, h] = line[i]!, [b, k] = line[i + 1]!
    if (s < 0) m.quad([c - a, CROWN, 0], [c - b, CROWN, 0], [c - b, CROWN + k, 0], [c - a, CROWN + h, 0], ROSE)
    else m.quad([c + b, CROWN, 0], [c + a, CROWN, 0], [c + a, CROWN + h, 0], [c + b, CROWN + k, 0], ROSE)
  }
  both(m, c, CROWN, line, 0.42, -0.35, 0.5, SCROLL)
  for (const s of [-1, 1]) m.turned(c + s * 4.5, 0.05, CROWN + 0.8, [[0.34, 0], [0.18, 0.3], [0.42, 0.7], [0.34, 1], [0.12, 1.15], [0.02, 2.3]], SCROLL, 6)
  // The arms: an oval between scrolls, under its crown.
  m.disc(c, 15.65, 1.02, 0.1, SCROLL, 0.5, 16)
  m.disc(c, 15.65, 0.8, 0.16, paint(0xb9b1a6, 'plaster'), 0.5, 16)
  m.box(c - 0.42, c + 0.42, 15.15, 16.2, 0.14, 0.3, SCROLL)
  m.disc(c, 15.12, 0.42, 0.3, SCROLL, 0.5, 10)
  both(m, c, 14.75, [[1.75, 1.35], [1.35, 0.2], [0.55, -0.35], [0, -0.1]], 0.24, 0, 0.12, SCROLL)
  for (const s of [-1, 1]) { m.disc(c + s * 1.55, 16.25, 0.3, 0.14, SCROLL, 0.5, 10); m.disc(c + s * 1.05, 14.85, 0.28, 0.14, SCROLL, 0.5, 10) }
  both(m, c, 13.7, [[0.9, 0.7], [0.5, 0.1], [0, 0]], 0.2, 0, 0.14, SCROLL)
  m.box(c - 0.55, c + 0.55, 16.75, 16.95, 0, 0.3, SCROLL)
  both(m, c, 16.95, [[0.62, 0], [0.5, 0.4], [0, 0.72]], 0.2, 0, 0.26, SCROLL)
  m.turned(c, 0.1, 18, [[0.3, 0], [0.14, 0.25], [0.26, 0.6], [0, 1.6]], SCROLL, 6)
}
/** One face of the tower at the corner of Menéndez Pelayo: a floor more than the wings. */
function cornerTower(m: Mason, u0: number, u1: number, street: boolean): void {
  const c = (u0 + u1) / 2, edge = street ? u0 : u1, inward = street ? 1 : -1, top = 17.7
  // To the street, a triple cage, two windows, three arches and two more over them; to the garden they crowd towards the corner and the stairs take the rest.
  const windows = street ? [c - 1.55, c + 1.55] : [u1 - 2.9], cage = street ? 3.6 : 1.9, axis = street ? c : u1 - 2.9
  const low = [hole(axis, 1.75, 4.6, cage - 0.5)], high = windows.map((u) => hole(u, 6.8, 9.05, 1.25))
  const slits = street ? [] : [hole(u0 + 3.3, 4.3, 6.9, 0.42), hole(u0 + 4.7, 5.2, 7.8, 0.42)], upper = street ? [] : [hole(u0 + 3.3, 9.9, 12, 0.42), hole(u0 + 4.7, 10.8, 13, 0.42)]
  tier(m, u0, u1, 0, 4.2, 0, ROSE, low.map((o) => ({ ...o, y1: 4.2 })))
  tier(m, u0, u1, 4.2, 9.4, 0, ROSE, [...low.map((o) => ({ ...o, y0: 4.2 })), ...high.filter((o) => street || o.u > axis + 5), ...slits].filter((o) => !street || o.y0 > 6))
  if (street) m.panel(axis - cage / 2 + 0.25, axis + cage / 2 - 0.25, 4.2, 4.6, 0.02, PANE, 0.3)
  tier(m, u0, u1, 9.4, CROWN, 0, ROSE, upper)
  m.panel(u0, u1, CROWN, top, 0, ROSE)
  m.box(u0, u1 + (street ? 0 : 0.09), 0, 1.35, 0, 0.09, SLATE)
  m.railing(axis - cage / 2, axis + cage / 2, 1.5, 3.4, 0, 0.4)
  m.panel(axis - 0.8, axis + 0.8, 4.9, 5.5, 0.36, RAIL)
  for (const o of high) {
    if (street) sash(m, o, OAK)
    else flatWindow(m, o.u, o.y0, o.y1, o.w, SCROLL, OAK)
    frame(m, o, 0.26, 0.07, SCROLL)
    m.panel(o.u - 1, o.u + 1, o.y0 - 0.3, o.y0, 0.07, SCROLL)
    m.box(o.u - 1.12, o.u + 1.12, 9.7, 9.94, 0, 0.32, SCROLL)
    both(m, o.u, 9.98, [[0.85, 0], [0.42, 0.14], [0.3, 0.56]], 0.11, 0, 0.1, SCROLL)
    m.disc(o.u, 10.5, 0.24, 0.1, SCROLL, 0.5, 8)
  }
  for (const o of [...slits, ...upper]) both(m, o.u, o.y1 + 0.1, [[0.4, -0.5], [0.4, 0], [0, 0.35]], 0.16, 0, 0.07, SCROLL)
  arches(m, axis, street ? 3 : 2, 11.7)
  m.box(axis - 2, axis + 2, 11.5, 11.66, 0, 0.14, SCROLL)
  arches(m, axis, 2, 14.9)
  if (street) m.box(axis - 1.5, axis + 1.5, 14.7, 14.86, 0, 0.12, SCROLL)
  else arches(m, u0 + 4, 2, 14.9)
  quoins(m, edge, inward, 1.35, 15.4, SCROLL, 0.06, 0.8, 1.05)
  // Carving hangs from the cornice at both corners.
  for (const [u, s] of [[u0, 1], [u1, -1]] as const) for (const [o, h] of [[0.25, 1.9], [0.65, 1.4], [1.05, 0.8]] as const) m.box(u + s * o - 0.16, u + s * o + 0.16, top - h, top, 0, 0.09, SCROLL)
  const l = u0 - 0.6, r = u1 + 0.6, y = top + 0.75
  m.mould(l, r, top, [[0, 0], [0.12, 0.1], [0.12, 0.26], [0.62, 0.46], [0.7, 0.7], [0, 0.75]], SCROLL)
  m.box(u0, u1, y, y + 0.16, -0.1, 0.1, SCROLL)
  m.box(u0, u1, y + 0.72, y + 0.88, -0.1, 0.12, SCROLL)
  m.panel(u0, u1, y + 0.16, y + 0.72, 0, { rgb: SCROLL.rgb, kind: 6 })
}
/** Behind the tower's balustrade, a white look-out with one arch a side and a needle at every corner. */
function belvedere(m: Mason, corner: Point, plan: readonly Point[]): void {
  const alongN = mid(corner, plan[4]!, 10.7 / lengthOf([corner, plan[4]!])), alongW = mid(corner, plan[0]!, 9.4 / lengthOf([corner, plan[0]!]))
  const far: Point = [alongN[0] + alongW[0] - corner[0], alongN[1] + alongW[1] - corner[1]], foot: Four = [corner, alongN, far, alongW], body = grow(foot, -1.9), base = 17.7
  m.flood = UNLIT
  // The two faces that rise over the roofs, with the little doors to them.
  for (const side of sides(foot)) {
    const L = m.at(side[0], side[1]), [ox, oz] = facing(side)
    if (ox > 0.8 || oz > 0.8) {
      m.flood = flood(WHITE, 0.3, [CROWN], 6)
      m.panel(0, L, CROWN, base, 0, IVORY)
      arches(m, L / 2, 2, 15, true)
      m.mould(-0.6, L + 0.6, base, [[0, 0], [0.12, 0.26], [0.62, 0.46], [0.7, 0.7], [0, 0.75]], SCROLL)
      m.block(0, L, base + 0.75, base + 1.6, -0.1, 0.1, SCROLL)
    }
  }
  m.flood = UNLIT
  m.slab(grow(foot, -0.05), base + 0.7, FLAT)
  for (const side of sides(body)) {
    const L = m.at(side[0], side[1])
    m.flood = flood(WHITE, 0.95, [base], 6)
    tier(m, 0, L, base + 0.7, 21.6, 0, SCROLL, [hole(L / 2, 19.3, 20.9, 1.7, 0.85, OAK, 0.25)])
    m.arch(L / 2, 20.05, 0.85, 0.85, 0.22, 0, 0.1, IVORY, 8)
    m.mould(-0.45, L + 0.45, 21.6, [[0, 0], [0.12, 0.2], [0.42, 0.34], [0.48, 0.52], [0, 0.56]], SCROLL)
    m.block(0, L, 22.15, 22.3, -0.12, 0.08, SCROLL)
    m.block(0, L, 22.75, 22.9, -0.12, 0.1, SCROLL)
    m.panel(0, L, 22.3, 22.75, 0, { rgb: SCROLL.rgb, kind: 6 })
  }
  m.slab(body, 22.1, FLAT)
  for (const [four, y] of [[foot, base + 0.75], [body, 22.15]] as const) for (const p of four) {
    m.at(p, [p[0] + 1, p[1]])
    m.flood = flood(WHITE, 0.95, [y - 0.1], 6)
    m.turned(0, 0, y, [[0.44, 0], [0.44, 0.95], [0.3, 1.05], [0.36, 1.4], [0.02, 2.9]], SCROLL, 6)
  }
}
/** The cloister: two floors of arches on marble, a balustraded terrace over them and, set back, the windows of the top floor. */
function patio(m: Mason, court: readonly Point[], around: Four): void {
  const marble = paint(0xd8d3ca), deep = -4, floor = 5.3, terrace = 10.2, n = 7, warm = paint(0xd2b98e, 'plaster')
  m.slab(court, 0.05, paint(0x8d8672))
  // Four beds of grass inside their hedges, and the well where the paths cross.
  const [a, b, c, d] = corners(court), at = (s: number, t: number): Point => mid(mid(a, b, s), mid(d, c, s), t)
  for (const [s0, s1] of [[0.08, 0.45], [0.55, 0.92]] as const) for (const [t0, t1] of [[0.08, 0.45], [0.55, 0.92]] as const) {
    const bed = [at(s0, t0), at(s1, t0), at(s1, t1), at(s0, t1)], hedge = paint(0x46663a, 'plaster')
    m.slab(bed, 0.12, paint(0x3d5a2c, 'plaster'))
    m.flood = flood(WHITE, 0.4, [0], 6)
    for (const [p, q] of sides(bed)) { const L = m.at(p, q); m.box(0, L, 0, 0.75, -0.6, 0, hedge); m.at(q, p); m.panel(0.6, L - 0.6, 0, 0.75, 0.6, hedge) }
  }
  const heart = at(0.5, 0.5)
  m.at(heart, [heart[0] + 1, heart[1]])
  m.turned(0, 0, 0, [[0.9, 0], [0.9, 0.8], [1, 0.85], [1, 1], [0.7, 1]], marble, 8)
  within(m, court, (L) => {
    m.flood = flood(WHITE, 0.5, [0, floor], 7)
    m.box(0, L, 0, 0.95, -0.4, 0.02, IVORY)
    for (const [y0, y1] of [[0, floor - 0.3], [floor, 9.7]] as const) {
      m.panel(deep, L - deep, y0, y1, deep, warm, 0.5, 0.8)
      m.quad([deep, y1, deep], [L - deep, y1, deep], [L, y1, 0], [0, y1, 0], IVORY, 0.5, 0.5)
      for (const u of evenly(n, 0, L)) { m.panel(u - 0.7, u + 0.7, y0 + 0.6, y0 + 3.1, deep + 0.03, PANE, m.random()); m.panel(u - 0.06, u + 0.06, y0 + 0.6, y0 + 3.1, deep + 0.05, OAK) }
    }
    m.quad([0, floor, 0], [L, floor, 0], [L - deep, floor, deep], [deep, floor, deep], IVORY, 0.5, 0.6)
    arcade(m, L, n, 0.95, 3.3, 1.35, floor - 0.1, IVORY, marble)
    m.mould(0, L, floor - 0.2, [[0, 0], [0.14, 0.1], [0.14, 0.26], [0, 0.3]], IVORY)
    m.panel(0, L, floor, floor + 0.95, -0.03, RAIL)
    arcade(m, L, n, floor, 8.1, 1.35, 9.9, IVORY, marble)
    m.mould(0, L, 9.8, [[0, 0], [0.26, 0.16], [0.3, 0.38], [0, 0.42]], IVORY)
    // The balustrade, both faces: from the air it is the inner one that shows.
    m.box(0, L, terrace + 0.72, terrace + 0.9, -0.3, 0, IVORY)
    m.panel(0, L, terrace, terrace + 0.72, -0.1, { rgb: IVORY.rgb, kind: 6 })
    for (let i = 0; i < n; i += 1) m.box((i * L) / n - 0.2, (i * L) / n + 0.2, terrace, terrace + 1, -0.32, 0.03, IVORY)
  })
  // The terrace on the galleries, and the wall behind it.
  const inner = corners(court)
  for (let i = 0; i < 4; i += 1) m.slab([around[i]!, around[(i + 1) % 4]!, inner[(i + 1) % 4]!, inner[i]!], terrace, FLAT)
  within(m, around, (L) => {
    m.flood = flood(WHITE, 0.34, [terrace], 6)
    m.panel(0, L, terrace, CROWN + 0.15, 0, IVORY)
    for (const u of evenly(8, 0, L)) lancet(m, u, terrace + 0.5, terrace + 2.1, 0.6, SCROLL, OAK, 0.1, 4)
    m.mould(-0.2, L + 0.2, CROWN - 0.1, [[0, 0], [0.3, 0.16], [0.3, 0.3], [0, 0.32]], IVORY)
  })
}
