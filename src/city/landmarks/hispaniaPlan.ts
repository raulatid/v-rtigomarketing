/**
 * The measures of the Edificio Hispania, for its stone (`hispania.ts`) and for
 * whoever lives in it (`../hispania.ts`). It is drawn on its own axes, turned
 * nineteen degrees from the map: `u` along the party wall to the east and `v`
 * out of it to the south, from the corner where the wall starts.
 */
import type { Point } from './mason'

const CORNER: Point = [-341.3, -571.2], EAST: Point = [0.9451247, 0.3267098]
/** From its own axes to the map. */
export const spot = ([u, v]: Point): Point => [CORNER[0] + u * EAST[0] - v * EAST[1], CORNER[1] + u * EAST[1] + v * EAST[0]]

/** From one floor to the next, from its third on. */
export const STOREY = 2.845
/** Top of the concrete before each floor. The ground floor is 0, as in any lift. */
export const rim = (floor: number): number => (floor < 3 ? [4.5, 6.2, 9.05][floor]! : 43.35 - (14 - floor) * STOREY)
/** How tall the concrete is, how thick, and how far under its top one walks. */
export const BELT = 1.7, THICK = 0.2, SILL = 1.08

/** An outline from the party wall down the west, along the south and up the east. */
export type Line = readonly Point[]
const WEST: Line = [[-1.3, 0], [-1.3, 0.9], [-2.7, 0.9], [-2.7, 4], [-4, 4], [-4, 8.3], [-5.3, 8.3], [-5.3, 12.5], [-6.5, 12.5], [-6.5, 17.5], [-4.95, 17.5], [-4.95, 19.8], [-0.8, 19.8]]
const EASTERN: Line = [[7, 20.9], [7, 19.1], [11.2, 19.1], [11.2, 17.4], [15, 17.4], [15, 16], [19.25, 16], [19.25, 13.9], [22.35, 13.9], [22.35, 11.5], [26.9, 11.5], [26.9, 0]]
/** Two flats to a floor, from the ninth to the thirteenth, and the terrace of the fourteenth. */
export const HIGH: Line = [...WEST, [-0.8, 20.9], ...EASTERN]
/** Three, from the third to the eighth: the one in the middle has a balcony that stands a little farther out. */
export const LOW: Line = [...WEST, [-0.8, 21.25], [2.1, 21.25], [2.1, 20.9], ...EASTERN]

/** The same line pushed inwards; its ends slide along the party wall. */
export function pushed(line: Line, by: number): Point[] {
  const way = (i: number): Point => { const [a, b] = [line[i]!, line[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  return line.map(([u, v], i): Point => {
    const p = way(Math.max(0, i - 1)), q = way(Math.min(line.length - 2, i)), k = by / (1 + p[0] * q[0] + p[1] * q[1])
    return [u + (p[1] + q[1]) * k, v - (p[0] + q[0]) * k]
  })
}

/** Where the flat of the tenth looks at the square: its terrace, from the west round to the party wall between the two flats, and the rooms behind it. */
export const TERRACE: { edge: Line; back: Line } = {
  edge: [[-6.5, 15], [-6.5, 17.5], [-4.95, 17.5], [-4.95, 19.8], [-0.8, 19.8], [-0.8, 20.9], [7, 20.9], [7, 19.1], [11.2, 19.1]],
  back: [[-6.24, 15], [-4.3, 15], [-4.3, 17.3], [-1, 17.3], [-1, 18.6], [6.6, 18.6], [6.6, 16.9], [10.94, 16.9], [10.94, 18.9]],
}
/** The floor of the lady and her company. */
export const TENTH = 10
