/**
 * San Francisco Javier, in San Antón: a whole church drawn by one profile of
 * brick, cut in steps, that is repeated in fins every two metres from the front
 * to the back. Measured on the photograph of its front with the plan of the
 * cadastre for scale; the fins, counted on the aerial photograph; the slab with
 * the cross, by both. The roof between fins, the back and the parish house are
 * worked out from the front and from their shadows.
 */
import { foot } from './barrioKit'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, Frame, type Local } from './santoDomingoKit'
import { limb } from './sculpt'

const BRICK = paint(0xae8475, 'brick'), WORN = paint(0x8a6351, 'brick'), DEEP = paint(0x6f4f45, 'brick'), TILE = paint(0xa56a58, 'tile'), ROOF = paint(0x8f867a, 'plaster'), CREAM = paint(0xcfc0a8, 'plaster')
const VOID = paint(0x0e0b0a, 'plaster'), GRILLE = paint(0x15171a, 'rail'), IRON = paint(0x1d1c1c, 'iron'), BRONZE = paint(0x4a4334, 'metal'), STAINED = paint(0x3a2c14, 'glow'), GLASS = paint(0x20242a, 'glass')

/** Its front, from the south corner to the north one: everything is the same at both sides of the middle. */
const F = new Frame([-889.7, -627.4], [-901.9, -650.4]), W = 26.04, MID = W / 2
/** From one fin to the next, how thick they are, and how many. */
const STEP = 1.855, THICK = 0.9, FINS = 19

/** The line of one side, from the ground up: how far along and how high. */
type Chain = readonly Point[]
const AISLE: readonly [Chain, Chain] = [
  [[0, 0], [0.04, 1.24], [0.46, 2.02], [0.46, 4.39], [0.94, 5.33], [0.95, 7.68], [1.57, 8.72], [1.59, 10.49]],
  [[3.64, 0], [3.67, 6.55], [2.68, 8.3], [2.67, 9.54], [2.08, 10.49]],
]
/** Between fins the wall stands further in. */
const AISLE_CORE: readonly [Chain, Chain] = [[[0.55, 0], [0.55, 1.2], [0.98, 2], [0.98, 4.4], [1.45, 5.35], [1.45, 6.95]], [[3.64, 0], [3.67, 6.55], [3.1, 7.25]]]
/** Half of the body of the front: a slab that goes up over everything, and the slope from it to the valley. */
const FRONT: readonly [Chain, Chain] = [
  [[6.65, 0], [6.65, 4.06], [6.79, 6.5], [7.32, 7.55], [8.5, 9.6], [8.53, 12.97], [8.93, 13.82], [8.93, 16.1], [9.5, 17.25], [9.5, 18.2], [10.04, 18.58]],
  [[11.28, 0], [11.28, 4.52], [MID, 4.52], [MID, 10.91], [11.42, 12.55], [10.05, 14.15], [10.05, 18.58]],
]
const NAVE: readonly [Chain, Chain] = [[[7.3, 7.1], [8.5, 9.6], [8.53, 12.75], [9, 13.45]], [[MID, 7.1], [MID, 12.95], [11.3, 12.85], [9.95, 12.55], [9.5, 13.45]]]
const NAVE_CORE: readonly [Chain, Chain] = [[[7.6, 7.1], [9.05, 9.6], [9.05, 12.05]], [[MID, 7.1], [MID, 12.45], [9.6, 12.15]]]
const RIB: Chain = [[2.9, 7.4], [3.9, 7.98], [5, 8.2], [6.1, 8.02], [7.3, 7.5]], VAULT: Chain = [[2.9, 7.05], [3.9, 7.5], [5, 7.68], [6.1, 7.55], [7.3, 7.2]]

const swap = (chain: Chain): Chain => chain.map(([u, y]) => [W - u, y])
/** Where the line goes at a height, on the piece that has `inside` between its ends. */
function along(chain: Chain, y: number, inside: number): number {
  for (let i = 1; i < chain.length; i += 1) {
    const [u0, y0] = chain[i - 1]!, [u1, y1] = chain[i]!
    if (y0 < inside && y1 > inside) return u0 + ((u1 - u0) * (y - y0)) / (y1 - y0)
  }
  return chain[chain.length - 1]![0]
}

