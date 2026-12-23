/** Where the clocks of the city are: for the stone that frames them (`cathedral.ts`, `civic.ts`) and for what tells the time on them (`../clocks.ts`). */
import type { Point } from './mason'

/** The cathedral's axes: `OUT` of its front, `SOUTH` along it. */
export const OUT: Point = [-0.92, 0.39], SOUTH: Point = [0.39, 0.92]
/** The tower's third body: the middle of its plan, half its width, and the height, radius and depth of the dial on each of its fronts. */
export const TOWER_CLOCK = { south: 0.6, out: 0.4, half: 8.7, y: 51.15, radius: 1.2, proud: 0.24 } as const
/** In the pediment of the town hall. */
export const HALL_CLOCK = { y: 17.05, radius: 0.78, proud: 1.57 } as const

export interface Dial { at: readonly [number, number, number]; /** Towards the three, seen from the street. */ right: Point; radius: number }

export function dialOn(a: Point, b: Point, y: number, proud: number, radius: number): Dial {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), right: Point = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  return { at: [(a[0] + b[0]) / 2 - right[1] * proud, y, (a[1] + b[1]) / 2 + right[0] * proud], right, radius }
}

export function towerDials(): Dial[] {
  const { south, out, half, y, radius, proud } = TOWER_CLOCK
  const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([s, n]): Point => {
    const along = south + s! * half, forth = out + n! * half
    return [OUT[0] * forth + SOUTH[0] * along, OUT[1] * forth + SOUTH[1] * along]
  })
  return corners.map((a, i) => dialOn(a, corners[(i + 1) % 4]!, y, proud, radius))
}
