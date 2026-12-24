/**
 * The Glorieta de España as it is before the town hall: beds cut in the pale
 * paving, thick with flowers and cycads round two long pools and the round
 * fountain, the flag, the clipped hedges on the side of the street, the awnings
 * of the café and the cardinal among his chequered slabs.
 */
import { GLORIETA, glorietaAt } from '../grounds'
import { FOUNTAIN, POOLS } from '../spouts'
import { bars } from './dyke'
import { sweep } from './squares'
import { type Flood, IRON, type Mason, paint, type Paint, type Point } from './mason'

type Local = readonly [number, number, number]
const { x: OX, z: OZ, along: [C, S] } = GLORIETA
const PALE = paint(0xcdc4b6, 'plaster'), GREY = paint(0x988c85, 'plaster'), ROSE = paint(0xb39a8c, 'plaster'), KERB = paint(0xcfc4ae, 'plaster'), TIMBER = paint(0x3d322c, 'plaster')
const PINK = paint(0xcfa287, 'plaster'), POOL = paint(0x2c5a58, 'glass'), BASIN = paint(0x3f8c8e, 'plaster'), WHITE = paint(0xe9e7e0, 'plaster')
const LEAVES = [0x35491f, 0x3f5524, 0x2c3f1c].map((hex) => paint(hex, 'leaf')), LEMON = [0x7f8a2c, 0x6d7c2a].map((hex) => paint(hex, 'leaf')), CYCAD = [0x4c5c28, 0x5f6b30].map((hex) => paint(hex, 'plaster'))
const BLOOM = [0xc41a2a, 0xe8e2dc, 0xd8a81e, 0xb5205e, 0xd64a3a, 0x6b2f86].map((hex) => paint(hex, 'leaf'))
const LAWN = [0x3a4d22, 0x3f5325, 0x364a20].map((hex) => paint(hex, 'leaf'))
/** The colours that stand in drifts. */
const MASSES = [BLOOM[0]!, BLOOM[2]!, BLOOM[3]!, BLOOM[4]!]
/** Underfoot, or a leaf: a normal that leans keeps the snow on it in patches. */
const TRODDEN: readonly [Local, Local, Local, Local] = [[0.35, 0.8, 0.49], [0.35, 0.8, 0.49], [0.35, 0.8, 0.49], [0.35, 0.8, 0.49]]
const DARK: Flood = { colour: [0, 0, 0], from: [0], reach: 1 }, GARDEN: Flood = { colour: [0.2, 0.16, 0.1], from: [0], reach: 3 }

const home = (m: Mason): void => { m.at([OX, OZ], [OX + C, OZ + S]) }

