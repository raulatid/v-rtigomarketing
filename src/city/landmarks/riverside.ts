/**
 * Along the Segura: its walls and promenades, the weir, the mills under the old
 * bridge, the giant sardine and every crossing from the motorway to La Fica.
 * Bridges have few walls, so most of this is said in the city's own metres.
 */
import { WATER_LEVEL } from '../format'
import { type Flood, type Mason, type Paint, paint, type Point } from './mason'

type Spot = readonly [number, number, number]
type Four<T> = readonly [T, T, T, T]

const STEEL = paint(0xe3e8ec, 'plaster'), CONCRETE = paint(0xb1aca0, 'plaster'), GREY_STEEL = paint(0x93a6b5, 'plaster')
const MASONRY = paint(0xa89a82), COPING = paint(0xcfc2a6), ROCK = paint(0x8d8069, 'plaster'), EARTH = paint(0x9c8b6c, 'plaster')
const IRON = paint(0x15181b, 'iron'), BARS = paint(0x15181b, 'rail'), WHITE_BARS = paint(0x8d959a, 'rail'), BLUE = paint(0x1f3f94, 'plaster')
const LED = paint(0xb9cdf2, 'glow'), WARM = paint(0xffcf94, 'glow'), STRIP = paint(0x1f6dff, 'glow')
/** The lamps under the bridges are white, those of the promenades yellow. */
const COOL: Flood = { colour: [0.5, 0.56, 0.68], from: [-1], reach: 11 }, HIGH: Flood = { colour: [0.54, 0.6, 0.71], from: [0], reach: 26 }
const FOOTLIGHT: Flood = { colour: [0.27, 0.215, 0.15], from: [WATER_LEVEL + 0.6], reach: 3 }

// --- Solids in the city's own metres -----------------------------------------------------

const less = (a: Spot, b: Spot): Spot => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Spot, b: Spot): Spot => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Spot): Spot => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const between = (a: Spot, b: Spot, t: number): Spot => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** Four corners, anticlockwise from outside, each face with the floodlights before it. */
function lay(m: Mason, corners: Four<Spot>, p: Paint, shade: number | Four<number> = 1, normals?: Four<Spot>): void {
  const [a, b, c, d] = corners, n = unit(cross(less(c, a), less(d, b))), h = Math.hypot(n[0], n[2]), flat = h < 1e-4
  const dx = flat ? 0 : n[0] / h, dz = flat ? 1 : n[2] / h
  m.at([a[0], a[2]], [a[0] + dz, a[2] - dx])
  const turn = (x: number, y: number, z: number): Spot => [x * dz - z * dx, y, x * dx + z * dz]
  const local = (q: Spot): Spot => turn(q[0] - a[0], q[1], q[2] - a[2]), [i, j, k, l] = normals ?? [n, n, n, n]
  m.quad(local(a), local(b), local(c), local(d), p, 0.5, shade, [turn(...i), turn(...j), turn(...k), turn(...l)])
}
/** The same four, turned if need be so that they look away from a point inside. */
function away(corners: Four<Spot>, inside: Spot): Four<Spot> {
  const [a, b, c, d] = corners, n = cross(less(c, a), less(d, b)), o = less(between(a, c, 0.5), inside)
  return n[0] * o[0] + n[1] * o[1] + n[2] * o[2] < 0 ? [d, c, b, a] : corners
}
/** Ground underfoot: a normal that leans keeps the snow on it in patches, as on the pavements. */
const TRODDEN: Four<Spot> = [[0.55, 0.63, 0.55], [0.55, 0.63, 0.55], [0.55, 0.63, 0.55], [0.55, 0.63, 0.55]]
/** The two directions square to a line: level, and up. */
function square(along: Spot): readonly [Spot, Spot] {
  const side = unit(cross(along, Math.abs(along[1]) > 0.97 ? [1, 0, 0] : [0, 1, 0]))
  return [side, cross(side, along)]
}
const aside = (c: Spot, side: Spot, up: Spot, s: number, u: number): Spot => [c[0] + side[0] * s + up[0] * u, c[1] + side[1] * s + up[1] * u, c[2] + side[2] * s + up[2] * u]

function tube(m: Mason, path: readonly Spot[], radius: (t: number) => number, p: Paint, sides = 8): void {
  let side: Spot | undefined
  const rings = path.map((c, i) => {
    const way = unit(less(path[Math.min(i + 1, path.length - 1)]!, path[Math.max(i - 1, 0)]!)), r = radius(i / (path.length - 1))
    // Carried on from the ring before, or it would twist where the path turns upright.
    if (side) { const d = side[0] * way[0] + side[1] * way[1] + side[2] * way[2]; side = unit(aside(side, way, way, -d, 0)) } else side = square(way)[0]
    const across = side, up = cross(across, way)
    return Array.from({ length: sides + 1 }, (_, k) => {
      const a = (k / sides) * Math.PI * 2
      return [aside(c, across, up, Math.cos(a) * r, Math.sin(a) * r), aside([0, 0, 0], across, up, Math.cos(a), Math.sin(a))] as const
    })
  })
  for (let i = 0; i + 1 < rings.length; i += 1) for (let k = 0; k < sides; k += 1) {
    const [a, b, c, d] = [rings[i]![k + 1]!, rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![k + 1]!]
    lay(m, [a[0], b[0], c[0], d[0]], p, 1, [a[1], b[1], c[1], d[1]])
  }
}
/** Twelve centimetres, where the real ones have seven: any thinner, `Mason` only tells of them from the next bank, and from the air the bridges lose their harps. */
const CABLE = 0.06
const cable = (m: Mason, a: Spot, b: Spot, p: Paint, r = CABLE): void => tube(m, [a, b], () => r, p, 3)
/** One cable in three is there from across the city: enough to read the harp. All of them together, thinner than a pixel, would weave a pattern of dots: the rest wait for 270 metres. */
function harp(m: Mason, i: number, a: Spot, b: Spot): void {
  const { least } = m
  m.across = i % 3 === 1
  if (!m.across) m.least = 1
  cable(m, a, b, STEEL)
  m.across = false
  m.least = least
}
/** A bar of `w` across by `h` deep, without its ends unless they show. */
function bar(m: Mason, a: Spot, b: Spot, w: number, h: number, p: Paint, shade = 1, ends = false): void {
  const [side, up] = square(unit(less(b, a)))
  const ring = (c: Spot): Spot[] => [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([s, u]) => aside(c, side, up, (s! * w) / 2, (u! * h) / 2))
  const from = ring(a), to = ring(b)
  for (let k = 0; k < 4; k += 1) { const j = (k + 1) % 4; lay(m, [from[j]!, from[k]!, to[k]!, to[j]!], p, shade) }
  if (ends) for (const [ring, other] of [[from, b], [to, a]] as const) lay(m, away([ring[0]!, ring[1]!, ring[2]!, ring[3]!], other), p, shade)
}
/** `Mason.box` closed behind as well, for what can be walked round. */
function block(m: Mason, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, p: Paint): void {
  m.box(u0, u1, y0, y1, d0, d1, p)
  m.quad([u1, y0, d0], [u0, y0, d0], [u0, y1, d0], [u1, y1, d0], p)
}
/** A small turned piece that grows out of a surface, along `axis`. */
function boss(m: Mason, c: Spot, axis: Spot, profile: readonly Point[], p: Paint, sides = 16): void {
  const [side, up] = square(axis)
  const put = ([r, h]: Point, k: number): Spot => { const a = (k / sides) * Math.PI * 2; return aside(aside(c, side, up, Math.cos(a) * r, Math.sin(a) * r), axis, up, h, 0) }
  for (let i = 0; i + 1 < profile.length; i += 1) for (let k = 0; k < sides; k += 1) lay(m, away([put(profile[i]!, k), put(profile[i]!, k + 1), put(profile[i + 1]!, k + 1), put(profile[i + 1]!, k)], aside(c, axis, up, -1, 0)), p)
}
function bead(m: Mason, [x, y, z]: Spot, r: number, p: Paint): void {
  m.at([x, z], [x + 1, z])
  m.turned(0, 0, y - r, [[0, 0], [r, r], [0, r * 2]], p, 4)
}