/** What the two lines have between them, from `d0` to `d1`: its faces at both ends, from `from` up (`near`, only from nearby), and its edges all along, but for the middle of the church. */
function leaf(m: Mason, [near, far]: readonly [Chain, Chain], right: boolean, d0: number, d1: number, edge: Paint, face: Paint, from = 0, ends: 'both' | 'near' | 'none' = 'both', inner: Paint = edge): void {
  const left = right ? swap(far) : near, other = right ? swap(near) : far
  if (ends !== 'none') {
    const levels = [...new Set([from, ...left, ...other].map((p) => (typeof p === 'number' ? p : p[1])))].filter((y) => y >= from).sort((a, b) => a - b), top = Math.min(left[left.length - 1]![1], other[other.length - 1]![1])
    for (let i = 1; i < levels.length; i += 1) {
      const [y0, y1] = [levels[i - 1]!, levels[i]!], mid = (y0 + y1) / 2
      if (y1 - y0 < 0.02 || y1 > top + 0.001) continue
      const a = along(left, y0, mid), b = along(other, y0, mid), c = along(other, y1, mid), d = along(left, y1, mid)
      const draw = (): void => { m.quad([a, y0, d1], [b, y0, d1], [c, y1, d1], [d, y1, d1], face); m.quad([b, y0, d0], [a, y0, d0], [d, y1, d0], [c, y1, d0], face) }
      if (ends === 'near') closer(m, 1, draw)
      else draw()
    }
  }
  for (const [chain, s] of [[left, -1], [other, 1]] as const) for (let i = 1; i < chain.length; i += 1) {
    const [u0, y0] = chain[i - 1]!, [u1, y1] = chain[i]!
    if ((u0 === MID && u1 === MID) || y1 < from) continue
    const p = (right ? s < 0 : s > 0) ? inner : edge
    if (s < 0) m.quad([u0, y0, d0], [u0, y0, d1], [u1, y1, d1], [u1, y1, d0], p)
    else m.quad([u0, y0, d1], [u0, y0, d0], [u1, y1, d0], [u1, y1, d1], p)
  }
  const [a, y] = left[left.length - 1]!, [b, h] = other[other.length - 1]!
  if (b - a > 0.01) m.quad([a, y, d1], [b, h, d1], [b, h, d0], [a, y, d0], edge)
}

export function javier(m: Mason): void {
  F.stand(m, 'front', 0, W, -60, 0)
  m.flood = { colour: [0.6, 0.47, 0.36], from: [0], reach: 6 }
  for (const right of [false, true]) {
    aisle(m, right)
    // The body of the front, and at the back another like it, that only its shadow tells.
    leaf(m, FRONT, right, -4.95, 0, BRICK, BRICK)
    leaf(m, FRONT, right, -34.2, -29.3, BRICK, BRICK)
    nave(m, right)
  }
  front(m)
  valley(m, -4.9, -0.7)
  valley(m, -33.5, -29.4)
  cross(m)
  back(m)
  m.at([0, 0], [1, 0])
}

