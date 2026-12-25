/**
 * The offices of the Confederación Hidrográfica del Segura in the calle de Acisclo Díaz: bands
 * of rosy stone between ribbons of windows, over a ground floor that stands back behind two
 * pillars. Plan and floors are the cadastre's, the heights by eye. Seven windows to a floor were
 * counted from across the street with the last out of sight, and there are taken to be eight.
 * Nothing was seen of the back, that is plain. No banner is drawn.
 */
import { EUROPE, flag, SPAIN } from './civic2'
import { type Mason, paint, type Point } from './mason'
import { coolers, deck, flat, grid, hut, late, lifts, pane } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const ROSE = paint(0xc3a68a, 'ashlar'), PIER = paint(0xb99c80, 'plaster'), LINE = paint(0xa08468, 'plaster'), GILT = paint(0xa98d55, 'plaster'), BACK = paint(0xc2b19b, 'plaster'), FELT = paint(0x8c7f72, 'plaster'), RED = paint(0xa2604a, 'plaster'), STEP = paint(0xb7a48d, 'plaster'), HALL = paint(0xc79f63, 'glow'), LAMP = paint(0xa58c60, 'glow'), WHITE = paint(0xe4dfd4, 'plaster'), CEILING = paint(0xa89c8c, 'plaster')
/** The front looks north, and `u` runs from the east as one reads it from across the street. */
const f = new Frame([-569.3, -340.4], [-592.9, -349.4]), L = f.length
const FIRST = 4.5, FLOOR = 3.25, BAND = 1.5, ROOF = FIRST + 4 * FLOOR, TOP = ROOF + 1.1, DEEP = -3.2
const RING: readonly Point[] = [[0, 0], [L, 0], [23, -6], [19.1, -16.2], [14.5, -16.2], [-5.8, -15.6]]

export function waterBoard(m: Mason): void {
  m.flood = { colour: [0.6, 0.45, 0.28], from: [0], reach: 5.5 }
  front(m)
  ground(m)
  m.flood = { colour: [0.3, 0.22, 0.13], from: [0], reach: 4.5 }
  rest(m)
}

function front(m: Mason): void {
  const l = m.at(f.at(0, 0), f.at(L, 0)), n = 8, w = (l - 1.2) / n
  m.panel(0, l, FIRST, TOP, 0, PIER)
  for (let j = 0; j <= 4; j += 1) {
    const y = FIRST + j * FLOOR, top = j < 4 ? y + BAND : TOP
    m.box(0, l, y, top, 0, 0.45, ROSE)
    closer(m, 1, () => { for (const h of [0.62, 0.78]) m.box(0, l, y + h, y + h + 0.07, 0.45, 0.52, LINE); for (let i = 1; i < 5; i += 1) m.panel((i * l) / 5 - 0.03, (i * l) / 5 + 0.03, y, top, 0.46, LINE) })
    if (j === 4) break
    for (let i = 0; i < n; i += 1) {
      const u = 0.6 + (i + 0.5) * w, half = w / 2 - 0.28
      m.panel(u - half, u + half, top, y + FLOOR, 0.03, GILT)
      // Offices: the lit ones show a ceiling lamp and nobody's sitting room.
      const lit = m.random() < 0.16
      for (const s of [-0.5, 0.5]) if (lit) m.panel(u + s * half - half / 2 + 0.06, u + s * half + half / 2 - 0.06, top + 0.12, y + FLOOR - 0.1, 0.06, LAMP); else pane(m, u + s * half, half - 0.12, { y0: top + 0.12, y1: y + FLOOR - 0.1 }, 0.06, m.random() * 0.6)
    }
  }
  flag(m, 17.4, FIRST + 1.3, 0.45, SPAIN); flag(m, 18.6, FIRST + 1.3, 0.45, EUROPE)
}

