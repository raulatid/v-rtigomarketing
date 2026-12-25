/** Where the river changes level and where its footbridge hangs from: what the page needs to know of what `riverside.ts` carves away from it. */
import { WATER_LEVEL } from '../format'
import type { Point } from './ring'

/** Crest of the weir, north end first. Above it the river stands higher. */
export const WEIR: readonly Point[] = [[-399.1, 186], [-402, 191], [-402.8, 198], [-401.5, 205], [-398.8, 212], [-394.5, 219], [-390.4, 224.4], [-387.5, 228.4]]
export const UPPER_WATER = WATER_LEVEL + 1.35
/** Where the mast of the Malecón's footbridge stands. */
export const MAST: readonly [number, number, number] = [-414, UPPER_WATER + 0.7, 235.3]
/** Whether a shape of water of the map is the river, or touches it: it has walls. The rest are ponds, with a kerb. */
export const walled = (shape: readonly Point[], river: readonly Point[]): boolean => shape === river || shape.slice(0, -1).some(([x, z]) => river.some((q) => Math.hypot(q[0] - x, q[1] - z) < 25))

/** How wide the lower walk is at the foot of the walls, by how far east: none where the wall drops straight into the water. */
export const BANKS = {
  north: [[-600, 0], [-560, 2], [-440, 2], [-421, 0], [-372, 0], [-345, 2.8], [-262, 2.8], [-250, 4.5], [1335, 4.5], [1370, 0]],
  south: [[-88, 0], [-60, 3.2], [1335, 3.2], [1370, 0]],
} as const satisfies Record<string, readonly Point[]>
/** The value there of a line of knots. */
export function bend(x: number, knots: readonly Point[]): number {
  const i = knots.findIndex((k) => k[0] > x)
  if (i <= 0) return knots[i < 0 ? knots.length - 1 : 0]![1]
  const a = knots[i - 1]!, b = knots[i]!
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}
/** From the line of the wall to where the water begins: the walk, and the bank below it, half as wide again (`BANK` in build_city.py). */
export const bankOf = (x: number, side: readonly Point[]): number => { const walk = bend(x, side); return walk > 0.3 ? 0.75 + walk * 1.5 : 0.95 }

/** Where a bridge goes over: its axis, north end first, and half its width. */
export interface Span { from: Point; to: Point; half: number }
export const CROSSED = {
  caballero: { from: [-60.82, 197.13], to: [-74.87, 250.19], half: 6.45 },
  nuevo: { from: [165.7, 315.0], to: [147.74, 367.16], half: 5.4 },
  hospitalWest: { from: [590.47, 285.35], to: [602.5, 340.0], half: 6.2 },
  hospitalOld: { from: [607.53, 281.45], to: [619.32, 334.96], half: 5.7 },
  hospitalEast: { from: [624.69, 277.46], to: [637.2, 332.3], half: 6.2 },
  vistabella: { from: [929.6, 209.5], to: [942.22, 265.78], half: 5.2 },
  fica: { from: [1256.49, 151.3], to: [1264.47, 204.1], half: 12.1 },
} as const satisfies Record<string, Span>
/** The old one, which `oldBridge.ts` carves by its two faces. */
export const OLD: Span = { from: [-270.25, 162.15], to: [-257.95, 204.85], half: 7.1 }