/** One side: the wall in its fins, and the arches that go from it to the body in the middle. */
function aisle(m: Mason, right: boolean): void {
  const at = (u: number): number => (right ? W - u : u), end = -FINS * STEP + STEP - THICK
  // Behind the third arch the porch ends, and the church is closed.
  leaf(m, AISLE_CORE, right, end, -THICK, DEEP, DEEP, 0, 'none')
  m.quad([at(right ? 3.1 : 1.45), right ? 7.25 : 6.95, -THICK], [at(right ? 1.45 : 3.1), right ? 6.95 : 7.25, -THICK], [at(right ? 1.45 : 3.1), right ? 6.95 : 7.25, end], [at(right ? 3.1 : 1.45), right ? 7.25 : 6.95, end], DEEP)
  const porch = -4.7
  for (let i = 1; i < VAULT.length; i += 1) {
    const [a, b] = right ? [VAULT[i]!, VAULT[i - 1]!] : [VAULT[i - 1]!, VAULT[i]!]
    m.quad([at(a[0]), a[1], porch], [at(b[0]), b[1], porch], [at(b[0]), b[1], end], [at(a[0]), a[1], end], ROOF, 0.4, 0.8)
    m.quad([at(b[0]), 3, end], [at(a[0]), 3, end], [at(a[0]), a[1], end], [at(b[0]), b[1], end], BRICK)
    m.quad([at(a[0]), 0, porch], [at(b[0]), 0, porch], [at(b[0]), b[1], porch], [at(a[0]), a[1], porch], BRICK, 0.5, 0.7)
  }
  // The rose window over the door, at the end of the porch, and the gate before them.
  m.disc(at(5.2), 6.3, 0.8, porch + 0.04, STAINED, 0.5, 14)
  m.panel(at(5.2) - 1.05, at(5.2) + 1.05, 0, 4.1, porch + 0.04, VOID)
  m.panel(right ? 19.4 : 3.65, right ? 22.4 : 6.65, 0, 2.95, -0.1, GRILLE, 0.3)
  leaf(m, AISLE, right, -THICK, 0, BRICK, BRICK)
  for (let k = 0; k < FINS; k += 1) {
    if (k) fin(m, right, -k * STEP)
    rib(m, right, -k * STEP, k < 3)
  }
}

/** A fin: under seven metres only what comes out of the wall, and over them a blade of brick by itself. From across the city its edge is enough. */
function fin(m: Mason, right: boolean, d1: number): void {
  const at = (u: number): number => (right ? W - u : u), d0 = d1 - THICK, own = AISLE[0], core = AISLE_CORE[0]
  const side = (a: Point, b: Point, c: Point, e: Point): void => {
    const q = (d: number): Local[] => [a, b, c, e].map(([u, y]): Local => [at(u), y, d]), [f, g] = [q(d1), q(d0)]
    if (right) { m.quad(f[1]!, f[0]!, f[3]!, f[2]!, BRICK, 0.5, 0.85); m.quad(g[0]!, g[1]!, g[2]!, g[3]!, BRICK, 0.5, 0.85) } else { m.quad(f[0]!, f[1]!, f[2]!, f[3]!, BRICK, 0.5, 0.85); m.quad(g[1]!, g[0]!, g[3]!, g[2]!, BRICK, 0.5, 0.85) }
  }
  closer(m, 1, () => { for (let i = 1; i < core.length; i += 1) side(own[i - 1]!, core[i - 1]!, core[i]!, i === core.length - 1 ? [0.95, 6.95] : own[i]!) })
  const blade: readonly [Chain, Chain] = [[[0.95, 6.95], [0.95, 7.68], [1.57, 8.72], [1.59, 10.49]], [[3.43, 6.95], [2.68, 8.3], [2.67, 9.54], [2.08, 10.49]]]
  leaf(m, blade, right, d0, d1, BRICK, BRICK, 6.95)
  for (let i = 1; i < 6; i += 1) {
    const [u0, y0] = own[i - 1]!, [u1, y1] = i === 5 ? [0.95, 6.95] as const : own[i]!, p = i < 3 ? WORN : BRICK
    if (right) m.quad([at(u0), y0, d1], [at(u0), y0, d0], [at(u1), y1, d0], [at(u1), y1, d1], p)
    else m.quad([u0, y0, d0], [u0, y0, d1], [u1, y1, d1], [u1, y1, d0], p)
  }
}

/** The arch of one fin over the aisle: the first three have the sky behind them. */
function rib(m: Mason, right: boolean, d1: number, open: boolean): void {
  const at = (u: number): number => (right ? W - u : u), d0 = d1 - THICK
  for (let i = 1; i < RIB.length; i += 1) {
    const [n, k] = right ? [i, i - 1] : [i - 1, i], [a, b, c, e] = [RIB[n]!, RIB[k]!, VAULT[n]!, VAULT[k]!]
    m.quad([at(a[0]), a[1], d1], [at(b[0]), b[1], d1], [at(b[0]), b[1], d0], [at(a[0]), a[1], d0], BRICK)
    closer(m, 1, () => {
      m.quad([at(c[0]), c[1], d1], [at(e[0]), e[1], d1], [at(b[0]), b[1], d1], [at(a[0]), a[1], d1], BRICK)
      m.quad([at(e[0]), e[1], d0], [at(c[0]), c[1], d0], [at(a[0]), a[1], d0], [at(b[0]), b[1], d0], BRICK)
    })
    if (open) m.quad([at(c[0]), c[1], d0], [at(e[0]), e[1], d0], [at(e[0]), e[1], d1], [at(c[0]), c[1], d1], DEEP)
  }
}

