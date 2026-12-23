/**
 * Vértigo's own front on the avenida de la Libertad: what both the one who carves it (`libertad.ts`) and the one who lights
 * it (`office.ts`) need to know. Metres along it from its left end as seen from the street, up from the pavement and out
 * from the wall, all of them undone from the perspective of its photograph. The street line, off the cadastre.
 */
export type Rect = readonly [u0: number, u1: number, y0: number, y1: number]
type Spot = readonly [x: number, z: number]

/** The corners it shares with the houses at its sides: the left one's, its own two, and the right one's. */
export const CORNERS = [[-509, -641.8], [-512.8, -644.8], [-519.1, -649.9], [-526.9, -656.1]] as const satisfies readonly Spot[]
export const WIDE = 8.1
/** Over the shops, and under the terrace. */
export const FOOT = 4.2, TOP = 8.3
/** Three sheets, each a hand before the last, and the window in the last of them. */
export const STEP = 0.12
export const SHEETS: readonly [Rect, Rect, Rect] = [[0, WIDE, FOOT, TOP], [0.36, 7.76, 4.75, 7.93], [0.71, 7.43, 4.885, 7.59]]
export const WINDOW: Rect = [0.97, 7.07, 5.78, 7.32]
/** How far the pane stands in from the last sheet. */
export const SUNK = 0.16
/** Lit, and hung before the pane on three rods. */
export const SCREEN: Rect = [1.5, 6.42, 5.96, 6.8], RODS = [2.21, 3.83, 5.51] as const, HUNG = 0.47
/** The panes under it, from the kerb of the shop to its head, and how far in. */
export const SHOPS: readonly Rect[] = [[0.24, 2.28, 0.42, 3.82], [2.46, 3.64, 0.05, 3.6], [3.84, 7.86, 0.42, 3.4]], INSIDE = -0.3
