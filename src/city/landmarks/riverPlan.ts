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
