/**
 * The roundabout of the Plano de San Francisco, at the gates of the Malecón: a
 * long islet with its clipped hedge between the two carriageways of the avenue,
 * and a half moon of red earth on either side of them. Outlines measured on the
 * aerial photograph; what stands on them, placed by eye.
 */
import { EUROPE, flag, REGION, SPAIN } from './civic2'
import { clump } from './glorieta'
import { type Flood, type Mason, paint, type Paint, type Point } from './mason'
import { inset } from './roofs'
import { closer } from './santoDomingoKit'

type Local = readonly [number, number, number]

/** Kerb to kerb, clockwise on a map with the north on top. */
const MIDDLE: readonly Point[] = [[-424.6, 129.8], [-424, 128.4], [-422.6, 127.6], [-419, 127.9], [-414, 128.6], [-408, 129.4], [-403.5, 130.3], [-401.3, 131.3], [-400.8, 132.4], [-401.6, 133.3], [-404, 133.6], [-410, 133.5], [-417, 133.1], [-421.5, 132.7], [-423.6, 131.6]]
const NORTH: readonly Point[] = [[-418.5, 118.4], [-416.8, 117], [-413.5, 116.4], [-410, 116.4], [-406, 117.1], [-403, 118.3], [-401.2, 119.8], [-400.6, 121.2], [-403, 121], [-408, 120.5], [-413, 120], [-417.5, 119.3]]
const SOUTH: readonly Point[] = [[-421, 142.3], [-418, 142], [-413, 142.2], [-407, 142.4], [-401.5, 142.6], [-401, 143.2], [-402, 144.2], [-405, 145.8], [-409, 146.5], [-413, 146.2], [-417, 145], [-420.3, 143.3]]
/** Where nobody may stop: yellow lattices on the crossings of the ring with the avenue. */
const BOXES: readonly (readonly [Point, Point, Point, Point])[] = [
  [[-435.6, 121.2], [-426, 122.2], [-426.6, 126.7], [-436, 126.4]],
  [[-395.5, 126], [-385, 127.7], [-386, 132], [-392, 130.9]],
  [[-398.3, 134.9], [-387.5, 135.2], [-388, 140], [-398.8, 139.8]],
]

const KERB = paint(0xc4bcae, 'plaster'), SOIL = paint(0x46392b, 'plaster'), EARTH = paint(0xa04c34, 'plaster'), YELLOW = paint(0xd9a02c, 'plaster')
const BOX = [0x3f5a22, 0x476327, 0x36501d].map((hex) => paint(hex, 'leaf')), DRY = [0x8a7038, 0x7d6a34, 0x94783e].map((hex) => paint(hex, 'leaf'))
const PLANTS = [0xe2ddd0, 0x7f8c4a, 0xcfcaa8, 0x5f7434].map((hex) => paint(hex, 'leaf'))
const POST = paint(0x3a3e42, 'plaster'), FRAME = paint(0xd2d2ce, 'plaster'), BLANK = paint(0x55585a, 'plaster'), BLUE = paint(0x1f4fa8, 'plaster'), POLE = paint(0xc4c4c0, 'iron')
const LAMPS: Flood = { colour: [0.2, 0.16, 0.1], from: [0], reach: 6 }, HEADLIGHTS: Flood = { colour: [0.34, 0.27, 0.17], from: [0], reach: 6 }
/** Steep enough for the snow not to take it. */
const SHED: Local = [0, 0.32, 0.95]

/** From here on, in the city's own coordinates: x, height, z. */
const world = (m: Mason): void => { m.at([0, 0], [1, 0]) }

export function plano(m: Mason): void {
  m.flood = LAMPS
  islet(m, MIDDLE, SOIL)
  islet(m, NORTH, EARTH)
  islet(m, SOUTH, EARTH)
  hedge(m, MIDDLE, 0.45, 0.85, 0.8, BOX)
  hedge(m, SOUTH, 0.5, 0.42, 0.6, DRY)
  world(m)
  // Low plants inside the hedge, and a few on the red earth of the north.
  closer(m, 1, () => {
    for (let x = -419.6, i = 0; x < -404; x += 0.92, i += 1) for (const s of i % 2 ? [-0.45, 0.5] : [0]) clump(m, x, 130.55 + (x + 419.6) * 0.09 + s, 0.42, 0.42, PLANTS[(i * 3 + (s > 0 ? 1 : 0)) % 4]!, 0.13)
    for (const [x, z] of [[-415.4, 118], [-404.2, 119.4], [-403, 119.9]] as const) clump(m, x, z, 0.45, 0.5, PLANTS[3]!, 0.13)
  })
  palm(m, -412.4, 131.2, 4.6)
  flags(m)
  hoarding(m)
  m.flood = HEADLIGHTS
  closer(m, 1, () => { for (const q of BOXES) lattice(m, q) })
}

