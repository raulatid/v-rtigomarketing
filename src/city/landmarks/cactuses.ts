/**
 * The wood of cactuses on the roundabout of the Avenida Juan de Borbón: prickly pears cut out of sheet metal, a tall one
 * and three small ones, on a round of red brick between arcs of flowers. The round and the feet are measured on the aerial
 * photograph, and each pad is drawn after two photographs from the street; which way each looks is by eye.
 */
import { IRON, type Mason, paint, type Paint, type Point } from './mason'
import { closer, facing, plinth, ROUND, type Spot, sweep } from './sculpt'

const MIDDLE: Point = [-1149.5, -935]
const BRICK = paint(0x8f4a38, 'plaster'), KERB = paint(0xc3bdb2, 'plaster'), HEDGE = paint(0x3d5722, 'leaf'), BLOOM = paint(0xb01f38, 'leaf'), LEAVES = paint(0x4a6428, 'leaf')
const STEEL = paint(0xb8bab6, 'metal'), GALVANISED = paint(0x9a9d9a, 'metal'), WHITE = paint(0xd4d4ce, 'plaster'), RED = paint(0xc23b22, 'plaster'), ORANGE = paint(0xd0702a, 'plaster'), RUST = paint(0x7a4a30, 'plaster'), DARK = paint(0x55564f, 'metal')

interface Pad {
  /** Its middle, along the plant and up. */
  u: number
  y: number
  /** Half across and half along. */
  a: number
  b: number
  /** From upright, towards `u`. */
  lean: number
  p: Paint
  /** Turned out of the plane of its plant, and how far before it. */
  turn?: number
  d?: number
  /** Wider at the head than at the foot. */
  heavy?: number
  /** How much it draws in at the middle, as two that have grown together. */
  waist?: number
  hole?: 'square' | 'round'
  /** Teeth along its edge. */
  saw?: boolean
}
interface Plant { at: Point; heading: number; pads: readonly Pad[] }

const PLANTS: readonly Plant[] = [
  { at: [-1149.8, -930], heading: 2.5, pads: [
    { u: 0.05, y: 2.9, a: 0.66, b: 2.72, lean: 0.06, p: STEEL, heavy: 0.36, hole: 'square', saw: true },
    { u: -0.35, y: 6.05, a: 0.6, b: 2.25, lean: -0.1, p: GALVANISED, turn: 0.5, d: 0.16 },
    { u: 1.35, y: 5.75, a: 0.5, b: 1.45, waist: 0.2, lean: 0.3, p: WHITE, turn: -0.4, d: 0.1, hole: 'square' },
    { u: 1.55, y: 7.75, a: 0.88, b: 2.15, lean: 0.95, p: RED, turn: 0.2, d: 0.3, heavy: 0.2, waist: 0.24, hole: 'round' },
  ] },
  { at: [-1143, -942], heading: 2.9, pads: [
    { u: 0, y: 2.25, a: 1.12, b: 2.1, lean: 0, p: DARK, heavy: -0.12, waist: 0.12, hole: 'round' },
    { u: -0.75, y: 4.75, a: 0.44, b: 0.95, lean: -0.3, p: ORANGE, turn: 0.3, d: 0.08 },
    { u: 1.5, y: 3.7, a: 0.4, b: 1.25, lean: 0.5, p: WHITE, turn: 1.2, d: 0.05 },
  ] },
  { at: [-1141.8, -934.1], heading: 1.9, pads: [
    { u: 0, y: 1.6, a: 0.92, b: 1.4, lean: 0.1, p: WHITE, waist: 0.16, heavy: -0.15, hole: 'round' },
    { u: -1.05, y: 2.8, a: 0.4, b: 0.95, lean: -0.35, p: RUST, turn: 0.4, d: 0.07 },
    { u: -0.75, y: 3.85, a: 0.28, b: 0.42, lean: 0.9, p: ORANGE, d: 0.1 },
    { u: 1.75, y: 2.75, a: 0.6, b: 1.3, lean: 1.15, p: GALVANISED, turn: -0.3, d: 0.07, hole: 'square' },
  ] },
  { at: [-1150.2, -940.2], heading: 0.6, pads: [
    { u: 0, y: 1.5, a: 0.85, b: 1.3, lean: 0, p: GALVANISED, hole: 'square' },
    { u: 0.95, y: 3, a: 0.42, b: 1, lean: 0.55, p: RED, turn: 0.5, d: 0.07 },
    { u: -0.7, y: 3.05, a: 0.4, b: 0.85, lean: -0.4, p: WHITE, turn: -0.4, d: 0.07 },
  ] },
]
/** Where its flowers grow, clockwise from the north. */
const BEDS = [[-1.36, 0.86], [1.95, 2.85], [3.2, 3.75]] as const