// --- Where everything crosses ------------------------------------------------------------

/** Its axis, north end first, and half its width. */
interface Span { from: Point; to: Point; half: number }
const CABALLERO: Span = { from: [-60.82, 197.13], to: [-74.87, 250.19], half: 6.45 }
const NUEVO: Span = { from: [165.7, 315.0], to: [147.74, 367.16], half: 5.4 }
const HOSPITAL_WEST: Span = { from: [590.47, 285.35], to: [602.5, 340.0], half: 6.2 }
const HOSPITAL_OLD: Span = { from: [607.53, 281.45], to: [619.32, 334.96], half: 5.7 }
const HOSPITAL_EAST: Span = { from: [624.69, 277.46], to: [637.2, 332.3], half: 6.2 }
const VISTABELLA: Span = { from: [929.6, 209.5], to: [942.22, 265.78], half: 5.2 }
const FICA: Span = { from: [1256.49, 151.3], to: [1264.47, 204.1], half: 12.1 }
const MOTORWAY: Span = { from: [-764.6, 575.6], to: [-750.6, 606], half: 13 }
const BARRIOMAR: Span = { from: [-736.4, 562.7], to: [-724.8, 592.8], half: 2.2 }
const SPANS = [CABALLERO, NUEVO, HOSPITAL_WEST, HOSPITAL_OLD, HOSPITAL_EAST, VISTABELLA, FICA, MOTORWAY, BARRIOMAR]
/** The footbridge of the Malecón, south end first: it bends round the mast. */
const MALECON: readonly Point[] = [
  [-399.4, 247.4], [-398.7, 244.3], [-398.2, 241.2], [-397.9, 236.8], [-398, 232.4], [-398.6, 228.1], [-399.5, 223.8], [-400.9, 219.6],
  [-402.7, 215.6], [-404.8, 211.8], [-407.4, 208.2], [-410.2, 204.9], [-413.4, 201.8], [-417, 199],
]
/** Crest of the weir, north end first. Above it the river stands higher. */
export const WEIR: readonly Point[] = [[-399.1, 186], [-402, 191], [-402.8, 198], [-401.5, 205], [-398.8, 212], [-394.5, 219], [-390.4, 224.4], [-387.5, 228.4]]
export const UPPER_WATER = WATER_LEVEL + 1.35

type Place = (u: number, y: number, d: number) => Spot
/** Metres along the axis from its north end, up, and off to the west. */
function along({ from, to }: Span): readonly [number, Place] {
  const l = Math.hypot(to[0] - from[0], to[1] - from[1]), tx = (to[0] - from[0]) / l, tz = (to[1] - from[1]) / l
  return [l, (u, y, d) => [from[0] + tx * u - tz * d, y, from[1] + tz * u + tx * d]]
}
const ground = ([x, , z]: Spot): Point => [x, z]
/** Both faces, left end first as seen from the water. */
function faces(span: Span, half = span.half): readonly (readonly [Point, Point])[] {
  const [l, at] = along(span)
  return [[ground(at(0, 0, half)), ground(at(l, 0, half))], [ground(at(l, 0, -half)), ground(at(0, 0, -half))]]
}
/** What the packed city's own deck leaves uncovered of the real one. */
function shoulders(m: Mason, span: Span, inner: number, p: Paint): void {
  const [l, at] = along(span)
  for (const s of [-1, 1]) {
    lay(m, away([at(0, 0, s * inner), at(l, 0, s * inner), at(l, 0, s * span.half), at(0, 0, s * span.half)], at(l / 2, -1, 0)), p, 1, TRODDEN)
  }
}
export function crossed(x: number, z: number): boolean {
  return MALECON.some((p, i) => i > 0 && offLine(x, z, MALECON[i - 1]!, p) < 2.9)
    || SPANS.some(({ from, to, half }) => {
      const l = Math.hypot(to[0] - from[0], to[1] - from[1]), tx = (to[0] - from[0]) / l, tz = (to[1] - from[1]) / l, u = (x - from[0]) * tx + (z - from[1]) * tz
      return u > -9 && u < l + 9 && Math.abs((z - from[1]) * tx - (x - from[0]) * tz) < half + 0.2
    })
}
function offLine(x: number, z: number, a: Point, b: Point): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
}

// --- Bridges ---------------------------------------------------------------------------------

/** The white rounded flank that the road bridges of the seventies were given, with its leaning rail. */
function flank(m: Mason, a: Point, b: Point, bay: number, deep: number): number {
  const l = m.at(a, b), n = Math.max(1, Math.round(l / bay)), step = l / n, turns = 7, out = 0.62
  m.flood = COOL
  const shell = (u0: number, u1: number, grow: number): void => {
    for (let k = 0; k < turns; k += 1) {
      const edge = (i: number): readonly [number, number, Spot] => {
        const t = -Math.PI / 2 + (i / turns) * Math.PI
        return [-deep / 2 - 0.02 + (Math.sin(t) * deep * grow) / 2, Math.cos(t) * out * grow, [0, Math.sin(t), Math.cos(t)]]
      }
      const [y0, d0, n0] = edge(k), [y1, d1, n1] = edge(k + 1)
      m.quad([u0, y0, d0], [u1, y0, d0], [u1, y1, d1], [u0, y1, d1], STEEL, 0.5, 1, [n0, n0, n1, n1])
    }
  }
  shell(0, l, 1)
  for (let i = 0; i <= n; i += 1) {
    const u = i * step
    shell(u - 0.11, u + 0.11, 1.09)
    m.quad([u - 0.07, -0.05, 0.3], [u + 0.07, -0.05, 0.3], [u + 0.05, 1.1, 0.52], [u - 0.05, 1.1, 0.52], STEEL)
    if (i === n) break
    m.quad([u, 0.1, 0.24], [u + step, 0.1, 0.24], [u + step, 1.02, 0.46], [u, 1.02, 0.46], WHITE_BARS)
  }
  m.block(0, l, 1.03, 1.16, 0.4, 0.55, STEEL)
  m.block(0, l, 0.02, 0.1, 0.16, 0.27, STEEL)
  m.panel(0, l, -0.1, -0.03, 0.4, LED)
  return l
}
function soffit(m: Mason, span: Span, deep: number, haunch = 0): void {
  const [l, at] = along(span), steps = haunch ? 10 : 1, w = span.half - 0.1
  m.flood = COOL
  const low = (u: number): number => -deep - haunch * (2 * (u / l) - 1) ** 2
  for (let i = 0; i < steps; i += 1) {
    const u0 = (i * l) / steps, u1 = ((i + 1) * l) / steps
    lay(m, away([at(u0, low(u0), w), at(u0, low(u0), -w), at(u1, low(u1), -w), at(u1, low(u1), w)], at(u0, 0, 0)), CONCRETE, 0.55)
    if (haunch) for (const s of [-1, 1]) {
      lay(m, away([at(u0, low(u0), s * w), at(u1, low(u1), s * w), at(u1, 0.2 - deep, s * w), at(u0, 0.2 - deep, s * w)], at(u0, 0, 0)), CONCRETE, 0.8)
    }
  }
}
/** White masts with two arms, and the baskets the town hall fills with poinsettias. */
function mast(m: Mason, foot: Spot, lean: Spot, baskets: boolean): void {
  const top = aside(foot, lean, [0, 1, 0], 0.7, 8.2)
  m.flood = COOL
  tube(m, [foot, top], (t) => 0.09 - 0.04 * t, STEEL, 6)
  for (const [t, reach] of [[0.72, 1.5], [0.97, -1.6]] as const) {
    const root = between(foot, top, t), tip = aside(root, lean, [0, 1, 0], -reach, 0.28)
    bar(m, root, tip, 0.05, 0.06, STEEL)
    m.at([tip[0], tip[2]], [tip[0] + 1, tip[2]])
    m.turned(0, 0, tip[1] - 0.34, [[0.2, 0], [0.22, 0.05], [0.07, 0.34], [0, 0.34]], STEEL, 7)
    bead(m, [tip[0], tip[1] - 0.36, tip[2]], 0.16, WARM)
  }
  if (!baskets) return
  const at = between(foot, top, 0.31)
  m.at([at[0], at[2]], [at[0] + 1, at[2]])
  m.turned(0, 0, at[1] - 0.3, [[0.16, 0], [0.4, 0.26], [0.44, 0.3]], paint(0x35513a, 'plaster'), 9)
  m.turned(0, 0, at[1], [[0.42, -0.06], [0.56, 0.1], [0.5, 0.3], [0.3, 0.5], [0, 0.56]], paint(0xb3121f, 'plaster'), 14, 0.24)
}

