/** The fountains, each on its own basin, the one of the flower stalls and the column of Santa Catalina. */
import { GREAT_TREE } from '../season'
import { basinOf, byTheCross, inGlorieta } from '../spouts'
import { type Flood, IRON, type Mason, paint, type Paint, type Point, sides } from './mason'

const STONE = paint(0xcbbfa6), WATER = paint(0x1d3a44, 'glass')
/** Where the map and the aerial photograph have them. */
const FLOWERS: Point = [-405.5, -27.6], COLUMN: Point = [-372.2, -64]

/**
 * What goes round a centre from one heading to another. Every face stands in a
 * frame of its own, so the lamps light them all alike. `profile` is (radius,
 * height) from the bottom; a flat one measures to the middle of its faces.
 * `cap` tilts what lies level, to keep the snow from hiding all of it.
 */
export function sweep(m: Mason, [cx, cz]: Point, from: number, to: number, n: number, profile: readonly Point[], p: Paint, smooth = true, shade = 1, tone = 0.5, cap = 1): void {
  const half = (to - from) / n / 2, s = smooth ? Math.sin(half) : Math.tan(half), c = smooth ? Math.cos(half) : 1
  for (let k = 0; k < n; k += 1) {
    const a = from + (2 * k + 1) * half
    m.at([cx, cz], [cx + Math.sin(a), cz - Math.cos(a)])
    for (let i = 0; i + 1 < profile.length; i += 1) {
      const [r0, y0] = profile[i]!, [r1, y1] = profile[i + 1]!, l = Math.hypot(r1 - r0, y1 - y0) || 1
      const rise = (r0 - r1) / l, bare = rise > cap, ny = bare ? cap : rise, out = bare ? Math.sqrt(1 - cap * cap) : (y1 - y0) / l
      const left = [-Math.sin(half) * out, ny, Math.cos(half) * out] as const, right = [Math.sin(half) * out, ny, Math.cos(half) * out] as const
      m.quad([-r0 * s, y0, r0 * c], [r0 * s, y0, r0 * c], [r1 * s, y1, r1 * c], [-r1 * s, y1, r1 * c], p, tone, shade, smooth || bare ? [left, right, right, left] : undefined)
    }
  }
}

export function fountains(m: Mason, basins: readonly (readonly Point[])[]): void {
  for (const ring of basins) {
    // The round one of the Glorieta has a basin of its own (`glorieta.ts`).
    const [x0, z0] = ring[0]!
    if (Math.hypot(x0 + 148.7, z0 - 132.4) < 4) continue
    m.flood = { colour: [0.85, 0.75, 0.62], from: [0], reach: 4 }
    for (const [a, b] of sides(ring)) {
      const l = m.at(a, b)
      m.block(-0.04, l + 0.04, 0, 0.5, -0.34, 0, STONE)
      m.block(-0.08, l + 0.08, 0.5, 0.6, -0.42, 0.08, STONE)
    }
    m.slab(ring, 0.42, WATER)
    const { cx, cz, far, near, angle } = basinOf(ring)
    // Long basins get a row of jets; round ones, a cup in the middle. The water itself is not carved: `jets.ts`.
    if (inGlorieta(cx, cz) || far > near * 1.7 || Math.hypot(cx - GREAT_TREE.x, cz - GREAT_TREE.z) < 14) continue
    m.at([cx, cz], [cx + Math.cos(angle), cz + Math.sin(angle)])
    if (byTheCross(cx, cz)) { cross(m); continue }
    m.turned(0, 0, 0.3, [[0.5, 0], [0.34, 0.4], [0.3, 1], [Math.min(1.7, near * 0.42), 1.5], [Math.min(1.8, near * 0.45), 1.62], [0, 1.55]], STONE, 18)
  }
}
/** Blocks of white stone in the shape of the city's cross, two arms to each side, in the pool by the footbridge. */
function cross(m: Mason): void {
  const white = paint(0xdedcd6, 'plaster')
  m.at([-437, 200], [-436.2, 199.4])
  m.flood = { colour: [0.6, 0.58, 0.52], from: [0], reach: 5 }
  const block = (u0: number, u1: number, y0: number, y1: number): void => { m.box(u0, u1, y0, y1, -0.24, 0.24, white); m.quad([u1, y0, -0.24], [u0, y0, -0.24], [u0, y1, -0.24], [u1, y1, -0.24], white) }
  block(-0.24, 0.24, 0.3, 2.9)
  block(-0.62, 0.62, 2.1, 2.5)
  block(-0.8, 0.8, 1.25, 1.7)
}

