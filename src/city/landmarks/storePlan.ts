/** Measures of the department store, for the stone (`modern.ts`) and for what it wears at Christmas (`../store.ts`). */
import type { Point } from './mason'

/** Canopy, its top, the front over the avenue and the storey behind it. */
export const EAVES = 4.35, DECK = 5.6, FRONT = 19.6, BACK = 23.8
/** On the ground: the corner that looks at the Gran Vía, and the long wall over the avenue. */
export const PROW = [[-397.6, -539], [-399.6, -548.8]] as const, NOTCH: Point = [-405.2, -553.1], LONG = [[-403, -555.7], [-472.3, -612.5]] as const
export const EDGE = { north: [-473.7, -615.5], east: [-393.3, -550.4], south: [-389.5, -535.7], west: [-519.5, -505.3] } as const satisfies Record<string, Point>
/** Metres of the long wall that are plain, before its ribs start. The curtain of lights of every December goes on over them to the end. */
export const PLAIN = 37
/** The two columns that hold the canopy at the corner. */
export const COLUMNS = [[-392.4, -538.4], [-395.6, -549.2]] as const satisfies readonly Point[]
/** The side street's wall, and how far the glass stands back behind the pillars of the avenue. */
export const SOUTH = [[-518.4, -511.3], [-397.6, -539]] as const, ARCADE = 3.3
/** The same wall as the storey behind sees it, that stands back from it. */
export const LEDGE = [[-519.4, -515.5], [-408.2, -541]] as const satisfies readonly Point[]