export function glorieta(m: Mason): void {
  home(m)
  m.flood = DARK
  const plate = (u0: number, u1: number, d0: number, d1: number, y: number, p: Paint): void => m.quad([u0, y, d1], [u1, y, d1], [u1, y, d0], [u0, y, d0], p, 0.5, 1, TRODDEN)
  // Pale slabs from end to end, and panels of a darker stone laid in them.
  for (const [u0, u1, d0, d1] of [[-58, -42.6, -9, 13], [-42.6, -10, -9, 13], [-10, 12.5, -9, 17.6], [12.5, 40, -7, 13.8], [40, 63, -4, 12]] as const) plate(u0, u1, d0, d1, 0.07, PALE)
  for (const [u0, u1, d0, d1] of [
    [-37, -11.4, 8.1, 12.1], [-8.6, -5, 8.1, 12.1], [-3.4, 6.2, 8.4, 12.4], [8, 11.2, 8.4, 12.4], [13, 37.4, 9.2, 12.9], [-41.2, -38.2, -6.5, 5.6], [-41.2, -38.2, 8.1, 12.1], [-54, -43, 8.1, 11.6],
    [-8.6, -4.8, -2, 5.6], [-8.6, -4.8, -8.4, -4.2], [8, 11.2, -1, 6.6], [-2.6, 5.4, -7.8, -4.4], [13, 37.4, -6.4, -2.6],
  ] as const) plate(u0, u1, d0, d1, 0.13, GREY)
  for (let i = 0; i < 9; i += 1) for (let k = 0; k < 7; k += 1) if ((i + k) % 2) plate(47.6 + i * 1.6, 49.2 + i * 1.6, -0.6 + k * 1.6, 1 + k * 1.6, 0.13, ROSE)

  // The beds.
  bed(m, -36, -10, -1.8, 6.5, KERB)
  bed(m, 12.5, 37, -1, 8, KERB)
  bed(m, -53.4, -42.8, -2.4, 5.2, KERB)
  mounds(m, -53.1, -43.1, -2.1, 4.9, (u) => MASSES[Math.floor((u + 54) / 2.6) % 2 ? 0 : 3]!, 1.05)
  for (const { from: u0, to: u1, pool } of POOLS) {
    const d0 = u0 < 0 ? -1.8 : -1, d1 = d0 + (u0 < 0 ? 8.3 : 9)
    field(m, u0 + 0.3, u1 - 0.3, d0 + 0.3, pool[0], 1, LAWN)
    field(m, u0 + 0.3, u1 - 0.3, pool[1], d1 - 0.3, 1, LAWN)
    // Drifts of one colour, end to end along both sides.
    for (const [a, b] of [[d0 + 0.25, d0 + 1.5], [d1 - 1.6, d1 - 0.25]] as const) mounds(m, u0 + 0.3, u1 - 0.3, a, b, (u) => { const k = Math.floor((u - u0) / 3.3); return k % 4 === 3 ? LEMON[k % 2]! : MASSES[(k * 2 + (a > 2 ? 1 : 0)) % 4]! }, 0.98, 0.55)
    water(m, u0 + 0.5, u1 - 0.5, pool[0] + 0.1, pool[1] - 0.1, 0.44)
    const w = u1 - u0
    for (const [t, d] of [[0.13, -0.6], [0.45, -0.7], [0.8, -0.5], [0.12, 5], [0.45, 5.2], [0.8, 5.1]] as const) cycad(m, u0 + w * t, d + (u0 < 0 ? 0 : 1.3), 0.5 + 0.5 * m.random())
  }
  // Under the palms before the town hall, red and white; and by its door two trees in white tubs.
  for (const [u0, u1] of [[-42.5, -35.5], [14.5, 30]] as const) { bed(m, u0, u1, -10.8, -8.9, KERB, 0.2); mounds(m, u0 + 0.2, u1 - 0.2, -10.7, -9, (u) => (Math.floor(u / 2.4) % 3 ? BLOOM[0]! : BLOOM[1]!), 0.95, 0.4) }
  for (const u of [-3.2, 8.8]) tub(m, u, -11.6)
  fountain(m)
  flag(m, -7, 6.4)

  // The side of the street: two clipped blocks by the way in, more to both ends, low hedges in stone boxes and a strip of flowers.
  for (const [u, d, w, l, h] of [[-5.1, 15.2, 7.6, 4, 3.5], [4.4, 15.8, 6.8, 4, 3.5], [-53.6, 12.9, 9.8, 4.2, 3], [42.8, 0.6, 9, 5.4, 4.4], [43.5, 7.2, 6.4, 4.8, 3.6], [55.6, -6.6, 10, 3.4, 2.6]] as const) block(m, u, d, w, l, h)
  for (let u = 9.5; u < 30; u += 4.1) { stoneBox(m, u, u + 3.4, 14.9, 16); block(m, u + 1.7, 15.45, 3.1, 0.85, 0.75, 0.4) }
  bed(m, -45, -10.4, 13.4, 14.9, KERB)
  mounds(m, -44.7, -10.7, 13.6, 14.7, (u) => [BLOOM[0]!, BLOOM[1]!, BLOOM[2]!, BLOOM[0]!, BLOOM[3]!][Math.floor((u + 45) / 2.3) % 5]!, 0.92, 0.45)
  m.flood = DARK
  home(m)
  parapet(m, -45, -10.4, 15.1)
  parapet(m, 9.5, 40, 17.2)
  shelter(m, -48, -36.6, 11.4, 13)
  for (let u = -34.4; u < 34; u += 7.6) if (Math.abs(u) > 9) bench(m, u, u < 0 ? 12.7 : 13.6)

  awnings(m)
  cardinal(m, 56.4, 3.9)
  terrace(m)
  home(m)
}

/** A kerb round a bed of earth. */
function bed(m: Mason, u0: number, u1: number, d0: number, d1: number, p: Paint, h = 0.3): void {
  home(m)
  m.flood = GARDEN
  // Each side in a frame of its own, or the lamps would leave two of them in the dark.
  const corners = ([[u0, d1], [u1, d1], [u1, d0], [u0, d0]] as const).map(([u, d]) => glorietaAt(u, d))
  corners.forEach((a, i) => { const l = m.at(a, corners[(i + 1) % 4]!); m.box(-0.14, l + 0.14, 0, h, -0.14, 0.14, p) })
  home(m)
}

