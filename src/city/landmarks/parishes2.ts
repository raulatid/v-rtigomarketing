/**
 * Four more churches: Santa Eulalia and its chapel of San José, San Miguel, San
 * Esteban of the Jesuits and the convent of Santa Ana. Their heights were
 * worked out from photographs, placing each camera on the real plan. Drawn in
 * their own axes: `u` along the front from its left end, `b` back from it.
 */
import { type Flood, GLASS, IRON, type Mason, type Opening, paint, type Paint, type Point, sides } from './mason'

type Rect = readonly [u0: number, u1: number, b0: number, b1: number]
type Local = readonly [number, number, number]

const TILE = paint(0x9c7350, 'tile'), VOID = paint(0x0b0a0a, 'plaster'), WOOD = paint(0x4a2a1a, 'wood'), OAK = paint(0x56351f, 'wood')
const BRONZE = paint(0x5b4a2c, 'plaster'), LEAD = paint(0x8d9296, 'plaster'), WHITE = paint(0xe6e1d5, 'plaster')

/** Glass with a lamp behind it, of the warm kind. */
const LIT = 0.706
const lamp = (power: number, from: readonly number[] = [0], reach = 9, white = 0.2): Flood =>
  ({ colour: [power, power * (0.73 + 0.14 * white), power * (0.44 + 0.27 * white)], from, reach })

/** The same stone without its joints: a figure is cut from one block. */
const carved = (p: Paint): Paint => ({ rgb: p.rgb, kind: WHITE.kind })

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
const front = (g: Ground, b = 0): number => g.m.at(g.put(0, b), g.put(g.length, b))
/** Before a wall that is not the front, from its left end to its right one. */
const facing = (g: Ground, a: Point, z: Point): number => g.m.at(g.put(...a), g.put(...z))