/** Half of the middle, from the body of the front to the one of the back. */
function nave(m: Mason, right: boolean): void {
  leaf(m, NAVE_CORE, right, -21.2, -4.95, DEEP, DEEP, 7.1, 'none', ROOF)
  for (let k = 3; k < 12; k += 1) leaf(m, NAVE, right, -k * STEP - THICK, -k * STEP, BRICK, BRICK, 7.1, 'near')
  // Over the altar a flat roof, higher; behind it a low piece, up to the body of the back.
  const high: readonly [Chain, Chain] = [[[7.6, 7.1], [8.5, 9.6], [8.5, 14.3]], [[MID, 7.1], [MID, 14.3]]]
  leaf(m, high, right, -26.6, -21.2, BRICK, BRICK, 7.1)
  m.quad([right ? MID : 8.9, 14.32, -21.6], [right ? W - 8.9 : MID, 14.32, -21.6], [right ? W - 8.9 : MID, 14.32, -26.2], [right ? MID : 8.9, 14.32, -26.2], ROOF)
  leaf(m, NAVE_CORE, right, -29.3, -26.6, DEEP, DEEP, 7.1, 'none', ROOF)
  // The valleys of both bodies are lower than its roof, and would look into it.
  const [a, b] = right ? [MID, W - 11.3] : [11.3, MID]
  m.quad([a, 10.8, -4.94], [b, 10.8, -4.94], [b, 12.42, -4.94], [a, 12.42, -4.94], DEEP)
  m.quad([b, 10.8, -29.31], [a, 10.8, -29.31], [a, 12.42, -29.31], [b, 12.42, -29.31], DEEP)
}

/** Between its two slabs the front has a little roof of tiles, that hides in the valley. */
function valley(m: Mason, d0: number, d1: number): void {
  for (const s of [-1, 1]) {
    const line = ([[MID, 10.91], [11.42, 12.55], [10.05, 14.15]] as const).map(([u, y]): Point => [MID + s * (MID - u), y + 0.06])
    for (let i = 1; i < 3; i += 1) {
      const [a, b] = [line[i - 1]!, line[i]!], n: Local = [-s * 0.6, 0.8, 0]
      if (s > 0) m.quad([a[0], a[1], d1], [b[0], b[1], d1], [b[0], b[1], d0], [a[0], a[1], d0], TILE, 0.5, 1, [n, n, n, n])
      else m.quad([b[0], b[1], d1], [a[0], a[1], d1], [a[0], a[1], d0], [b[0], b[1], d0], TILE, 0.5, 1, [n, n, n, n])
    }
  }
}

function front(m: Mason): void {
  // The door is deep under the brick, behind its own gate.
  m.panel(11.28, 15.78, 0, 4.52, -3, VOID)
  m.panel(11.28, 15.78, 0, 3.05, -0.12, GRILLE, 0.3)
  m.block(13.02 + 0.08, 13.02 + 0.2, 5.9, 7.45, 0.02, 0.1, IRON)
  m.block(12.64, 13.64, 6.92, 7.03, 0.02, 0.1, IRON)
  // Brick of another firing, up to two metres.
  for (const [a, b] of [[0.46, 3.64], [6.65, 11.28], [14.76, 19.39], [22.4, 25.58]] as const) foot(m, a, b, WORN, 2.04)
  // Two bells look through the slab of the south, one behind the other.
  for (const d of [-1.36, -3.14]) {
    for (const [u, s] of [[10.07, 1], [8.9, -1]] as const) {
      const [a, b] = s > 0 ? [d + 0.42, d - 0.42] : [d - 0.42, d + 0.42]
      m.quad([u, 14.32, a], [u, 14.32, b], [u, s > 0 ? 17 : 16.1, b], [u, s > 0 ? 17 : 16.1, a], VOID)
    }
    closer(m, 1, () => limb(m, [10.12, 15.15, d], [10.12, 15.75, d], 0.36, 0.14, BRONZE, 8))
  }
}