/** Whatever grows close and low: a cloth of small humps, each of one of its colours. */
function field(m: Mason, u0: number, u1: number, d0: number, d1: number, step: number, paints: readonly Paint[]): void {
  home(m)
  m.flood = GARDEN
  const nu = Math.max(1, Math.round((u1 - u0) / step)), nd = Math.max(1, Math.round((d1 - d0) / step)), su = (u1 - u0) / nu, sd = (d1 - d0) / nd
  const heights = Array.from({ length: (nu + 1) * (nd + 1) }, (_, k) => { const i = k % (nu + 1), j = Math.floor(k / (nu + 1)); return i === 0 || i === nu || j === 0 || j === nd ? 0.3 : 0.32 + 0.12 * m.random() })
  const at = (i: number, j: number): Local => [u0 + i * su, heights[j * (nu + 1) + i]!, d0 + j * sd]
  for (let j = 0; j < nd; j += 1) for (let i = 0; i < nu; i += 1) {
    const a = m.random() * 6.28, n: Local = [Math.cos(a) * 0.5, 0.7, Math.sin(a) * 0.5]
    m.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), paints[Math.floor(m.random() * paints.length)]!, 0, 0.8 + 0.2 * m.random(), [n, n, n, n])
  }
}

/** Low shrubs in flower, each a round clump of one colour that leans on the next, and between them the dark. */
function mounds(m: Mason, u0: number, u1: number, d0: number, d1: number, of: (u: number, d: number) => Paint, size: number, high = 0.62): void {
  home(m)
  m.flood = GARDEN
  const nu = Math.max(1, Math.round((u1 - u0) / size)), nd = Math.max(1, Math.round((d1 - d0) / size))
  // From afar this is all of it: the colour of its flowers on the ground, and between them, close by, their own shade.
  const strips = Math.max(1, Math.round((u1 - u0) / 1.6)), lean: Local = [0.6, 0.3, 0.7]
  for (let i = 0; i < strips; i += 1) { const a = u0 + ((u1 - u0) * i) / strips, b = u0 + ((u1 - u0) * (i + 1)) / strips; m.quad([a, 0.3, d1], [b, 0.3, d1], [b, 0.3, d0], [a, 0.3, d0], of((a + b) / 2, (d0 + d1) / 2), 0, 0.5, [lean, lean, lean, lean]) }
  m.least = 1
  for (let j = 0; j < nd; j += 1) for (let i = 0; i < nu; i += 1) {
    const u = u0 + (i + 0.5 + 0.34 * (m.random() - 0.5)) * ((u1 - u0) / nu), d = d0 + (j + 0.5 + 0.34 * (m.random() - 0.5)) * ((d1 - d0) / nd)
    clump(m, u, d, size * (0.56 + 0.16 * m.random()), high * (0.75 + 0.5 * m.random()), of(u, d))
  }
  m.least = 0
}
/** Half a ball that grew by itself, `r` across the ground and `h` over it. Close by, the blooms of its skin stand out. */
export function clump(m: Mason, u: number, d: number, r: number, h: number, p: Paint, foot = 0.24): void {
  const sides = 8, levels = [0, 0.62, 1.12, 1.5708], turn = m.random() * 6.28, green = LEMON.includes(p) || LEAVES.includes(p)
  const rough = levels.map((_, j) => Array.from({ length: sides }, () => (j === 3 ? 1 : 0.88 + 0.24 * m.random())))
  const at = (j: number, k: number): Local => { const a = turn + (k / sides) * Math.PI * 2, e = levels[j]!, q = rough[j]![k % sides]!; return [u + Math.cos(a) * Math.cos(e) * r * q, foot + Math.sin(e) * h * (j === 3 ? 1 : q), d + Math.sin(a) * Math.cos(e) * r * q] }
  // The top leans too, or the snow would leave no flower in sight.
  const out = (j: number, k: number): Local => { const a = turn + (k / sides) * Math.PI * 2, up = Math.min(0.36, Math.sin(levels[j]!)), c = Math.sqrt(1 - up * up); return [Math.cos(a) * c, up, Math.sin(a) * c] }
  const { least } = m
  // From across the river four sides do, a hand inside the ones it grows close by.
  for (let k = 0; k < sides; k += 2) { const low = (q: number): Local => { const [x, y, z] = at(0, q); return [u + (x - u) * 0.84, y, d + (z - d) * 0.84] }, lean = out(1, k + 1); m.quad(low(k + 2), low(k), [u, foot + h * 0.86, d], [u, foot + h * 0.86, d], p, green ? 0 : 0.72, 0.8, [lean, lean, lean, lean]) }
  m.least = 2
  for (let k = 0; k < sides; k += 2) m.quad(at(2, k + 2), at(2, k + 1), at(2, k), at(3, 0), p, green ? 0 : 0.72, 1, [out(2, k + 2), out(2, k + 1), out(2, k), out(3, k + 1)])
  for (let j = 0; j < 2; j += 1) for (let k = 0; k < sides; k += 1) m.quad(at(j, k + 1), at(j, k), at(j + 1, k), at(j + 1, k + 1), p, green ? 0 : 0.72, [0.45, 0.75][j]! + 0.1 * m.random(), [out(j, k + 1), out(j, k), out(j + 1, k), out(j + 1, k + 1)])
  for (let i = Math.round(70 * r * r + 26 * r); i > 0; i -= 1) {
    const a = m.random() * 6.28, e = 0.15 + 1.25 * m.random(), c = Math.cos(e), n: Local = [Math.cos(a) * c, Math.sin(e), Math.sin(a) * c], w = 0.035 + 0.03 * m.random(), q = m.random() * 6.28
    const x: Local = [-Math.sin(a), 0, Math.cos(a)], y: Local = [-Math.cos(a) * Math.sin(e), c, -Math.sin(a) * Math.sin(e)], off = 1.05
    const petal = (t: number): Local => { const s = Math.cos(q + t) * w, v = Math.sin(q + t) * w; return [u + n[0] * r * off + x[0] * s + y[0] * v, foot + n[1] * h * off + y[1] * v, d + n[2] * r * off + x[2] * s + y[2] * v] }
    const lean: Local = [n[0], Math.min(0.3, n[1]), n[2]]
    m.quad(petal(0), petal(1.5708), petal(3.1416), petal(4.7124), i % 5 === 0 ? LEAVES[i % 3]! : p, i % 5 === 0 ? 0 : 1, 0.85 + 0.35 * m.random(), [lean, lean, lean, lean])
  }
  m.least = least
}

