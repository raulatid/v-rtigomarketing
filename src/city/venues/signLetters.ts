/**
 * The words over the buildings that open, as whoever bends the glass would draw them: not the outline of each letter but
 * the line its tube follows, in heights of a capital. They are our own, so that no typeface has to come down for them.
 */
export type Spot = readonly [number, number]
interface Letter { wide: number; /** The air it needs on each side: a straight stem more than a bowl, and a slope hardly any. */ air: readonly [number, number]; lines: readonly (readonly Spot[])[] }

export const WORDS = {
  cases: 'CASOS DE ÉXITO', services: 'SERVICIOS', blog: 'BLOG',
  // These are only seen with the city as a map (`overview.ts`).
  belfry: 'CAMPANAS', wheel: 'NORIA', boat: 'BARCA', helicopter: 'HELICÓPTERO', christ: 'CRISTO DE MONTEAGUDO',
} as const

const STEM = 0.15, BOWL = 0.105, SLOPE = 0.055, OPEN = 0.075
/** Degrees between two points of a curve. */
const TURN = 11
/** From one angle to another, counterclockwise if it grows; 0 is to the right. */
function arc(x: number, y: number, rx: number, ry: number, from: number, to: number): Spot[] {
  const n = Math.max(2, Math.round(Math.abs(to - from) / TURN))
  return Array.from({ length: n + 1 }, (_, i): Spot => { const a = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry] })
}
const E: Letter['lines'] = [[[0.47, 1], [0, 1], [0, 0], [0.48, 0]], [[0, 0.51], [0.43, 0.51]]]

export const LETTERS: Record<string, Letter> = {
  ' ': { wide: 0.3, air: [0, 0], lines: [] },
  A: { wide: 0.8, air: [SLOPE, SLOPE], lines: [[[0, 0], [0.4, 1], [0.8, 0]], [[0.132, 0.33], [0.668, 0.33]]] },
  B: { wide: 0.53, air: [STEM, BOWL], lines: [[[0, 0.53], [0, 1], ...arc(0.23, 0.765, 0.235, 0.235, 90, -90), [0, 0.53], [0, 0], ...arc(0.25, 0.265, 0.28, 0.265, -90, 90)]] },
  C: { wide: 0.87, air: [BOWL, OPEN], lines: [arc(0.5, 0.5, 0.5, 0.51, 43, 317)] },
  D: { wide: 0.76, air: [STEM, BOWL], lines: [[[0, 0.5], [0, 1], ...arc(0.26, 0.5, 0.5, 0.5, 90, -90), [0, 0], [0, 0.5]]] },
  E: { wide: 0.48, air: [STEM, OPEN], lines: E },
  É: { wide: 0.48, air: [STEM, OPEN], lines: [...E, [[0.2, 1.17], [0.35, 1.33]]] },
  G: { wide: 0.93, air: [BOWL, STEM], lines: [[...arc(0.5, 0.5, 0.5, 0.51, 45, 322), [0.93, 0.47], [0.57, 0.47]]] },
  H: { wide: 0.68, air: [STEM, STEM], lines: [[[0, 1], [0, 0]], [[0.68, 1], [0.68, 0]], [[0, 0.51], [0.68, 0.51]]] },
  I: { wide: 0, air: [STEM, STEM], lines: [[[0, 0], [0, 1]]] },
  L: { wide: 0.44, air: [STEM, SLOPE], lines: [[[0, 1], [0, 0], [0.44, 0]]] },
  M: { wide: 0.88, air: [STEM, STEM], lines: [[[0, 0], [0, 1], [0.44, 0.24], [0.88, 1], [0.88, 0]]] },
  N: { wide: 0.7, air: [STEM, STEM], lines: [[[0, 0], [0, 1], [0.7, 0], [0.7, 1]]] },
  O: { wide: 1, air: [BOWL, BOWL], lines: [arc(0.5, 0.5, 0.5, 0.51, 90, 450)] },
  Ó: { wide: 1, air: [BOWL, BOWL], lines: [arc(0.5, 0.5, 0.5, 0.51, 90, 450), [[0.44, 1.17], [0.59, 1.33]]] },
  P: { wide: 0.5, air: [STEM, SLOPE], lines: [[[0, 0], [0, 1], ...arc(0.25, 0.735, 0.255, 0.265, 90, -90), [0, 0.47]]] },
  R: { wide: 0.54, air: [STEM, OPEN], lines: [[[0, 0], [0, 1], ...arc(0.25, 0.745, 0.255, 0.255, 90, -90), [0, 0.49]], [[0.25, 0.49], [0.54, 0]]] },
  S: { wide: 0.54, air: [BOWL, BOWL], lines: [[...arc(0.272, 0.755, 0.228, 0.255, 36, 236), ...arc(0.272, 0.25, 0.262, 0.26, 58, -145)]] },
  T: { wide: 0.6, air: [OPEN, OPEN], lines: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]] },
  U: { wide: 0.7, air: [STEM, STEM], lines: [[[0, 1], ...arc(0.35, 0.34, 0.35, 0.35, 180, 360), [0.7, 1]]] },
  V: { wide: 0.76, air: [SLOPE, SLOPE], lines: [[[0, 1], [0.38, 0], [0.76, 1]]] },
  X: { wide: 0.66, air: [OPEN, OPEN], lines: [[[0, 1], [0.66, 0]], [[0.66, 1], [0, 0]]] },
  /** Points on: this can be pressed. */
  '→': { wide: 0.86, air: [0.24, 0], lines: [[[0, 0.5], [0.86, 0.5]], [[0.53, 0.83], [0.86, 0.5], [0.53, 0.17]]] },
}