export function cactuses(m: Mason): void {
  m.flood = { colour: [0.1, 0.08, 0.06], from: [0], reach: 4 }
  sweep(m, MIDDLE, 0, ROUND, 40, [[20, 0], [20, 0.14], [19.6, 0.16], [19.6, 0.1]], KERB)
  sweep(m, MIDDLE, 0, ROUND, 40, [[19.6, 0.12], [10, 0.13], [0, 0.14]], BRICK)
  for (const [from, to] of BEDS) {
    const n = Math.round((to - from) * 7)
    sweep(m, MIDDLE, from, to, n, [[17.4, 0.1], [17.35, 0.55], [17, 0.62], [15.9, 0.62], [15.55, 0.55], [15.5, 0.1]], LEAVES, true, 0.9, 0.05)
    closer(m, 1, () => sweep(m, MIDDLE, from, to, n * 2, [[17, 0.6], [16.8, 0.74], [16.1, 0.74], [15.9, 0.6]], BLOOM, true, 1, 0.72, 0.4))
    closer(m, 1, () => { for (const r of [17.55, 15.35]) sweep(m, MIDDLE, from, to, n, [[r + 0.14, 0.1], [r + 0.12, 0.42], [r - 0.12, 0.42], [r - 0.14, 0.1]], HEDGE, true, 0.8, 0) })
  }
  closer(m, 1, () => {
    for (let a = 3.05; a < 4.95; a += 0.115) sweep(m, [MIDDLE[0] + Math.sin(a) * 14.5, MIDDLE[1] - Math.cos(a) * 14.5], 0, ROUND, 8, [[0.13, 0.12], [0.13, 1.1], [0, 1.14]], paint(0x5a4433, 'iron'))
  })
  m.flood = { colour: [0.6, 0.56, 0.48], from: [0], reach: 8 }
  for (const { at, heading, pads } of PLANTS) {
    plinth(m, at, heading, [[0.3, 0.16, 0.12], [0.07, 0.07, 0.42]], RUST)
    for (const one of pads) pad(m, at, heading, one)
  }
}

/** Metres of sheet, with the frame that stiffens it. */
const THICK = 0.07

function pad(m: Mason, at: Point, heading: number, { u, y, a, b, lean, p, turn = 0, d = 0, heavy = 0, waist = 0, hole, saw = false }: Pad): void {
  // Each turns about its own middle: the frame goes there.
  const c = Math.cos(heading), s = Math.sin(heading), spot: Point = [at[0] - c * u + s * d, at[1] - s * u - c * d]
  const n = 24, cl = Math.cos(lean), sl = Math.sin(lean)
  const across = (v: number): number => a * (1 + heavy * v) * (1 - waist * Math.exp(-(v * v) / 0.05))
  type Rim = (k: number, z: number) => Spot
  // The hole: square with its corners up and down, or an egg.
  const over = hole === 'square' ? 0.42 : 0.3, size = hole === 'square' ? 0.375 : 0.26
  // Both faces are told as a front, each before its own lamps.
  for (const f of [1, -1]) {
    facing(m, spot, heading + turn + (f > 0 ? 0 : Math.PI))
    const put = (x: number, v: number, z: number): Spot => [f * (x * cl + v * sl), y - x * sl + v * cl, z]
    const rim: Rim = (k, z) => { const t = (f * k * ROUND) / n, v = Math.cos(t); return put(Math.sin(t) * across(v), v * b, z) }
    const lip: Rim = (k, z) => {
      const t = (f * k * ROUND) / n, x = Math.sin(t), v = Math.cos(t), r = hole ? (a * size) / (hole === 'square' ? Math.abs(x) + Math.abs(v) : 1) : 0
      return put(x * r, v * r * 1.3 + (hole ? b * over : 0), z)
    }
    for (let k = 0; k < n; k += 1) m.quad(rim(k + 1, THICK / 2), rim(k, THICK / 2), lip(k, THICK / 2), lip(k + 1, THICK / 2), p)
    // Half of the thickness goes with each.
    closer(m, 1, () => { for (let k = 0; k < n; k += 1) {
      m.quad(rim(k, THICK / 2 + 0.015), rim(k + 1, THICK / 2 + 0.015), rim(k + 1, 0), rim(k, 0), saw ? RUST : p)
      if (hole) m.quad(lip(k + 1, THICK / 2), lip(k, THICK / 2), lip(k, 0), lip(k + 1, 0), p)
    } })
    if (saw) closer(m, 2, () => {
      for (let k = 2; k < 46; k += 1) {
        const t = (k / 48) * ROUND, v = Math.cos(t), x = Math.sin(t) * across(v), o = x > 0 ? 1 : -1, e = b * 0.055 * o * f
        const tip = put(x + o * 0.09, v * b, 0), low = put(x, v * b - e, 0), high = put(x, v * b + e, 0)
        m.quad(low, tip, high, high, IRON)
      }
    })
  }
}