/** A cycad: a stub of trunk and a crown of stiff leaves that arch to the ground. */
function cycad(m: Mason, u: number, d: number, size: number): void {
  home(m)
  m.flood = GARDEN
  const y = 0.35 + size * 0.95, long = 1.2 + size * 0.6
  m.least = 1
  m.turned(u, d, 0.3, [[0.26, 0], [0.2, y * 0.6], [0.24, y - 0.3], [0, y - 0.1]], paint(0x4a3826, 'plaster'), 6)
  for (let i = 0; i < 38; i += 1) {
    m.least = i % 3 ? 2 : 1
    const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), lift = 0.3 + 0.75 * ((i * 0.618) % 1), p = CYCAD[i % 2]!, n: Local = [c * 0.95, 0.3, s * 0.95] // steep enough to shed the snow
    const at = (t: number, w: number): Local => { const r = long * t; return [u + c * r - s * w, y + lift * long * (1.7 * t - 1.9 * t * t), d + s * r + c * w] }
    for (const [t0, t1, w0, w1] of [[0.05, 0.4, 0.02, 0.055], [0.4, 0.75, 0.055, 0.05], [0.75, 1.05, 0.05, 0.006]] as const) m.quad(at(t0, w0), at(t0, -w0), at(t1, -w1), at(t1, w1), p, 0.5, 0.5 + 0.45 * t1, [n, n, n, n])
  }
  m.least = 0
}