const ROUND = Math.PI * 2

// --- Plaza de las Flores: two low yellow bowls inside a ring of petunias -------------------------------------
export function flowerFountain(m: Mason): void {
  const cream = paint(0xe9d2a2, 'plaster'), apricot = paint(0xd8a672, 'plaster'), yellow = paint(0xeccb66, 'plaster'), clay = paint(0xb4553a, 'brick'), seam = paint(0x8f4835, 'plaster')
  const pool = paint(0xb89a4c, 'glass'), foam = paint(0xcfe0e6, 'plaster')
  const round = (profile: readonly Point[], p: Paint, n = 28, cap = 0.6): void => sweep(m, FLOWERS, 0, ROUND, n, profile, p, true, 1, 0.3, cap)
  const lamps: Flood = { colour: [0.6, 0.45, 0.27], from: [0, 0.6, 1.1], reach: 6 }
  m.flood = { ...lamps, colour: [0.2, 0.14, 0.08] }
  // Clay tiles underfoot, not all of them under the snow.
  round([[4.15, 0.03], [2.6, 0.035]], clay)
  for (const r of [3, 3.4, 3.8]) round([[r + 0.02, 0.045], [r, 0.045]], seam, 28, 0.45)
  round([[4.2, 0], [4.2, 0.04], [4.12, 0.045]], paint(0xa49c8e), 28, 0.4)
  // The wall one sits on.
  m.flood = lamps
  round([[2.6, 0], [2.6, 0.07], [2.54, 0.1], [2.54, 0.33]], apricot)
  round([[2.54, 0.33], [2.63, 0.4], [2.6, 0.5], [2.52, 0.545], [2.4, 0.55], [2.4, 0.45]], cream)
  petunias(m)
  // The basin, and the bowl that stands in it with its ribbed lip.
  round([[2.02, 0.42], [2.02, 0.6], [1.95, 0.635], [1.86, 0.62], [1.84, 0.5]], yellow)
  round([[1.86, 0.555], [0.8, 0.556]], pool, 24, 0.5)
  round([[0.9, 0.5], [0.98, 0.72], [1.16, 0.94], [1.29, 1.02], [1.31, 1.09], [1.26, 1.14], [1.16, 1.145], [1.14, 1.09]], yellow)
  round([[1.16, 1.115], [0.4, 1.116]], pool, 24, 0.5)
  round([[0.4, 1.08], [0.42, 1.18], [0.56, 1.24], [0.6, 1.29], [0.59, 1.35], [0.53, 1.37], [0.5, 1.33]], yellow, 24)
  round([[0.53, 1.345], [0, 1.346]], pool, 16, 0.5)
  const facing = (a: number): void => { m.at(FLOWERS, [FLOWERS[0] + Math.sin(a), FLOWERS[1] - Math.cos(a)]) }
  for (let k = 0; k < 38; k += 1) {
    facing((k / 38) * ROUND)
    m.box(-0.05, 0.05, 1.0, 1.115, 1.27, 1.345, yellow)
    if (k % 2) continue
    // Threads of water from the lip.
    const w = 0.012 + m.random() * 0.02
    m.quad([-w, 0.56, 1.44], [w, 0.56, 1.44], [w, 1.02, 1.36], [-w, 1.02, 1.36], foam)
  }
  // The umbrella of water on top.
  for (let k = 0; k < 18; k += 1) {
    facing((k / 18) * ROUND)
    const path = [[0.02, 1.35], [0.07, 1.68], [0.2, 1.79], [0.32, 1.7], [0.39, 1.38]] as const
    for (let i = 0; i + 1 < path.length; i += 1) {
      const [r0, y0] = path[i]!, [r1, y1] = path[i + 1]!, w0 = 0.008 + r0 * 0.05, w1 = 0.008 + r1 * 0.05, sky = [0, 0.3, 0.95] as const
      m.quad([-w0, y0, r0], [w0, y0, r0], [w1, y1, r1], [-w1, y1, r1], foam, 0.5, 1, [sky, sky, sky, sky])
    }
  }
  flowerGirl(m)
}

