/**
 * The hotel of the Siete Coronas, on the Paseo de Garay: white bands and ribbons of glass, a
 * darker wing to the west with a white wall at its end, and a low floor all round it. Plan and
 * floors are the cadastre's, the roofs off the aerial photograph, the heights by eye. The south
 * has been seen from the river side and the north from its terrace; the two ends are taken to
 * be plain. None of its signs is drawn.
 */
import { heightOf } from '../format'
import { type Mason, paint, type Point, RAIL } from './mason'
import { coolers, deck, exit, flat, grille, hut, late, lifts, pane, pipes } from './publicKit'
import { HEDGE } from './conventKit'
import { closer, Frame } from './santoDomingoKit'

const WHITE = paint(0xecebe6, 'plaster'), BAND = paint(0xcfd0cd, 'plaster'), SEAM = paint(0xa9aaa8, 'plaster'), DARK = paint(0x4a4e54, 'plaster'), SLATE = paint(0x5c6168, 'plaster'), LINE = paint(0x3f4349, 'plaster'), CREAM = paint(0xcfc4ae, 'plaster'), RUST = paint(0x8a4d31, 'plaster')
const GRAVEL = paint(0x918f88, 'plaster'), FELT = paint(0x7f7f7b, 'plaster'), STEP = paint(0xb9b2a4, 'plaster'), HALL = paint(0xf0cf97, 'glow'), SKY = paint(0x434c58, 'plaster'), CLOTH = paint(0xe3e1da, 'plaster'), SOFFIT = paint(0x8a8b89, 'plaster')
/** The front looks south to the river. */
const f = new Frame([351.4, 247.3], [411.5, 256.5]), L = 60.8, WEST = 9.7, MAIN = 11.8, NORTH = -19.4
const LOW = 4.2, FLOOR = 3.05, SIX = heightOf(6), SEVEN = heightOf(7)

export function sevenCrowns(m: Mason): void {
  m.flood = { colour: [0.6, 0.53, 0.43], from: [0], reach: 14 }
  main(m)
  wing(m)
  podium(m)
  entrance(m)
}

/** Floors of white bands with a ribbon of glass over each, some of it dark panel, and a blade that shades it. */
function ribbons(m: Mason, u0: number, u1: number, floors: number, skip?: readonly [number, number]): void {
  const n = Math.round((u1 - u0) / 1.75), w = (u1 - u0) / n
  m.panel(u0, u1, LOW, LOW + floors * FLOOR, 0, DARK)
  for (let j = 0; j < floors; j += 1) {
    const y = LOW + j * FLOOR
    m.box(u0, u1, y - 0.15, y + 1.25, 0, 0.5, WHITE)
    closer(m, 1, () => { m.box(u0, u1, y + FLOOR - 0.38, y + FLOOR - 0.3, 0, 1.35, SOFFIT); for (let i = 2; i < n; i += 2) m.panel(u0 + i * w - 0.025, u0 + i * w + 0.025, y - 0.15, y + 1.25, 0.51, SEAM) })
    for (let i = 0; i < n; i += 1) {
      const u = u0 + (i + 0.5) * w
      if (i % 3 === 2 || (skip && j === floors - 1 && u > skip[0] && u < skip[1])) continue
      pane(m, u, w - 0.1, { y0: y + 1.25, y1: y + 2.75 }, 0.05, late(m, 5))
    }
  }
}
/** The edge of a flat roof. */
function edge(m: Mason, l: number, y: number, h = 1.1): void {
  m.box(0, l, y - 0.2, y + h, 0, 0.5, WHITE); m.back(0, l, y, y + h, -0.1, WHITE)
  m.quad([0, y + h, 0.5], [l, y + h, 0.5], [l, y + h, -0.1], [0, y + h, -0.1], WHITE, 0.5, 0.9)
}

