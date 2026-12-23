/** Where the clocks of the city are: for the stone that frames them (`cathedral.ts`, `civic.ts`) and for what tells the time on them (`../clocks.ts`). */
import type { Point } from './mason'

/** The cathedral's axes: `OUT` of its front, `SOUTH` along it. */
export const OUT: Point = [-0.92, 0.39], SOUTH: Point = [0.39, 0.92]
/** The tower's third body: the middle of its plan, half its width, and the height, radius and depth of the dial on each of its fronts. */
export const TOWER_CLOCK = { south: 0.6, out: 0.4, half: 8.7, y: 51.15, radius: 1.2, proud: 0.24 } as const
/** In the pediment of the town hall. */
export const HALL_CLOCK = { y: 17.05, radius: 0.78, proud: 1.57 } as const

/** The old station of Zaraíche: the corners of its head, from the one on the west as one looks at it; the body that stands forward, along that front; its skylight; its clock; and how long and wide the two covered platforms are behind it. */
export const ZARAICHE = {
  west: [-271.9, -949.3], east: [-250.7, -966.8], back: [-257.6, -975.1], home: [-278.7, -957.6], centre: [6.4, 21.5],
  lantern: [[-269.1, -956.2], [-257.7, -965.5]], y: 12.05, radius: 0.62, platforms: { long: 100.2, wide: 6.4 },
} as const
/** Whether a point is on its plan, platforms and all, with half a metre to spare. */
export const onZaraiche = (x: number, z: number): boolean => {
  const { west, east, home } = ZARAICHE, dx = x - west[0], dz = z - west[1], l = Math.hypot(east[0] - west[0], east[1] - west[1]), ux = (east[0] - west[0]) / l, uz = (east[1] - west[1]) / l
  const u = dx * ux + dz * uz, d = dz * ux - dx * uz
  return u > -0.5 && u < l + 0.5 && d < 2.2 && d > -Math.hypot(home[0] - west[0], home[1] - west[1]) - ZARAICHE.platforms.long - 0.5
}
/** The two rows of slanted bays in the yard between the platforms, in metres from the head. */
const YARD = { from: 9, pitch: 3.2, bays: 23, reach: 4.2 } as const
/** The cars left in some of them: where, and which way they point. */
export function yardCars(): [number, number, number][] {
  const { back, home } = ZARAICHE, l = Math.hypot(home[0] - back[0], home[1] - back[1]), ux = (home[0] - back[0]) / l, uz = (home[1] - back[1]) / l, x = (home[0] + back[0]) / 2, z = (home[1] + back[1]) / 2
  return ([[-1, 2], [-1, 5], [-1, 7], [-1, 12], [-1, 13], [-1, 19], [1, 1], [1, 6], [1, 8], [1, 9], [1, 15]] as const).map(([side, bay]) => {
    const u = side * YARD.reach * 0.54, d = YARD.from + YARD.pitch * (bay + 0.5) + YARD.reach * 0.486
    return [x + ux * u - uz * d, z + uz * u + ux * d, Math.atan2(ux * side - uz * 0.9, uz * side + ux * 0.9)]
  })
}
export function stationDial(): Dial {
  const { west, east, centre, y, radius } = ZARAICHE, l = Math.hypot(east[0] - west[0], east[1] - west[1]), at = (u: number): Point => [west[0] + ((east[0] - west[0]) * u) / l, west[1] + ((east[1] - west[1]) * u) / l]
  return dialOn(at(centre[0]), at(centre[1]), y, 1.8, radius)
}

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