/** Box and laurel clipped square, with their corners rounded by the shears and not quite even. */
function block(m: Mason, u: number, d: number, w: number, l: number, h: number, foot = 0): void {
  const from = glorietaAt(u, d), nu = Math.max(2, Math.round((w + l) / 1.1)) * 2, nv = Math.max(2, Math.round(h / 0.8))
  m.at(from, [from[0] + C, from[1] + S])
  m.flood = { ...GARDEN, reach: 5 }
  const rows = Array.from({ length: nv + 3 }, (_, j) => Array.from({ length: nu }, (_, i) => {
    const a = (i / nu) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2, rough = 0.95 + 0.09 * m.random()
    const inset = j <= nv ? 1 : j === nv + 1 ? 0.72 : 0, y = foot + (j <= nv ? (j / nv) * h * 0.93 : h * (j === nv + 1 ? 1 : 1.02))
    return [c * k * (w / 2) * rough * inset, y, s * k * (l / 2) * rough * inset] as Local
  }))
  for (let j = 0; j + 1 < rows.length; j += 1) for (let i = 0; i < nu; i += 1) {
    const k = (i + 1) % nu, up = j < nv ? 0.12 : j === nv ? 0.6 : 0.85
    const n = (q: number): Local => { const a = (q / nu) * Math.PI * 2, r = Math.sqrt(1 - up * up); return [Math.cos(a) * r, up, Math.sin(a) * r] }
    m.quad(rows[j]![k]!, rows[j]![i]!, rows[j + 1]![i]!, rows[j + 1]![k]!, LEAVES[2]!, 0, 0.85 + 0.1 * Math.sin(i * 1.7 + j * 2.3), [n(k), n(i), n(i), n(k)])
    // Sprigs that the shears left: without them it is a painted box.
    if (h > 1 && j < nv + 1) for (let q = 0; q < 3; q += 1) {
      m.least = q ? 2 : 1
      const s = m.random(), t = m.random(), mix = (c: 0 | 1 | 2): number => (rows[j]![i]![c] * (1 - s) + rows[j]![k]![c] * s) * (1 - t) + (rows[j + 1]![i]![c] * (1 - s) + rows[j + 1]![k]![c] * s) * t
      const at: Local = [mix(0), mix(1), mix(2)], [nx, , nz] = n(i + s), a = m.random() * 6.28, r = 0.2 + 0.14 * m.random(), c = Math.cos(a) * r, e = Math.sin(a) * r, lean: Local = [nx, 0.3 + up * 0.3, nz], out = 0.09 + 0.06 * m.random()
      m.quad([at[0] + nz * c + nx * out, at[1] - e, at[2] - nx * c + nz * out], [at[0] + nz * e, at[1] + c, at[2] - nx * e], [at[0] - nz * c + nx * out, at[1] + e, at[2] + nx * c + nz * out], [at[0] - nz * e, at[1] - c, at[2] + nx * e], LEAVES[Math.floor(m.random() * 3)]!, 0, 0.7 + 0.3 * m.random(), [lean, lean, lean, lean])
    }
    m.least = 0
  }
  home(m)
}
/** Towards the street: a low wall of stone, iron on it, and a pillar with a ball every few steps. */
function parapet(m: Mason, u0: number, u1: number, d: number): void {
  home(m)
  m.flood = GARDEN
  const n = Math.round((u1 - u0) / 5.8), step = (u1 - u0) / n
  const both = (a: number, b: number, y0: number, y1: number, r: number): void => { m.box(a, b, y0, y1, d - r, d + r, KERB); m.quad([b, y0, d - r], [a, y0, d - r], [a, y1, d - r], [b, y1, d - r], KERB) }
  both(u0, u1, 0, 0.44, 0.15)
  for (let i = 0; i <= n; i += 1) {
    const u = u0 + i * step
    both(u - 0.27, u + 0.27, 0, 1.2, 0.27)
    both(u - 0.34, u + 0.34, 1.2, 1.32, 0.34)
    m.turned(u, d, 1.32, [[0.1, 0], [0.2, 0.12], [0.2, 0.26], [0, 0.4]], KERB, 8)
    if (i < n) bars(m, u + 0.27, u + step - 0.27, 0.44, 0.62, d)
  }
}
/** Where one waits for the bus: dark iron and trellis, with a bench along the back. */
function shelter(m: Mason, u0: number, u1: number, d0: number, d1: number): void {
  home(m)
  m.flood = { colour: [0.7, 0.55, 0.36], from: [0], reach: 4 }
  const bays = 4, step = (u1 - u0) / bays, up: Local = [0.3, 0.68, 0.66]
  m.box(u0 - 0.25, u1 + 0.25, 2.96, 3.1, d0 - 0.25, d1 + 0.25, IRON)
  m.quad([u0 - 0.25, 3.12, d1 + 0.25], [u1 + 0.25, 3.12, d1 + 0.25], [u1 + 0.25, 3.12, d0 - 0.25], [u0 - 0.25, 3.12, d0 - 0.25], IRON, 0.5, 1, [up, up, up, up])
  m.quad([u0, 2.94, d0], [u1, 2.94, d0], [u1, 2.94, d1], [u0, 2.94, d1], paint(0xffd9a0, 'glow'), 0, 0.35)
  for (let i = 0; i <= bays; i += 1) for (const d of [d0, d1]) m.box(u0 + i * step - 0.06, u0 + i * step + 0.06, 0, 2.96, d - 0.06, d + 0.06, IRON)
  bars(m, u0, u1, 2.42, 0.52, d1)
  for (let i = 0; i < bays; i += 1) { const a = u0 + i * step + 0.06, b = a + step - 0.12; bars(m, a, b, 0.75, 1.75, d0); m.box(a + 0.2, b - 0.2, 0.42, 0.48, d0 + 0.12, d0 + 0.56, TIMBER) }
}
function stoneBox(m: Mason, u0: number, u1: number, d0: number, d1: number): void {
  home(m)
  m.flood = GARDEN
  m.box(u0, u1, 0, 0.45, d0, d1, KERB)
}
function bench(m: Mason, u: number, d: number): void {
  m.box(u - 0.95, u + 0.95, 0.4, 0.46, d - 0.25, d + 0.25, TIMBER)
  for (const s of [-0.7, 0.7]) m.box(u + s - 0.06, u + s + 0.06, 0, 0.4, d - 0.22, d + 0.22, IRON)
}