/** The Puente Miguel Caballero: a white beam on one row of round legs. */
function caballero(m: Mason): void {
  const [l, at] = along(CABALLERO)
  for (const [a, b] of faces(CABALLERO)) flank(m, a, b, 6.8, 1.35)
  soffit(m, CABALLERO, 1.3)
  for (const s of [-1, 1]) for (const u of [0.13, 0.38, 0.63, 0.88]) mast(m, at(u * l, -0.2, s * (CABALLERO.half + 0.62)), unit(less(at(0, 0, s), at(0, 0, 0))), true)
  const pier = l * 0.45
  bar(m, at(pier, -1.55, -5.6), at(pier, -1.55, 5.6), 1.1, 0.5, CONCRETE)
  for (const d of [-4.6, -1.6, 1.6, 4.6]) {
    const [x, , z] = at(pier, 0, d)
    m.at([x, z], [x + 1, z])
    m.flood = FOOTLIGHT
    m.turned(0, 0, WATER_LEVEL - 0.6, [[0.42, 0], [0.42, 3.95]], CONCRETE, 12)
  }
}
/** La Fica: five lanes in one leap, thicker towards its ends. */
function fica(m: Mason): void {
  const [l, at] = along(FICA)
  for (const [a, b] of faces(FICA)) flank(m, a, b, 4.1, 1.5)
  soffit(m, FICA, 1.45, 1.3)
  for (const s of [-1, 1]) for (const u of [0.17, 0.5, 0.83]) mast(m, at(u * l, 0, s * (FICA.half - 0.4)), unit(less(at(0, 0, s), at(0, 0, 0))), false)
}

/** The Puente Nuevo of 1903: the road between two parabolic trusses, and a walk hung outside each. */
function nuevo(m: Mason): void {
  const [l, at] = along(NUEVO), lane = 3.05, end = 2.6, n = 16, step = (l - 2 * end) / n, p = GREY_STEEL
  m.flood = HIGH
  shoulders(m, NUEVO, 2.2, paint(0x9c9488, 'plaster'))
  const top = (i: number): number => 2.05 + 4.75 * (1 - (2 * (i / n) - 1) ** 2)
  for (const s of [-1, 1]) {
    const node = (i: number, y: number, out = 0): Spot => at(end + i * step, y, s * (lane + out))
    bar(m, node(0, -0.25), node(n, -0.25), 0.42, 0.7, p)
    for (let i = 0; i < n; i += 1) {
      bar(m, node(i, top(i)), node(i + 1, top(i + 1)), 0.52, 0.42, p)
      // Two flat bars crossing in the middle panels; towards the ends, the one that pulls.
      if (i < n - 1 && i > 0) bar(m, node(i, 0.1, 0.09), node(i + 1, top(i + 1) - 0.2, 0.09), 0.05, 0.17, p)
      if (i > 0) bar(m, node(i, top(i) - 0.2, -0.09), node(i + 1, 0.1, -0.09), 0.05, 0.17, p)
    }
    for (let i = 0; i <= n; i += 1) {
      const h = top(i)
      if (i === 0 || i === n) { bar(m, node(i, -0.6), node(i, h + 0.2), 0.62, 0.5, p); continue }
      // Laced columns: two flanges and a zigzag.
      for (const o of [-0.17, 0.17]) bar(m, node(i, 0, o), node(i, h - 0.1, o), 0.09, 0.14, p)
      for (let y = 0.15, k = 0; y < h - 0.5; y += 0.5, k += 1) bar(m, node(i, y, k % 2 ? 0.15 : -0.15), node(i, y + 0.5, k % 2 ? -0.15 : 0.15), 0.03, 0.05, p)
      bar(m, at(end + i * step, -0.72, 0), at(end + i * step, -0.5, s * NUEVO.half), 0.18, 0.3, p, 0.7)
    }
    // The outer walk's edge, with its railing of cast iron.
    bar(m, at(0, -0.2, s * NUEVO.half), at(l, -0.2, s * NUEVO.half), 0.12, 0.38, p)
    bar(m, at(0, 1.08, s * (NUEVO.half - 0.05)), at(l, 1.08, s * (NUEVO.half - 0.05)), 0.09, 0.06, p)
    const rail = s * (NUEVO.half - 0.05)
    lay(m, away([at(0, 0.06, rail), at(l, 0.06, rail), at(l, 1.06, rail), at(0, 1.06, rail)], at(l / 2, 0.5, 0)), paint(0x5d6a73, 'rail'))
    for (let i = 0; i <= n; i += 1) {
      const post = at((i * l) / n, 0, s * (NUEVO.half - 0.05))
      bar(m, post, [post[0], 1.14, post[2]], 0.09, 0.09, p)
      if (i % 2) bead(m, at((i * l) / n, -0.05, s * (NUEVO.half + 0.1)), 0.09, LED)
    }
  }
  // Overhead, where the trusses are tall enough to be tied together.
  for (let i = 4; i <= n - 4; i += 1) {
    const u = end + i * step, y = top(i) - 0.05
    for (const drop of [0, 0.42]) bar(m, at(u, y - drop, -lane), at(u, y - drop, lane), 0.1, 0.09, p)
    for (let k = 0; k < 8; k += 1) bar(m, at(u, y - (k % 2 ? 0.42 : 0), mix(-lane, lane, k / 8)), at(u, y - (k % 2 ? 0 : 0.42), mix(-lane, lane, (k + 1) / 8)), 0.04, 0.05, p)
    if (i === n - 4) break
    const next = top(i + 1) - 0.05
    bar(m, at(u, y, -lane), at(u + step, next, lane), 0.05, 0.05, p)
    bar(m, at(u, y, lane), at(u + step, next, -lane), 0.05, 0.05, p)
  }
  for (const u of [4.6, l - 4.6]) for (const s of [-1, 1]) {
    const [x, , z] = at(u, 0, s * lane)
    m.at([x, z], [x + 1, z])
    m.flood = FOOTLIGHT
    m.turned(0, 0, WATER_LEVEL - 0.6, [[1.05, 0], [1.05, 4.25], [1.25, 4.35], [1.25, 4.7], [0, 4.7]], MASONRY, 14)
  }
}

