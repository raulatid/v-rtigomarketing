/**
 * Where everything stands in the square of Santo Domingo, read off the aerial
 * photograph: the stone (`santoDomingoPlaza.ts`), its ground, its lamps and the
 * map of what cannot be walked through all take it from here.
 */
import type { Point } from './mason'

/** The planters, corner by corner: the one of the old fig, the one of the yuccas, the round-topped trees' and the palms'. */
export const BEDS: readonly (readonly Point[])[] = [
  [[-79.4, -316.4], [-76.4, -323.5], [-85.3, -331.6], [-89.3, -325.8]],
  [[-75.4, -327.3], [-71.8, -335.8], [-81.8, -337.5], [-83.4, -334.8]],
  [[-67.8, -319.6], [-60.4, -320.1], [-62.1, -323.7], [-67.9, -323.4]],
  [[-46, -308.8], [-42.8, -314.7], [-46.8, -317], [-51, -312.7]],
]
/** The round of sand under the great fig of 1893, and the pergola that closes it to the west: `from` and `to` as angles from the east, turning to the south. */
export const GROVE = { x: -38.4, z: -325.2, r: 15.4 } as const
export const PERGOLA = { r: 16.4, deep: 2.7, from: 2.52, to: 3.9 } as const
export const onGrove = (angle: number, r: number): Point => [GROVE.x + Math.cos(angle) * r, GROVE.z + Math.sin(angle) * r]

/** x, z, which way it looks (as an angle from the east, turning to the south), and what it sells. */
export const KIOSKS = [
  { x: -79, z: -309.6, look: 1.15, wide: 4.4, deep: 2.6, sells: 'flowers' },
  { x: -75.4, z: -302.2, look: 1.05, wide: 3.4, deep: 2.4, sells: 'papers' },
] as const
/** People of bronze on their plinth, and the head of a forester on his pedestal. */
export const GROUP: Point = [-62.4, -336.6], BUST: Point = [-73.2, -318.4]

/** Iron lanterns on the walls round it: where, which way the wall looks, how high. */
export const LANTERNS: readonly (readonly [x: number, z: number, nx: number, nz: number, y: number])[] = [
  ...([[-73.4, -283.35], [-65.4, -286.5], [-52.2, -291.5], [-44.8, -294.2], [-34, -298.2]] as const).map(([x, z]) => [x, z, -0.35, -0.937, 4.75] as const),
  [-61.8, -345.13, 0.05, 0.999, 4.75], [-75, -344.92, 0.03, 1, 5.1],
]

/** Feet of what cannot be walked through. */
export const SQUARE_SOLIDS: readonly (readonly Point[])[] = [
  ...BEDS,
  ...KIOSKS.map(({ x, z, look, wide, deep }) => {
    const c = Math.cos(look), s = Math.sin(look), a = wide / 2 + 0.2, b = deep / 2 + 0.8
    return ([[-a, -b + 0.6], [a, -b + 0.6], [a, b], [-a, b]] as const).map(([u, d]): Point => [x + s * u + c * d, z - c * u + s * d])
  }),
  ...[GROUP, BUST].map(([x, z], i) => Array.from({ length: 8 }, (_, k): Point => [x + Math.cos((k * Math.PI) / 4) * (i ? 0.7 : 1.7), z + Math.sin((k * Math.PI) / 4) * (i ? 0.7 : 1.7)])),
  // The fence with its pots, in pieces: a ring that bends inwards is more than the map can fill.
  ...Array.from({ length: 6 }, (_, k): Point[] => {
    const a = PERGOLA.from + ((PERGOLA.to - PERGOLA.from) * k) / 6, b = PERGOLA.from + ((PERGOLA.to - PERGOLA.from) * (k + 1)) / 6
    return [onGrove(a, PERGOLA.r + 0.5), onGrove(b, PERGOLA.r + 0.5), onGrove(b, PERGOLA.r - 0.6), onGrove(a, PERGOLA.r - 0.6)]
  }),
  // The trunk.
  Array.from({ length: 8 }, (_, k): Point => [-37.2 + Math.cos((k * Math.PI) / 4) * 1.6, -329.6 + Math.sin((k * Math.PI) / 4) * 1.6]),
]