/** Magenta from end to end: between the blooms, the shade of others. */
function petunias(m: Mason): void {
  const leaf = paint(0x8a2450, 'plaster'), blooms = [0xd3176f, 0xe2358a, 0xc4105f, 0xf07ab2].map((hex) => paint(hex, 'plaster'))
  sweep(m, FLOWERS, 0, ROUND, 28, [[2.46, 0.5], [2.47, 0.6], [2.3, 0.68], [2.06, 0.62], [2.03, 0.52]], leaf, true, 0.9, 0.5, 0.35)
  for (let k = 0; k < 240; k += 1) {
    const a = m.random() * ROUND, t = m.random(), hang = Math.max(0, t - 0.55) / 0.45, r = 2.05 + t * 0.45, y = 0.665 + Math.min(t, 0.55) * 0.11 + m.random() * 0.03 - hang * 0.09, w = 0.054 + m.random() * 0.034, spin = m.random()
    m.at(FLOWERS, [FLOWERS[0] + Math.sin(a), FLOWERS[1] - Math.cos(a)])
    // The outer ones hang over the wall; none lies flat enough to keep the snow.
    const lean = 0.35 + hang * 0.6, n = [0, 0.42, 0.9] as const
    const petal = (i: number): Spot => { const q = spin + (i * Math.PI) / 3, x = Math.cos(q) * w, v = Math.sin(q) * w; return [x, y + v * lean, r - v * 0.8] }
    m.quad(petal(0), petal(1), petal(2), petal(3), blooms[k % 4]!, 0.5, 1, [n, n, n, n])
    m.quad(petal(3), petal(4), petal(5), petal(0), blooms[k % 4]!, 0.5, 1, [n, n, n, n])
  }
}

export type Spot = readonly [number, number, number]
/** A round member between two points, thick `r0` at one and `r1` at the other. */
export function limb(m: Mason, a: Spot, b: Spot, r0: number, r1: number, p: Paint, n = 7): void {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, l = Math.hypot(...e), w = [e[0] / l, e[1] / l, e[2] / l] as const
  const side = Math.hypot(w[1], w[2]) || 1, u = [0, w[2] / side, -w[1] / side] as const
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]] as const
  const out = (k: number): Spot => { const q = (k / n) * ROUND, c = Math.cos(q), s = Math.sin(q); return [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s] }
  const bare = ([x, y, z]: Spot): Spot => [x, Math.min(y, 0.45), z]
  for (let k = 0; k < n; k += 1) {
    const i = out(k), j = out(k + 1), at = (o: Spot, q: Spot, r: number): Spot => [o[0] + q[0] * r, o[1] + q[1] * r, o[2] + q[2] * r]
    m.quad(at(a, i, r0), at(a, j, r0), at(b, j, r1), at(b, i, r1), p, 0.5, 1, [bare(i), bare(j), bare(j), bare(i)])
  }
}

/** The bronze girl who sits on the wall with flowers in her lap, looking away from San Pedro. */
function flowerGirl(m: Mason): void {
  const bronze = paint(0x4a392d, 'plaster'), a = -1.3
  m.at(FLOWERS, [FLOWERS[0] + Math.sin(a), FLOWERS[1] - Math.cos(a)])
  m.turned(0, 2.46, 0.55, [[0.2, 0], [0.2, 0.1], [0.145, 0.29], [0.175, 0.47], [0.165, 0.56], [0.06, 0.63], [0.05, 0.74]], bronze, 12, 0, 0.72)
  m.turned(0, 2.48, 1.27, [[0.03, 0], [0.082, 0.05], [0.098, 0.13], [0.08, 0.21], [0, 0.25]], bronze, 10)
  // Her skirt, shins and feet, and the arms that meet over the flowers.
  for (const s of [-1, 1]) {
    limb(m, [s * 0.09, 0.64, 2.44], [s * 0.095, 0.62, 2.88], 0.12, 0.095, bronze)
    limb(m, [s * 0.09, 0.62, 2.9], [s * 0.07, 0.09, 2.84], 0.075, 0.04, bronze)
    limb(m, [s * 0.07, 0.07, 2.8], [s * 0.08, 0.05, 3.0], 0.045, 0.035, bronze, 5)
    limb(m, [s * 0.19, 1.08, 2.46], [s * 0.225, 0.84, 2.53], 0.055, 0.045, bronze)
    limb(m, [s * 0.225, 0.84, 2.53], [s * 0.04, 0.8, 2.74], 0.045, 0.032, bronze)
  }
  m.panel(-0.17, 0.17, 0.46, 0.66, 2.9, bronze)
  for (const [u, d] of [[0, 2.76], [0.05, 2.72], [-0.05, 2.73]] as const) m.turned(u, d, 0.8, [[0.03, 0], [0.05, 0.05], [0, 0.09]], bronze, 6)
}

