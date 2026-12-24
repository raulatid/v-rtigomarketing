/**
 * The monument to Fernández Caballero, before the Romea: a battered block with the muses of music in relief at both
 * sides, the composer in stone against a pillar and, on top of it, a girl of bronze with her arm up. From photographs of
 * its four sides; its height, by the windows behind.
 */
import { type Mason, paint, type Point } from './mason'
import { type Arm, beside, closer, facing, person, plinth, type Pose, round } from './sculpt'

const SAND = paint(0xc0aa86, 'ashlar'), SMOOTH = paint(0xc4ae8a, 'plaster'), PALE = paint(0xd3c3a4, 'plaster'), BRONZE = paint(0x4a5a4c, 'metal'), PLAQUE = paint(0x3b3a34, 'metal')
const SPOT: Point = [-161, -262], WEST = (261 * Math.PI) / 180

export function caballero(m: Mason): void {
  m.flood = { colour: [0.56, 0.48, 0.36], from: [0], reach: 7 }
  plinth(m, SPOT, WEST, [[1.95, 2.1, 0], [1.95, 2.1, 0.22], [1.6, 1.75, 0.24]], SMOOTH)
  plinth(m, SPOT, WEST, [[1.52, 1.68, 0.22], [1.36, 1.52, 0.5], [1.2, 1.36, 2.75], [1.2, 1.36, 2.8], [1.08, 1.24, 2.82], [1.05, 1.2, 3.42], [0.4, 0.6, 3.44]], SAND)
  closer(m, 2, () => m.arms(0, 1.75, 0.6, 0.85, 1.42, PLAQUE))
  // Two at each side, half out of the stone.
  closer(m, 1, () => { for (const side of [-1, 1]) for (const [k, u] of [-0.68, 0.62].entries()) {
    const heading = WEST + (side * Math.PI) / 2
    facing(m, beside(SPOT, heading, 0, 1.32), heading)
    const pose: Pose = { h: 2.5, y: 0.35, u, d: -0.06 }, harp: Arm = [[0.125, 0.8, 0], [0.17, 0.68, 0.06], [0.02, 0.66, 0.13]]
    person(m, SMOOTH, { ...pose, robe: k === 0, arms: [[[-0.125, 0.8, 0], [-0.17, 0.66, 0.05], [-0.02, 0.6, 0.13]], harp] })
    round(m, { ...pose, u: u + 0.1, d: pose.d! + 0.3, y: 1.75 }, [[0, 0], [0.09, 0.03], [0.1, 0.09], [0, 0.17]], SMOOTH, 8, 0, 0.5)
  } })
  // The pillar, back from the middle, and the composer before it.
  const pillar = beside(SPOT, WEST, 0, -0.42)
  m.flood = { colour: [0.56, 0.48, 0.36], from: [3.4], reach: 6 }
  plinth(m, pillar, WEST, [[0.74, 0.68, 3.42], [0.56, 0.52, 5.75], [0.5, 0.46, 5.77], [0.48, 0.44, 6.3], [0, 0, 6.32]], SAND)
  plinth(m, beside(SPOT, WEST, 0, 0.62), WEST, [[0.46, 0.4, 3.42], [0.46, 0.4, 3.6], [0, 0, 3.6]], PALE)
  const he: Pose = { h: 2.05, y: 3.6, d: -0.05 }
  person(m, PALE, { ...he, robe: true, arms: [[[-0.125, 0.8, 0], [-0.17, 0.66, 0.05], [0.02, 0.69, 0.13]], [[0.125, 0.8, 0], [0.18, 0.64, 0.03], [0.1, 0.55, 0.13]]] })
  round(m, he, [[0.17, 0], [0.16, 0.5], [0.145, 0.78], [0.05, 0.87]], PALE, 14, 0.05, 0.6, 0.07)
  round(m, he, [[0.012, 0.78], [0.05, 0.86], [0.045, 0.9]], PALE, 8, 0, 1, -0.045)
  m.flood = { colour: [0.7, 0.6, 0.45], from: [6.2], reach: 6 }
  facing(m, pillar, WEST)
  const she: Pose = { h: 1.7, y: 6.32 }
  person(m, BRONZE, { ...she, arms: [[[-0.115, 0.8, 0], [-0.16, 0.64, -0.01], [-0.15, 0.48, 0.03]], [[0.115, 0.8, 0], [0.2, 0.92, 0.02], [0.2, 1.1, 0.03]]] })
  round(m, she, [[0.045, 0.83], [0.066, 0.9], [0.062, 0.97], [0, 1.01]], BRONZE, 10, 0, 1, 0.012)
  round(m, { ...she, u: -0.27 }, [[0.05, 0.06], [0.045, 0.3], [0.02, 0.5]], BRONZE, 7, 0.2)
}
