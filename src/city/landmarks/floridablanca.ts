/**
 * The Count of Floridablanca in his garden: a column on a pink die, with four white lions round its foot, in the middle
 * of a round basin of blue water with a railing. The basin, from the aerial photograph; the rest, from photographs, by
 * the height of the railing.
 */
import { type Mason, paint, type Point } from './mason'
import { bare, closer, facing, limb, person, plinth, type Pose, ROUND, round, sweep } from './sculpt'

const SPOT: Point = [-84.9, 498], HEADING = 0.1, R = 5
const WATER = paint(0x93b9ba, 'plaster'), KERB = paint(0xb9b2a4, 'plaster'), STEP = paint(0x9c9180), PINK = paint(0xb2958b, 'plaster'), WHITE = paint(0xddd7ca, 'plaster'), CREAM = paint(0xd6c7a6, 'plaster'), RAIL = paint(0x1b1e1f, 'rail')

export function floridablanca(m: Mason): void {
  m.flood = { colour: [0.5, 0.47, 0.4], from: [0], reach: 5 }
  sweep(m, SPOT, 0, ROUND, 32, [[R + 0.35, 0], [R + 0.35, 0.32], [R, 0.32], [R, 0.2]], KERB)
  m.flood = { colour: [0.24, 0.38, 0.38], from: [0], reach: 6 }
  bare(m, SPOT, 32, [[R, 0.24, 0.75], [R * 0.55, 0.24, 0.95], [1, 0.24, 0.6]], WATER)
  sweep(m, SPOT, 0, ROUND, 32, [[R + 0.18, 0.32], [R + 0.18, 1.2]], RAIL, true, 1, 0.2)
  m.flood = { colour: [0.72, 0.64, 0.5], from: [0], reach: 8 }
  // Steps in a cross, and the four sides over them.
  for (const [w, d] of [[2.15, 0.95], [0.95, 2.15]] as const) plinth(m, SPOT, HEADING, [[w, d, 0.2], [w, d, 0.52], [w - 0.4, d - 0.02, 0.53], [w - 0.4, d - 0.02, 0.84], [0.5, 0.5, 0.85]], STEP)
  plinth(m, SPOT, HEADING, [[1.18, 1.18, 0.83], [1.18, 1.18, 1.4], [1, 1, 1.42]], PINK)
  plinth(m, SPOT, HEADING, [[0.98, 0.98, 1.4], [0.94, 0.94, 2.1], [1.06, 1.06, 2.14], [1.06, 1.06, 2.28], [0.74, 0.74, 2.32]], WHITE)
  plinth(m, SPOT, HEADING, [[0.74, 0.74, 2.3], [0.7, 0.7, 4.2]], PINK)
  plinth(m, SPOT, HEADING, [[0.72, 0.72, 4.16], [0.92, 0.92, 4.34], [0.92, 0.92, 4.46], [0.56, 0.56, 4.62], [0.56, 0.56, 4.72], [0.4, 0.4, 4.73]], WHITE)
  closer(m, 1, () => { for (let k = 0; k < 4; k += 1) {
    facing(m, SPOT, HEADING + (k * Math.PI) / 2)
    if (k) m.box(-0.5, 0.5, 2.55, 3.95, 0.68, 0.76, WHITE)
    else m.arms(0, 2.6, 0.8, 1.3, 0.73, WHITE)
    // A lion at each corner, mane and muzzle.
    facing(m, SPOT, HEADING + Math.PI / 4 + (k * Math.PI) / 2)
    m.turned(0, 1.28, 1.42, [[0.12, 0], [0.24, 0.12], [0.26, 0.32], [0.17, 0.5], [0, 0.56]], WHITE, 9, 0.12)
    limb(m, [0, 1.66, 1.45], [0, 1.6, 1.64], 0.13, 0.085, WHITE, 6)
  } })
  m.flood = { colour: [0.72, 0.64, 0.5], from: [4.6], reach: 7 }
  facing(m, SPOT, HEADING)
  m.turned(0, 0, 4.72, [[0.56, 0], [0.56, 0.1], [0.47, 0.18], [0.43, 2]], CREAM, 24, 0.09)
  sweep(m, SPOT, 0, ROUND, 16, [[0.46, 6.7], [0.54, 6.76], [0.54, 6.86], [0.42, 6.95], [0, 6.96]], CREAM)
  facing(m, SPOT, HEADING)
  // In coat, breeches and wig, with the cloak of his order down to his heels.
  const pose: Pose = { h: 2, y: 6.95 }
  person(m, CREAM, { ...pose, arms: [[[-0.125, 0.8, 0], [-0.21, 0.67, 0.02], [-0.25, 0.62, 0.16]], [[0.125, 0.8, 0], [0.19, 0.64, 0.01], [0.13, 0.53, 0.1]]] })
  round(m, pose, [[0.135, 0.36], [0.1, 0.55], [0.13, 0.76], [0.11, 0.82]], CREAM, 12, 0, 0.8)
  round(m, pose, [[0.19, 0], [0.17, 0.4], [0.15, 0.76], [0.06, 0.86]], CREAM, 14, 0.07, 0.6, 0.08)
  closer(m, 2, () => { for (const s of [-1, 1]) limb(m, [s * 0.12, 6.95 + 1.86, 0], [s * 0.13, 6.95 + 1.76, 0], 0.05, 0.05, CREAM, 6) })
}
