/**
 * The post office by the Plaza Circular: three storeys and a fourth in the middle under a grey
 * hipped roof, with a lower strip to the street of the old prison and low halls at both ends.
 * Plan and storeys are the cadastre's and the roofs are off the aerial photograph. The east front,
 * in three steps, has been seen from the street: white double bands, blue ribbons and a ground
 * floor of glass that stands back behind posts. The other sides are taken to be dressed the same,
 * and the height of the mast is by eye. Nothing of its signs is drawn.
 */
import { type Mason, paint, type Point } from './mason'
import { block, coolers, deck, exit, field, grille, level, mass, pane, pipes, ribbon, shutter } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const SKIN = { wall: paint(0xd9dad8, 'plaster'), coping: paint(0xe6e6e2, 'plaster'), roof: paint(0x8b8a85, 'plaster') }, LOW = { ...SKIN, roof: paint(0xa7a49c, 'plaster') }
const WHITE = paint(0xe6e6e2, 'plaster'), STEEL = paint(0x9aa0a4, 'plaster'), MESH = paint(0xb3a68f, 'plaster'), POST = paint(0x87908a, 'plaster'), ZINC = paint(0x8f9190, 'plaster'), DARK = paint(0x2f3a4a, 'plaster'), BOX = paint(0xd9a516, 'lacquer'), IRON = paint(0xa7abad, 'plaster'), RED = paint(0xa8453a, 'plaster')
/** `u` runs north along the street of the prison, and the front looks east to the square. */
const f = new Frame([-302.8, -896.8], [-312.8, -935])
const [ONE, TWO, THREE, FOUR] = [level(1), level(2), level(3), level(4)]
/** How far the ground floor stands back. */
const BACK = 1.5
type Slab = readonly [u0: number, u1: number, d0: number, d1: number]

/** Storeys from `first` to `last`: at the foot of each a grey band and a white one, and over them the ribbon. */
function dress(m: Mason, l: number, first: number, last: number, mesh = false): void {
  for (let k = first; k < last; k += 1) {
    const y = level(k)
    if (k) { m.box(0, l, y - 0.12, y + 0.3, 0, 0.34, STEEL); m.box(0, l, y + 0.42, y + 0.98, 0, 0.26, WHITE) }
    if (mesh) { m.panel(0.3, l - 0.3, y + 1, y + 2.85, 0.16, MESH); closer(m, 2, () => { for (let h = 1.2; h < 2.8; h += 0.22) m.panel(0.3, l - 0.3, y + h, y + h + 0.06, 0.19, POST) }) } else ribbon(m, 0.3, l - 0.3, y + 1.05, y + 2.8, { bay: 1.45, blank: WHITE, every: 5, one: 7, sheet: DARK })
  }
}

export function postOffice(m: Mason): void {
  m.flood = { colour: [0.56, 0.47, 0.34], from: [0], reach: 6 }
  // The three storeys, from the south end of the front round to the south; the front starts over the ground floor.
  mass(m, f, [[0, 10.3], [9.9, 10.3], [9.9, 14.7], [19.7, 14.7], [19.7, 19.5], [29.3, 19.5], [43.9, 19.5], [43.9, 0], [0, 0], [0, 10.3 - BACK]], (i) => (i < 5 || i === 7 || i === 9 ? ONE : 0), THREE, SKIN, (l, i) => {
    dress(m, l, 1, 3, i === 1 || i === 3)
    if (i < 6 || i === 9) m.box(0, l, THREE - 0.12, THREE + 0.28, 0, 0.42, WHITE)
    // The vans come in by the yard to the north.
    if (i === 6) { for (const u of [2.6, 7, 11.4]) shutter(m, u - 1.8, u + 1.8, 0, 3.4); exit(m, 15.6) }
    if (i === 8) pipes(m, [0.4], 0, THREE)
  }, 1.5)
  ground(m)
  mass(m, f, [[23, 3.8], [30, 3.8], [30, 15.8], [38.5, 15.8], [38.5, 1], [34.2, 1], [34.2, -0.4], [23, -0.4]], (i) => (i > 4 ? TWO : THREE), FOUR, SKIN, (l, i) => { if (l > 6) dress(m, l, 3, 4); if (i === 6) dress(m, l, 2, 3) })
  f.hipped(m, 30.3, 38.2, 1.3, 15.5, FOUR + 0.1, FOUR + 1.7, ZINC, 0)
  mass(m, f, block(0, 39.5, -5, 0), (i) => [TWO, ONE, 0, ONE][i]!, TWO, SKIN, (l, i) => { if (i === 2) { dress(m, l, 0, 2); m.panel(0, l, 0, 0.9, 0.04, POST) } })
  mass(m, f, block(-10, 0, -4.4, 5.8), (i) => (i === 1 ? ONE : 0), ONE, LOW, (l, i) => { if (i === 2) { for (const u of [3, 7]) grille(m, u - 1.2, u + 1.2, 1.4, 2.6); return } m.panel(0.9, l - 0.9, 0.3, 3, 0.03, DARK); for (let u = 1.72; u < l - 1.2; u += 1.64) { pane(m, u, 1.54, { y0: 0.3, y1: 3 }, 0.06, m.random() < 0.7 ? 0.7 : 0.2); closer(m, 1, () => m.box(u + 0.77, u + 0.87, 0, 3.05, 0, 0.12, POST)) } })
  mass(m, f, block(39.5, 48.4, -5.4, -0.2), (i) => (i === 3 ? ONE : 0), ONE, SKIN, (_, i) => { if (i === 2) grille(m, 3, 6, 1.4, 2.6) })
  // The white hall at the north end, with a brow over its front.
  mass(m, f, block(29.3, 43.9, 19.5, 24.4), (i) => (i === 2 ? ONE : 0), ONE, LOW, (l, i) => { m.box(0, l, ONE - 0.45, ONE + 0.2, 0, i ? 0.2 : 1.1, WHITE); if (i === 0) { ribbon(m, 0.6, l - 0.6, 1, 3, { bay: 1.5, blank: WHITE, every: 4, one: 3 }); closer(m, 1, () => { for (let u = 0.4; u < l; u += 3.45) m.block(u - 0.12, u + 0.12, 0, ONE - 0.45, 0.72, 0.96, POST) }) } })
  // The two white covers over the basement, by the front.
  for (const [u0, u1, d0, d1] of [[9.9, 19.7, 14.7, 19.5], [19.7, 29.3, 19.5, 24.4]] as const) { f.block(m, u0, u1, d0, d1, 0, 0.5, SKIN.wall); deck(m, f, [u0, u1, d0, d1], 0.5, WHITE, 0.85) }
  roof(m)
  // The yellow letter box on the pavement.
  closer(m, 2, () => { m.at(f.at(-2.1, 11.2), f.at(-1.1, 11.2)); m.turned(0.5, 0, 0, [[0.2, 0], [0.2, 0.1], [0.28, 0.12], [0.28, 1.15], [0.2, 1.3], [0, 1.34]], BOX, 10) })
}