/** Lamps under the water, one by each pair of jets: the light swims in it, clear over them and dark between. */
function water(m: Mason, u0: number, u1: number, d0: number, d1: number, y: number): void {
  home(m)
  m.flood = { colour: [0.22, 0.66, 0.82], from: [0], reach: 4 }
  const nu = Math.round((u1 - u0) / 0.75), nd = 4, n: Local = [0.05, 0.3, 0.95], normals = [n, n, n, n] as const
  const glow = (i: number, j: number): number => (0.12 + 0.8 * (0.5 + 0.5 * Math.cos(i * Math.PI)) * Math.sin((Math.PI * (j + 0.6)) / (nd + 1.2)) + 0.14 * Math.sin(i * 2.7 + j * 1.9)) * 0.9
  const at = (i: number, j: number): Local => [u0 + ((u1 - u0) * i) / nu, y, d0 + ((d1 - d0) * j) / nd]
  for (let i = 0; i < nu; i += 1) for (let j = 0; j < nd; j += 1) m.quad(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), BASIN, 0.5, [glow(i, j + 1), glow(i + 1, j + 1), glow(i + 1, j), glow(i, j)], normals)
}
/** A little tree in tiers, in a tub of white fibre. */
function tub(m: Mason, u: number, d: number): void {
  home(m)
  m.flood = { colour: [0.7, 0.6, 0.45], from: [0], reach: 5 }
  m.turned(u, d, 0, [[0.62, 0], [0.7, 0.75], [0.64, 0.8], [0.58, 0.7], [0, 0.7]], WHITE, 14)
  m.turned(u, d, 0.7, [[0.05, 0], [0.04, 0.9]], TIMBER, 5)
  m.flood = GARDEN
  for (const [y, r] of [[1.0, 0.72], [1.6, 0.6], [2.15, 0.42]] as const) clump(m, u, d, r, r * 0.85, LEAVES[2]!, y)
}
/** The round basin, low and rosy, with its crown of upright jets, in a bed edged with dark timber. */
function fountain(m: Mason): void {
  const centre = glorietaAt(FOUNTAIN[0], FOUNTAIN[1]), round = (profile: readonly Point[], p: Paint, n = 26): void => sweep(m, centre, 0, Math.PI * 2, n, profile, p, true, 1, 0.5, 0.6)
  bed(m, -3, 5.8, -1.9, 6.6, KERB, 0.4)
  // Clumps by colour, the tall yellow shrubs among them, as they stood in 2019.
  const colours = [BLOOM[0]!, BLOOM[3]!, BLOOM[3]!, BLOOM[1]!, BLOOM[0]!, LEMON[0]!, BLOOM[4]!, BLOOM[3]!]
  for (const [u0, u1, d0, d1] of [[-2.7, 5.5, -1.6, -0.5], [-2.7, 5.5, 5.5, 6.3], [-2.7, -1.6, -0.5, 5.5], [4.6, 5.5, -0.5, 5.5]] as const) mounds(m, u0, u1, d0, d1, (u, d) => colours[Math.floor(Math.abs(u * 1.9 + d * 2.7 + 9)) % 8]!, 0.95, 0.72)
  for (const [u, d] of [[-2.1, -1], [5, -1], [-2.1, 5.9], [5, 5.9]] as const) cycad(m, u, d, 0.7)
  m.flood = { colour: [0.75, 0.66, 0.5], from: [0], reach: 3 }
  round([[2.95, 0], [2.95, 0.62], [3.06, 0.68], [3.06, 0.78], [2.5, 0.8], [2.5, 0.5]], PINK)
  round([[2.5, 0.6], [0, 0.601]], POOL, 20)
}

