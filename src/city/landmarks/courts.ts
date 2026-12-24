/**
 * The old Palacio de Justicia, by the river: a block of brown brick on a foot of
 * stone, one window over and over, a last floor of open bays under a high brow,
 * and two figures of bronze at the door. Plan of the cadastre, height by its shadow
 * in the aerial photograph. The windows are counted, not measured: fourteen to the
 * river, five of them on each side of a door that takes four, and eighteen to the
 * east, in four rows; they share the width out evenly, two and a half metres each
 * on both fronts. The height of the floors is a guess. The west and the north are
 * taken to be as the east and the river.
 */
import { lit } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { deck, flat, grid, hut, pane, parapet, UNLIT, yard } from './publicKit'
import { lettering } from './romea'
import { closer, Frame } from './santoDomingoKit'
import { person } from './sculpt'

const BRICK = paint(0x7b5a49, 'brick'), STONE = paint(0xcdc1a8, 'ashlar'), SILL = paint(0xc9bfae, 'plaster'), BLIND = paint(0xd6d3cb, 'plaster'), VOID = paint(0x14110f, 'plaster')
const CREAM = paint(0xc8b592, 'plaster'), GRAVEL = paint(0x8f897d, 'plaster'), TILES = paint(0xbca57c, 'plaster'), MACHINE = paint(0xb9b9b4, 'metal'), BRONZE = paint(0x35302b, 'metal'), LETTER = paint(0x2a2724, 'iron'), SHIELD = paint(0x7d7a62, 'metal')

/** To the river, from west to east; `d` runs back from it, below nought. */
const f = new Frame([474.9, 275.4], [510.5, 278])
const WIDE = 35.7, DEEP = 46, ROOF = 21.9, TOP = 23
/** Every floor over the foot as high as the next, and what is left for the foot. */
const FLOOR = 3.4, FOOT = ROOF - 5 * FLOOR
const ROWS = [0, 1, 2, 3].map((i) => ({ y0: FOOT + i * FLOOR + 0.85, y1: FOOT + i * FLOOR + 2.55 }))
const GALLERY = { y0: FOOT + 4 * FLOOR + 0.65, y1: FOOT + 4 * FLOOR + 2.35 }
/** The columns to the river and to the sides, and those that the door takes. */
const COUNT = [14, 18] as const, DOOR = [5, 8] as const

export function courts(m: Mason): void {
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, 0, WIDE, -DEEP, 0), columns = side === 'front' || side === 'back' ? COUNT[0] : COUNT[1], bay = l / columns, w = bay * 0.6, door = (i: number): boolean => side === 'front' && i >= DOOR[0] && i <= DOOR[1]
    m.flood = { colour: [0.85, 0.66, 0.44], from: [0], reach: 6 }
    lit(m, l, [0], [FOOT], bay * 2, 6, 1)
    m.panel(0, l, 0, FOOT, 0, STONE)
    m.panel(0, l, FOOT, ROOF, 0, BRICK)
    m.box(0, l, FOOT - 0.42, FOOT, 0, 0.22, STONE)
    m.box(0, l, GALLERY.y0 - 0.5, GALLERY.y0 - 0.1, 0, 0.14, SILL)
    parapet(m, l, ROOF, TOP, BRICK, SILL, 0.16)
    m.weather = null
    closer(m, 1, () => { for (let i = 0; i <= columns; i += 1) if (!door(i) || !door(i - 1)) m.box(Math.max(0, i * bay - (bay - w) / 2), Math.min(l, i * bay + (bay - w) / 2), 0, FOOT - 0.42, 0, 0.2, STONE) })
    // Tall openings between the pillars of the foot, and square holes at the top with a passage behind.
    for (let i = 0; i < columns; i += 1) {
      const u = (i + 0.5) * bay
      m.panel(u - w / 2, u + w / 2, GALLERY.y0, GALLERY.y1, 0.05, VOID)
      if (door(i)) continue
      pane(m, u, w, { y0: 0.35, y1: FOOT - 0.8 }, 0.05, m.random() < 0.25 ? 0.8 : 0.1)
      closer(m, 2, () => { m.panel(u - w / 2, u + w / 2, 1.1, 2.4, 0.1, BRONZE); m.panel(u - 0.03, u + 0.03, 2.4, FOOT - 0.8, 0.1, BRONZE) })
    }
    grid(m, { from: 0, to: l, columns, w, rows: ROWS, sill: SILL, blind: BLIND, skip: (i, j) => j === 0 && door(i) })
    if (side === 'front') portal(m, DOOR[0] * bay, bay)
  }
  top(m)
}