function islet(m: Mason, ring: readonly Point[], ground: Paint): void {
  const edge = inset(ring, 0.22), foot = -0.13, top = 0.16
  world(m)
  ring.forEach((a, i) => {
    const j = (i + 1) % ring.length, b = ring[j]!, c = edge[i]!, d = edge[j]!
    m.quad([b[0], foot, b[1]], [a[0], foot, a[1]], [a[0], top, a[1]], [b[0], top, b[1]], KERB)
    m.quad([b[0], top, b[1]], [a[0], top, a[1]], [c[0], top, c[1]], [d[0], top, d[1]], KERB)
  })
  // Not so level that the snow lies whole on it: the earth shows between the patches.
  m.slab(edge, 0.13, ground, 0.66)
}

/** The same outline with a corner every so many metres, for whatever follows it and is not quite even. */
function walked(ring: readonly Point[], step: number): Point[] {
  const out: Point[] = []
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step))
    for (let k = 0; k < n; k += 1) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
  })
  return out
}

/** Clipped all round an islet: `off` metres in from its kerb, so high and so thick. */
export function hedge(m: Mason, islet: readonly Point[], off: number, h: number, thick: number, paints: readonly Paint[]): void {
  const line = walked(islet, 1.4), n = line.length
  const rows = ([[off, 0.13, 0.1], [off + 0.03, h * 0.88, 0.25], [off + 0.2, h + 0.1, 0.8], [off + thick - 0.12, h + 0.1, 0.8], [off + thick, 0.3, 0.1]] as const)
    .map(([by, y, up]) => ({ up, at: inset(line, by).map(([x, z]): Local => [x + 0.06 * (m.random() - 0.5), y * (0.97 + 0.06 * m.random()), z + 0.06 * (m.random() - 0.5)]) }))
  const out = (i: number): Point => { const a = line[(i + n - 1) % n]!, b = line[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l] }
  world(m)
  for (let j = 0; j + 1 < rows.length; j += 1) for (let i = 0; i < n; i += 1) {
    const low = rows[j]!, high = rows[j + 1]!, k = (i + 1) % n, inner = j === 3 ? -1 : 1
    const lean = (q: number, up: number): Local => { const [x, z] = out(q), r = Math.sqrt(1 - up * up) * inner; return [x * r, up, z * r] }
    const draw = (): void => { m.quad(low.at[k]!, low.at[i]!, high.at[i]!, high.at[k]!, paints[(i + j) % 3]!, 0, 0.78 + 0.2 * m.random(), [lean(k, low.up), lean(i, low.up), lean(i, high.up), lean(k, high.up)]) }
    if (j === 3) closer(m, 1, draw)
    else draw()
    // What the shears left: without it, it is a painted box.
    if (j < 3) closer(m, 2, () => {
      const [x, z] = out(i), s = m.random(), t = m.random(), mix = (c: 0 | 1 | 2): number => (low.at[i]![c] * (1 - s) + low.at[k]![c] * s) * (1 - t) + (high.at[i]![c] * (1 - s) + high.at[k]![c] * s) * t
      const a = m.random() * 6.28, r = 0.13 + 0.08 * m.random(), c = Math.cos(a) * r, e = Math.sin(a) * r, n4: Local = [x * 0.9, 0.4, z * 0.9], p: Local = [mix(0) + x * 0.05, mix(1) + 0.03, mix(2) + z * 0.05]
      m.quad([p[0] + z * c, p[1] - e, p[2] - x * c], [p[0] + z * e, p[1] + c, p[2] - x * e], [p[0] - z * c, p[1] + e, p[2] + x * c], [p[0] - z * e, p[1] - c, p[2] + x * e], paints[(i + 1) % 3]!, 0, 0.75 + 0.25 * m.random(), [n4, n4, n4, n4])
    })
  }
}