function main(m: Mason): void {
  let l = f.stand(m, 'front', MAIN, L, NORTH, 0)
  ribbons(m, 0, l, 5, [19, 30])
  edge(m, l, SIX, 0.9)
  // In the middle a box of dark glass that goes up past the roof.
  m.box(19, 30.2, SIX - FLOOR + 1.25, SEVEN + 1.3, 0, 0.55, LINE)
  for (let i = 0; i < 6; i += 1) for (const [y0, y1] of [[SIX - 1.6, SIX + 0.9], [SIX + 1.1, SEVEN + 0.9]] as const) m.panel(19.2 + i * 1.82, 20.9 + i * 1.82, y0, y1, 0.6, SKY)
  l = f.stand(m, 'back', MAIN, L, NORTH, 0)
  ribbons(m, 0, l, 5)
  edge(m, l, SIX, 0.9)
  for (const side of ['right', 'left'] as const) {
    l = f.stand(m, side, MAIN, L, NORTH, 0)
    lifts(m, 0, l, 0, SIX, side === 'left' ? SLATE : BAND)
    edge(m, l, SIX, 0.9); pipes(m, [0.5, l - 0.5], LOW, SIX)
    if (side === 'right') for (let j = 0; j < 5; j += 1) { closer(m, 1, () => m.box(0, l, LOW + j * FLOOR - 0.06, LOW + j * FLOOR + 0.06, 0, 0.06, SEAM)); pane(m, l / 2, 1.8, { y0: LOW + j * FLOOR + 0.9, y1: LOW + j * FLOOR + 2.5 }, 0.06, late(m, 3)) }
  }
  deck(m, f, [MAIN, L, NORTH, 0], SIX, FELT, 0.85)
  // The last floor, a step behind.
  const top = [MAIN + 0.4, L - 0.6, -17.7, -2] as const
  for (const side of ['front', 'back', 'right', 'left'] as const) {
    l = f.stand(m, side, ...top)
    m.panel(0, l, SIX, SEVEN + 0.2, 0, DARK); m.box(0, l, SEVEN - 0.5, SEVEN + 0.9, 0, 0.45, WHITE); m.back(0, l, SEVEN, SEVEN + 0.9, -0.05, WHITE); m.quad([0, SEVEN + 0.9, 0.45], [l, SEVEN + 0.9, 0.45], [l, SEVEN + 0.9, -0.05], [0, SEVEN + 0.9, -0.05], WHITE, 0.5, 0.9)
    if (l > 20) for (let u = 1.2; u < l - 1; u += 2.1) if (side === 'back' || u < 18 || u > 30.5) pane(m, u, 1.7, { y0: SIX + 0.5, y1: SEVEN - 0.6 }, 0.05, late(m, 5))
  }
  deck(m, f, [...top], SEVEN, GRAVEL, 0.85)
  hut(m, f, [19 + MAIN, 30.2 + MAIN, -7.2, 0], SEVEN, SEVEN + 1.3, LINE, FELT)
  // What lies on it: rows of machines along the hall, and tanks at the end to the east.
  for (const [u0, u1, d] of [[20, 46, -15.6], [19, 34, -9.4]] as const) { hut(m, f, [u0, u1, d - 0.5, d + 0.5], SEVEN, SEVEN + 0.9, SLATE, LINE) }
  coolers(m, f, [[17, -12, 2], [24, -12.6, 2], [38, -11.6, 2], [45, -10.8, 2], [51, -13, 2], [55, -9, 2], [50, -5.6, 1.8], [54, -5.4, 1.8]], SEVEN)
}