/** Calatrava's two road decks either side of the old one, their arches leaning out over the water. */
function hospital(m: Mason): void {
  for (const [span, s] of [[HOSPITAL_WEST, 1], [HOSPITAL_EAST, -1]] as const) {
    // Between its banks; the arch stands a few metres farther back.
    const [l, at] = along(span), w = span.half, steps = 9, from = 5.8, to = l - 6.8
    m.flood = COOL
    const belly = (k: number): readonly [number, number] => { const x = -1 + (2 * k) / steps; return [x * w, -0.42 - 1.25 * Math.sqrt(1 - x * x)] }
    for (let k = 0; k < steps; k += 1) {
      const [d0, y0] = belly(k), [d1, y1] = belly(k + 1)
      lay(m, away([at(from, y0, d0), at(to, y0, d0), at(to, y1, d1), at(from, y1, d1)], at(l / 2, 0, 0)), STEEL, 0.8)
    }
    for (const side of [-w, w]) lay(m, away([at(from, -0.42, side), at(to, -0.42, side), at(to, 0.14, side), at(from, 0.14, side)], at(l / 2, 0, 0)), STEEL)
    // The arch: a tube in a plane tilted 52 degrees, its feet on the outer edge.
    m.flood = HIGH
    const arch = (t: number): Spot => { const k = 4 * t * (1 - t); return at(l * t, 0.25 + 8.2 * k, s * (w + 0.55 + 6.2 * k)) }
    tube(m, Array.from({ length: 33 }, (_, i) => arch(i / 32)), (t) => 0.36 + 0.1 * (2 * t - 1) ** 2, STEEL, 9)
    const pairs = 38
    for (let i = 0; i < pairs; i += 1) {
      const t = 0.035 + (0.93 * i) / (pairs - 1), edge = at(l * t, 0.1, s * (w + 0.95)), head = arch(0.5 + (t - 0.5) * 0.9)
      // Each pair hangs from a white fin that also holds a lamp.
      bar(m, at(l * t, -0.32, s * (w - 0.4)), at(l * t, 0.06, s * (w + 1.05)), 0.24, 0.2, STEEL)
      for (const o of [-0.16, 0.16]) harp(m, i, [edge[0], edge[1], edge[2]], [head[0] + o, head[1], head[2] + o])
      if (i % 2 === 0) bead(m, at(l * t, 0.16, s * (w + 0.45)), 0.09, LED)
    }
    for (const side of [-1, 1]) rails(m, [at(from, 0, side * (w - 0.15)), at(to, 0, side * (w - 0.15))], 3, STEEL, 0)
  }
  const [l, at] = along(HOSPITAL_OLD)
  m.flood = COOL
  shoulders(m, HOSPITAL_OLD, 2.15, paint(0x9d978b, 'plaster'))
  soffit(m, HOSPITAL_OLD, 1.1)
  for (const [a, b] of faces(HOSPITAL_OLD)) {
    const long = m.at(a, b)
    m.panel(0, long, -1.1, 0.12, 0, CONCRETE)
    m.box(0, long, -0.25, 0.12, 0, 0.18, CONCRETE)
    m.railing(0, long, 0.12, 0.95, -0.1, -0.1, WHITE_BARS)
    m.box(0, long, 1.05, 1.13, -0.16, -0.04, STEEL)
  }
  for (const u of [l * 0.33, l * 0.68]) {
    m.flood = FOOTLIGHT
    bar(m, at(u, -1.4, -5.2), at(u, -1.4, 5.2), 1.2, 0.7, CONCRETE, 0.8)
    bar(m, at(u, WATER_LEVEL - 0.5, 0), at(u, -1.7, 0), 2.6, 1, CONCRETE)
  }
}
/** Posts and level bars along a line: the rail of the modern bridges. `lean` is how far its head stands off to the left of the way. */
function rails(m: Mason, path: readonly Spot[], bars: number, p: Paint, lean: number, every = 2): void {
  for (let i = 0; i + 1 < path.length; i += 1) {
    const a = path[i]!, b = path[i + 1]!, [side] = square(unit(less(b, a))), l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / every))
    const raised = (c: Spot, h: number): Spot => aside(c, side, [0, 1, 0], -lean * h, h)
    bar(m, raised(a, 1.08), raised(b, 1.08), 0.13, 0.11, p)
    for (let k = 1; k <= bars; k += 1) bar(m, raised(a, (k * 0.98) / (bars + 1)), raised(b, (k * 0.98) / (bars + 1)), 0.03, 0.03, p)
    for (let k = 0; k < n; k += 1) { const foot = between(a, b, k / n); bar(m, foot, raised(foot, 1.08), 0.05, 0.13, p) }
  }
}

/** The Jorge Manrique footbridge: one arch over the middle and a harp of cables to each edge. */
function vistabella(m: Mason): void {
  const [l, at] = along(VISTABELLA), n = 26
  const half = (t: number): number => 2.75 + 2.45 * Math.abs(2 * t - 1) ** 2.2
  const edge = (t: number, s: number, y: number, out = 0): Spot => at(l * t, y, s * (half(t) + out))
  m.flood = COOL
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i += 1) {
      const t0 = i / n, t1 = (i + 1) / n
      lay(m, away([at(l * t0, 0, s * 2.15), at(l * t1, 0, s * 2.15), edge(t1, s, 0), edge(t0, s, 0)], at(l * t0, -1, 0)), paint(0x59616a, 'plaster'), 1, TRODDEN)
      bar(m, edge(t0, s, -0.12), edge(t1, s, -0.12), 0.3, 0.3, STEEL)
      // The deck is a lattice of tubes on a single lower chord.
      bar(m, edge(t0, s, -0.2), at(l * (t0 + t1) / 2, -1.15, 0), 0.09, 0.09, STEEL, 0.8)
      bar(m, at(l * (t0 + t1) / 2, -1.15, 0), edge(t1, s, -0.2), 0.09, 0.09, STEEL, 0.8)
    }
    rails(m, Array.from({ length: 14 }, (_, i) => edge(i / 13, s, 0, -0.05)), 2, STEEL, s * 0.3, 2)
    // Its wings of broken white tile.
    for (const t of [0, 1]) {
      const a = edge(t, s, 0, -0.2), way = t ? 1 : -1
      const [x, , z] = at(t * l - way * 5, 0, s * (half(t) - 0.5)), b: Spot = [x, 0, z]
      for (const [y0, y1, w] of [[-1.5, 0.05, 1.5], [0.05, 1.05, 0.55]] as const) bar(m, [a[0], (y0 + y1) / 2, a[2]], [b[0], (y0 * 0.45 + y1) / 2, b[2]], w, y1 - y0, STEEL, 1, true)
    }
  }
  bar(m, at(0.5, -1.15, 0), at(l - 0.5, -1.15, 0), 0.26, 0.26, STEEL, 0.8)
  lay(m, away([at(0, -0.3, 2.7), at(0, -0.3, -2.7), at(l, -0.3, -2.7), at(l, -0.3, 2.7)], at(l / 2, 0, 0)), STEEL, 0.4)
  // Its feet stand a little to either side of the middle, so that the way through stays open.
  m.flood = HIGH
  // Of six sides, like the mast of the Malecón: with more, each is under twenty centimetres, and from afar the bridge would lose its arch.
  const arch = (t: number): Spot => at(l * (0.03 + 0.94 * t), -0.4 + 10.1 * Math.sin(Math.PI * t) ** 0.92, 2.75 * Math.cos(Math.PI * t))
  tube(m, Array.from({ length: 31 }, (_, i) => arch(i / 30)), (t) => 0.23 + 0.06 * (2 * t - 1) ** 2, STEEL, 6)
  const hangers = 42
  for (let i = 0; i < hangers; i += 1) {
    const t = 0.06 + (0.88 * i) / (hangers - 1)
    for (const s of [-1, 1]) harp(m, i, edge(t, s, 0.02), arch(0.5 + (t - 0.5) * 0.86))
    if (i % 4 === 0) for (const s of [-1, 1]) bead(m, edge(t, s, 0.1, 0.05), 0.08, LED)
  }
}

