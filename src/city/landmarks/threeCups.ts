/**
 * The fountain of the Three Cups: three trumpets of white concrete of as many heights in a wide round pool, that is dry.
 * White over white they would be lost from the air, so the snow has melted where it does: in the wet of the cups, where
 * they shelter the floor and down the middle of the pool. Places and widths, from the aerial photograph; heights, from a photograph with people in it.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, facing, ROUND, type Spot, sweep } from './sculpt'

const POOL: Point = [726.6, -870.4], R = 15.9
const WHITE = paint(0xe9e6dd, 'plaster'), SAND = paint(0xc9bfa9, 'plaster'), KERB = paint(0xb7b0a3, 'plaster'), FLAG = paint(0xa79f92), WET = paint(0x4d5a60, 'lacquer'), DAMP = paint(0xa8a292, 'plaster')
/** Where, how high its lip and how far it reaches. */
const CUPS: readonly (readonly [spot: Point, h: number, r: number])[] = [[[724.4, -866.5], 9, 2.55], [[725.6, -875.3], 7, 2.3], [[731.2, -870.6], 5, 2]]

export function threeCups(m: Mason): void {
  m.flood = { colour: [0.12, 0.11, 0.09], from: [0], reach: 5 }
  sweep(m, POOL, 0, ROUND, 40, [[R + 1.6, 0], [R + 1.6, 0.05], [R + 0.42, 0.06]], FLAG)
  sweep(m, POOL, 0, ROUND, 40, [[R + 0.42, 0.04], [R + 0.42, 0.36], [R, 0.36], [R, 0.07]], KERB)
  // The floor falls towards the middle, for the last of the rain.
  sweep(m, POOL, 0, ROUND, 40, [[R, 0.09], [R * 0.6, 0.07]], SAND)
  m.at([0, 0], [1, 0])
  bare(m, POOL, 40, [[R * 0.8, 0.1, 1], [R * 0.45, 0.095, 0.85], [0, 0.09, 0.75]], DAMP, 0.09)
  // Its own shadow at the foot of each.
  for (const [spot, , r] of CUPS) bare(m, spot, 20, [[r * 1.3, 0.105, 0.78], [r * 0.85, 0.11, 0.36], [0, 0.115, 0.28]], DAMP)
  m.flood = { colour: [0.72, 0.7, 0.64], from: [0], reach: 9 }
  for (const [spot, h, r] of CUPS) {
    // Stem and trumpet in one line, over the lip and down inside.
    const n = 24, line = [[0.62, 0.05], [0.42, 0.14], [0.26, 0.42], [0.225, 1], [0.225, h * 0.5], [0.3, h * 0.66], [0.52, h * 0.79], [r * 0.42, h * 0.89], [r * 0.72, h * 0.96], [r, h - 0.06], [r + 0.02, h]] as const
    sweep(m, spot, 0, ROUND, n, line, WHITE)
    sweep(m, spot, 0, ROUND, n, [[r + 0.02, h], [r - 0.13, h]], WHITE)
    m.at([0, 0], [1, 0])
    bare(m, spot, n, [[r - 0.13, h, 0.95], [r * 0.7, h * 0.975, 0.8], [r * 0.4, h * 0.905, 0.55], [0, h * 0.8, 0.3]], WET)
  }
  facing(m, [727.4, -871.4], 0.4)
  closer(m, 1, () => m.block(-1.3, 1.3, 0.05, 0.5, -0.3, 0.3, KERB))
}

/** Rings from the outside in, of (radius, height, light) round a spot, where no snow lies: it goes by the normal, and these lie down. The outer one is as ragged as the edge of a thaw. */
function bare(m: Mason, [x, z]: Point, n: number, rings: readonly Spot[], p: Paint, ragged = 0): void {
  const lying: Spot = [0.48, 0.3, 0.82]
  for (let i = 0; i + 1 < rings.length; i += 1) for (let k = 0; k < n; k += 1) {
    const [r, y, light] = rings[i]!, [s, v, dim] = rings[i + 1]!, a = (k / n) * ROUND, b = ((k + 1) / n) * ROUND
    const at = (radius: number, height: number, t: number): Spot => [x + Math.cos(t) * radius, height, z + Math.sin(t) * radius]
    const thaw = (t: number): number => (i ? r : r * (1 + ragged * (Math.sin(t * 3 + 1) + 0.7 * Math.sin(t * 7) + 0.5 * Math.sin(t * 13 + 2))))
    m.quad(at(thaw(b), y, b), at(thaw(a), y, a), at(s, v, a), at(s, v, b), p, 0.5, [light, light, dim, dim], [lying, lying, lying, lying])
  }
}