/** The wing to the west: dark slats and balconies between white blades, and at its end a blind white wall. */
function wing(m: Mason): void {
  for (const side of ['front', 'back'] as const) {
    const l = f.stand(m, side, 0, WEST, -27.9, 0)
    m.panel(0, l, 0, SIX + 0.9, 0, DARK)
    for (let j = 0; j < 6; j += 1) {
      const y = LOW + j * FLOOR
      m.box(0, l, y - 0.12, y + 0.08, 0, 0.75, WHITE)
      if (j === 5) break
      closer(m, 2, () => { for (let h = 0.35; h < FLOOR - 0.2; h += 0.3) m.panel(0.9, l, y + h, y + h + 0.05, 0.03, SLATE) })
      const u = j % 2 ? 6.4 : 3.6
      pane(m, u, 3.4, { y0: y + 0.12, y1: y + 2.5 }, 0.06, late(m, 2))
      closer(m, 1, () => m.panel(u - 2, u + 2, y + 0.1, y + 1.05, 0.6, RAIL))
    }
    m.box(side === 'front' ? 0 : l - 0.8, side === 'front' ? 0.8 : l, 0, SIX + 0.9, 0, 0.8, WHITE)
    m.back(0, l, SIX, SIX + 0.9, -0.1, WHITE); m.quad([0, SIX + 0.9, 0], [l, SIX + 0.9, 0], [l, SIX + 0.9, -0.1], [0, SIX + 0.9, -0.1], WHITE)
  }
  let l = f.stand(m, 'left', 0, WEST, -27.9, 0)
  lifts(m, 0, l, 0, SIX + 0.9, WHITE); m.back(0, l, SIX, SIX + 0.9, -0.3, WHITE); m.quad([0, SIX + 0.9, 0], [l, SIX + 0.9, 0], [l, SIX + 0.9, -0.3], [0, SIX + 0.9, -0.3], WHITE)
  closer(m, 1, () => { for (let j = 0; j < 6; j += 1) m.panel(0, l, LOW + j * FLOOR - 0.03, LOW + j * FLOOR + 0.03, 0.03, SEAM); for (let u = 4; u < l; u += 4) m.panel(u - 0.03, u + 0.03, 0, SIX, 0.025, SEAM) })
  exit(m, 5); for (const u of [10, 20]) grille(m, u, u + 2.4, 1.6, 2.6)
  l = f.stand(m, 'right', 0, WEST, -27.9, 0)
  lifts(m, 0, l, 0, SIX + 0.9, SLATE); m.back(0, l, SIX, SIX + 0.9, -0.3, WHITE); m.quad([0, SIX + 0.9, 0], [l, SIX + 0.9, 0], [l, SIX + 0.9, -0.3], [0, SIX + 0.9, -0.3], WHITE)
  deck(m, f, [0, WEST, -27.9, 0], SIX, FELT, 0.85)
  coolers(m, f, [[4.6, -5.6, 1.8], [4.6, -13.4, 1.8], [4.6, -21.6, 1.8]], SIX)
}

function podium(m: Mason): void {
  // The slot by the wing, the hall to the north with its bow, and the end to the east.
  const NE: Point = [69.3, -29.8], ring: readonly Point[] = [NE, [45, -29.8], [42.4, -30.9], [38.4, -32.2], [34.8, -31.6], [31.5, -29.2], [WEST, -27.9]]
  ring.forEach((a, i) => {
    const b = ring[i + 1]; if (!b) return
    const l = m.at(f.at(...a), f.at(...b))
    m.panel(0, l, 0, LOW + 0.7, 0, BAND); m.back(0, l, LOW, LOW + 0.7, -0.25, WHITE); m.quad([0, LOW + 0.7, 0], [l, LOW + 0.7, 0], [l, LOW + 0.7, -0.25], [0, LOW + 0.7, -0.25], WHITE)
    if (l < 10) return
    for (let u = 1.4; u < l - 2; u += 3.1) pane(m, u + 1.3, 2.5, { y0: 0.5, y1: 3 }, 0.05, late(m, 2))
  })
  let l = m.at(f.at(69.3, 0), f.at(...NE))
  lifts(m, 0, l, 0, LOW + 0.7, BAND); m.back(0, l, LOW, LOW + 0.7, -0.25, WHITE); m.quad([0, LOW + 0.7, 0], [l, LOW + 0.7, 0], [l, LOW + 0.7, -0.25], [0, LOW + 0.7, -0.25], WHITE)
  exit(m, 3); for (let u = 8; u < l - 3; u += 4.4) pane(m, u, 2.6, { y0: 1.6, y1: 2.6 }, 0.05, late(m, 3))
  l = m.at(f.at(L, 0), f.at(69.3, 0)); m.panel(0, l, 0, LOW + 0.7, 0, BAND); m.back(0, l, LOW, LOW + 0.7, -0.25, WHITE); m.quad([0, LOW + 0.7, 0], [l, LOW + 0.7, 0], [l, LOW + 0.7, -0.25], [0, LOW + 0.7, -0.25], WHITE); grille(m, 2, 6, 1.4, 2.8)
  l = m.at(f.at(WEST, 0), f.at(MAIN, 0)); m.panel(0, l, 0, LOW + 0.7, 0, DARK)
  flat(m, f, [[WEST, 0], [69.3, 0], ...ring], LOW, GRAVEL, 0.85)
  // The stair of the car park and a pavilion of the terrace, in its yard.
  hut(m, f, [45.5, 58, -41.5, -34.5], 0, 3.9, BAND, GRAVEL)
  l = f.stand(m, 'left', 45.5, 58, -41.5, -34.5); m.panel(1, l - 1, 2.1, 2.9, 0.04, LINE)
  l = f.stand(m, 'front', 45.5, 58, -41.5, -34.5); m.panel(1, l - 1, 0.1, 2.8, 0.04, HALL)
}