/** Two beams side by side for the motorway, and the footbridge that keeps it company. */
function west(m: Mason): void {
  for (const [a, b] of faces(MOTORWAY)) {
    const l = m.at(a, b)
    m.flood = COOL
    m.panel(0, l, -1.6, 0, 0, CONCRETE, 0.5, 0.7)
    m.box(0, l, -0.3, 0.75, -0.35, 0.12, CONCRETE)
    m.box(0, l, 0.95, 1.05, -0.2, -0.1, GREY_STEEL)
    for (let u = 1; u < l; u += 2.5) m.box(u - 0.05, u + 0.05, 0.75, 0.95, -0.2, -0.1, GREY_STEEL)
  }
  soffit(m, MOTORWAY, 1.6)
  const [l, at] = along(BARRIOMAR)
  for (const s of [-1, 1]) {
    bar(m, at(0, -0.4, s * 2.2), at(l, -0.4, s * 2.2), 0.3, 0.8, GREY_STEEL)
    rails(m, [at(0, 0, s * 2.2), at(l, 0, s * 2.2)], 4, GREY_STEEL, 0)
  }
  soffit(m, BARRIOMAR, 0.8)
}

/** Where the mast of the Malecón's footbridge stands. */
export const MAST: Spot = [-414, UPPER_WATER + 0.7, 235.3]
/** Manterola's footbridge: a curved deck hung from one mast that stands on its own islet. */
function malecon(m: Mason): void {
  const foot = MAST, n = 30
  const line = resample(MALECON, n + 1)
  // Left of the way, going north, is where the mast is.
  const edge = (i: number, side: number, y: number): Spot => {
    const a = line[Math.max(0, i - 1)]!, b = line[Math.min(n, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [line[i]![0] + ((b[1] - a[1]) / l) * side, y, line[i]![1] - ((b[0] - a[0]) / l) * side]
  }
  m.flood = COOL
  const section = [[-2.62, 0.06], [-2.75, -0.1], [-1.5, -0.62], [1.5, -0.62], [2.75, -0.1], [2.62, 0.06]] as const
  for (let i = 0; i < n; i += 1) {
    const core = edge(i, 0, -0.2)
    for (let k = 0; k + 1 < section.length; k += 1) {
      const [d0, y0] = section[k]!, [d1, y1] = section[k + 1]!
      lay(m, away([edge(i, d0, y0), edge(i, d1, y1), edge(i + 1, d1, y1), edge(i + 1, d0, y0)], core), STEEL, k === 2 ? 0.6 : 0.95)
    }
    for (const s of [-1, 1]) lay(m, away([edge(i, s * 2.15, 0.02), edge(i + 1, s * 2.15, 0.02), edge(i + 1, s * 2.62, 0.06), edge(i, s * 2.62, 0.06)], core), STEEL)
  }
  for (const s of [-1, 1]) rails(m, Array.from({ length: n + 1 }, (_, i) => edge(i, s * 2.5, 0.04)), 4, BLUE, s * -0.32, 1.9)
  // The mast: a cigar of steel cut near its head, where a needle carries on. Few sides, for faces wide enough to be told from anywhere.
  m.flood = { colour: [0.85, 0.92, 1.05], from: [UPPER_WATER], reach: 30 }
  m.at([foot[0], foot[2]], [foot[0] + 1, foot[2]])
  m.turned(0, 0, foot[1] - 0.6, [[1.3, 0], [1.3, 0.7], [0.62, 0.72], [0.66, 9], [0.6, 17], [0.48, 24.2], [0.12, 24.25], [0.12, 24.7], [0.5, 24.75], [0.34, 27.4], [0.05, 30.4], [0, 30.5]], STEEL, 10)
  const head = foot[1] + 13.6
  for (let i = 0; i < n; i += 1) {
    const t = Math.abs((2 * (i + 0.5)) / n - 1), a = edge(i, -2.72, -0.06)
    harp(m, i, between(a, edge(i + 1, -2.72, -0.06), 0.5), [foot[0] + 0.45, head + 7.6 * t, foot[2] + (i < n / 2 ? 0.3 : -0.3)])
    if (i % 2 === 0) bead(m, edge(i, -2.95, -0.22), 0.1, LED)
  }
  for (let i = 0; i < 15; i += 1) {
    const t = i / 14
    harp(m, i, [mix(-430.5, -424, t), UPPER_WATER + 1.4, mix(238.5, 250, t)], [foot[0] - 0.5, head + 0.3 + 7.4 * (1 - Math.abs(2 * t - 1)), foot[2] + 0.2])
  }
  islet(m)
}
const resample = (line: readonly Point[], count: number): Point[] => {
  const at = [0]
  for (let i = 1; i < line.length; i += 1) at.push(at[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]))
  return Array.from({ length: count }, (_, k) => {
    const s = (at[at.length - 1]! * k) / (count - 1)
    let i = 1
    while (i < line.length - 1 && at[i]! < s) i += 1
    const t = (s - at[i - 1]!) / (at[i]! - at[i - 1]!)
    return [mix(line[i - 1]![0], line[i]![0], t), mix(line[i - 1]![1], line[i]![1], t)]
  })
}
/** The heap of rocks in the upper water that keeps the mast's feet dry. */
function islet(m: Mason): void {
  const sides = 22, rings = [[1.12, -0.5], [1, 0.25], [0.72, 0.95], [0.36, 1.25], [0, 1.4]] as const
  m.flood = { colour: [0.3, 0.34, 0.42], from: [UPPER_WATER], reach: 4 }
  const spots = rings.map(([r, h]) => Array.from({ length: sides }, (_, k): Spot => {
    const a = (k / sides) * Math.PI * 2, rough = r * (0.86 + 0.26 * m.random()), x = Math.cos(a) * 16.5 * rough, z = Math.sin(a) * 8.6 * rough
    return [-424 + x * 0.87 - z * 0.49, UPPER_WATER + h * (0.8 + 0.5 * m.random()), 243.5 - x * 0.49 - z * 0.87]
  }))
  for (let i = 0; i + 1 < rings.length; i += 1) for (let k = 0; k < sides; k += 1) {
    const j = (k + 1) % sides
    lay(m, [spots[i]![k]!, spots[i]![j]!, spots[i + 1]![j]!, spots[i + 1]![k]!], ROCK, 0.6 + 0.4 * m.random())
  }
}

// --- On the banks and in the water -----------------------------------------------------------

/** The mills' long front on the river: outlets at the water, small windows over them, a terrace on top. */
function mills(m: Mason): void {
  const plaster = paint(0xbb8f62, 'plaster'), old = paint(0x8a7a62), trim = paint(0xc2ab86), red = paint(0xa8101c, 'plaster')
  const l = m.at([-112.6, 239.7], [-208.9, 214.8]), n = 23, bay = l / n, sill = -2.7
  m.flood = { colour: [0.6, 0.48, 0.34], from: [WATER_LEVEL], reach: 5.5 }
  const bays = Array.from({ length: n }, (_, i) => (i + 0.5) * bay)
  m.wall(0, l, WATER_LEVEL - 0.5, sill, 0.28, old, bays.map((u, i) => ({ u, y0: WATER_LEVEL - 0.45, y1: i % 4 === 1 ? -3.05 : -3.5, w: i % 4 === 1 ? 2.1 : 1.05, arch: i % 4 === 1 ? 1.05 : 0.5, depth: 1.1, back: paint(0x0b0c0d, 'plaster'), joinery: null })))
  m.box(0, l, sill, sill + 0.16, 0, 0.42, trim)
  const windows = bays.map((u) => ({ u, y0: -1.95, y1: -0.95, w: 0.86, depth: 0.3, joinery: paint(0x4d3a26, 'wood') }))
  m.wall(0, l, sill + 0.16, -0.38, 0, plaster, windows)
  for (const o of windows) m.surround(o, 0.1, 0, 0.05, trim)
  for (let i = 0; i <= n; i += 1) {
    const u = Math.min(l - 0.2, Math.max(0.2, i * bay))
    m.box(u - 0.2, u + 0.2, sill + 0.16, -0.75, 0, 0.12, trim)
    m.box(u - 0.2, u + 0.2, -0.75, -0.38, 0, 0.34, trim)
  }
  m.cornice(0, l, -0.38, 0.42, 0.48, trim)
  m.railing(0, l, 0.06, 0.92, 0.2, 0.2, BARS)
  m.box(0, l, 0.97, 1.03, 0.16, 0.24, IRON)
  for (const u of bays) {
    m.box(u - 0.75, u + 0.75, 0.08, 0.3, 0.22, 0.44, paint(0x6d4a32, 'plaster'))
    m.turned(u, 0.34, 0.28, [[0.5, 0], [0.62, 0.12], [0.4, 0.34], [0, 0.4]], red, 9, 0.25, 0.4)
  }
  for (let i = 2; i < n; i += 5) { m.box(i * bay - 0.14, i * bay + 0.14, -0.62, -0.5, 0.34, 0.62, IRON); m.panel(i * bay - 0.12, i * bay + 0.12, -0.63, -0.52, 0.63, LED) }
}

/** What is left of the Molino de los Álamos, by the weir. */
function ruin(m: Mason): void {
  const stone = paint(0xa98c64), plan: readonly Point[] = [[-385.6, 233.8], [-387.5, 228.4], [-384.8, 224.3], [-375.1, 222.8], [-369.5, 225.1]]
  m.flood = { colour: [0.58, 0.44, 0.29], from: [WATER_LEVEL, 0], reach: 5 }
  // Seen from the water, so from the far end back.
  for (let i = plan.length - 1; i > 0; i -= 1) {
    const l = m.at(plan[i]!, plan[i - 1]!), hole = l > 8 ? [{ u: l * 0.42, y0: -0.9, y1: 0.35, w: 1.3, depth: 0.8, back: paint(0x14110d, 'plaster'), joinery: null }] : []
    m.wall(0, l, WATER_LEVEL - 0.5, 1.25, 0.12, stone, hole)
    for (let u = 0; u < l; u += 1.05) m.box(u, Math.min(l, u + 1.05), 1.25, 1.35 + m.random() * 0.75, -0.7, 0.12, stone)
    m.panel(0, l, 0, 1.3, -0.7, stone, 0.5, 0.7)
  }
}

/** The monument to the Burial of the Sardine: a head, a fin and a tail, twenty metres of fish between them. */
function sardine(m: Mason): void {
  const bronze = paint(0x75796c, 'plaster'), dark = paint(0x2d322d, 'plaster'), y = WATER_LEVEL, sides = 20
  m.flood = { colour: [0.62, 0.66, 0.68], from: [y], reach: 5 }
  // Nose to the west. Metres from it, height of the middle, half height, half width.
  const ribs = [[0, 1.72, 0.62, 0.3], [0.25, 1.68, 0.82, 0.55], [0.8, 1.55, 1.02, 0.82], [1.7, 1.3, 1.16, 0.98], [2.8, 0.98, 1.16, 1], [4, 0.58, 1.04, 0.9], [5.4, 0.08, 0.88, 0.76], [6.9, -0.48, 0.72, 0.58], [8.4, -1.08, 0.56, 0.42]] as const
  const rib = (t: number): readonly [number, number, number] => {
    const i = Math.max(1, ribs.findIndex((r) => r[0] >= t)), a = ribs[i - 1]!, b = ribs[i]!, f = (t - a[0]) / (b[0] - a[0])
    return [mix(a[1], b[1], f), mix(a[2], b[2], f), mix(a[3], b[3], f)]
  }
  /** On its skin or just off it: `a` turns from the south flank over the back to the north one. */
  const skin = (t: number, a: number, off = 0): Spot => { const [h, tall, wide] = rib(t); return [-189.4 + t * 0.99, y + h + Math.sin(a) * (tall + off), 198.9 + t * 0.13 + Math.cos(a) * (wide + off)] }
  // Flattened, so that the wet back gathers only a little snow.
  const out = (t: number, a: number): Spot => { const [, tall, wide] = rib(t); return unit([-0.05, (Math.sin(a) / tall) * 0.6, Math.cos(a) / wide]) }
  const turn = (k: number): number => (k / sides) * Math.PI * 2
  for (let i = 0; i + 1 < ribs.length; i += 1) for (let k = 0; k < sides; k += 1) {
    const t = ribs[i]![0], u = ribs[i + 1]![0], a = turn(k), b = turn(k + 1)
    lay(m, [skin(t, a), skin(u, a), skin(u, b), skin(t, b)], bronze, 1, [out(t, a), out(u, a), out(u, b), out(t, b)])
  }
  // A blunt front split from top to bottom, with folds that run back over the forehead.
  const lip: Spot = [-189.44, y + 1.72, 198.9], inside: Spot = [-188, y + 1.7, 199]
  for (let k = 0; k < sides; k += 1) lay(m, away([skin(0, turn(k)), skin(0, turn(k + 1)), lip, lip], inside), bronze, 0.8)
  tube(m, Array.from({ length: 13 }, (_, k) => skin(0.03, (k / 12) * Math.PI * 2, -0.05)), () => 0.075, bronze, 5)
  lay(m, away([[-189.47, y + 1.2, 198.84], [-189.47, y + 1.2, 198.96], [-189.47, y + 2.24, 198.98], [-189.47, y + 2.24, 198.82]], inside), dark)
  for (const o of [-0.95, -0.5, 0.5, 0.95]) tube(m, [0.1, 0.5, 1, 1.6, 2.2].map((t) => skin(t, Math.PI / 2 + o * (0.7 + t * 0.12), 0.01)), (t) => 0.06 * (1 - t * 0.8), bronze, 5)
  for (const s of [0, 1]) {
    // `f` counts from the belly up on either flank.
    const f = (a: number): number => (s ? Math.PI - a : a)
    boss(m, skin(1.55, f(0.3), -0.05), out(1.55, f(0.3)), [[0.66, 0], [0.62, 0.09], [0.55, 0.1], [0.5, 0.05], [0.42, 0.06], [0.38, 0.14], [0.3, 0.16], [0.24, 0.1]], bronze, 20)
    boss(m, skin(1.55, f(0.3), -0.05), out(1.55, f(0.3)), [[0.25, 0.09], [0, 0.14]], dark, 14)
    for (const [t, r] of [[2.75, 0.075], [3.1, 0.06]] as const) tube(m, Array.from({ length: 9 }, (_, k) => { const a = -0.6 + k * 0.24; return skin(t - 0.4 * (a - 0.35) ** 2, f(a), 0.01) }), () => r, bronze, 6)
  }
  // Scales, each row tucked under the one before it.
  const across = 13, wide = (Math.PI + 1) / across, w = wide / 2
  for (let row = 0; row < 13; row += 1) for (let k = 0; k < across; k += 1) {
    const t = 3.25 + row * 0.38, a = -0.5 + (k + (row % 2 ? 1 : 0.5)) * wide, n = out(t, a)
    if (skin(t, a)[1] < y - 0.1) continue
    const face = (c: Four<Spot>, shade: Four<number>): void => lay(m, [skin(...c[0]), skin(...c[1]), skin(...c[2]), skin(...c[3])], bronze, shade, [n, n, n, n])
    face([[t, a - w, 0.01], [t + 0.34, a - w * 0.92, 0.06], [t + 0.34, a + w * 0.92, 0.06], [t, a + w, 0.01]], [0.35, 1.1, 1.1, 0.35])
    face([[t + 0.34, a - w * 0.92, 0.06], [t + 0.5, a - w * 0.4, 0.075], [t + 0.5, a + w * 0.4, 0.075], [t + 0.34, a + w * 0.92, 0.06]], [1.1, 1.25, 1.25, 1.1])
  }
  const fin = (points: readonly Spot[], thick: number): void => {
    for (let i = 1; i + 1 < points.length; i += 1) for (const s of [-1, 1]) {
      const f = [points[0]!, points[i]!, points[i + 1]!].map((q): Spot => [q[0], q[1], q[2] + s * thick])
      lay(m, away([f[0]!, f[1]!, f[2]!, f[2]!], points[i]!), bronze)
    }
  }
  fin([[-176.4, y - 0.1, 200.5], [-175.4, y - 0.1, 200.6], [-175.1, y + 0.62, 200.65]], 0.05)
  fin([[-167.6, y + 0.35, 202], [-172.4, y - 0.15, 201.2], [-170.4, y + 0.45, 201.5], [-168.9, y + 1.25, 201.7], [-167.8, y + 2.2, 201.95], [-166.9, y + 3.25, 202.15], [-167, y + 1.9, 202.1], [-167.4, y + 0.85, 202]], 0.09)
  fin([[-167.6, y + 0.35, 202], [-167.4, y + 0.85, 202], [-166.6, y + 0.45, 202.1], [-166.5, y - 0.15, 202.1], [-172.4, y - 0.15, 201.2]], 0.09)
  for (let k = 0; k < 6; k += 1) cable(m, [-171.4 + k * 0.6, y - 0.1, 201.35 + k * 0.1], [-169.4 + k * 0.45, y + 0.95 + k * 0.42, 201.65 + k * 0.08], bronze, 0.1)
}

/** A boat on the water: gives back its own metres, from the middle of it. */
function boat(m: Mason, x: number, z: number, yaw: number, l: number, w: number, h: number): Place {
  const hull = paint(0xdfe3e4, 'plaster'), wood = paint(0x7a5a3a, 'wood')
  const c = Math.cos(yaw), s = Math.sin(yaw), at: Place = (u, y, d) => [x + c * u - s * d, WATER_LEVEL + y, z + s * u + c * d]
  const half = (t: number): number => (w / 2) * Math.min(1, 1.5 * Math.sqrt(1 - t) + 0.02) * (t < 0.1 ? 0.8 : 1)
  m.flood = { colour: [0.2, 0.18, 0.15], from: [WATER_LEVEL], reach: 3 }
  for (let i = 0; i < 8; i += 1) {
    const t0 = i / 8, t1 = (i + 1) / 8, u0 = (t0 - 0.5) * l, u1 = (t1 - 0.5) * l
    for (const side of [-1, 1]) {
      lay(m, away([at(u0, -0.15, side * half(t0) * 0.7), at(u1, -0.15, side * half(t1) * 0.7), at(u1, h + 0.12 * t1, side * half(t1)), at(u0, h + 0.12 * t0, side * half(t0))], at(0, 0.3, 0)), hull)
    }
    lay(m, away([at(u0, h * 0.45, half(t0)), at(u1, h * 0.45, half(t1)), at(u1, h * 0.45, -half(t1)), at(u0, h * 0.45, -half(t0))], at(0, -1, 0)), wood, 0.7)
  }
  lay(m, [at(-l / 2, -0.15, -half(0)), at(-l / 2, -0.15, half(0)), at(-l / 2, h, half(0)), at(-l / 2, h, -half(0))], hull)
  return at
}
/** The one with an awning that takes people for a turn. */
function ferry(m: Mason): void {
  const at = boat(m, -104, 242.6, 2.05, 12, 3.3, 0.85)
  for (const s of [-1, 1]) for (const u of [-5, -2, 1, 3.4]) bar(m, at(u, 0.8, s * 1.4), at(u, 2.7, s * 1.4), 0.06, 0.06, STEEL)
  bar(m, at(-5.4, 2.78, 0), at(3.8, 2.78, 0), 3.3, 0.14, STEEL)
  for (const u of [-3.5, 0, 2.6]) bead(m, at(u, 2.6, 0), 0.09, WARM)
}

/** From the old bridge down: what the opening view looks at. */
export function riverside(m: Mason): void {
  caballero(m)
  mills(m)
  sardine(m)
  ferry(m)
}
/** From the old bridge up, which that view has behind it: a mesh apart, so that it is not drawn there. */
export function upstream(m: Mason): void {
  malecon(m)
  ruin(m)
}
/** The crossings farther off, each a mesh of its own so that the ones behind the eye are not drawn. */
export const CROSSINGS: readonly ((m: Mason) => void)[] = [nuevo, hospital, vistabella, fica, west]

// --- The walls that hold the river --------------------------------------------------------------

/** The middle of the row of boats tied under the south wall. */
const MOORING: Point = [-323.25, 214.75]
/** One stretch of bank: where its walls go, spots for what grows at the water's edge, and the foot and head of each pillar of the wall. */
export interface Shore { draw(m: Mason): void; reeds: readonly Spot[]; pillars: readonly (readonly [Spot, Spot])[] }

const bend = (x: number, knots: readonly Point[]): number => {
  const i = knots.findIndex((k) => k[0] > x)
  if (i <= 0) return knots[i < 0 ? knots.length - 1 : 0]![1]
  const [a, b] = [knots[i - 1]!, knots[i]!]
  return mix(a[1], b[1], (x - a[0]) / (b[0] - a[0]))
}
/** How wide the lower walk is: none where the wall drops straight into the water. With the bank below it, half as wide again, it ends at the water's edge of the map (`BANK` in build_city.py). */
const WALK = {
  north: [[-600, 0], [-560, 2], [-440, 2], [-421, 0], [-372, 0], [-345, 2.8], [-262, 2.8], [-250, 4.5], [1335, 4.5], [1370, 0]] as readonly Point[],
  south: [[-88, 0], [-60, 3.2], [1335, 3.2], [1370, 0]] as readonly Point[],
}
/** Heads of the flights that go down to the lower walk. */
const STAIRS: readonly Point[] = [[-320.7, 169.3], [-158.2, 173.2], [-9.9, 220.5], [99.4, 281.9], [364.8, 339.5], [518.3, 303.8], [873.6, 225.9], [1200.1, 160.5]]

export function shores(ring: readonly Point[], isDeck: (x: number, z: number) => boolean): Shore[] {
  // Round the water with it on the right hand of `Mason`: out of the wall is into the river.
  let area = 0
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]!; area += a[0] * b[1] - b[0] * a[1] })
  const loop = (area > 0 ? ring : [...ring].reverse()).filter((p, i, all) => { const q = all[(i + 1) % all.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05 })
  const points: Point[] = []
  loop.forEach((a, i) => {
    const b = loop[(i + 1) % loop.length]!, l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = isMills(a, b) ? 1 : Math.max(1, Math.round(l / (Math.abs((a[0] + b[0]) / 2) < 700 ? 6.4 : 9))), cuts: number[] = []
    const over = (u: number): boolean => isDeck(mix(a[0], b[0], u / l), mix(a[1], b[1], u / l))
    // A joint just outside each edge of a bridge, so that no railing crosses its mouth.
    if (!isMills(a, b)) for (let u = 0; u < l; u += 0.4) {
      const next = Math.min(l, u + 0.4), wetNow = over(u)
      if (wetNow === over(next)) continue
      let dry = wetNow ? next : u, wet = wetNow ? u : next
      for (let k = 0; k < 6; k += 1) { const mid = (dry + wet) / 2; if (over(mid)) wet = mid; else dry = mid }
      cuts.push(dry)
    }
    const joints = Array.from({ length: n }, (_, k) => (k * l) / n).filter((u) => u === 0 || cuts.every((c) => Math.abs(c - u) > 3))
    for (const u of [...joints, ...cuts.filter((c) => c > 0.3 && c < l - 0.3)].sort((p, q) => p - q)) points.push([mix(a[0], b[0], u / l), mix(a[1], b[1], u / l)])
  })
  const count = points.length
  const way = (i: number): Point => { const a = points[i % count]!, b = points[(i + 1) % count]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }
  const rows = points.map((p, i) => {
    const a = way(i + count - 1), b = way(i), l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1, n: Point = [(a[0] + b[0]) / l, (a[1] + b[1]) / l]
    const reach = 1 / Math.max(0.6, n[0] * a[0] + n[1] * a[1]), upper = p[0] < -400 || (p[0] < -384 && p[1] > 229), level = upper ? UPPER_WATER : WATER_LEVEL
    const walk = bend(p[0], n[1] > 0 ? WALK.north : WALK.south)
    const put = (d: number, y: number): Spot => [p[0] + n[0] * d * reach, y, p[1] + n[1] * d * reach]
    return { p, walk, level, put, lean: walk > 0.3 ? 0.75 : 0.95 }
  })
  const off = ({ p }: Row): number => Math.hypot(p[0] - MOORING[0], p[1] - MOORING[1]), quay = rows.reduce((best, row, i) => (off(row) < off(rows[best]!) ? i : best), 0)
  const moored = off(rows[quay]!) < 9, out: Shore[] = []
  for (let from = 0; from < count; from += 40) {
    const to = Math.min(count, from + 40), reeds: Spot[] = []
    for (let i = from; i < to; i += 1) {
      const { p, walk, level, put } = rows[i]!
      if (walk < 1.5 || p[0] < -380) continue
      for (let k = 0; k < 3; k += 1) if (Math.sin(i * 12.9 + k * 78.2) > -0.25) reeds.push(put(0.75 + walk + 0.7, level + 0.35))
    }
    const pillars = rows.slice(from, to).map(({ level, walk, lean, put }) => { const y = level + (walk > 0.3 ? 0.85 : 0.1); return [put(lean + 0.1, y), put(0.22, -0.15)] as const })
    out.push({ reeds, pillars, draw: (m) => {
      for (let i = from; i < to; i += 1) piece(m, rows[i]!, rows[(i + 1) % count]!, i, isDeck)
      if (moored && quay >= from && quay < to) for (let i = -5; i <= 5; i += 1) boat(m, MOORING[0] + i * 2.75, MOORING[1] - i * 0.49, -0.9 + m.random() * 0.25, 3.3, 1.35, 0.5)
    } })
  }
  return out
}
const isMills = (a: Point, b: Point): boolean => Math.hypot(b[0] - a[0], b[1] - a[1]) > 90 && Math.abs(a[0] + b[0] + 321.5) < 4 && a[1] > 200