/** Twenty metres of white mast on a drum, and a flag with no wind. */
function flag(m: Mason, u: number, d: number): void {
  home(m)
  m.flood = { colour: [0.9, 0.85, 0.75], from: [0], reach: 14 }
  m.turned(u, d, 0, [[0.95, 0], [0.95, 0.8], [0.9, 0.86], [0, 0.88]], WHITE, 20)
  m.turned(u, d, 0.86, [[0.17, 0], [0.09, 19], [0.09, 19.1], [0.15, 19.25], [0, 19.5]], WHITE, 10)
  const red = paint(0xb3141f, 'plaster'), gold = paint(0xe9b21a, 'plaster'), high = 19.8
  // Hung by one side: it falls in folds, the bands still told apart.
  const at = (s: number, t: number): Local => { const far = s * (0.55 + 0.75 * t), fold = Math.sin(s * 9 + t * 2.2) * 0.2 * s; return [u + 0.12 + far, high - t * 3.2 - s * 2.6 * (1 - 0.25 * t), d + fold] }
  for (const [t0, t1, p] of [[0, 0.25, red], [0.25, 0.5, gold], [0.5, 0.75, gold], [0.75, 1, red]] as const) for (let i = 0; i < 6; i += 1) {
    const a = at(i / 6, t1), b = at((i + 1) / 6, t1), c = at((i + 1) / 6, t0), e = at(i / 6, t0)
    m.quad(a, b, c, e, p)
    m.quad(b, a, e, c, p)
  }
}

/** The café's brown awnings, four to a row, over tables and warm lamps. */
function awnings(m: Mason): void {
  home(m)
  const cloth = paint(0x3b2822, 'plaster'), warm = paint(0xffc27a, 'glow'), wood = paint(0x6b4a33, 'plaster')
  m.flood = { colour: [0.75, 0.52, 0.28], from: [0], reach: 4 }
  for (let k = 0; k < 4; k += 1) {
    const u0 = -36 + k * 6.6, u1 = u0 + 6.3
    for (const [d0, d1, y0, y1] of [[-7.6, -4.8, 2.7, 3.35], [-4.8, -2.2, 3.35, 2.7]] as const) {
      const n: Local = [0, 0.62, y0 < y1 ? -0.78 : 0.78]
      m.quad([u0, y1, d1], [u1, y1, d1], [u1, y0, d0], [u0, y0, d0], cloth, 0.5, 1, [n, n, n, n])
      m.quad([u0, y0 - 0.05, d0], [u1, y0 - 0.05, d0], [u1, y1 - 0.05, d1], [u0, y1 - 0.05, d1], cloth)
    }
    for (const d of [-7.6, -2.2]) { m.box(u0, u1, 2.42, 2.7, d - 0.02, d + 0.02, cloth); for (const u of [u0 + 0.1, u1 - 0.1]) m.box(u - 0.05, u + 0.05, 0, 2.7, d - 0.05, d + 0.05, IRON) }
    for (const u of [u0 + 1.6, u0 + 4.7]) {
      m.turned(u, -4.8, 2.9, [[0, 0], [0.17, 0.08], [0.12, 0.24], [0, 0.26]], warm, 6)
      for (const d of [-6.4, -3.6]) {
        m.turned(u, d, 0, [[0.22, 0], [0.04, 0.05], [0.04, 0.7], [0.42, 0.72], [0.42, 0.76], [0, 0.77]], wood, 8)
        for (const s of [-0.75, 0.75]) { for (const e of [-0.18, 0.18]) m.box(u + s - 0.18, u + s + 0.18, 0, 0.42, d + e - 0.02, d + e + 0.02, wood); m.box(u + s - 0.2, u + s + 0.2, 0.42, 0.47, d - 0.2, d + 0.2, wood); m.box(u + s * 1.27 - 0.025, u + s * 1.27 + 0.025, 0.42, 0.9, d - 0.2, d + 0.2, wood) }
      }
    }
  }
}