/** A palm not yet old: a ringed trunk and a crown of leaves that arch and hang. */
export function palm(m: Mason, x: number, z: number, h: number): void {
  world(m)
  closer(m, 1, () => {
    m.turned(x, z, 0.1, [[0.3, 0], [0.21, 0.5], [0.18, h - 0.6], [0.27, h - 0.25], [0, h]], paint(0x5a4732, 'plaster'), 7)
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), rise = 1.1 - 1.5 * (i / 26), long = 2.1 + 0.35 * m.random(), lean: Local = [c * 0.95, 0.3, s * 0.95]
      const at = (t: number, w: number): Local => [x + c * long * t - s * w, h + 0.05 + long * (rise * t - 0.95 * t * t), z + s * long * t + c * w]
      const leaf = (t0: number, t1: number, w0: number, w1: number): void => m.quad(at(t0, w0), at(t0, -w0), at(t1, -w1), at(t1, w1), BOX[i % 3]!, 0, 0.6 + 0.4 * t1, [lean, lean, lean, lean])
      closer(m, i % 2 ? 2 : 1, () => { leaf(0.03, 0.4, 0.04, 0.24); leaf(0.4, 0.75, 0.24, 0.2); leaf(0.75, 1.05, 0.2, 0.03) })
    }
  })
}

function flags(m: Mason): void {
  closer(m, 1, () => [REGION, SPAIN, REGION, EUROPE].forEach((bands, i) => {
    const x = -410.4 + i * 1.3, z = 131.1 + i * 0.12
    m.at([x, z], [x + 0.96, z + 0.28])
    m.box(-0.04, 0.04, 0.1, 5.2, -0.04, 0.04, POLE)
    m.quad([0.04, 0.1, -0.04], [-0.04, 0.1, -0.04], [-0.04, 5.2, -0.04], [0.04, 5.2, -0.04], POLE)
    flag(m, 0, 5.2, 0, bands, 2.5, 0.02)
  }))
}

/** The screen on two posts that looks at whoever comes from the west, dark: what it announces is nobody's business here. */
function hoarding(m: Mason): void {
  m.at([-421.4, 128.7], [-422.2, 131.9])
  const w = 3.3, back = (u0: number, u1: number, y0: number, y1: number, d: number, p: Paint): void => m.quad([u1, y0, d], [u0, y0, d], [u0, y1, d], [u1, y1, d], p)
  for (const u of [0.85, 2.45]) { m.box(u - 0.09, u + 0.09, 0.1, 3.3, -0.09, 0.09, POST); back(u - 0.09, u + 0.09, 0.1, 3.3, -0.09, POST) }
  m.box(0, w, 3.2, 5.35, -0.17, 0.17, FRAME)
  back(0, w, 3.2, 5.35, -0.17, FRAME)
  m.panel(0.14, w - 0.14, 3.34, 5.21, 0.19, BLANK)
  back(0.14, w - 0.14, 3.34, 5.21, -0.19, BLANK)
  // Keep to the right.
  closer(m, 1, () => { m.box(1.62, 1.68, 0.1, 1.5, 0.84, 0.9, POLE); m.disc(1.65, 1.75, 0.3, 0.92, BLUE, 0.5, 14) })
}

/** Two families of slanted lines inside a frame. */
function lattice(m: Mason, [a, b, c, d]: readonly [Point, Point, Point, Point]): void {
  world(m)
  const w = (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - d[0], c[1] - d[1])) / 2, h = (Math.hypot(d[0] - a[0], d[1] - a[1]) + Math.hypot(c[0] - b[0], c[1] - b[1])) / 2, y = -0.09
  const at = (u: number, v: number): Point => { const s = u / w, t = v / h, mix = (k: 0 | 1): number => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t; return [mix(0), mix(1)] }
  const line = (p: Point, q: Point): void => {
    const [x0, z0] = at(...p), [x1, z1] = at(...q), l = Math.hypot(x1 - x0, z1 - z0)
    if (l < 0.3) return
    const ex = (-(z1 - z0) / l) * 0.08, ez = ((x1 - x0) / l) * 0.08
    m.quad([x0 + ex, y, z0 + ez], [x1 + ex, y, z1 + ez], [x1 - ex, y, z1 - ez], [x0 - ex, y, z0 - ez], YELLOW, 0.5, 1, [SHED, SHED, SHED, SHED])
  }
  for (const [p, q] of [[[0, 0], [w, 0]], [[w, 0], [w, h]], [[w, h], [0, h]], [[0, h], [0, 0]]] as const) line(p, q)
  for (let k = -h + 1.5; k < w; k += 1.5) {
    const u0 = Math.max(0, k), u1 = Math.min(w, k + h)
    line([u0, u0 - k], [u1, u1 - k])
    line([u0, h - (u0 - k)], [u1, h - (u1 - k)])
  }
}