/** The ground floor: a window by the wall, the ramp behind the first pillar and the steps up to the glass behind the second. */
function ground(m: Mason): void {
  let l = m.at(f.at(0, 0), f.at(7, 0))
  m.panel(0, l, 0, FIRST, 0, ROSE); m.box(0, l, 0, 1.7, 0, 0.12, ROSE); m.box(0, l, 1.7, 1.85, 0, 0.2, LINE)
  for (const [u, w] of [[2.7, 3.1], [5.6, 1.9]] as const) { m.panel(u - w / 2, u + w / 2, 2, 3.9, 0.04, GILT); for (const s of [-0.25, 0.25]) pane(m, u + s * w, w / 2 - 0.15, { y0: 2.1, y1: 3.8 }, 0.07, late(m, 3)) }
  m.panel(0, m.at(f.at(7, 0), f.at(7, DEEP)), 0, FIRST, 0, PIER)
  m.panel(0, m.at(f.at(L - 1.2, DEEP), f.at(L - 1.2, 0)), 0, FIRST, 0, ROSE)
  m.panel(0, m.at(f.at(L - 1.2, 0), f.at(L, 0)), 0, FIRST, 0, ROSE)
  l = m.at(f.at(7, DEEP), f.at(L - 1.2, DEEP))
  m.panel(0, l, 0, FIRST, 0, PIER)
  for (const u of [1.6, 4.1, 6.6]) m.panel(u - 0.3, u + 0.3, 0, 3.2, 0.05, WHITE)
  for (const u of [2.1, 5.5]) pane(m, u, 2.6, { y0: 3.3, y1: 4.1 }, 0.05, late(m, 3))
  m.panel(9.4, 15.4, 0.6, 3.9, 0.05, HALL)
  closer(m, 1, () => { for (let k = 0; k <= 5; k += 1) m.box(9.4 + k * 1.2 - 0.05, 9.4 + k * 1.2 + 0.05, 0.6, 3.9, 0.05, 0.12, GILT); m.box(9.4, 15.4, 3, 3.1, 0.05, 0.12, GILT) })
  for (let k = 0; k < 4; k += 1) m.block(8.6, l, k * 0.15, (k + 1) * 0.15, 0, 2.6 - k * 0.45, STEP)
  // The ceiling over all of it, that is the foot of the floor above.
  m.quad([0, FIRST, 0], [l, FIRST, 0], [l, FIRST, -DEEP + 0.45], [0, FIRST, -DEEP + 0.45], CEILING, 0.5, 0.7)
  m.at(f.at(0, 0), f.at(L, 0))
  for (const u of [7.6, 15]) m.block(u - 0.45, u + 0.45, 0, FIRST, -0.75, 0.05, ROSE)
}

function rest(m: Mason): void {
  RING.forEach((a, i) => {
    if (!i) return
    const b = RING[(i + 1) % RING.length]!, l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1]))
    lifts(m, 0, l, 0, TOP, BACK); m.back(0, l, ROOF, TOP, -0.25, BACK)
    m.quad([0, TOP, 0], [l, TOP, 0], [l, TOP, -0.25], [0, TOP, -0.25], WHITE)
    if (i > 2 && i < 5) grid(m, { from: 0.6, to: l - 0.6, columns: Math.max(1, Math.round(l / 3.2)), w: 1.7, rows: [0, 1, 2, 3].map((j) => ({ y0: FIRST + j * FLOOR + 1.1, y1: FIRST + j * FLOOR + 2.6 })), sill: WHITE })
  })
  const l = m.at(f.at(0, 0), f.at(L, 0))
  m.back(0, l, ROOF, TOP, -0.05, BACK); m.quad([0, TOP, 0.45], [l, TOP, 0.45], [l, TOP, -0.05], [0, TOP, -0.05], ROSE, 0.5, 0.9)
  flat(m, f, RING, ROOF, FELT, 0.85)
  hut(m, f, [15, 21, -13.4, -7], ROOF, ROOF + 2.9, BACK, RED)
  // The low part behind, to the yard of the block.
  const low: readonly Point[] = [[19.1, -16.2], [16.8, -22.2], [2.3, -16.1]]
  flat(m, f, [[2.3, -16.1], [19.1, -16.2], [16.8, -22.2]], 4.2, RED, 0.85)
  low.slice(0, 2).forEach((a, i) => { const b = low[i + 1]!; m.panel(0, m.at(f.at(a[0], a[1]), f.at(b[0], b[1])), 0, 4.2, 0, BACK) })
  coolers(m, f, [[4, -4, 1.8], [7, -4.4, 1.8], [10, -4, 1.6], [2, -11, 1.6]], ROOF)
  deck(m, f, [3, 9, -13, -8], ROOF + 0.12, RED, 0.85)
}