interface Row { p: Point; walk: number; level: number; lean: number; put(d: number, y: number): Spot }
function piece(m: Mason, a: Row, b: Row, i: number, isDeck: (x: number, z: number) => boolean): void {
  // The edge of the map is not a bank.
  if ((a.p[0] > 1371 && b.p[0] > 1371) || isMills(a.p, b.p)) return
  const x = (a.p[0] + b.p[0]) / 2, z = (a.p[1] + b.p[1]) / 2, lit = i % 2 === 0, under = isDeck(x, z)
  m.flood = FOOTLIGHT
  const glow = (near: boolean): number => near ? 1 : 0.4
  const foot = (r: Row): number => r.level + (r.walk > 0.3 ? 0.85 : -0.5), mid = (r: Row): number => foot(r) * 0.5
  for (const [top, low, dim] of [[(): number => (under ? -0.3 : -0.02), mid, 1], [mid, foot, 0.8]] as const) {
    const at = (r: Row, y: number): Spot => r.put((r.lean * y) / foot(r), y)
    lay(m, [at(a, low(a)), at(b, low(b)), at(b, top(b)), at(a, top(a))], MASONRY, [glow(lit) * dim, glow(!lit) * dim, glow(!lit), glow(lit)])
  }
  if (a.walk > 0.05 || b.walk > 0.05) {
    const below = a.put(0, foot(a) - 3)
    lay(m, away([a.put(a.lean, foot(a)), a.put(a.lean + a.walk, foot(a) - 0.05), b.put(b.lean + b.walk, foot(b) - 0.05), b.put(b.lean, foot(b))], below), EARTH, 1, TRODDEN)
    lay(m, away([a.put(a.lean + a.walk, foot(a) - 0.05), a.put(a.lean + a.walk * 1.5, a.level - 0.4), b.put(b.lean + b.walk * 1.5, b.level - 0.4), b.put(b.lean + b.walk, foot(b) - 0.05)], below), ROCK, 0.6)
  }
  if (lit) bead(m, a.put(a.lean * 0.75 + 0.1, a.level + 1.6), 0.11, WARM)
  const l = m.at(a.p, b.p), ruined = x > -389 && x < -368 && z > 219
  if (!ruined && !under) {
    m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
    block(m, 0, l, -0.02, 0.26, -0.36, 0.12, COPING)
    m.panel(0.3, l - 0.3, 0.26, 1.06, -0.1, BARS)
    m.box(0.3, l - 0.3, 1.05, 1.11, -0.15, -0.05, IRON)
  }
  // At every joint, those at the ends of the bridges included.
  if (!ruined && !isDeck(a.p[0], a.p[1])) {
    m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
    block(m, -0.33, 0.33, 0, 1.16, -0.46, 0.2, COPING)
    block(m, -0.41, 0.41, 1.16, 1.28, -0.54, 0.28, COPING)
    if (Math.abs(a.p[0]) < 700) m.turned(0, -0.13, 1.28, [[0.1, 0], [0.24, 0.12], [0.25, 0.28], [0.12, 0.42], [0, 0.46]], COPING, 9)
  }
  // Strips of blue light down the wall opposite the Malecón.
  if (a.p[0] > -372 && a.p[0] < -268 && z > 200 && i % 2 === 0) {
    const s = l * 0.5
    m.quad([s, WATER_LEVEL + 0.2, 1], [s + 0.09, WATER_LEVEL + 0.2, 1], [s + 0.5, -0.5, 0.2], [s + 0.41, -0.5, 0.2], STRIP)
  }
  for (const [sx, sz] of STAIRS) if (Math.hypot(sx - x, sz - z) < l / 2 + 2 && Math.abs(sx - x) <= Math.abs(b.p[0] - a.p[0]) / 2) flight(m, l, a.level + 0.85)
}
/** Steps down along the wall. */
function flight(m: Mason, l: number, low: number): void {
  const n = 20, run = Math.min(0.31, l / n)
  m.flood = FOOTLIGHT
  for (let i = 0; i < n; i += 1) m.box(i * run, (i + 1) * run, low - 0.1, mix(-0.18, low, i / n), 0.05, 2.05, COPING, 0.9)
  m.quad([0, 0, 2], [n * run, low + 0.2, 2], [n * run, low + 1.15, 2], [0, 0.95, 2], BARS)
}

/** The kerb of a pond, and the little bridges over it. */
export function pond(m: Mason, ring: readonly Point[], decks: readonly (readonly Point[])[]): void {
  m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
  let area = 0
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]!; area += a[0] * b[1] - b[0] * a[1] })
  const loop = area > 0 ? ring : [...ring].reverse()
  loop.forEach((a, i) => {
    const l = m.at(a, loop[(i + 1) % loop.length]!)
    m.panel(0, l, -0.9, 0, 0, MASONRY, 0.5, 0.7)
    m.box(0, l, 0, 0.14, -0.4, 0.06, COPING)
  })
  for (const deck of decks) for (let i = 0; i + 1 < deck.length; i += 1) {
    const a = deck[i]!, b = deck[i + 1]!
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 6) continue
    const wood = paint(0x6b4f34, 'wood')
    bar(m, [a[0], -0.14, a[1]], [b[0], -0.14, b[1]], 0.16, 0.3, wood)
    rails(m, [[a[0], 0, a[1]], [b[0], 0, b[1]]], 2, wood, 0)
  }
}
