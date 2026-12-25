/**
 * The Archivo General de la Región: two blind boxes clad in slabs of dark red stone, the tall one for
 * the shelves and the low one for the readers, over a deck on the avenue. Plan of the cadastre, but for
 * its two roofs, that are whole on the aerial photograph, and heights by their shadows on it. The stone has
 * been seen from the pavement, over the trees; the doors, the glass on the deck and the way in are a guess.
 */
import { type Mason, paint } from './mason'
import { block, coolers, deck, hut, joints, late, mass, pane, ribbon, shutter, UNLIT } from './publicKit'
import { Frame } from './santoDomingoKit'

const STONE = paint(0x7a625a, 'plaster'), SLIT = paint(0x54423c, 'plaster'), PALE = paint(0x8b726a, 'plaster'), DARK = paint(0x2a2c2f, 'plaster'), GRAVEL = paint(0x8d8a84, 'plaster'), FLOOR = paint(0x9c7768, 'plaster'), STEEL = paint(0x8a8d8e, 'plaster')
/** The west front, from its corner on the north; `d` comes out over the deck. */
const f = new Frame([-880.7, -1489.7], [-902.7, -1446.9])

export function generalArchive(m: Mason): void {
  m.flood = { colour: [0.4, 0.34, 0.28], from: [0], reach: 7 }
  const slabs = (l: number, from: number, top: number): void => joints(m, 0, l, from, top, 2.7, Array.from({ length: Math.round((top - from) / 1.95) - 1 }, (_, k) => from + 1.95 * (k + 1)), SLIT)
  mass(m, f, block(0, 48.1, -26.7, 0), (i) => [0, 0, 7.3, 0][i]!, 23, { wall: STONE, coping: PALE, roof: GRAVEL }, (l, i) => {
    slabs(l, [3.9, 0, 7.8, 0][i]!, 24)
    // Set back behind the deck, five storeys of it are taken to be of glass; and at the foot of the south end, to the avenue, the way in.
    if (!i) for (let k = 0; k < 4; k += 1) ribbon(m, 11, 37, 4.4 + 4 * k, 7.3 + 4 * k, { bay: 2.6, blank: SLIT, every: 0, one: 24, sheet: DARK })
    if (i === 1) { m.panel(1.5, l - 1.5, 0, 3.4, 0.06, DARK); for (const u of [5, 7, 9]) pane(m, u, 1.8, { y0: 0.1, y1: 2.8 }, 0.1, 0.8) }
  }, 1)
  // The low one stands out over its glass at the south end.
  mass(m, f, block(0, 48.1, -46.2, -26.7), (i) => (i ? (i === 1 ? 3.6 : 0) : 99), 7.4, { wall: STONE, coping: PALE, roof: FLOOR }, (l, i) => {
    slabs(l, i === 1 ? 3.6 : 0, 8)
    if (i === 2) { m.back(0, 1.5, 0, 3.6, -0.2, STONE); ribbon(m, 2, 18, 0.4, 3.2, { bay: 2, blank: STEEL, every: 0, one: 4, sheet: DARK }); shutter(m, l - 9, l - 5, 0, 3.4) }
  }, 0.6)
  const l = f.stand(m, 'right', 0, 46.6, -46, -26.7)
  m.panel(0, l, 0, 3.6, 0, DARK)
  for (let u = 1.3; u < l; u += 2.4) pane(m, u, 2, { y0: 0.2, y1: 3.2 }, 0.05, late(m, 2))
  m.at(f.at(0, 0), f.at(1, 0))
  m.quad([46.6, 3.6, -46.2], [48.1, 3.6, -46.2], [48.1, 3.6, -26.7], [46.6, 3.6, -26.7], SLIT)
  // The deck over the yard for lorries, and the well that gives light to what is under it.
  mass(m, f, [[0, 21.8], [48.2, 21.8], [48.2, 0], [37.1, 0], [37.1, 6.3], [11, 6.3], [11, 0], [0, 0]], (i) => (i === 2 || i === 6 ? 99 : 0), 3.9, { wall: STONE, coping: PALE, roof: FLOOR }, (_, i) => { if (!i) for (const u of [6, 14, 22]) shutter(m, u, u + 4.5, 0, 3.3) }, 0.5)
  m.flood = UNLIT
  // What stands on the roofs: two hatches with their slits, and the machines in a trench.
  for (const u of [10.5, 38]) { hut(m, f, [u, u + 2.4, -13, -9], 23, 24.1, STEEL, SLIT); deck(m, f, [u + 0.7, u + 1.6, -17.5, -13], 23.05, DARK) }
  deck(m, f, [13.5, 29, -33.4, -31.6], 7.46, DARK)
  coolers(m, f, [15.5, 18.6, 21.7, 24.8, 27.6].map((u) => [u, -32.5, 2.2]), 7.4)
}