/** Two floors of stone that come forward, four bays wide: the door and the window of the shield in the middle two, a figure of bronze in the niche of each of the others. */
function portal(m: Mason, u0: number, bay: number): void {
  const u1 = u0 + 4 * bay, c = u0 + 2 * bay, y1 = FOOT + FLOOR + 0.4, row = ROWS[0]!
  m.flood = { colour: [1, 0.78, 0.52], from: [0], reach: 9 }
  m.box(u0 - 0.1, u1 + 0.1, 0, y1, 0, 0.5, STONE)
  for (const u of [u0 + 0.2, u0 + bay, u1 - bay, u1 - 0.2]) m.box(u - 0.3, u + 0.3, 0, y1 - 0.5, 0.5, 0.78, STONE)
  m.box(u0 - 0.2, u1 + 0.2, y1 - 0.5, y1, 0.5, 0.9, STONE)
  m.panel(c - 1.6, c + 1.6, 0.55, 4, 0.55, VOID)
  pane(m, c, bay * 1.4, row, 0.55, 0.7)
  for (const s of [-1, 1]) {
    const u = c + s * 1.5 * bay
    pane(m, u, bay * 0.6, row, 0.55, 0.2)
    m.panel(u - 0.9, u + 0.9, 0.7, 4.2, 0.55, VOID)
    closer(m, 1, () => {
      m.block(u - 0.62, u + 0.62, 0, 0.75, 0.5, 1.35, STONE)
      person(m, BRONZE, { h: 3.1, y: 0.75, u, d: 0.98, robe: true })
    })
  }
  closer(m, 1, () => {
    for (const [i, d] of [1.9, 1.55, 1.2].entries()) m.box(c - 2.2, c + 2.2, i * 0.18, (i + 1) * 0.18, 0.5, d, STONE)
    pane(m, c, 2.8, { y0: 0.6, y1: 2.9 }, 0.6, 0.8)
    // The shield is a lozenge with the arms in its four corners.
    const y = (row.y0 + row.y1) / 2
    m.disc(c, y, 1.15, 0.7, SHIELD, 0.5, 4)
    lettering(m, 'PALACIO DE JUSTICIA', c, 4.4, 0.4, 0.58, LETTER, 0.45)
  })
  closer(m, 2, () => {
    const y = (row.y0 + row.y1) / 2
    for (const [i, j] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) m.box(c + i * 0.56 - 0.17, c + i * 0.56 + 0.17, y + j * 0.56 - 0.2, y + j * 0.56 + 0.2, 0.7, 0.78, BRONZE)
    for (let k = 0; k < 8; k += 1) m.panel(c - 1.43 + k * 0.4, c - 1.37 + k * 0.4, 0.6, 2.9, 0.66, LETTER)
  })
}

/** The gravel, the cream attic round its yard, a taller box over the stairs and the machines. */
function top(m: Mason): void {
  const a = ROOF + 3
  const ATTIC: readonly Point[] = [[6.6, -3.9], [29, -3.9], [29, -16.7], [31.5, -16.7], [31.5, -28.7], [29, -28.7], [29, -41.5], [6.6, -41.5], [6.6, -28.7], [4.1, -28.7], [4.1, -16.7], [6.6, -16.7]]
  m.flood = UNLIT
  deck(m, f, [0, WIDE, -3.9, 0], ROOF, GRAVEL)
  deck(m, f, [0, WIDE, -DEEP, -41.5], ROOF, GRAVEL)
  flat(m, f, [[0, -3.9], [6.6, -3.9], [6.6, -16.7], [4.1, -16.7], [4.1, -28.7], [6.6, -28.7], [6.6, -41.5], [0, -41.5]], ROOF, GRAVEL)
  flat(m, f, [[WIDE, -3.9], [29, -3.9], [29, -16.7], [31.5, -16.7], [31.5, -28.7], [29, -28.7], [29, -41.5], [WIDE, -41.5]], ROOF, GRAVEL)
  m.flood = { colour: [0.5, 0.4, 0.28], from: [ROOF], reach: 4 }
  ATTIC.forEach((p, i) => {
    const l = m.at(f.at(...p), f.at(...ATTIC[(i + 1) % ATTIC.length]!)), n = Math.floor(l / 3.4)
    m.panel(0, l, ROOF, a, 0, CREAM)
    for (let k = 0; k < n; k += 1) pane(m, ((k + 0.5) * l) / n, 1.4, { y0: ROOF + 0.9, y1: ROOF + 2.2 }, 0.05, m.random() * 0.5)
  })
  m.flood = UNLIT
  flat(m, f, [[6.6, -3.9], [29, -3.9], [29, -16.7], [31.5, -16.7], [31.5, -28.7], [23.4, -28.7], [23.4, -12], [12.2, -12], [12.2, -28.7], [4.1, -28.7], [4.1, -16.7], [6.6, -16.7]], a, TILES)
  deck(m, f, [6.6, 29, -41.5, -28.7], a, TILES)
  yard(m, f, [12.2, 23.4, -28.7, -12], (l) => {
    m.panel(0, l, 4, a, 0, CREAM)
    closer(m, 1, () => grid(m, { from: 0, to: l, columns: Math.round(l / 2.8), w: 1.4, rows: [...ROWS, GALLERY], sill: SILL }))
  })
  deck(m, f, [12.2, 23.4, -28.7, -12], 4, GRAVEL)
  hut(m, f, [20.9, 29, -11.9, -6.5], a, a + 2.6, CREAM, TILES)
  closer(m, 1, () => { for (const [u, d] of [[8.4, -32], [8.4, -35], [25.6, -37], [13, -37.5], [16, -37.5], [9, -8], [12.4, -8]] as const) hut(m, f, [u, u + 1.7, d - 1.2, d], a, a + 1.3, MACHINE, MACHINE) })
}