/** The ground floor of the front: dark glass with some of it lit, a step behind its posts. */
function ground(m: Mason): void {
  const line: readonly Point[] = [[0, 10.3 - BACK], [9.9 + BACK, 10.3 - BACK], [9.9 + BACK, 14.7 - BACK], [19.7 + BACK, 14.7 - BACK], [19.7 + BACK, 19.5 - BACK], [29.3, 19.5 - BACK], [29.3, 19.5]]
  for (let i = 0; i + 1 < line.length; i += 1) {
    const l = m.at(f.at(...line[i]!), f.at(...line[i + 1]!))
    m.panel(0, l, 0, ONE, 0, DARK)
    if (l < 3) continue
    for (let u = 0.9; u < l - 0.5; u += 1.64) pane(m, u, 1.5, { y0: 0.5, y1: 3.4 }, 0.04, m.random() < 0.4 ? 0.7 : m.random() * 0.55)
  }
  closer(m, 1, () => {
    for (const [u0, u1, d0, d1] of [[0, 9.9, 10.3 - BACK, 10.3], [9.9, 9.9 + BACK, 10.3 - BACK, 14.7], [9.9 + BACK, 19.7, 14.7 - BACK, 14.7], [19.7, 19.7 + BACK, 14.7 - BACK, 19.5], [19.7 + BACK, 29.3, 19.5 - BACK, 19.5]] as readonly Slab[]) { const l = f.stand(m, 'front', u0, u1, d0, d1); m.quad([0, ONE, d0 - d1], [l, ONE, d0 - d1], [l, ONE, 0], [0, ONE, 0], WHITE, 0.5, 0.7) }
    for (const [u, d] of [[0.3, 10], [4.9, 10], [9.4, 10], [10.3, 14.4], [14.8, 14.4], [19.2, 14.4], [20.1, 19.2], [24.5, 19.2], [28.9, 19.2]] as const) f.block(m, u - 0.22, u + 0.22, d - 0.22, d + 0.22, 0, ONE, POST)
  })
}

/** Eight rows of solar panels square to the compass, each a step to the west of the one before, the machines and the mast. */
function roof(m: Mason): void {
  for (let j = 0; j < 8; j += 1) { const spot: Point = [-299.2 - 0.62 * j, -927.6 + 1.62 * j]; field(m, spot, [1, 0], j < 4 ? 6.6 : 6.2, 1.25, 4, 1, THREE) }
  coolers(m, f, [[14.4, 1.8, 1.8], [14.1, 4.6, 1.6], [14.1, 7.2, 1.6], [14.4, 10.2, 2.4], [7.6, 2.6, 2.2], [8.4, 5, 2.4]], THREE)
  // The kerb between the two ends of the roof.
  f.block(m, 11.2, 11.5, 0.3, 14.4, THREE, THREE + 0.6, SKIN.wall, ['left', 'right'])
  deck(m, f, [11.2, 11.5, 0.3, 14.4], THREE + 0.6, WHITE, 0.85)
  mast(m, 26, 9.6, FOUR, FOUR + 15)
}

/** A lattice of iron, narrower as it climbs, with a red length in it. */
function mast(m: Mason, u: number, d: number, y0: number, y1: number): void {
  const n = 10, rise = (y1 - y0) / n, half = (k: number): number => 0.62 - (0.4 * k) / n
  for (let k = 0; k < n; k += 1) {
    const [a, b, y] = [half(k), half(k + 1), y0 + k * rise], p = k === 6 || k === 7 ? RED : IRON
    for (const [side, w] of [['front', a], ['right', a], ['back', a], ['left', a]] as const) {
      f.stand(m, side, u - w, u + w, d - w, d + w)
      const t = 0.07, i = a - b
      m.quad([0, y, 0], [t, y, 0], [t + i, y + rise, -i], [i, y + rise, -i], p)
      closer(m, 1, () => { const r = 2 * a; m.quad([r - t, y, 0], [r, y, 0], [r - i, y + rise, -i], [r - t - i, y + rise, -i], p); m.quad([0, y, 0], [t * 1.6, y, 0], [r - i, y + rise, -i], [r - i - t * 1.6, y + rise, -i], p); m.panel(0, r, y, y + t, 0, p) })
    }
  }
}