/** Cardinal Belluga in bronze, on his pedestal in a round bed. */
function cardinal(m: Mason, u: number, d: number): void {
  const centre = glorietaAt(u, d), bronze = paint(0x4b4234, 'plaster')
  m.flood = { colour: [0.6, 0.5, 0.35], from: [0], reach: 6 }
  sweep(m, centre, 0, Math.PI * 2, 24, [[5.2, 0], [5.2, 0.28], [4.9, 0.3], [4.9, 0.2]], KERB)
  m.least = 1
  for (const [r, n] of [[4.3, 26], [3.4, 20], [2.5, 14]] as const) for (let k = 0; k < n; k += 1) { const a = (k / n) * Math.PI * 2 + r; m.at([0, 0], [1, 0]); m.flood = GARDEN; clump(m, centre[0] + Math.cos(a) * r, centre[1] + Math.sin(a) * r, 0.6, 0.5, [BLOOM[0]!, BLOOM[4]!, BLOOM[0]!][k % 3]!) }
  m.least = 0
  m.flood = { colour: [0.6, 0.5, 0.35], from: [0], reach: 6 }
  home(m)
  m.turned(u, d, 0, [[4.8, 0.3], [0, 0.34]], paint(0x7c1119, 'plaster'), 16)
  m.box(u - 1.5, u + 1.5, 0, 0.5, d - 1.5, d + 1.5, KERB)
  m.box(u - 1.05, u + 1.05, 0.5, 2.9, d - 1.05, d + 1.05, PALE)
  m.quad([u + 1.5, 0, d - 1.5], [u - 1.5, 0, d - 1.5], [u - 1.5, 0.5, d - 1.5], [u + 1.5, 0.5, d - 1.5], KERB)
  m.quad([u + 1.05, 0.5, d - 1.05], [u - 1.05, 0.5, d - 1.05], [u - 1.05, 2.9, d - 1.05], [u + 1.05, 2.9, d - 1.05], PALE)
  m.mould(u - 1.15, u + 1.15, 2.8, [[0, 0], [0.18, 0.12], [0.18, 0.24], [0, 0.26]], PALE, d + 1.05)
  m.statue(u, 3.05, d, 2.7, bronze)
}

/** West of the gardens, under the great figs: a raised floor of chequered marble between pedestals, and the grey canopy by the bridge. */
function terrace(m: Mason): void {
  home(m)
  const u0 = -89, u1 = -59, d0 = 1.4, d1 = 7.2, red = paint(0x8e2f2c, 'plaster'), slab = paint(0xb5b6b4, 'plaster')
  m.flood = { colour: [0.3, 0.22, 0.13], from: [0], reach: 4 }
  m.block(u0, u1, 0, 0.36, d0, d1, KERB)
  for (let i = 0; i < 15; i += 1) for (let k = 0; k < 3; k += 1) { const u = u0 + i * 2, d = d0 + k * 1.93; m.quad([u, 0.375, d + 1.93], [u + 2, 0.375, d + 1.93], [u + 2, 0.375, d], [u, 0.375, d], (i + k) % 2 ? ROSE : PALE, 0.5, 1, TRODDEN) }
  for (const d of [d0, d1]) for (let u = u0; u <= u1 + 0.1; u += 7.5) {
    m.block(u - 0.42, u + 0.42, 0, 0.5, d - 0.42, d + 0.42, KERB)
    m.block(u - 0.32, u + 0.32, 0.5, 1.5, d - 0.32, d + 0.32, KERB)
    m.block(u - 0.42, u + 0.42, 1.5, 1.66, d - 0.42, d + 0.42, KERB)
    m.turned(u, d, 1.66, [[0.12, 0], [0.09, 0.08], [0.26, 0.28], [0.26, 0.42], [0.1, 0.58], [0, 0.6]], PINK, 9)
    if (u + 7.5 <= u1 + 0.1) { m.block(u + 0.42, u + 7.08, 0.36, 0.7, d - 0.16, d + 0.16, KERB); bars(m, u + 0.42, u + 7.08, 0.7, 0.62, d) }
  }
  m.at([-254, 107.2], [-242, 108.2])
  m.flood = { colour: [0.7, 0.55, 0.36], from: [0], reach: 5 }
  m.box(-0.3, 12.3, 3.1, 3.4, -1.5, 1.5, slab)
  m.back(-0.3, 12.3, 3.1, 3.4, -1.5, slab)
  for (const u of [1.5, 4.5, 7.5, 10.5]) m.turned(u, 0, 0, [[0.16, 0], [0.16, 3.1]], red, 9)
  home(m)
}