/** The tallest slab, over the altar, with a cross of iron on its side: straight to the north, and in steps to the south. */
function cross(m: Mason): void {
  const steps: Chain = [[13.5, 14.3], [13.6, 17.3], [14.17, 18.25], [14.17, 18.74], [14.63, 19.3], [14.63, 21.1], [15.38, 22.42], [15.38, 24.71], [15.7, 25.6]]
  m.flood = { colour: [0.6, 0.47, 0.36], from: [14.3], reach: 9 }
  leaf(m, [steps, [[16.24, 14.3], [16.24, 25.45]]], false, -26.6, -22, BRICK, BRICK, 14.3)
  m.quad([16.3, 20.2, -24.24], [16.3, 20.2, -24.36], [16.3, 24.57, -24.36], [16.3, 24.57, -24.24], IRON)
  m.quad([16.3, 23.46, -23.14], [16.3, 23.46, -25.47], [16.3, 23.58, -25.47], [16.3, 23.58, -23.14], IRON)
}

/** Three wider fins over a yard, and the parish house, with two hipped roofs behind one parapet. */
function back(m: Mason): void {
  m.flood = { colour: [0.5, 0.42, 0.32], from: [0], reach: 6 }
  F.block(m, 0.8, 25.6, -44.6, -34.2, 0, 4.4, DEEP)
  F.block(m, 10, 17, -44.6, -34.2, 4.4, 7.6, DEEP)
  F.stand(m, 'front', 0, W, -60, 0)
  m.quad([0.8, 4.42, -34.2], [25.6, 4.42, -34.2], [25.6, 4.42, -44.6], [0.8, 4.42, -44.6], ROOF, 0.4, 0.7)
  m.quad([10, 7.62, -34.2], [17, 7.62, -34.2], [17, 7.62, -44.6], [10, 7.62, -44.6], ROOF, 0.4, 0.8)
  for (const d of [-36.1, -38.8, -41.5]) for (const right of [false, true]) {
    leaf(m, [[[0.3, 0], [0.5, 4.4], [1.2, 8]], [[10, 4.4], [10, 8]]], right, d - THICK, d, BRICK, BRICK, 4.4)
    const at = (u: number): number => (right ? W - u : u)
    if (right) m.quad([at(0.3), 0, d], [at(0.3), 0, d - THICK], [at(0.5), 4.4, d - THICK], [at(0.5), 4.4, d], BRICK)
    else m.quad([0.3, 0, d - THICK], [0.3, 0, d], [0.5, 4.4, d], [0.5, 4.4, d - THICK], BRICK)
  }
  const [u0, u1, d0, d1, top] = [0.7, 26.4, -54.2, -44.6, 12]
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = F.stand(m, side, u0, u1, d0, d1), n = Math.round(l / 3.3)
    m.panel(0, l, 0, top, 0, CREAM)
    if (side !== 'front') foot(m, 0, l, WORN, 1.1)
    if (side !== 'front') for (let i = 0; i < n; i += 1) for (const y of [1.7, 5.2, 8.6]) m.panel(((i + 0.5) * l) / n - 0.55, ((i + 0.5) * l) / n + 0.55, y, y + 1.45, 0.04, GLASS, ((i * 7 + y) % 3) / 3)
  }
  F.stand(m, 'front', 0, W, -60, 0)
  m.quad([u0, top - 0.6, d1], [u1, top - 0.6, d1], [u1, top - 0.6, d0], [u0, top - 0.6, d0], ROOF)
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = F.stand(m, side, u0, u1, d0, d1)
    m.back(0.2, l - 0.2, top - 0.6, top, -0.25, CREAM, 0.7)
    m.quad([0, top, 0], [l, top, 0], [l - 0.25, top, -0.25], [0.25, top, -0.25], CREAM)
  }
  for (const [a, b] of [[4.4, 12.6], [15.8, 24]] as const) F.hipped(m, a, b, d0 + 0.6, d1 - 1.1, top - 0.1, 14, TILE, 0.3)
}
