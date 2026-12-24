/** What the pieces of Santo Domingo share: frames set square to a wall, slopes that always look up, and the mouldings of its brick. */
import { GLASS, type Mason, paint, type Paint, type Point } from './mason'
import { inset } from './roofs'

export type Local = readonly [number, number, number]
export type Four = readonly [Local, Local, Local, Local]
const TILED = paint(0, 'tile').kind

/** `u` runs to the right of whoever looks at the front that goes from `from` to `to`; `d` comes out towards him. */
export class Frame {
  private readonly ux: number
  private readonly uz: number
  readonly length: number
  constructor(private readonly from: Point, to: Point) {
    this.length = Math.hypot(to[0] - from[0], to[1] - from[1])
    this.ux = (to[0] - from[0]) / this.length
    this.uz = (to[1] - from[1]) / this.length
  }
  at(u: number, d: number): Point { return [this.from[0] + this.ux * u - this.uz * d, this.from[1] + this.uz * u + this.ux * d] }
  /** Stands before one side of the block u0 u1, d0 (behind) d1 (before); answers its length. */
  stand(m: Mason, side: 'front' | 'right' | 'back' | 'left', u0: number, u1: number, d0: number, d1: number): number {
    if (side === 'front') return m.at(this.at(u0, d1), this.at(u1, d1))
    if (side === 'back') return m.at(this.at(u1, d0), this.at(u0, d0))
    if (side === 'right') return m.at(this.at(u1, d1), this.at(u1, d0))
    return m.at(this.at(u0, d0), this.at(u0, d1))
  }
  /** One flat piece between four corners given as u, height, d: whichever way they go round, it looks up and out. */
  slope(m: Mason, corners: Four, p: Paint, tone = 0.5, steep = p.kind === TILED ? 0.8 : 1): void {
    m.at([0, 0], [1, 0])
    const [a, b, c, d] = corners.map(([u, y, o]): Local => { const [x, z] = this.at(u, o); return [x, y, z] }) as [Local, Local, Local, Local]
    const e: Local = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f: Local = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]
    let n: Local = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
    const up = n[1] >= 0, l = (Math.hypot(...n) || 1) * (up ? 1 : -1)
    n = [n[0] / l, n[1] / l, n[2] / l]
    if (n[1] > steep) {
      // Told that it is steeper than it is, it keeps less snow and shows its glaze.
      const flat = Math.hypot(n[0], n[2]), out = Math.sqrt(1 - steep * steep)
      // What lies level leans to where the light comes from, as in `slab`.
      n = flat > 1e-6 ? [(n[0] / flat) * out, steep, (n[2] / flat) * out] : [0.58 * out, steep, 0.81 * out]
    }
    // The other way round it still starts on the eaves: a hip that started on its point would count as thin, and be left out from afar.
    const q: [Local, Local, Local, Local] = up ? [a, b, c, d] : [b, a, d, c]
    m.quad(...q, p, tone, 1, [n, n, n, n])
  }
  /** Two slopes under a ridge that runs along `u`, with their eaves out over the walls. */
  gabled(m: Mason, u0: number, u1: number, d0: number, d1: number, eaves: number, ridge: number, p: Paint, over = 0.5): void {
    const mid = (d0 + d1) / 2, drop = (over * (ridge - eaves)) / (mid - d0)
    for (const [d, s] of [[d0, -1], [d1, 1]] as const) this.slope(m, [[u0, eaves - drop, d + s * over], [u1, eaves - drop, d + s * over], [u1, ridge, mid], [u0, ridge, mid]], p)
  }
  /** The same with the ridge from front to back. */
  gabledAcross(m: Mason, u0: number, u1: number, d0: number, d1: number, eaves: number, ridge: number, p: Paint, over = 0.5): void {
    const mid = (u0 + u1) / 2, drop = (over * (ridge - eaves)) / (mid - u0)
    for (const [u, s] of [[u0, -1], [u1, 1]] as const) this.slope(m, [[u + s * over, eaves - drop, d0], [u + s * over, eaves - drop, d1], [mid, ridge, d1], [mid, ridge, d0]], p)
  }
  /** Four slopes: the ridge runs along the longer way and its ends come down in hips, each edge under its row of curved tiles. */
  hipped(m: Mason, u0: number, u1: number, d0: number, d1: number, eaves: number, ridge: number, p: Paint, over = 0.6): void {
    const [a, b, c, d] = [u0 - over, u1 + over, d0 - over, d1 + over], long = b - a > d - c, half = Math.min(b - a, d - c) / 2, y = eaves - 0.05
    const r: Local = long ? [a + half, ridge, (c + d) / 2] : [(a + b) / 2, ridge, c + half], q: Local = long ? [b - half, ridge, (c + d) / 2] : [(a + b) / 2, ridge, d - half]
    const [sw, se, ne, nw]: Four = [[a, y, c], [b, y, c], [b, y, d], [a, y, d]]
    if (long) for (const four of [[sw, se, q, r], [nw, ne, q, r], [sw, nw, r, r], [se, ne, q, q]] as const) this.slope(m, four, p)
    else for (const four of [[sw, nw, q, r], [se, ne, q, r], [sw, se, r, r], [nw, ne, q, q]] as const) this.slope(m, four, p)
    closer(m, 1, () => {
      this.comb(m, r, q, p)
      for (const [from, to] of long ? [[sw, r], [nw, r], [se, q], [ne, q]] as const : [[sw, r], [se, r], [nw, q], [ne, q]] as const) this.comb(m, from, to, p)
    })
  }
  /** The row of tiles that rides a ridge or a hip. */
  comb(m: Mason, from: Local, to: Local, p: Paint): void {
    const l = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1, x = (-(to[2] - from[2]) / l) * 0.17, z = ((to[0] - from[0]) / l) * 0.17, up = 0.13
    for (const s of [-1, 1]) this.slope(m, [[from[0] + x * s, from[1], from[2] + z * s], [to[0] + x * s, to[1], to[2] + z * s], [to[0], to[1] + up, to[2]], [from[0], from[1] + up, from[2]]], p, 0.5, 0.3)
  }
  /** A stack over the roof, with its cap. */
  chimney(m: Mason, u: number, d: number, y0: number, y1: number, p: Paint, cap: Paint, half = 0.42): void {
    this.block(m, u - half, u + half, d - half * 0.8, d + half * 0.8, y0, y1, p)
    this.block(m, u - half - 0.1, u + half + 0.1, d - half * 0.8 - 0.1, d + half * 0.8 + 0.1, y1, y1 + 0.16, cap)
    this.slope(m, [[u - half - 0.1, y1 + 0.16, d - half - 0.02], [u + half + 0.1, y1 + 0.16, d - half - 0.02], [u + half + 0.1, y1 + 0.16, d + half + 0.02], [u - half - 0.1, y1 + 0.16, d + half + 0.02]], cap)
  }
  /** Four plain walls. */
  block(m: Mason, u0: number, u1: number, d0: number, d1: number, y0: number, y1: number, p: Paint, faces: readonly ('front' | 'right' | 'back' | 'left')[] = ['front', 'right', 'back', 'left']): void {
    for (const side of faces) { const l = this.stand(m, side, u0, u1, d0, d1); m.panel(0, l, y0, y1, 0, p) }
  }
}

