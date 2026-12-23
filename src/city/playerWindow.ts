/**
 * Which window is the one of the young man who plays (`player.ts`): the third floor up from the street, next to where the
 * front beside it comes out to the pavement. Apart from him because the walls ask too (`hung` in `glsl.ts`), and they come first.
 */
import { heightOf } from './format'

/** His front, from its left end as seen from the street, and the metres from there to the middle of his window. */
const LEFT = [678.4, -131.3] as const, RIGHT = [669.2, -127.5] as const, LONG = Math.hypot(RIGHT[0] - LEFT[0], RIGHT[1] - LEFT[1])
export const CORNER = 1.7206, ALONG = [(RIGHT[0] - LEFT[0]) / LONG, (RIGHT[1] - LEFT[1]) / LONG] as const
/** His floor; and the hole in the wall, over it: half as wide as it is, its sill, its lintel and how deep. */
export const FLOOR = heightOf(2), HALF = 0.72, SILL = 0.94, LINTEL = 2.3, DEEP = 0.16
export const MIDDLE = [LEFT[0] + ALONG[0] * CORNER, FLOOR + (SILL + LINTEL) / 2, LEFT[1] + ALONG[1] * CORNER] as const