// --- Santa Catalina: the column of the Inmaculada ----------------------------------------------------------------
export function immaculate(m: Mason): void {
  const stone = paint(0xc9a36f), dressed = paint(0xc9a36f, 'plaster'), marble = paint(0xd8c4a4, 'plaster'), worn = paint(0xb9b2a4), slab = paint(0xded8ca, 'plaster')
  const lamps: Flood = { colour: [0.68, 0.5, 0.31], from: [0, 1.05, 5.2], reach: 9 }
  m.flood = lamps
  // Square, with its corners cut, or with eight sides, as it climbs.
  const face = (k: number, cut: boolean): void => { const a = (k * Math.PI) / 2 + (cut ? Math.PI / 4 : 0); m.at(COLUMN, [COLUMN[0] + Math.sin(a), COLUMN[1] - Math.cos(a)]) }
  const stack = (profile: readonly Point[], chamfer: number, p: Paint): void => {
    for (let k = 0; k < 4; k += 1) for (let i = 0; i + 1 < profile.length; i += 1) {
      const [r0, y0] = profile[i]!, [r1, y1] = profile[i + 1]!, h0 = r0 * (1 - chamfer), h1 = r1 * (1 - chamfer)
      face(k, false)
      m.quad([-h0, y0, r0], [h0, y0, r0], [h1, y1, r1], [-h1, y1, r1], p)
      if (!chamfer) continue
      face(k, true)
      // The cut runs between two corners a quarter turn apart.
      const d0 = (r0 + h0) * Math.SQRT1_2, w0 = (r0 - h0) * Math.SQRT1_2, d1 = (r1 + h1) * Math.SQRT1_2, w1 = (r1 - h1) * Math.SQRT1_2
      m.quad([-w0, y0, d0], [w0, y0, d0], [w1, y1, d1], [-w1, y1, d1], p)
    }
  }
  stack([[2.75, 0], [2.75, 0.12], [2.65, 0.16], [2.65, 0.88], [2.75, 0.92], [2.75, 1.04], [1.9, 1.05]], 0.3, worn)
  // A bench on every side, between ends that sweep up to the pedestal.
  stack([[2.2, 1.04], [2.2, 1.42], [2.26, 1.46], [2.26, 1.54], [1.55, 1.55], [1.5, 2.2], [1.1, 2.22]], 0.12, stone)
  for (let k = 0; k < 4; k += 1) {
    face(k, true)
    const curve = [[2.95, 1.5], [2.72, 1.52], [2.45, 1.62], [2.2, 1.84], [2.05, 2.24], [1.4, 2.26]] as const
    for (let i = 0; i + 1 < curve.length; i += 1) {
      const [d0, y0] = curve[i]!, [d1, y1] = curve[i + 1]!
      m.quad([-0.17, y0, d0], [0.17, y0, d0], [0.17, y1, d1], [-0.17, y1, d1], stone)
      for (const s of [-1, 1]) m.quad([s * 0.17, 1.04, d0], [s * 0.17, 1.04, d1], [s * 0.17, y1, d1], [s * 0.17, y0, d0], stone)
    }
    m.panel(-0.17, 0.17, 1.04, 1.5, 2.95, stone)
  }
  // The lower die, its scrolls at the corners and the arms on its face.
  stack([[1.08, 2.2], [1.08, 2.36], [0.94, 2.44], [0.84, 3.72], [0.96, 3.8], [1.12, 3.9], [1.12, 4.02], [0.8, 4.08]], 0.22, dressed)
  for (let k = 0; k < 4; k += 1) for (const s of [-1, 1]) {
    const a = (k * Math.PI) / 2 + Math.PI / 4, r = [Math.cos(a) * s, Math.sin(a) * s] as const
    m.at(COLUMN, [COLUMN[0] + r[0], COLUMN[1] + r[1]])
    for (const [u, y, w] of [[1.42, 2.62, 0.3], [1.2, 3.2, 0.2]] as const) {
      sweepFlat(m, s * u, y, w, 0.17, dressed)
      m.disc(s * u, y, w * 0.4, 0.2, dressed, 0.5, 8)
    }
    m.quad([s * 1.0, 2.25, 0.13], [s * 1.5, 2.25, 0.13], [s * 1.28, 3.2, 0.13], [s * 0.95, 3.3, 0.13], dressed)
  }
  face(0, false)
  m.turned(0, 0.9, 2.66, [[0.05, 0], [0.24, 0.14], [0.3, 0.4], [0.26, 0.62], [0.16, 0.68]], slab, 12, 0, 0.35)
  m.relief(0, 3.02, 0.72, 0.82, 0.93, slab, 10)
  for (const u of [-0.14, 0, 0.14]) m.turned(u, 0.95, 3.36, [[0.07, 0], [0.05, 0.1], [0.07, 0.15], [0, 0.2]], slab, 6)
  // The upper die with its inscription, and the shaft of eight sides.
  stack([[0.62, 4.06], [0.62, 4.16], [0.54, 4.22], [0.5, 5.02], [0.58, 5.08], [0.66, 5.16], [0.66, 5.24], [0.42, 5.3]], 0.16, dressed)
  for (let k = 0; k < 4; k += 1) { face(k, false); m.panel(-0.28, 0.28, 4.34, 4.94, 0.56, slab) }
  const eight = (profile: readonly Point[], p: Paint): void => sweep(m, COLUMN, Math.PI / 8, Math.PI / 8 + ROUND, 8, profile, p, false)
  eight([[0.4, 5.28], [0.4, 5.36], [0.33, 5.42], [0.3, 8.3], [0.34, 8.34], [0.34, 8.42], [0.3, 8.46], [0.31, 8.62], [0.46, 8.86], [0.5, 8.94], [0.5, 9.1], [0.36, 9.2], [0.28, 9.26]], dressed)
  // She looks at her church, with twelve stars about her head.
  face(0, false)
  m.flood = { ...lamps, colour: [0.95, 0.8, 0.6], from: [8.9], reach: 12 }
  m.turned(0, 0, 9.2, [[0.31, 0], [0.33, 0.1], [0.26, 0.2]], dressed, 12)
  m.turned(0, 0, 9.38, [[0.27, 0], [0.25, 0.2], [0.22, 0.55], [0.25, 0.86], [0.24, 1.05], [0.17, 1.2], [0.07, 1.27]], marble, 14, 0, 0.8)
  // The mantle hangs from her head, crosses her waist and leaves the hands together on her breast.
  m.turned(0, -0.02, 10.52, [[0.15, 0], [0.14, 0.12], [0.135, 0.24], [0.1, 0.35], [0, 0.41]], marble, 12)
  m.turned(0, 0.05, 10.62, [[0.05, 0], [0.095, 0.08], [0.09, 0.2], [0, 0.26]], marble, 9)
  for (const s of [-1, 1]) { limb(m, [s * 0.22, 10.42, 0.02], [s * 0.25, 10.08, 0.08], 0.085, 0.08, marble); limb(m, [s * 0.25, 10.08, 0.08], [s * 0.02, 10.28, 0.27], 0.075, 0.035, marble) }
  limb(m, [-0.24, 9.98, 0.08], [0.2, 9.62, 0.17], 0.07, 0.05, marble)
  m.ring(0, 10.78, 0.31, 0.018, -0.01, 0.01, IRON)
  for (let k = 0; k < 12; k += 1) { const a = (k / 12) * ROUND, u = Math.cos(a) * 0.345, y = 10.78 + Math.sin(a) * 0.345; m.quad([u - 0.04, y, 0.02], [u, y - 0.04, 0.02], [u + 0.04, y, 0.02], [u, y + 0.04, 0.02], paint(0xffe6b0, 'glow')) }
}
/** A roll of stone seen from its end. */
function sweepFlat(m: Mason, u: number, y: number, r: number, d: number, p: Paint): void {
  for (let i = 0; i < 12; i += 1) {
    const at = (k: number, q: number): Point => { const a = (k / 12) * ROUND; return [u + Math.cos(a) * q, y + Math.sin(a) * q] }
    m.quad([...at(i, r * 0.62), d], [...at(i, r), d], [...at(i + 1, r), d], [...at(i + 1, r * 0.62), d], p)
    m.quad([...at(i, r), d], [...at(i, r), 0], [...at(i + 1, r), 0], [...at(i + 1, r), d], p)
  }
  m.disc(u, y, r * 0.62, d - 0.07, p, 0.5, 8)
}