/** What is drawn only from closer than the usual: 1 for the middle distance, 2 for the foot of the wall. */
export function closer(m: Mason, least: 1 | 2, draw: () => void): void {
  const before = m.least
  m.least = Math.max(before, least) as 1 | 2
  draw()
  m.least = before
}

/** A band that follows a line of (along, height) points, standing out from the wall. */
export function strip(m: Mason, line: readonly Point[], width: number, d0: number, d1: number, p: Paint): void {
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [ua, ya] = line[i]!, [ub, yb] = line[i + 1]!
    m.quad([ua, ya, d1], [ub, yb, d1], [ub, yb + width, d1], [ua, ya + width, d1], p)
    m.quad([ua, ya + width, d1], [ub, yb + width, d1], [ub, yb + width, d0], [ua, ya + width, d0], p)
    m.quad([ua, ya, d0], [ub, yb, d0], [ub, yb, d1], [ua, ya, d1], p, 0.5, 0.7)
  }
}
/** The curved hoods of its windows: a flat bow over the opening, in two steps. */
export function bow(m: Mason, u: number, y: number, half: number, rise: number, d: number, out: number, p: Paint, steps = 8): void {
  const line = (h: number, r: number, up: number): Point[] => Array.from({ length: steps + 1 }, (_, i) => { const t = (i / steps) * 2 - 1; return [u + t * h, y + up + r * (1 - t * t)] })
  strip(m, line(half, rise, 0), 0.16, d, d + out * 0.6, p)
  strip(m, line(half + 0.14, rise + 0.02, 0.16), 0.18, d, d + out, p)
}
/** A wall whose head follows a line, from `y0` up. */
export function curtain(m: Mason, line: readonly Point[], y0: number, d: number, p: Paint): void {
  for (let i = 0; i + 1 < line.length; i += 1) { const [ua, ya] = line[i]!, [ub, yb] = line[i + 1]!; m.quad([ua, y0, d], [ub, y0, d], [ub, yb, d], [ua, ya, d], p) }
}
/** Rows of glazed tile, one pale and one blue in turns, on a surface given by across and up from nought to one; `top` is how much of its width is left at the top. */
export function glazed(rows: number, wide: number, at: (s: number, t: number) => Local, lay: (corners: Four, pale: boolean) => void, top = 0, tile = 0.72): void {
  for (let j = 0; j < rows; j += 1) {
    const t0 = j / rows, t1 = (j + 1) / rows, n = Math.max(1, Math.round((wide * (1 - ((1 - top) * (t0 + t1)) / 2)) / tile))
    for (let i = 0; i < n; i += 1) lay([at(i / n, t0), at((i + 1) / n, t0), at((i + 1) / n, t1), at(i / n, t1)], (i + j) % 2 === 0)
  }
}