/** The ground floor to the river, the porch at the top of its steps, and the terrace with its awning. */
function entrance(m: Mason): void {
  let l = f.stand(m, 'front', MAIN, L, NORTH, 0)
  m.panel(0, l, 0, LOW - 0.15, 0, SLATE)
  for (let u = 0.8; u < l - 2; u += 2.6) if (u < 17.6 || u > 28) pane(m, u + 1.1, 2.2, { y0: 0.4, y1: 3.4 }, 0.05, late(m, 2))
  const [u0, u1, out] = [30.5, 39.8, 6.6]
  f.block(m, u0, u1, 0.5, out, 3.3, 4.5, SLATE, ['front', 'left', 'right'])
  deck(m, f, [u0, u1, 0.5, out], 4.5, FELT, 0.85)
  l = f.stand(m, 'front', u0, u1, 0.5, out)
  m.quad([0, 3.3, -out + 0.5], [l, 3.3, -out + 0.5], [l, 3.3, 0], [0, 3.3, 0], SOFFIT, 0.5, 0.7)
  m.panel(1.2, l - 1.2, 0.75, 3.1, -out + 0.75, HALL)
  for (const u of [0.35, l - 0.35]) m.block(u - 0.35, u + 0.35, 0, 3.3, -0.8, 0, DARK)
  for (let k = 0; k < 5; k += 1) m.block(0.8, l - 0.8, k * 0.15, (k + 1) * 0.15, k ? -out + 0.5 : -1, 2.2 - k * 0.44, STEP)
  for (const u of [-0.6, l - 0.8]) m.block(u, u + 1.4, 0, 1.1, -1, 2.4, CREAM)
  // To the west the awning over its slats of rusty steel, and to the east pots and hedges.
  deck(m, f, [WEST, 25.6, 0.6, 7.4], 3.3, CLOTH, 0.8)
  l = f.stand(m, 'front', WEST, 25.6, 0.6, 7.4)
  m.box(0, l, 3.05, 3.3, 0, 0.1, WHITE)
  for (let u = 0.3; u < l; u += 1.7) m.box(u - 0.16, u + 0.16, 0, 3.05, -0.1, 0.05, RUST)
  m.quad([0, 3.05, -6.8], [l, 3.05, -6.8], [l, 3.05, 0], [0, 3.05, 0], SOFFIT, 0.5, 0.8)
  for (const [a, b, d] of [[8, 29.6, 8.3], [41, 60, 7.4]] as const) { f.stand(m, 'front', a, b, d, d + 0.7); m.block(0, b - a, 0, 0.5, -0.7, 0, CREAM); m.block(0.05, b - a - 0.05, 0.5, 1.15, -0.65, -0.05, HEDGE[1]!) }
}