// --- Pieces ---------------------------------------------------------------------------------------
/** The four walls of a block: front, right, back and left. */
function faces(g: Ground, [u0, u1, b0, b1]: Rect, draw: (length: number, side: number) => void): void {
  const c = [g.put(u0, b0), g.put(u1, b0), g.put(u1, b1), g.put(u0, b1)] as const
  for (let i = 0; i < 4; i += 1) draw(g.m.at(c[i]!, c[(i + 1) % 4]!), i)
}
/** The same for a many-sided one, with a side to the street. */
function turns(g: Ground, u: number, b: number, r: number, n: number, draw: (length: number, side: number) => void): void {
  const at = (k: number): Point => { const a = (k / n) * Math.PI * 2; return g.put(u + Math.sin(a) * r, b - Math.cos(a) * r) }
  for (let i = 0; i < n; i += 1) draw(g.m.at(at(i - 0.5), at(i + 0.5)), i)
}
/** Any slope of a roof, by its corners in (u, b, y). */
function sheet(g: Ground, corners: readonly [Local, Local, Local, Local], p: Paint): void {
  front(g)
  const [a, b, c, d] = corners.map(([u, back, y]): Local => [u, y, -back]) as [Local, Local, Local, Local]
  const up = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0
  // A slope that ends in a point repeats its last corner, so the first three must be the good ones.
  if (up) g.m.quad(a, b, c, d, p)
  else g.m.quad(b, a, d, c, p)
}
/** A round-headed light too high up to be worth hollowing out of its wall. */
function light(m: Mason, u: number, y0: number, y1: number, w: number, p: Paint, tone = 0.4, d = 0.03, rise = w / 2): void {
  const h = w / 2, at = (i: number): Local => { const a = (i / 8) * Math.PI; return [u + Math.cos(a) * h, y1 - rise + Math.sin(a) * rise, d] }
  m.panel(u - h, u + h, y0, y1 - rise, d, p, tone)
  for (let i = 0; i < 8; i += 2) m.quad([u, y1 - rise, d], at(i), at(i + 1), at(i + 2), p, tone)
}
/** Brick corbels and a lip of tiles. */
function eaves(m: Mason, u0: number, u1: number, y: number, trim: Paint, tile = TILE, out = 0.5): void {
  m.mould(u0, u1, y - 0.36, [[0, 0], [out * 0.35, 0.14], [out * 0.7, 0.24], [out * 0.7, 0.36]], trim)
  m.quad([u0 - 0.1, y, 0], [u1 + 0.1, y, 0], [u1 + 0.1, y, out], [u0 - 0.1, y, out], trim, 0.5, 0.7)
  m.panel(u0 - 0.1, u1 + 0.1, y, y + 0.17, out, tile)
  m.quad([u0 - 0.1, y + 0.17, out], [u1 + 0.1, y + 0.17, out], [u1 + 0.1, y + 0.42, 0], [u0 - 0.1, y + 0.42, 0], tile)
}
/** Plain windows every so often: what a side wall has when nobody has drawn it otherwise. */
const plain = (l: number, y0: number, y1: number, every = 6, w = 0.95): Opening[] => {
  const n = Math.max(1, Math.round(l / every))
  return l < 4 ? [] : Array.from({ length: n }, (_, i) => ({ u: ((i + 0.5) * l) / n, y0, y1, w, back: VOID, joinery: null }))
}
/** The outer walls on the plan's own sides, and the low roof over all of it. */
function skirt(g: Ground, ring: readonly Point[], y: number, wall: Paint, trim: Paint, skip: (a: Point, z: Point) => boolean, holes = (l: number): Opening[] => plain(l, y * 0.6, y * 0.6 + 1.4), foot = trim): void {
  for (const [p, q] of sides(ring)) {
    if (skip(g.local(p), g.local(q))) continue
    const l = g.m.at(p, q)
    g.m.wall(0, l, 0, y, 0, wall, holes(l))
    g.m.box(0, l, 0, 1, 0, 0.1, foot)
    eaves(g.m, 0, l, y, trim)
  }
  g.m.slab(ring, y + 0.35, TILE)
}
/** A nave or a transept: walls from the low roofs up, and two slopes of tile. */
function nave(g: Ground, r: Rect, y0: number, eave: number, ridge: number, wall: Paint, trim: Paint, across = false): void {
  const [u0, u1, b0, b1] = r, m = g.m, o = 0.35
  faces(g, r, (l, side) => {
    m.panel(0, l, y0, eave, 0, wall)
    if ((side % 2 === 0) !== across) m.quad([0, eave, 0], [l, eave, 0], [l / 2, ridge, 0], [l / 2, ridge, 0], wall)
    else eaves(m, 0, l, eave, trim)
  })
  if (across) {
    const b = (b0 + b1) / 2
    for (const e of [b0, b1]) sheet(g, [[u0 - o, e, eave + 0.4], [u1 + o, e, eave + 0.4], [u1 + o, b, ridge + 0.1], [u0 - o, b, ridge + 0.1]], TILE)
  } else {
    const u = (u0 + u1) / 2
    for (const e of [u0, u1]) sheet(g, [[e, b0 - o, eave + 0.4], [u, b0 - o, ridge + 0.1], [u, b1 + o, ridge + 0.1], [e, b1 + o, eave + 0.4]], TILE)
  }
}
/** A buttress that rises through the low roofs, with its own cap of tiles. */
function pier(g: Ground, r: Rect, y0: number, y1: number, wall: Paint, trim: Paint, ends = wall): void {
  faces(g, r, (l, side) => { g.m.panel(0, l, y0, y1, 0, l < 1.6 ? ends : wall); if (side !== 2 || l > 1.6) eaves(g.m, -0.3, l + 0.3, y1, trim, TILE, 0.32) })
  g.m.slab([g.put(r[0], r[2]), g.put(r[1], r[2]), g.put(r[1], r[3]), g.put(r[0], r[3])], y1 + 0.42, TILE)
}
/** A four-sided roof by steps of (inwards, up). */
function cap(g: Ground, r: Rect, y: number, steps: readonly Point[], tile: Paint, trim: Paint): void {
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
/** A many-sided dome: a profile of (radius, up), with ribs on its edges. */
function vault(g: Ground, u: number, b: number, n: number, y: number, profile: readonly Point[], tile: Paint, rib?: Paint): void {
  const half = Math.PI / n, s = Math.sin(half), k = Math.cos(half), r0 = profile[0]![0]
  turns(g, u, b, r0, n, (l) => {
    for (let j = 0; j + 1 < profile.length; j += 1) {
      const low = profile[j]!, high = profile[j + 1]!
      const at = ([r, h]: Point, side: number, lift = 0): Local => [l / 2 + side * r * s, y + h + lift, -(r0 - r) * k + lift]
      g.m.quad(at(low, -1), at(low, 1), at(high, 1), at(high, -1), tile)
      if (!rib) continue
      for (const side of [-1, 1]) {
        const inner = ([r, h]: Point): Local => { const p = at([r, h], side, 0.1); return [p[0] - side * Math.min(0.2, r * s), p[1], p[2]] }
        if (side < 0) g.m.quad(at(low, -1, 0.1), inner(low), inner(high), at(high, -1, 0.1), rib)
        else g.m.quad(inner(low), at(low, 1, 0.1), at(high, 1, 0.1), inner(high), rib)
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
const ellipse = (u: number, y: number, rx: number, ry: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i): Point => { const a = Math.PI - (i / steps) * Math.PI * 2; return [u + Math.cos(a) * rx, y + Math.sin(a) * ry] })
/** An oval, or round, light in its frame. */
function oval(m: Mason, u: number, y: number, rx: number, ry: number, d: number, back: Paint, frame: Paint, width = 0.2, out = 0.1, n = 16): void {
  const inner = ellipse(u, y, rx, ry, n), outer = ellipse(u, y, rx + width, ry + width, n)
  for (let i = 0; i < n; i += 2) m.quad([u, y, d + 0.03], [...inner[i + 2]!, d + 0.03], [...inner[i + 1]!, d + 0.03], [...inner[i]!, d + 0.03], back, 0.3)
  for (let i = 0; i < n; i += 1) {
    const [p, q, r, s] = [inner[i]!, inner[i + 1]!, outer[i + 1]!, outer[i]!]
    m.quad([...p, d + out], [...q, d + out], [...r, d + out], [...s, d + out], frame)
    m.quad([...s, d + out], [...r, d + out], [...r, d], [...s, d], frame)
  }
}
/** The alternate stones of a corner; `side` is the way they run. */
function quoins(m: Mason, u: number, side: 1 | -1, y0: number, y1: number, d: number, p: Paint, step = 0.62, long = 1.05, short = 0.65): void {
  for (let y = y0, i = 0; y < y1 - 0.2; y += step, i += 1) { const w = i % 2 ? long * short : long; m.box(Math.min(u, u + side * w), Math.max(u, u + side * w), y, Math.min(y1, y + step - 0.05), d, d + 0.06, p) }
}
/** Carving seen from the street: a crowd of smooth bosses, far lighter than the mason's own. */
function carving(m: Mason, u: number, y: number, w: number, h: number, d: number, p: Paint, lobes = 14): void {
  const smooth = carved(p)
  const boss = (cu: number, cy: number, rx: number, ry: number): void => {
    const out = Math.min(rx, ry) * 0.9
    const rim = (k: number): Local => { const a = (k / 6) * Math.PI * 2; return [cu + Math.cos(a) * rx, cy + Math.sin(a) * ry, d] }
    const bend = (k: number): Local => { const a = (k / 6) * Math.PI * 2; return [Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.5] }
    for (let k = 0; k < 6; k += 2) m.quad([cu, cy, d + out], rim(k), rim(k + 1), rim(k + 2), smooth, 0.5, 1, [[0, 0, 1], bend(k), bend(k + 1), bend(k + 2)])
  }
  for (let i = 0; i < lobes; i += 1) {
    // Sunflower order: covers the field without ever making a ring.
    const a = i * 2.4 + 0.5, s = Math.sqrt((i + 0.3) / lobes) * 0.44, r = Math.sqrt((w * h) / lobes) * (0.4 + 0.22 * m.random())
    boss(u + Math.cos(a) * w * s, y + Math.sin(a) * h * s, r * (0.7 + 0.6 * m.random()), r * (0.7 + 0.6 * m.random()))
  }
}
function urn(m: Mason, u: number, d: number, y: number, h: number, p: Paint): void {
  m.turned(u, d, y, [[h * 0.2, 0], [h * 0.1, h * 0.14], [h * 0.26, h * 0.4], [h * 0.22, h * 0.62], [h * 0.08, h * 0.74], [h * 0.11, h * 0.86], [0, h]], carved(p), 7)
}
const figure = (m: Mason, u: number, y: number, d: number, h: number, p: Paint): void => m.statue(u, y, d, h, carved(p))
/** A square post with its ledge, and a ball or a spike on it. */
function finial(m: Mason, u: number, d: number, y: number, w: number, h: number, p: Paint, spike = false): void {
  m.box(u - w / 2, u + w / 2, y, y + h, d - w, d, p)
  m.box(u - w * 0.68, u + w * 0.68, y + h, y + h + w * 0.22, d - w * 1.15, d + w * 0.15, p)
  const top = y + h + w * 0.22
  m.turned(u, d - w / 2, top, spike ? [[w * 0.42, 0], [w * 0.2, w * 0.5], [w * 0.24, w * 0.65], [0, w * 1.7]] : [[w * 0.12, 0], [w * 0.34, w * 0.2], [w * 0.38, w * 0.42], [w * 0.24, w * 0.7], [0, w * 0.8]], carved(p), 7)
}
/** Iron nails in rows on a door with a round head. */
function studs(m: Mason, c: number, half: number, y1: number, d: number, p: Paint, across = 7): void {
  const spring = y1 - half
  for (let y = 0.45; y < y1 - 0.2; y += 0.46) for (let i = 0; i < across; i += 1) {
    const u = c + (i - (across - 1) / 2) * ((half * 1.8) / (across - 1))
    if (y < spring || Math.hypot(u - c, y - spring) < half - 0.12) m.panel(u - 0.045, u + 0.045, y, y + 0.09, d, p)
  }
}

/** One body of a tower. */
interface Stage {
  y0: number; y1: number; wall: Paint; trim: Paint
  arch?: { y0: number; y1: number; w: number; bell?: boolean; rail?: boolean; frame?: number }
  /** Width of the corner posts, and what they are made of. */
  post?: number; posts?: Paint
  crown?: readonly [h: number, out: number]
}
function stage(g: Ground, r: Rect, s: Stage): void {
  const m = g.m
  faces(g, r, (l) => {
    const c = l / 2, a = s.arch, hole: Opening | undefined = a && { u: c, y0: a.y0, y1: a.y1, w: a.w, arch: a.w / 2, depth: 0.55, back: VOID, joinery: null }
    m.wall(0, l, s.y0, s.y1, 0, s.wall, hole ? [hole] : [])
    if (a && hole) {
      if (a.frame) m.surround(hole, a.frame, 0, 0.08, s.trim, !a.rail)
      if (a.bell) bell(m, c, -0.42, a.y0 + (a.y1 - a.y0) * 0.38, a.w * 0.33)
      if (a.rail) m.balcony(c, a.w + 0.55, a.y0, 0.45, 0, s.trim, 0.9)
    }
    if (s.post) for (const u of [s.post / 2, l - s.post / 2]) m.pilaster(u, s.post, s.y0, s.y1 - (s.crown?.[0] ?? 0) * 0.3, 0, 0.14, s.posts ?? s.trim, 0.4)
    if (s.crown) m.cornice(-s.crown[1], l + s.crown[1], s.y1 - s.crown[0] * 0.3, s.crown[0], s.crown[1], s.trim)
  })
}

// --- Santa Eulalia: a stone front like an altarpiece between brick wings, its tower and the blue chapel -------
export function santaEulalia(m: Mason, plan: readonly Point[], _courts: readonly (readonly Point[])[]): void {
  const g = axes(m, plan[9]!, plan[10]!), L = g.length, c = 14.6, half = 5.35
  const stone = paint(0xcfb08a), pale = paint(0xd8bf9b), brick = paint(0xbd9172, 'brick'), post = paint(0xcdb48f, 'plaster'), plinth = paint(0xa8977d)
  const glaze = paint(0x8b958f, 'tile'), rib = paint(0xcfcfc2), door = paint(0x57321d, 'wood')
  m.flood = lamp(0.5, [0], 8)
  const body = [...plan.slice(0, 11), plan[14]!, plan[15]!, ...plan.slice(19)], yard = plan.slice(15, 20)
  const north = (a: Point, z: Point): boolean => Math.abs(a[1] - 20.3) < 0.2 && Math.abs(z[1] - 5.48) < 0.2
  skirt(g, body, 8.5, brick, brick, (a, z) => (a[1] < 0.5 && z[1] < 0.5) || north(a, z) || (a[0] < 0.5 && z[0] < 2 && z[1] < 6 && a[1] < 6), undefined, plinth)
  skirt(g, yard, 4.4, brick, brick, (a, z) => Math.abs(a[0] - 25.1) < 0.4 && Math.abs(z[0] - 25.1) < 0.4, undefined, plinth)

  // Nave, transept and dome behind the front.
  nave(g, [8.5, 20.2, 0.7, 20.5], 8.6, 12.2, 14.9, brick, brick)
  nave(g, [9.6, 20.6, 30, 36.2], 8.6, 11.4, 13.6, brick, brick)
  nave(g, [4.05, 24.2, 20.2, 30.4], 4, 13.3, 16.1, brick, brick, true)
  for (const b of [6.5, 10.7, 14.9]) { pier(g, [2.4, 8.5, b, b + 1.1], 8.6, 12.3, brick, brick); pier(g, [20.2, 24.4, b, b + 1.1], 8.6, 12.1, brick, brick) }
  for (const [u, k] of [[8.5, 1], [20.2, -1]] as const) {
    facing(g, [u, k > 0 ? 20 : 0], [u, k > 0 ? 0 : 20])
    for (const b of [9, 13.2, 17.6]) oval(m, k > 0 ? 20 - b : b, 10.7, 0.5, 0.5, 0, GLASS, brick, 0.2, 0.08, 8)
  }
  // The gable of the transept over the side street, with its tall window.
  const t = facing(g, [4.05, 30.4], [4.05, 20.2]) / 2
  m.pediment(-0.2, t * 2 + 0.2, 13.2, 2.75, 0, 0.42, brick, brick)
  m.panel(t - 0.75, t + 0.75, 10.1, 12.3, 0.04, GLASS, 0.3)
  m.surround({ u: t, y0: 10.1, y1: 12.3, w: 1.5 }, 0.3, 0, 0.1, post, false)
  m.arch(t, 12.6, 1.1, 0.5, 0.18, 0, 0.16, post, 8)
  m.flood = lamp(0.6, [13], 6, 0.6)
  turns(g, 14.1, 25.3, 6.3, 8, (l) => {
    m.panel(0, l, 13, 17.6, 0, brick)
    light(m, l / 2, 15.4, 17, 1.25, GLASS, LIT, 0.03, 0.2)
    eaves(m, 0, l, 17.6, brick, glaze)
  })
  vault(g, 14.1, 25.3, 8, 17.8, [[6.7, 0], [6.1, 1.15], [5, 2.4], [3.4, 3.6], [1.5, 4.4], [0.7, 4.55]], glaze, rib)
  front(g, 25.3)
  m.turned(14.1, 0, 22.2, [[0.72, 0], [0.72, 0.85], [0.85, 0.95], [0.5, 1.15], [0, 1.25]], LEAD, 8)

  // The side door, between the tower and the transept.
  m.flood = lamp(0.8, [0], 8)
  const l = facing(g, [1.51, 20.3], [1.87, 5.48]), s = l - 3.7
  m.wall(0, l, 0, 8.5, 0, brick, [{ u: 2.7, y0: 2.5, y1: 3.7, w: 0.8, arch: 0.4, back: VOID, joinery: null }, { u: 6.7, y0: 2.5, y1: 3.7, w: 0.8, arch: 0.4, back: VOID, joinery: null }, { u: s, y0: 0, y1: 4.2, w: 2.2, arch: 1.1, depth: 0.7, back: WOOD, joinery: null }])
  m.box(0, s - 1.1, 0, 1.4, 0, 0.08, plinth)
  m.box(s + 1.1, l, 0, 1.4, 0, 0.08, plinth)
  eaves(m, 0, l, 8.5, brick)
  m.panel(4.2, 5.2, 3.3, 5, 0.06, paint(0x3f63a0, 'plaster'))
  m.surround({ u: 4.7, y0: 3.3, y1: 5, w: 1 }, 0.2, 0, 0.12, post)
  m.pediment(4.2 - 0.3, 5.5, 5.25, 0.5, 0, 0.2, post, post)
  m.arch(s, 3.1, 1.1, 1.1, 0.35, 0, 0.2, stone)
  for (const k of [-1, 1]) for (const [o, w] of [[2.2, 0.75], [1.45, 0.4]] as const) m.pilaster(s + k * o, w, 0, 5.1, 0, 0.24, stone, 0.5)
  carving(m, s, 5, 0.9, 0.7, 0.14, stone, 7)
  m.box(s - 2.65, s + 2.65, 5.1, 5.6, 0, 0.3, stone)
  m.cornice(s - 2.65, s + 2.65, 5.5, 0.4, 0.35, stone, 0.2)
  const lunette = [...bow([s - 2.8, 5.9], [s, 7], false, 6), ...mirror(s, bow([s - 2.8, 5.9], [s, 7], false, 6)).slice(1)]
  under(m, lunette, 5.8, 0.12, stone)
  ribbon(m, lunette, 0.28, 0, 0.55, stone)

  // The brick wings of the front, with their sweeping tops.
  m.flood = lamp(1, [0], 12, 0.1)
  front(g)
  const sweep = (a: number, low: number, z: number): Point[] => [...bow([a, 10.7], [low, 11.45], false, 3), ...bow([low, 11.45], [z, 12.9], true, 4).slice(1)]
  const left = sweep(4.8, 6.7, c - half), right = mirror((c + half + L) / 2, sweep(c + half, 21.1, L))
  for (const [line, u0, u1, w, o] of [[left, 4.8, c - half, 7.2, 7.5], [right, c + half, L, 21.35, 21.35]] as const) {
    m.wall(u0, u1, 0, 9.6, 0, brick, [{ u: w, y0: 6.1, y1: 8, w: 0.95, back: WOOD, joinery: null }])
    under(m, line, 9.6, 0, brick)
    ribbon(m, line, 0.26, -0.7, 0.3, stone)
    m.surround({ u: w, y0: 6.1, y1: 8, w: 0.95 }, 0.16, 0, 0.05, pale, false)
    m.quad([w - 0.5, 8.16, 0.05], [w + 0.5, 8.16, 0.05], [w + 0.75, 8.6, 0.05], [w - 0.75, 8.6, 0.05], pale)
    m.balcony(w, 1.6, 6.1, 0.3, 0, stone, 0.95)
    oval(m, o, 2.5, 0.38, 0.7, 0, VOID, pale, 0.16, 0.06)
    m.box(u0, u1, 0, 0.95, 0, 0.12, plinth)
  }
  quoins(m, L, -1, 0.95, 10.4, 0, stone, 0.6, 0.8)
  quoins(m, 4.8, 1, 0.95, 10.4, 0, stone, 0.6, 0.8)
  tall(g, c, half, stone, pale, door)

  // The tower, brick between plaster posts, three storeys of it.
  const r: Rect = [0, 4.8, 0, 5.4]
  m.flood = lamp(0.95, [0, 8.4, 16], 9, 0.25)
  stage(g, r, { y0: 0, y1: 8, wall: brick, trim: post, post: 1.05, crown: [1, 0.6] })
  stage(g, r, { y0: 8.7, y1: 15.5, wall: brick, trim: post, post: 1, crown: [1, 0.6] })
  stage(g, r, { y0: 16.2, y1: 21.2, wall: brick, trim: post, post: 0.95, arch: { y0: 16.9, y1: 20, w: 1.35, bell: true, rail: true, frame: 0.2 }, crown: [0.8, 0.65] })
  faces(g, r, (w) => {
    m.box(0, w, 0, 1.2, 0, 0.22, plinth)
    oval(m, w / 2, 4.1, 0.34, 0.34, 0, VOID, pale, 0.2, 0.06)
    m.panel(w / 2 - 0.6, w / 2 + 0.6, 10.5, 12.6, 0.04, GLASS, 0.3)
    m.surround({ u: w / 2, y0: 10.5, y1: 12.6, w: 1.2 }, 0.16, 0, 0.07, pale)
    m.railing(w / 2 - 0.85, w / 2 + 0.85, 10.5, 0.95, 0, 0.32)
    m.quad([w / 2 - 0.7, 12.8, 0.05], [w / 2 + 0.7, 12.8, 0.05], [w / 2 + 1, 13.4, 0.05], [w / 2 - 1, 13.4, 0.05], pale)
  })
  cap(g, r, 21.8, [[-0.75, 0], [0.5, 0.75], [1.9, 2.3]], glaze, post)
  front(g, 2.7)
  m.turned(2.4, 0, 23.9, [[0.75, 0], [0.7, 0.8], [0.35, 1.2], [0.25, 2.1], [0.42, 2.4], [0.3, 2.8], [0, 3]], LEAD, 8)
  cross(g, 2.4, 2.7, 26.8, 1.8, paint(0x8a6a34, 'iron'))
  sanJose(m, plan)
}
/** The stone centre of the front: door, broken pediment, the saint in glory, a window and a crown of curves. */
function tall(g: Ground, c: number, half: number, stone: Paint, pale: Paint, door: Paint): void {
  const m = g.m, d = 0.35, u0 = c - half, u1 = c + half, plinth = paint(0xa8977d), dusk = paint(0xb99a74)
  m.wall(u0, u1, 0, 11.5, d, stone, [{ u: c, y0: 0, y1: 5.9, w: 2.85, arch: 1.42, depth: 1.1, back: door, joinery: null }])
  m.box(u0, c - 1.43, 0, 0.55, d, d + 0.12, plinth)
  m.box(c + 1.43, u1, 0, 0.55, d, d + 0.12, plinth)
  const sweep = bow([u0, 15.2], [c - 2.3, 17.75], true, 6), arc = bow([c - 2.1, 17.9], [c, 19.15], false, 7), line = [...sweep, ...arc]
  under(m, [...line, ...mirror(c, line).slice(1)], 11.5, d, stone)
  for (const [u, k] of [[u0, 1], [u1, -1]] as const) {
    facing(g, [u, k > 0 ? 0.8 : -d], [u, k > 0 ? -d : 0.8])
    m.panel(0, 0.8 + d, 0, 15.2, 0, stone)
  }
  front(g)
  // The top is a wall too: the city sees its back over the nave.
  facing(g, [u1, 0.5], [u0, 0.5])
  under(m, [...line, ...mirror(c, line).slice(1)].map(([u, y]): Point => [u - u0, y]), 12, 0, dusk)
  front(g)
  for (const run of [sweep, mirror(c, sweep), [...arc, ...mirror(c, arc).slice(1)]]) ribbon(m, run, 0.34, -0.7, d + 0.42, pale)
  quoins(m, u0, 1, 0.6, 15, d, pale, 0.62, 1, 1)
  quoins(m, u1, -1, 0.6, 15, d, pale, 0.62, 1, 1)
  for (const k of [-1, 1]) {
    finial(m, c + k * 5, d, 15.25, 0.55, 0.55, pale, true)
    finial(m, c + k * 2.3, d, 17.8, 0.5, 0.35, pale, true)
    // Two pilasters on one foot, their capital, and half a pediment that leans on them.
    const u = c + k * 3.15
    m.box(u - 1.05, u + 1.05, 0, 1.15, d, d + 0.75, dusk)
    m.box(u - 0.95, u + 0.95, 1.15, 6.7, d, d + 0.28, pale)
    m.box(u - 0.55, u + 0.55, 1.15, 6.7, d, d + 0.5, pale)
    m.panel(u - 0.3, u + 0.3, 1.7, 6.3, d + 0.52, stone)
    m.mould(u - 0.95, u + 0.95, 6.65, [[0.28, 0], [0.36, 0.1], [0.32, 0.2], [0.7, 0.95], [0.7, 1.1], [0, 1.15]], pale, d)
    carving(m, u - 0.35, 7.15, 0.7, 0.8, d + 0.5, pale, 7)
    carving(m, u + 0.35, 7.15, 0.7, 0.8, d + 0.5, pale, 7)
    m.box(u - 0.85, u + 0.85, 7.75, 9, d, d + 0.42, pale)
    m.cornice(u - 1.15, u + 1.15, 8.85, 0.85, 0.6, pale, d + 0.3, true)
    const hood = bow([c - 4.75, 9.75], [c - 1.85, 11.75], false, 6), run = k < 0 ? hood : mirror(c, hood)
    under(m, run, 9.6, d + 0.3, dusk)
    ribbon(m, run, 0.34, d, d + 0.95, pale)
    for (let i = 1; i < 6; i += 1) { const [e, y] = run[i]!; m.box(e - 0.12, e + 0.12, y - 0.62, y - 0.34, d + 0.2, d + 0.8, pale) }
    m.box(c + k * 2.35 - 0.42, c + k * 2.35 + 0.42, 11.4, 11.95, d, d + 0.6, pale)
    urn(m, c + k * 2.35, d + 0.32, 11.95, 1.35, pale)
  }
  m.surround({ u: c, y0: 0.55, y1: 5.9, w: 2.85, arch: 1.42 }, 0.62, d, 0.26, pale, false)
  for (const k of [-1, 1]) m.box(c + k * 1.75 - 0.42, c + k * 1.75 + 0.42, 4.2, 4.55, d, d + 0.4, pale)
  m.box(c - 0.04, c + 0.04, 0, 5.7, d - 1.1, d - 1.02, VOID)
  // The saint, robes in the wind, on clouds and under a pair of angels.
  figure(m, c, 8.5, d + 0.3, 2.45, stone)
  carving(m, c, 8.15, 2.3, 1.2, d + 0.05, pale, 15)
  carving(m, c + 0.35, 9.5, 1.3, 1.5, d + 0.02, pale, 8)
  carving(m, c - 0.4, 10.85, 1.4, 0.8, d + 0.02, pale, 8)
  // Window and hood.
  const o: Opening = { u: c, y0: 12.3, y1: 14.75, w: 1.45 }
  m.panel(c - 0.72, c + 0.72, 12.3, 14.75, d + 0.03, GLASS, LIT)
  for (const k of [-0.24, 0.24]) m.box(c + k - 0.03, c + k + 0.03, 12.3, 14.75, d, d + 0.07, LEAD)
  for (const y of [13.1, 13.95]) m.box(c - 0.72, c + 0.72, y, y + 0.05, d, d + 0.07, LEAD)
  m.surround(o, 0.3, d, 0.16, pale, false)
  ribbon(m, [...bow([c - 1.6, 11.85], [c, 12.2], false, 3), ...mirror(c, bow([c - 1.6, 11.85], [c, 12.2], false, 3)).slice(1)], 0.3, d, d + 0.5, pale)
  m.box(c - 1.2, c + 1.2, 14.95, 15.4, d, d + 0.2, pale)
  carving(m, c, 15.5, 1.5, 0.45, d + 0.1, pale, 9)
  const hood = bow([c - 1.5, 15.45], [c, 16.05], false, 4)
  ribbon(m, [...hood, ...mirror(c, hood).slice(1)], 0.26, d, d + 0.5, pale)
  // Two children hold up a cross.
  m.box(c - 0.08, c + 0.08, 16.1, 18.3, d, d + 0.22, pale)
  m.box(c - 0.5, c + 0.5, 17.6, 17.76, d, d + 0.22, pale)
  for (const k of [-1, 1]) carving(m, c + k * 0.42, 16.6, 0.7, 1.1, d + 0.04, pale, 8)
  finial(m, c, d, 19.1, 0.5, 0.4, pale, true)
}
/** San José, the small blue chapel that shares the square. */
function sanJose(m: Mason, plan: readonly Point[]): void {
  const g = axes(m, plan[10]!, plan[11]!), L = g.length, c = L / 2, blue = paint(0xa9b6c6, 'plaster'), joint = paint(0xbcc6d2, 'plaster')
  m.flood = lamp(0.5, [0], 9, 0.9)
  skirt(g, plan.slice(10, 15), 10, blue, WHITE, (a, z) => Math.abs(a[1]) < 0.3 && Math.abs(z[1]) < 0.3, (l) => plain(l, 5.6, 7, 6.5), joint)
  m.flood = lamp(0.85, [0], 10, 0.95)
  front(g)
  m.wall(0, L, 0, 10, 0, blue, [{ u: c, y0: 0, y1: 3.8, w: 1.75, arch: 0.87, depth: 0.35, back: paint(0x55707e, 'wood'), joinery: null }, { u: 9, y0: 3.8, y1: 4.5, w: 0.7, back: VOID, joinery: null }])
  quoins(m, 0, 1, 0, 9.8, 0, joint, 0.75, 1.2)
  quoins(m, L, -1, 0, 9.8, 0, joint, 0.75, 1.2)
  m.surround({ u: c, y0: 0, y1: 3.8, w: 1.75, arch: 0.87 }, 0.28, 0, 0.1, WHITE, false)
  light(m, c, 4.7, 6.2, 0.7, paint(0x8d99a8, 'plaster'), 0.5, 0.03)
  m.surround({ u: c, y0: 4.7, y1: 6.2, w: 0.7, arch: 0.35 }, 0.16, 0, 0.09, WHITE)
  figure(m, c, 4.72, 0.14, 1.1, WHITE)
  m.panel(c - 0.62, c + 0.62, 6.7, 8.6, 0.03, GLASS, 0.3)
  m.railing(c - 0.62, c + 0.62, 6.7, 1.9, 0.03, 0.08)
  m.surround({ u: c, y0: 6.7, y1: 8.6, w: 1.24 }, 0.26, 0, 0.12, WHITE)
  m.cornice(c - 1.25, c + 1.25, 8.9, 0.3, 0.25, WHITE)
  m.arch(c, 9.15, 0.8, 0.32, 0.12, 0, 0.18, WHITE, 6)
  eaves(m, 0, L, 10, WHITE)
  cap(g, [0, L, 0, 9.4], 10.4, [[-0.35, 0], [4.7, 2.2]], TILE, WHITE)
  cap(g, [2.4, L + 0.3, 9.8, 18], 10.4, [[-0.2, 0], [4.05, 1.8]], TILE, WHITE)
  // Its bell gable.
  const u = 4.9
  for (const b of [1, 1.5]) {
    if (b === 1) front(g, b); else facing(g, [2 * u, b], [0, b])
    m.box(u - 1.25, u + 1.25, 10.3, 11.2, -0.1, 0.06, WHITE)
    m.wall(u - 1.05, u + 1.05, 10, 12.8, 0, WHITE, [{ u, y0: 11.3, y1: 12.7, w: 0.75, arch: 0.37, depth: 0.2, back: VOID, joinery: null }])
    m.pediment(u - 1.25, u + 1.25, 12.75, 0.55, 0, 0.14, WHITE, WHITE)
  }
  for (const k of [-1, 1]) { facing(g, [u + k * 1.05, k > 0 ? 1 : 1.5], [u + k * 1.05, k > 0 ? 1.5 : 1]); m.panel(0, 0.5, 10, 12.8, 0, WHITE) }
  cross(g, u, 1.25, 13.35, 0.9)
}

// --- San Miguel: a broad front of pale stone with a pediment, and the archangel over the door ----------------
export function sanMiguel(m: Mason, plan: readonly Point[], _courts: readonly (readonly Point[])[]): void {
  const g = axes(m, plan[4]!, plan[3]!), L = g.length, c = 9.1, west = (u: number): number => 28.59 + u * 0.0386
  const stone = paint(0xc9b592), pale = paint(0xd3c2a0), stucco = paint(0xc8a677, 'plaster'), cream = paint(0xd8bd8a, 'plaster'), sunk = paint(0xb59264, 'plaster'), gate = paint(0x43211a, 'wood')
  const speckle = paint(0xb09a66, 'tile'), aged = paint(0xb09872)
  m.flood = lamp(0.5, [0], 8)
  const isFront = (a: Point, z: Point): boolean => Math.abs(a[1]) < 0.3 && Math.abs(z[1]) < 0.3, isWest = (a: Point, z: Point): boolean => a[1] > 27 && z[1] > 27
  skirt(g, plan, 10.4, stucco, cream, (a, z) => isFront(a, z) || isWest(a, z), (l) => l > 20 ? [2.6, 5.2, 10, 15.4, 21, 25.6].map((u) => ({ u, y0: 5.2, y1: 6.7, w: 0.6, back: VOID, joinery: null })) : plain(l, 5.4, 6.6, 6, 0.8), stone)
  nave(g, [3.7, 14.5, 0.6, 16], 10.5, 13.9, 16.8, stucco, cream)
  for (const b of [7.4, 11.8]) pier(g, [14.5, 18.2, b, b + 1.2], 10.5, 13, stucco, cream)
  nave(g, [-1.6, 18.1, 15.2, 26.6], 10.5, 11.8, 14, stucco, cream, true)
  nave(g, [-8.3, -1, 14.4, 28], 10.5, 10.8, 12.6, stucco, cream)
  // The high wall of the chancel, on the avenue behind.
  const w = facing(g, [17.9, 29.28], [-8.75, 28.25]), at = (u: number): number => 17.9 - u, rows: Opening[] = []
  for (const u of [9.9, 6.3, -2.2, -6]) rows.push({ u: at(u), y0: 2.45, y1: 4.45, w: 1.15, depth: 0.12, back: sunk, joinery: null })
  m.wall(0, w, 0, 5, 0, stucco, [...rows, { u: at(15.6), y0: 0, y1: 2.3, w: 1.5, back: WOOD, joinery: null }])
  m.panel(0, w, 5, 10.4, 0, stucco)
  m.box(0, w, 0, 1, 0, 0.06, sunk)
  eaves(m, 0, 4.6, 10.4, cream)
  eaves(m, at(-0.4), w, 10.4, cream)
  m.box(at(13.2), at(4.3), 10.4, 13.2, -1, 0, stucco)
  m.cornice(at(13.2) - 0.4, at(4.3), 12.7, 0.6, 0.45, cream)
  for (const u of [9.9, 6.3, -2.2, -6]) {
    m.panel(at(u) - 0.57, at(u) + 0.57, 5.5, 7.4, 0.01, sunk)
    for (const y of [2.47, 5.52]) { m.panel(at(u) - 0.45, at(u) + 0.05, y, y + 0.95, y < 5 ? -0.09 : 0.03, VOID); m.railing(at(u) - 0.45, at(u) + 0.05, y, 0.95, 0, 0.05) }
  }
  m.panel(at(8.3), at(7.8), 6.8, 7.4, 0.02, VOID)
  sheet(g, [[13.6, west(13), 13.3], [4.2, west(4), 13.3], [6, 24, 15], [11.6, 24, 15]], TILE)
  sheet(g, [[13.6, 28.9, 13.3], [13.6, 19, 13.3], [11.6, 21, 15], [11.6, 24, 15]], TILE)
  facing(g, [13.2, 19], [13.2, 28.9])
  m.panel(0, 9.9, 10.4, 13.2, 0, stucco)

  // Drum, dome of speckled tile and its odd black-and-white lantern.
  m.flood = lamp(0.6, [13], 7, 0.7)
  turns(g, 8.4, 20.6, 5.7, 8, (l) => { m.panel(0, l, 12, 17.3, 0, cream); light(m, l / 2, 15, 16.5, 1.1, GLASS, LIT); m.cornice(-0.2, l + 0.2, 16.9, 0.6, 0.45, WHITE) })
  vault(g, 8.4, 20.6, 8, 17.4, [[6.1, 0], [5.6, 1.1], [4.5, 2.5], [2.9, 3.8], [1.5, 4.5]], speckle, speckle)
  const coal = paint(0x23272c, 'plaster')
  front(g, 20.6)
  m.turned(8.4, 0, 21.7, [[1.2, 0], [1.75, 0.35], [1.75, 0.6], [0.95, 0.95]], coal, 8)
  m.turned(8.4, 0, 22.6, [[0.95, 0], [0.62, 1.7], [0.9, 1.85], [0.9, 2.05], [0.5, 2.15]], WHITE, 12)
  m.turned(8.4, 0, 24.7, [[0.5, 0], [0.62, 0.35], [0.42, 0.9], [0.28, 1.1], [0.55, 1.35], [0.5, 1.6], [0, 1.85]], coal, 8)
  cross(g, 8.4, 20.6, 26.4, 1.5)

  // The tower on the avenue.
  const r: Rect = [-0.4, 4.3, 23.95, 28.72]
  m.flood = lamp(0.75, [0, 17], 11, 0.3)
  stage(g, r, { y0: 0, y1: 16.9, wall: stucco, trim: cream, crown: [0.8, 0.55] })
  stage(g, r, { y0: 17.4, y1: 21.5, wall: stucco, trim: cream, arch: { y0: 17.9, y1: 20.4, w: 1.4, rail: true, bell: true }, crown: [0.6, 0.5] })
  faces(g, r, (l) => { for (const y of [5.5, 9.4, 12.6]) { m.panel(l / 2 - 0.57, l / 2 + 0.57, y, y + 1.9, 0.02, sunk); m.panel(l / 2 - 0.45, l / 2 + 0.05, y + 0.03, y + 0.95, 0.04, VOID) } })
  cap(g, r, 21.95, [[-0.65, 0], [2.35, 1.5]], TILE, cream)
  front(g, 26.3)
  m.turned(1.95, 0, 23.3, [[0.2, 0], [0.12, 0.3], [0.32, 0.55], [0.32, 0.8], [0, 1.1]], coal, 8)
  cross(g, 1.95, 26.3, 24.3, 1.6)

  // The front.
  m.flood = lamp(0.86, [0], 12, 0.35)
  front(g)
  m.wall(0, L, 0, 10.4, 0, stone, [
    { u: 2.8, y0: 6.75, y1: 8.95, w: 1.35, depth: 0.45, joinery: null }, { u: c, y0: 0, y1: 4.9, w: 2.65, arch: 1.32, depth: 0.5, back: gate, joinery: null }, { u: 15.45, y0: 6.75, y1: 8.95, w: 1.35, depth: 0.45, joinery: null },
  ])
  const base = 14.5, sweep = bow([0.75, 11], [3.7, base], true, 7), fall = mirror(16.5, bow([14.5, 11], [18.5, base], true, 7))
  under(m, [[0, 11], ...sweep, ...fall, [L, 11]], 10.4, 0, stone)
  ribbon(m, sweep, 0.3, -0.7, 0.28, pale)
  ribbon(m, fall, 0.3, -0.7, 0.28, pale)
  for (const [u, k] of [[0, 1], [L, -1]] as const) {
    quoins(m, u, k, 0.5, 10.6, 0.02, pale, 0.66, 0.95, 1)
    m.box(Math.min(u, u + k * 1.05), Math.max(u, u + k * 1.05), 0, 0.5, 0, 0.2, stone)
    eaves(m, Math.min(u, u + k) - 0.2, Math.max(u, u + k) + 0.2, 10.95, cream)
    finial(m, u + k * 0.95, 0.1, 11.1, 0.85, 1.55, pale)
  }
  m.box(c - 5.6, c + 5.6, base - 0.35, base, -0.8, 0.12, pale)
  m.cornice(c - 5.75, c + 5.75, base - 0.05, 0.55, 0.5, pale)
  m.pediment(c - 6, c + 6, base + 0.45, 2.35, 0.02, 0.55, pale, stone)
  oval(m, c, 15.55, 0.42, 0.42, 0.02, VOID, pale, 0.12, 0.06)
  // From the air one sees the back of the screen, over the lower roofs.
  facing(g, [L, 0.5], [0, 0.5])
  under(m, [[0, 11], ...mirror(L / 2, fall), [L - c - 6, base + 0.4], [L - c, base + 2.6], [L - c + 6, base + 0.4], ...mirror(L / 2, sweep), [L, 11]], 10.4, 0, stone)
  front(g)
  for (const k of [-1, 1]) finial(m, c + k * 4.95, 0.1, base + 0.75, 0.75, 0.85, pale)
  m.box(c - 0.4, c + 0.4, 16.9, 17.7, -0.7, 0.35, pale)
  m.box(c - 0.55, c + 0.55, 17.6, 17.8, -0.85, 0.5, pale)
  cross(g, c, 0.2, 17.8, 1.6)
  front(g)
  // Openings with their banded stones.
  const banded = (o: Opening, p = aged): void => {
    for (let y = o.y0 - 0.45; y < o.y1 + 0.3; y += 0.52) for (const k of [-1, 1]) m.box(o.u + (k < 0 ? -o.w / 2 - 0.5 : o.w / 2), o.u + (k < 0 ? -o.w / 2 : o.w / 2 + 0.5), y, y + 0.46, 0, 0.09, p)
    for (let i = -2; i <= 2; i += 1) m.box(o.u + i * o.w * 0.21 - o.w * 0.095, o.u + i * o.w * 0.21 + o.w * 0.095, o.y1, o.y1 + 0.5, 0, 0.09, p)
    m.box(o.u - o.w / 2 - 0.5, o.u + o.w / 2 + 0.5, o.y0 - 0.45, o.y0, 0, 0.09, p)
  }
  for (const u of [2.8, 15.45]) { banded({ u, y0: 6.75, y1: 8.95, w: 1.35 }); m.railing(u - 0.67, u + 0.67, 6.75, 2.2, -0.2, -0.06); oval(m, u, 2.9, 0.5, 0.72, 0, VOID, stone, 0.14, 0.03) }
  banded({ u: c, y0: 10.75, y1: 13.35, w: 1.7 })
  light(m, c, 10.75, 13.4, 1.7, GLASS, 0.4, 0.03, 0.28)
  m.railing(c - 0.85, c + 0.85, 10.75, 2.35, 0.03, 0.08)
  // Door and its order.
  m.arch(c, 3.58, 1.32, 1.32, 0.62, 0, 0.2, aged, 14)
  studs(m, c, 1.32, 4.9, -0.47, IRON, 8)
  m.box(c - 0.03, c + 0.03, 0, 4.85, -0.5, -0.44, VOID)
  for (const k of [-1, 1]) {
    const u = c + k * 2.68
    m.box(c + k * 1.65 - 0.33, c + k * 1.65 + 0.33, 0, 3.3, 0, 0.2, aged)
    m.box(c + k * 1.65 - 0.4, c + k * 1.65 + 0.4, 3.3, 3.62, 0, 0.32, aged)
    m.box(u - 0.72, u + 0.72, 0, 0.35, 0, 0.75, stone)
    m.box(u - 0.62, u + 0.62, 0.35, 1.45, 0, 0.62, aged)
    m.panel(u - 0.16, u + 0.16, 0.6, 1.2, 0.64, paint(0x6d7478, 'plaster'))
    m.mould(u - 0.75, u + 0.75, 1.4, [[0.6, 0], [0.78, 0.08], [0.78, 0.2], [0, 0.24]], aged)
    m.box(u - 0.6, u + 0.6, 1.6, 5, 0, 0.26, aged)
    m.box(u - 0.4, u + 0.4, 1.6, 5, 0, 0.45, aged)
    m.panel(u - 0.2, u + 0.2, 2, 4.7, 0.47, stone)
    m.mould(u - 0.6, u + 0.6, 4.95, [[0.3, 0], [0.42, 0.1], [0.75, 0.6], [0.75, 0.7], [0, 0.72]], aged)
    carving(m, u, 5.28, 1.1, 0.5, 0.58, aged, 9)
    m.box(u - 0.55, u + 0.55, 5.65, 6.35, 0, 0.55, aged)
    m.cornice(u - 0.6, u + 0.6, 6.25, 0.6, 0.45, aged, 0.5)
    m.box(u - 0.4, u + 0.4, 6.85, 7.35, 0, 0.75, aged)
    figure(m, u, 7.35, 0.42, 2.05, aged)
    // The small order of the niche, with a scroll at its side.
    m.box(c + k * 0.78 - 0.24, c + k * 0.78 + 0.24, 6.85, 9.55, 0, 0.36, aged)
    m.box(c + k * 0.78 - 0.32, c + k * 0.78 + 0.32, 9.15, 9.35, 0, 0.46, aged)
    m.ring(c + k * 1.55, 7.9, 0.16, 0.18, 0, 0.16, aged)
    m.arch(c + k * 1.55, 7.9, 0.46, 0.46, 0.1, 0, 0.16, aged, 8)
    m.quad([c + k * 1.12 - 0.08, 8.3, 0.16], [c + k * 1.12 + 0.08, 8.3, 0.16], [c + k * 1.12 + 0.08, 9.1, 0.16], [c + k * 1.12 - 0.08, 9.1, 0.16], aged)
    m.box(c + k * 0.78 - 0.3, c + k * 0.78 + 0.3, 9.9, 10.35, 0, 0.2, aged)
  }
  m.box(c - 3.2, c + 3.2, 5.7, 6.3, 0, 0.26, aged)
  m.cornice(c - 3.3, c + 3.3, 6.25, 0.6, 0.45, aged, 0.2)
  m.box(c - 1.75, c + 1.75, 6.85, 7.3, 0, 0.24, aged)
  light(m, c, 7.4, 9.4, 1.08, sunk, 0.5, 0.03)
  figure(m, c, 7.5, 0.3, 1.75, aged)
  carving(m, c, 7.55, 1, 0.45, 0.2, aged, 6)
  m.quad([c - 0.5, 8.72, 0.4], [c - 0.45, 8.66, 0.4], [c + 0.45, 9.2, 0.4], [c + 0.4, 9.26, 0.4], aged)
  m.cornice(c - 1.1, c + 1.1, 9.5, 0.42, 0.36, aged, 0.2)
  m.box(c - 0.07, c + 0.07, 9.9, 10.5, 0, 0.2, aged)
  m.box(c - 0.24, c + 0.24, 10.18, 10.32, 0, 0.2, aged)
}

// --- San Esteban: the Jesuits' long flank, a Renaissance door, stone chancel and thin brick tower -------------
export function sanEsteban(m: Mason, plan: readonly Point[], _courts: readonly (readonly Point[])[]): void {
  // The four corners after the second are the little rooms behind the chancel, that the last map has and the first did not.
  const g = axes(m, plan[12]!, plan[11]!), L = g.length
  const brick = paint(0xb09174, 'brick'), rosy = paint(0xc2a081, 'brick'), stone = paint(0xc5a27a), rubble = paint(0x9f8868), plaster = paint(0xbd9d72, 'plaster')
  const S = 4, N = 18, E = 38.85, W = -5.9, top = 17.8
  m.flood = lamp(0.45, [0], 8)
  const isDoor = (a: Point, z: Point): boolean => Math.abs(a[1]) < 0.3 && Math.abs(z[1]) < 0.3
  // Low chapels before the chancel, and the aisles.
  const chapels = [g.put(L, 0), plan[10]!, plan[9]!, plan[8]!], low = [plan[0]!, plan[1]!, g.put(E, N), g.put(37, N), g.put(26.3, S), g.put(26.3, 0), plan[12]!, plan[13]!, plan[14]!, plan[15]!, plan[16]!]
  skirt(g, low, 11.2, brick, brick, (a, z) => isDoor(a, z) || (a[0] > 26 && z[0] > 26 && Math.min(a[1], z[1]) < 17), (l) => plain(l, 8.2, 9.6, 8), stone)
  skirt(g, chapels, 4.5, brick, brick, isDoor, (l) => plain(l, 1.7, 2.9, 2.7, 0.75), stone)
  sheet(g, [[L, -3.5, 4.8], [27, -3.6, 4.8], [27, 0, 6.2], [L, 0, 6.2]], TILE)
  sheet(g, [[27, -3.6, 4.8], [30, -3.6, 4.8], [27.6, -0.2, 6.6], [27, 0, 6.2]], TILE)
  sheet(g, [[30, -3.6, 4.8], [31.7, 0, 4.8], [27.6, -0.2, 6.6], [27.6, -0.2, 6.6]], TILE)
  // A lean-to in the corner of the chancel.
  front(g)
  m.panel(26.3, 31.6, 4.5, 6.8, 0, brick)
  eaves(m, 26.3, 31.6, 6.8, brick)
  sheet(g, [[26.3, 0, 7.1], [31.7, 0, 7.1], [31.7, S, 8.6], [26.3, S, 8.6]], TILE)
  facing(g, [31.6, -0.25], [31.6, S])
  m.quad([0, 0, 0], [S + 0.25, 0, 0], [S + 0.25, 8.5, 0], [0, 7, 0], plaster)
  m.box(0, S + 0.25, 0, 0.9, 0, 0.08, stone)
  m.panel(1.7, 2.5, 3.4, 4.6, 0.03, VOID)
  m.surround({ u: 2.1, y0: 3.4, y1: 4.6, w: 0.8 }, 0.16, 0, 0.07, stone)
  m.railing(1.7, 2.5, 3.4, 1.2, 0.03, 0.09)

  // The nave, tall and blind: brick as far as the last buttress, ashlar from there on.
  m.flood = lamp(0.7, [0, 11], 11, 0.15)
  const crest = (l: number): void => { m.cornice(-0.5, l + 0.5, top - 0.45, 0.7, 0.62, stone); m.panel(-0.6, l + 0.6, top + 0.28, top + 0.45, 0.72, TILE) }
  const flank = (a: Point, z: Point, y0: number, p: Paint): number => { const l = facing(g, a, z); m.panel(0, l, y0, top, 0, p); crest(l); return l }
  flank([W, S], [26.3, S], 9, brick)
  m.panel(0, 26.3 - W, top - 1.3, top - 0.5, 0.03, stone)
  for (const u of [6.5, 14.4, 21.8]) { light(m, u - W, 12.5, 13.9, 1.05, GLASS, 0.4); m.surround({ u: u - W, y0: 12.5, y1: 13.9, w: 1.05, arch: 0.52 }, 0.22, 0, 0.06, stone, false) }
  flank([26.3, S], [37.6, S], 0, stone)
  flank([37.6, S], [37.6, 5.2], 0, stone)
  flank([37.6, 5.2], [E, 5.2], 0, stone)
  flank([E, 5.2], [E, 16.8], 0, stone)
  flank([E, 16.8], [37.6, 16.8], 0, stone)
  flank([37.6, 16.8], [37.6, N], 0, stone)
  flank([37.6, N], [W, N], 9, brick)
  flank([W, N], [W, S], 9, brick)
  const y = top + 0.4, ridge = 20.6, mid = 11
  sheet(g, [[W - 0.6, S - 0.7, y], [E + 0.6, S - 0.7, y], [31.5, mid, ridge], [1.4, mid, ridge]], TILE)
  sheet(g, [[W - 0.6, N + 0.7, y], [E + 0.6, N + 0.7, y], [31.5, mid, ridge], [1.4, mid, ridge]], TILE)
  sheet(g, [[W - 0.6, S - 0.7, y], [W - 0.6, N + 0.7, y], [1.4, mid, ridge], [1.4, mid, ridge]], TILE)
  sheet(g, [[E + 0.6, S - 0.7, y], [E + 0.6, N + 0.7, y], [31.5, mid, ridge], [31.5, mid, ridge]], TILE)
  for (const [u0, u1] of [[9.95, 11.25], [17.5, 18.75]] as const) pier(g, [u0, u1, 0.05, S], 11.2, top - 0.1, rubble, stone, brick)
  pier(g, [25.1, 26.4, 0.05, S], 4, top, stone, stone)
  for (const u of [2.7, 10.1, 17.6, 25]) pier(g, [u, u + 1.25, N, 23.6], 11.2, top - 0.1, rubble, stone, brick)

  // The double window of the chancel, with its coat of arms hung below.
  m.flood = lamp(1, [0], 14, 0.2)
  front(g, S)
  const w = 31.7, sill = 12.1, pale = paint(0xd6bc93), marble = paint(0xe3ddd0)
  light(m, w, sill, 17, 2.9, pale, 0.5, 0.02)
  m.surround({ u: w, y0: sill, y1: 17, w: 2.5, arch: 1.25 }, 0.3, 0, 0.18, stone, false)
  for (const k of [-1, 1]) {
    light(m, w + k * 0.58, sill, 16.1, 0.96, GLASS, 0.25, 0.05)
    m.arch(w + k * 0.58, 15.62, 0.48, 0.48, 0.12, 0, 0.16, pale, 8)
    m.panel(w + k * 1.1 - 0.05, w + k * 1.1 + 0.05, sill, 15.7, 0.14, pale)
  }
  m.turned(w, 0.16, sill + 0.2, [[0.15, 0], [0.12, 3.05]], marble, 8)
  m.box(w - 0.22, w + 0.22, sill, sill + 0.25, 0, 0.36, pale)
  m.box(w - 0.24, w + 0.24, 15.3, 15.6, 0, 0.36, pale)
  oval(m, w, 16.35, 0.17, 0.17, 0.03, stone, pale, 0.1, 0.1)
  m.mould(w - 1.75, w + 1.75, sill - 0.2, [[0.1, 0], [0.32, 0.08], [0.32, 0.2], [0, 0.22]], stone)
  carving(m, w, 11.2, 1.3, 1.35, 0.05, stone, 13)
  for (const k of [-1, 1]) { carving(m, w + k * 0.95, 11.35, 0.9, 0.9, 0.04, stone, 9); carving(m, w + k * 1.6, 11.6, 0.6, 0.6, 0.06, stone, 7) }

  // The flank over the little garden: its stone part is the way in.
  m.flood = lamp(1, [0], 9, 0.1)
  front(g)
  const c = 7.15, from = 1.8, to = 11.85, grey = paint(0xb99a74), dark = paint(0x8f7759), gate = paint(0x47301f, 'wood')
  m.panel(0, from, 0, 11.2, 0, brick)
  m.wall(from, to, 0, 11.2, 0.05, grey, [{ u: c, y0: 0, y1: 4.65, w: 3.1, arch: 1.55, depth: 0.7, back: gate, joinery: null }])
  m.wall(to, 26.3, 0, 11.2, 0, brick)
  for (const [u, i] of [[16.6, 0], [22.4, 1]] as const) { oval(m, u, 7, 0.38, 0.38, 0, VOID, stone, 0.3, 0.1); m.panel(u - 1.6 + i, u - 1.42 + i, 9.4, 10.3, 0.02, VOID) }
  for (let k = 0; k < 6; k += 1) m.panel(to, to + (k % 2 ? 0.5 : 0.95), 1 + k * 1.7, 2.3 + k * 1.7, 0.03, grey)
  m.box(0, 26.3, 0, 0.8, 0, 0.08, dark)
  eaves(m, 0, 26.3, 11.2, stone)
  sheet(g, [[0, 0, 11.6], [26.3, 0, 11.6], [26.3, S, 12.9], [0, S, 12.9]], TILE)
  studs(m, c, 1.55, 4.65, -0.62, IRON, 9)
  m.box(c - 0.035, c + 0.035, 0, 4.6, -0.65, -0.58, VOID)
  // Archivolt of coffers and the angel on its key.
  m.arch(c, 3.1, 1.55, 1.55, 0.78, 0.05, 0.32, stone, 16)
  for (let i = 1; i < 14; i += 1) { const a = (i / 14) * Math.PI, u = c + Math.cos(a) * 1.94, v = 3.1 + Math.sin(a) * 1.94; m.panel(u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0.335, dark) }
  carving(m, c, 5.2, 0.7, 0.8, 0.3, stone, 7)
  for (const k of [-1, 1]) {
    m.box(c + k * 1.95 - 0.4, c + k * 1.95 + 0.4, 0, 2.85, 0.05, 0.32, stone)
    m.box(c + k * 1.95 - 0.46, c + k * 1.95 + 0.46, 2.85, 3.12, 0.05, 0.44, stone)
    carving(m, c + k * 2.05, 4.95, 0.6, 0.6, 0.06, stone, 6)
    // Fluted columns in pairs, a saint between them.
    const u = c + k * 3.42, [l0, l1] = [u - 1.12, u + 1.12]
    m.box(l0, l1, 0, 1.25, 0.05, 0.85, stone)
    m.panel(u - 0.7, u + 0.7, 0.3, 0.95, 0.87, grey)
    m.box(l0 - 0.06, l1 + 0.06, 1.2, 1.4, 0.05, 0.95, stone)
    for (const o of [-0.72, 0.72]) m.column(u + o, 0.55, 1.4, 5.45, 0.21, stone, 12, 0.09)
    light(m, u, 2.7, 5.15, 0.82, dark, 0.5, 0.08)
    m.arch(u, 4.74, 0.41, 0.41, 0.1, 0.05, 0.2, stone, 8)
    figure(m, u, 2.9, 0.32, 1.85, stone)
    carving(m, u, 2.5, 0.7, 0.55, 0.1, stone, 7)
    m.box(l0, l1, 5.45, 6.15, 0.05, 0.75, stone)
    m.cornice(l0 - 0.05, l1 + 0.05, 6.05, 0.55, 0.4, stone, 0.7)
    m.box(u - 0.85, u + 0.85, 6.6, 7.2, 0.05, 0.75, stone)
    m.box(u - 0.95, u + 0.95, 7.2, 7.35, 0.05, 0.85, stone)
    figure(m, u - k * 0.1, 7.35, 0.42, 2.05, stone)
    m.cornice(c + (k < 0 ? -2.3 : 0.62), c + (k < 0 ? -0.62 : 2.3), 6.05, 0.5, 0.35, stone, 0.32)
    carving(m, c + k * 3.2, 10.3, 0.8, 0.55, 0.06, stone, 7)
  }
  m.box(c - 2.3, c + 2.3, 5.5, 6.1, 0.05, 0.34, stone)
  carving(m, c, 6.75, 0.8, 1, 0.12, stone, 10)
  light(m, c, 7.75, 9.95, 0.85, dark, 0.5, 0.08)
  m.surround({ u: c, y0: 7.75, y1: 9.95, w: 0.85, arch: 0.42 }, 0.16, 0.05, 0.14, stone, false)
  m.turned(c, 0.1, 7.3, [[0, 0], [0.22, 0.12], [0.5, 0.45], [0.5, 0.55]], stone, 8)
  figure(m, c, 7.85, 0.26, 1.85, stone)

  // The tower, two tiers of bells on a bare shaft.
  const r: Rect = [0.95, 3.6, 0.95, 4.45]
  m.flood = lamp(0.9, [0, 11.4, 18.2], 10, 0.2)
  stage(g, r, { y0: 11, y1: 18, wall: rosy, trim: rosy, crown: [0.4, 0.22] })
  stage(g, r, { y0: 18.3, y1: 22, wall: rosy, trim: rosy, arch: { y0: 18.9, y1: 21.4, w: 1.15, bell: true, frame: 0.14 }, crown: [0.45, 0.25] })
  stage(g, r, { y0: 22.4, y1: 26, wall: rosy, trim: rosy, arch: { y0: 23.2, y1: 25.1, w: 1, bell: true, frame: 0.12 }, crown: [0.6, 0.4] })
  cap(g, r, 26.45, [[-0.5, 0], [1.3, 1]], TILE, stone)
  front(g, 2.7)
  m.turned(2.27, 0, 27.3, [[0.14, 0], [0.08, 0.35], [0.24, 0.5], [0.24, 0.7], [0, 0.85]], IRON, 8)
  cross(g, 2.27, 2.7, 28, 1.6)
}

// --- Santa Ana: brick church of the Dominican nuns, its stone door and the convent round the square ------------
export function santaAna(m: Mason, plan: readonly Point[], _courts: readonly (readonly Point[])[]): void {
  const g = axes(m, plan[16]!, plan[0]!)
  const brick = paint(0xbb9b78, 'brick'), stone = paint(0xb89a74), frame = paint(0xd3c4a6, 'plaster'), pale = paint(0xc9ad87), sand = paint(0xb59468, 'tile'), azure = paint(0x8095b0, 'tile')
  const eave = 8.7, high = 12.8, T0 = 7.3, T1 = 19.2, B0 = 7.3, B1 = 17.7, c = 25
  m.flood = lamp(0.5, [0], 8)
  const church = [plan[16]!, plan[0]!, g.put(41.4, B0), plan[13]!, plan[14]!, plan[15]!], convent = plan.slice(0, 14)
  const isWest = (a: Point, z: Point): boolean => a[0] < 1 && z[0] < 1, isFront = (a: Point, z: Point): boolean => Math.abs(a[1]) < 0.3 && Math.abs(z[1]) < 0.3
  skirt(g, church, eave, brick, brick, (a, z) => isFront(a, z) || isWest(a, z) || (a[0] > 40 && z[0] > 40 && Math.min(a[1], z[1]) < 23), (l) => plain(l, 5, 6.3, 7), stone)
  nave(g, [-0.75, 41.4, B0, B1], eave, high, 15.7, brick, brick, true)
  nave(g, [T0, T1, 0.02, 24.6], eave, high, 15.7, brick, brick)
  nave(g, [-1.6, 9.5, 24.8, 29.1], eave, eave + 0.1, 10.2, brick, brick, true)
  for (const u of [23.7, 28.9, 34]) { pier(g, [u, u + 1.15, 1.7, B0], eave, 13, brick, brick); pier(g, [u - 0.6, u + 0.55, B1, 23.4], eave, 13, brick, brick) }
  // Gables with their finials: over the square, and over the avenue.
  const lean = (b: number): number => -0.0763 * b
  for (const [a, z, wide] of [[[T0, 0], [T1, 0], T1 - T0], [[lean(B1), B1], [lean(B0), B0], B1 - B0]] as const) {
    m.flood = lamp(0.75, [0], 12)
    const l = facing(g, a, z), k = l / 2
    m.panel(0, l, 0, high, 0.01, brick)
    m.quad([0, high, 0.01], [l, high, 0.01], [k, 15.6, 0.01], [k, 15.6, 0.01], brick)
    m.pediment(-0.25, l + 0.25, high + 0.05, 2.75, 0.02, 0.5, brick, brick)
    m.cornice(-0.2, 1.4, high - 0.35, 0.5, 0.45, brick)
    m.cornice(l - 1.4, l + 0.2, high - 0.35, 0.5, 0.45, brick)
    light(m, k, 9.7, 12.5, 2.05, wide > 11 ? GLASS : WOOD, LIT, 0.05, 0.4)
    m.surround({ u: k, y0: 9.7, y1: 12.5, w: 2.05, arch: 0.4 }, 0.24, 0, 0.1, frame)
    m.arch(k, 12.45, 1.5, 0.75, 0.22, 0, 0.3, brick, 8)
    for (const u of [0.35, k, l - 0.35]) finial(m, u, 0.1, u === k ? 15.7 : high + 0.6, 0.6, 0.55, stone, true)
    m.box(0, l, 5.55, 5.9, 0, 0.08, stone)
    m.box(0, l, 0, 0.95, 0, 0.12, stone)
  }
  // The low blocks at both sides of the chancel, on the avenue.
  m.flood = lamp(0.7, [0], 9)
  facing(g, [0, 0], [T0, 0])
  annex(m, T0, eave, 3.65, brick, stone, frame)
  facing(g, [lean(B0), B0], [0, 0])
  annex(m, B0, eave, 3.5, brick, stone, frame)
  const back = facing(g, [-2.22, 29.23], [lean(B1), B1])
  m.wall(0, back, 0, eave, 0, brick, [{ u: 5, y0: 5.6, y1: 6.8, w: 0.9, joinery: null }])
  m.box(0, back, 0, 0.95, 0, 0.12, stone)
  eaves(m, 0, back, eave, brick)
  for (const [u, h] of [[back - 4.2, 7], [2.4, 5.4]] as const) { m.box(u, u + 3.4, 0, h, 0, 1.3, brick); m.at(g.put(-2.22, 29.23), g.put(lean(B1), B1)); m.quad([u - 0.2, h, 1.65], [u + 3.6, h, 1.65], [u + 3.6, h + 0.75, 0], [u - 0.2, h + 0.75, 0], TILE); m.panel(u - 0.2, u + 3.6, h - 0.16, h, 1.65, brick) }

  // Eight-sided drum with a small brick shoulder on each corner, and the dome of plain and blue tiles.
  m.flood = lamp(0.6, [12.8], 7, 0.3)
  const du = (T0 + T1) / 2, db = (B0 + B1) / 2
  turns(g, du, db, 6.3, 8, (l, i) => {
    m.panel(0, l, 13, 19.8, 0, brick)
    light(m, l / 2, 17, 19.1, 1.55, i % 3 ? GLASS : WOOD, 0.35, 0.04, 0.35)
    m.surround({ u: l / 2, y0: 17, y1: 19.1, w: 1.55, arch: 0.35 }, 0.2, 0, 0.08, frame, false)
    for (const u of [0.35, l - 0.35]) m.box(u - 0.35, u + 0.35, 13, 19.6, 0, 0.12, brick)
    if (i % 2) {
      m.box(l / 2 - 1.9, l / 2 + 1.9, 12, 16.1, 0, 1.7, brick)
      m.quad([l / 2 - 2.1, 16.1, 2], [l / 2 + 2.1, 16.1, 2], [l / 2 + 2.1, 16.9, 0], [l / 2 - 2.1, 16.9, 0], TILE)
      m.panel(l / 2 - 2.1, l / 2 + 2.1, 15.9, 16.1, 2, TILE)
    }
    eaves(m, 0, l, 19.9, brick)
  })
  vault(g, du, db, 8, 20.1, [[6.75, 0], [6.1, 1.3], [4.9, 2.7], [3.2, 3.9], [1.3, 4.6], [0.6, 4.7]], sand, azure)
  front(g, db)
  m.turned(du, 0, 24.7, [[0.75, 0], [0.55, 0.3], [0.16, 2.2], [0.42, 2.4], [0.42, 2.75], [0, 3]], stone, 8)
  cross(g, du, db, 27.6, 1.7)

  // The aisle, with the stone door in its middle.
  m.flood = lamp(1, [0], 9, 0.1)
  front(g)
  m.wall(T1, 41.7, 0, eave, 0, brick, [{ u: c, y0: 0, y1: 4.5, w: 3, arch: 1.5, depth: 0.7, back: OAK, joinery: null }, { u: 37.5, y0: 2.6, y1: 4.75, w: 1.8, joinery: null, depth: 0.3 }])
  for (const u of [31.3, 37.4]) { m.panel(u - 0.55, u + 0.55, 6.65, 7.7, 0.04, VOID); m.surround({ u, y0: 6.65, y1: 7.7, w: 1.1 }, 0.17, 0, 0.09, frame, false) }
  m.railing(36.6, 38.4, 2.6, 2.15, -0.1, 0.02)
  m.surround({ u: 37.5, y0: 2.6, y1: 4.75, w: 1.8 }, 0.2, 0, 0.07, pale)
  m.box(30.7, 32, 4.75, 5.45, 0, 0.05, stone)
  m.box(T1, 41.7, 5.75, 6.05, 0, 0.07, stone)
  for (const u of [33.5, 41.3]) m.box(u - 0.42, u + 0.42, 0, 8.2, 0, 0.16, stone)
  m.box(c + 5.5, 41.8, 0, 0.95, 0, 0.2, stone)
  // The altar over the door stands before the roof, so the eave stops at both sides of it.
  eaves(m, T1, c - 3.3, eave, brick)
  eaves(m, c + 3.3, 42, eave, brick)
  sheet(g, [[T1, 0, eave + 0.4], [41.4, 0, eave + 0.4], [41.4, B0, 10.6], [T1, B0, 10.6]], TILE)
  dominican(m, c, stone, pale)
  bellGable(g, brick, stone)

  // The convent: four brick wings, the west one closing the square.
  m.flood = lamp(0.65, [0], 8)
  const isSquare = (a: Point, z: Point): boolean => a[0] > 43 && a[0] < 44 && z[0] > 43 && z[0] < 44
  skirt(g, convent, 9.8, brick, brick, (a, z) => isSquare(a, z) || (a[0] < 42 && z[0] < 47.2 && a[1] > 20), (l) => plain(l, 5.4, 6.7, 3.6), stone)
  const l = facing(g, [43.5, 0], [43.31, -18.68]), row = (y0: number, y1: number, skip = -1): Opening[] => [2.3, 5, 7.9, 10.8, 13.7, 16.5].filter((_, i) => i !== skip && i !== skip + 1).map((u) => ({ u, y0, y1, w: 1, arch: 0.12, depth: 0.2, joinery: WOOD }))
  m.flood = lamp(0.8, [0], 9)
  const D = 6.6
  for (const [y0, y1, holes] of [[0, 4.5, [...row(1.3, 3.4, 1), { u: D, y0: 0, y1: 3.4, w: 2.4, arch: 1.1, depth: 0.45, back: OAK, joinery: null }]], [4.5, 7.2, row(5.2, 6.55)], [7.2, 9.8, row(7.9, 9)]] as const) {
    if (y0) m.flood = lamp(0.8, [0], 9)
    for (const o of holes) if (o.w < 2) { m.surround({ u: o.u, y0: o.y0, y1: o.y1, w: o.w }, 0.12, 0, 0.05, frame, false); if (y0 < 7) { const h = o.y1 + 0.2; m.quad([o.u - 0.55, h, 0.04], [o.u + 0.55, h, 0.04], [o.u + 0.85, h + 0.42, 0.04], [o.u - 0.85, h + 0.42, 0.04], pale) } }
    storey(m, l, y0, y1, brick, holes)
  }
  m.box(0, D - 1.2, 0, 0.7, 0, 0.1, stone)
  m.box(D + 1.2, l, 0, 0.7, 0, 0.1, stone)
  for (const k of [-1, 1]) m.box(D + k * 1.5 - 0.3, D + k * 1.5 + 0.3, 0, 4.2, 0, 0.08, brick)
  m.arch(D, 2.3, 1.2, 1.1, 0.35, 0, 0.1, brick)
  m.box(D - 0.6, D + 0.6, 3.85, 5.5, 0, 0.16, pale)
  carving(m, D, 4.7, 0.9, 1, 0.16, stone, 10)
  m.pediment(D - 0.75, D + 0.75, 5.5, 0.4, 0, 0.35, pale, pale)
  eaves(m, 0, l, 9.8, brick)
  nave(g, [43.4, 49.7, -18.6, 6], 9.8, 9.9, 11.7, brick, brick)
  nave(g, [55, 79.4, 11.7, 22.6], 9.8, 9.9, 12.4, brick, brick, true)
  nave(g, [47.2, 53.4, 23.2, 38.2], 9.8, 9.9, 11.7, brick, brick)
}
/** A wall with openings and none of the shade a ledge would throw: this one has no ledges. */
function storey(m: Mason, l: number, y0: number, y1: number, p: Paint, holes: readonly Opening[]): void {
  if (!y0) { m.wall(0, l, y0, y1, 0, p, holes); return }
  let from = 0
  for (const o of [...holes].sort((a, b) => a.u - b.u)) {
    const a = o.u - o.w / 2, z = o.u + o.w / 2
    m.panel(from, a, y0, y1, 0, p)
    m.panel(a, z, y0, o.y0, 0, p)
    m.panel(a, z, o.y1, y1, 0, p)
    m.panel(a, z, o.y0, o.y1, 0.01, GLASS, m.random())
    m.box(o.u - 0.04, o.u + 0.04, o.y0, o.y1, 0, 0.05, WOOD)
    from = z
  }
  m.panel(from, l, y0, y1, 0, p)
}
/** Two windows, one over the other, between stone corners. */
function annex(m: Mason, l: number, y: number, u: number, brick: Paint, stone: Paint, frame: Paint): void {
  m.wall(0, l, 0, 5.55, 0, brick, [{ u, y0: 2.3, y1: 3.8, w: 1.15, arch: 0.2, depth: 0.4, joinery: null }])
  m.panel(0, l, 5.55, y, 0, brick)
  m.panel(u - 0.57, u + 0.57, 6.2, 7.6, 0.03, GLASS, 0.4)
  for (const y0 of [2.3, 6.2]) { m.surround({ u, y0, y1: y0 + 1.45, w: 1.15 }, 0.2, 0, 0.07, frame); m.railing(u - 0.57, u + 0.57, y0, 1.4, 0, 0.05) }
  m.arch(u, 7, 1.15, 1.05, 0.25, 0, 0.05, brick, 8)
  m.box(0, l, 5.55, 5.9, 0, 0.08, stone)
  m.box(0, l, 0, 0.95, 0, 0.12, stone)
  for (const e of [0.4, l - 0.4]) m.box(e - 0.4, e + 0.4, 0, 5.8, 0, 0.1, stone)
  eaves(m, 0, l, y, brick)
}
/** The door of Santa Ana: two pilasters a side on a long foot, and an altar with the saint above. */
function dominican(m: Mason, c: number, stone: Paint, pale: Paint): void {
  const d = 0.35, dusk = paint(0x9c8160), top = 7
  studs(m, c, 1.5, 4.5, -0.66, IRON, 9)
  m.box(c - 0.03, c + 0.03, 0, 4.4, -0.7, -0.62, VOID)
  m.arch(c, 3, 1.5, 1.5, 0.75, 0, d + 0.2, pale, 16)
  const rim = ellipse(c, 3, 2.2, 2.2, 24).slice(0, 13)
  for (let i = 0; i < 12; i += 1) { const [a, z] = [rim[i]!, rim[i + 1]!]; m.quad([a[0], a[1], 0.12], [z[0], z[1], 0.12], [z[0], 5.75, 0.12], [a[0], 5.75, 0.12], stone) }
  m.box(c - 0.45, c + 0.45, 5.5, 6.6, 0, d + 0.3, stone)
  carving(m, c, 6, 0.95, 1.2, d + 0.3, pale, 11)
  for (const k of [-1, 1]) {
    const [l0, l1] = k < 0 ? [c - 5.35, c - 2.3] : [c + 2.3, c + 5.35], u = (l0 + l1) / 2
    m.box(c + k * 1.9 - 0.4, c + k * 1.9 + 0.4, 0, 2.8, 0, d + 0.15, stone)
    m.box(c + k * 1.9 - 0.46, c + k * 1.9 + 0.46, 2.8, 3.1, 0, d + 0.3, stone)
    m.box(l0, l1, 0, 1.3, 0, d + 0.55, stone)
    m.panel(u - 0.95, u + 0.95, 0.4, 1, d + 0.57, pale)
    m.box(l0 - 0.1, l1 + 0.1, 1.25, 1.45, 0, d + 0.7, stone)
    m.box(l0, l1, 1.45, 5.7, 0, d, stone)
    m.box(u - 0.32, u + 0.32, 1.9, 5, d, d + 0.08, pale)
    for (const o of [2.85, 4.85]) {
      const e = c + k * o
      m.box(e - 0.4, e + 0.4, 1.45, 5, d, d + 0.26, stone)
      m.box(e - 0.26, e + 0.26, 1.6, 4.95, d, d + 0.36, pale)
      m.mould(e - 0.45, e + 0.45, 4.95, [[0.28, 0], [0.36, 0.08], [0.6, 0.55], [0.6, 0.66], [0, 0.7]], pale, d)
      carving(m, e, 5.28, 0.85, 0.5, d + 0.46, pale, 8)
      m.box(e - 0.42, e + 0.42, 5.65, 6.45, 0, d + 0.42, stone)
    }
    m.cornice(c + (k < 0 ? -5.4 : 2.4), c + (k < 0 ? -2.4 : 5.4), 6.4, 0.6, 0.5, stone, d + 0.35)
    // The arm that sweeps down from the altar, with a ball on its foot.
    const arm = bow([c - 5.2, top + 0.15], [c - 3.35, 9.7], true, 6), run = k < 0 ? arm : mirror(c, arm)
    under(m, run, top, 0.12, stone)
    ribbon(m, run, 0.2, -0.3, 0.34, pale)
    finial(m, c + k * 5, d + 0.25, top, 0.55, 0.3, pale)
    m.box(c + k * 2.85 - 0.5, c + k * 2.85 + 0.5, top, 9.9, 0, d + 0.1, stone)
    m.box(c + k * 2.85 - 0.27, c + k * 2.85 + 0.27, top + 0.3, 9.6, 0, d + 0.25, pale)
    carving(m, c + k * 2.85, 9.95, 0.8, 0.5, d + 0.2, pale, 7)
    m.box(c + k * 2.85 - 0.5, c + k * 2.85 + 0.5, 10.2, 10.8, 0, d + 0.3, stone)
    m.cornice(c + k * 2.85 - 0.55, c + k * 2.85 + 0.55, 10.7, 0.5, 0.35, stone, d + 0.3)
    finial(m, c + k * 2.85, d + 0.4, 11.25, 0.6, 0.35, pale, true)
    // Small pilasters, their scrolls and the ledge they hold.
    m.box(c + k * 1.25 - 0.27, c + k * 1.25 + 0.27, top, 9.3, 0, d + 0.3, pale)
    m.box(c + k * 1.25 - 0.36, c + k * 1.25 + 0.36, 9.3, 10.1, 0, d + 0.42, stone)
    m.ring(c + k * 1.9, top + 0.62, 0.16, 0.2, d, d + 0.18, pale)
  }
  m.box(c - 2.4, c + 2.4, 5.7, 6.4, 0, d + 0.2, stone)
  m.cornice(c - 2.45, c + 2.45, 6.4, 0.55, 0.45, stone, d + 0.15)
  m.box(c - 3.35, c + 3.35, top - 0.1, 10.3, 0, d - 0.1, stone)
  m.box(c - 2.2, c + 2.2, top, top + 0.25, 0, d + 0.25, stone)
  light(m, c, top + 0.35, 9.55, 1.75, dusk, 0.5, d + 0.02, 0.25)
  figure(m, c - 0.15, top + 0.4, d + 0.2, 1.7, pale)
  figure(m, c + 0.45, top + 0.4, d + 0.2, 1.15, pale)
  m.cornice(c - 1.65, c + 1.65, 9.95, 0.35, 0.3, stone, d + 0.15)
  for (const o of [-1.2, 0, 1.2]) m.turned(c + o, d + 0.3, 10.3, [[0.1, 0], [0.2, 0.12], [0.2, 0.24], [0, 0.4]], pale, 7)
  const crown = [...bow([c - 2.35, 10.9], [c - 1.1, 11.6], true, 3), ...bow([c - 1.1, 11.6], [c, 12.1], false, 4).slice(1)], whole = [...crown, ...mirror(c, crown).slice(1)]
  under(m, [[c - 3.35, 10.8], ...whole, [c + 3.35, 10.8]], 10.2, d - 0.1, stone)
  ribbon(m, whole, 0.45, -0.4, d + 0.5, stone)
  finial(m, c, d + 0.2, 12.05, 0.7, 0.35, pale, true)
}
/** The nuns' bells: a wall with two arches that looks along the square, under a curved white cap. */
function bellGable(g: Ground, brick: Paint, stone: Paint): void {
  const m = g.m, r: Rect = [37.4, 38.7, 0.8, 4.6], eave = 13.6
  m.flood = lamp(0.9, [8], 8, 0.4)
  m.slab([g.put(r[0], r[2]), g.put(r[1], r[2]), g.put(r[1], r[3]), g.put(r[0], r[3])], eave + 0.42, TILE)
  faces(g, r, (l, side) => {
    const holes = side % 2 ? [l * 0.29, l * 0.71].map((u): Opening => ({ u, y0: 11.4, y1: 13, w: 0.85, arch: 0.42, depth: 0.45, back: VOID, joinery: null })) : []
    m.wall(0, l, 8.4, eave, 0, brick, holes)
    for (const o of holes) bell(m, o.u, -0.3, o.y0 + 0.55, 0.27)
    eaves(m, -0.2, l + 0.2, eave, brick, TILE, 0.4)
    if (!(side % 2)) return
    const half: Point[] = [[0.35, eave + 0.7], ...bow([0.75, eave + 0.8], [l / 2 - 0.55, eave + 1.7], true, 3), [l / 2 - 0.4, eave + 2.2], [l / 2, eave + 2.35]], line = [...half, ...mirror(l / 2, half).slice(1)]
    under(m, line, eave + 0.2, -0.3, WHITE)
    ribbon(m, line, 0.14, -0.66, -0.2, WHITE)
    for (const u of [0.35, l - 0.35]) finial(m, u, -0.4, eave + 0.35, 0.42, 0.45, stone, true)
  })
  cross(g, 38.05, 2.7, eave + 2.35, 1.5)
}