/** The city's own axes: `u` is x and `d` is z. */
export const WORLD = new Frame([0, 0], [1, 0])
/** Slopes all round a ring given as `sides` gives it: each level is how far in from the wall and how high. */
export function pent(m: Mason, ring: readonly Point[], levels: readonly (readonly [inwards: number, y: number])[], p: Paint): void {
  const rings = levels.map(([by]) => inset(ring, -by))
  for (let k = 0; k + 1 < levels.length; k += 1) ring.forEach((_, i) => {
    const j = (i + 1) % ring.length, [low, high] = [rings[k]!, rings[k + 1]!], [y0, y1] = [levels[k]![1], levels[k + 1]![1]]
    WORLD.slope(m, [[low[i]![0], y0, low[i]![1]], [low[j]![0], y0, low[j]![1]], [high[j]![0], y1, high[j]![1]], [high[i]![0], y1, high[i]![1]]], p)
    closer(m, 1, () => WORLD.comb(m, [low[i]![0], y0, low[i]![1]], [high[i]![0], y1, high[i]![1]], p))
  })
  const [by, y] = levels[levels.length - 1]!
  m.slab(inset(ring, -by), y - 0.02, p)
}
/** A bay of glass that hangs from the wall over several floors: `every` is what goes from one sill to the next. */
export function glassBay(m: Mason, u: number, w: number, y0: number, y1: number, out: number, every: number, sash: Paint, body: Paint): void {
  const l = u - w / 2, r = u + w / 2, n = Math.max(1, Math.round((y1 - y0) / every)), h = (y1 - y0) / n
  for (let i = 0; i < n; i += 1) {
    const a = y0 + i * h, tone = m.random()
    m.box(l, r, a, a + h * 0.3, 0, out, body)
    m.glaze({ u, y0: a + h * 0.3, y1: a + h, w }, () => {
      m.panel(l, r, a + h * 0.3, a + h, out - 0.04, GLASS, tone)
      m.quad([l, a + h * 0.3, 0], [l, a + h * 0.3, out], [l, a + h, out], [l, a + h, 0], GLASS, tone)
      m.quad([r, a + h * 0.3, out], [r, a + h * 0.3, 0], [r, a + h, 0], [r, a + h, out], GLASS, tone)
    })
    closer(m, 1, () => {
      for (let k = 0, bars = Math.max(2, Math.round(w / 0.75)); k <= bars; k += 1) { const x = l + (k * w) / bars; m.box(Math.max(l, x - 0.05), Math.min(r, x + 0.05), a + h * 0.3, a + h, out - 0.06, out + 0.03, sash) }
      m.box(l, r, a + h * 0.72, a + h * 0.77, out - 0.06, out + 0.03, sash)
    })
  }
  m.box(l - 0.08, r + 0.08, y1 - 0.1, y1 + 0.12, 0, out + 0.1, body)
}
