/**
 * The Centrofama: offices in an L of five storeys over a shopping centre of two, with
 * its skylight, and the hall to the north. The plan is the cadastre's; the roofs, their
 * solar panels and the heights are off the aerial photograph, where the L throws a
 * shadow of twenty metres. Counted from the street: seven bays along the south, five
 * panes to each, and three rows of them over the shops. The front to the east shows
 * through its pines as rows of windows in pale stone; the bays there, the backs and
 * the west are taken from the rest. No sign of any shop is drawn.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { deck, field, flat, hut, light } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const STONE = paint(0xdcbd8c, 'plaster'), RIB = paint(0xe6cda0, 'plaster'), BRONZE = paint(0x86714d, 'plaster'), MULLION = paint(0x4e483c, 'plaster'), BLIND = paint(0xe6e0d2, 'plaster'), SHADE = paint(0x26221d, 'plaster')
const RED = paint(0x94503f, 'plaster'), PALE = paint(0xd8ceb6, 'plaster'), TERRACE = paint(0xb0714f, 'plaster'), GREY = paint(0x85837d, 'plaster'), BAR = paint(0xc8c6be, 'plaster')
const SHOP = paint(0x8a6a3c, 'glow'), WELL = paint(0x4a4130, 'glow')
const ARCADE = 4.8, PODIUM = 8.7, STOREY = 3.4, EAVES = 18.9

export function centrofama(m: Mason): void {
  // The lamps of the street and the light of the shops.
  m.flood = { colour: [0.26, 0.19, 0.11], from: [0], reach: 6 }
  const f = new Frame([1.1, -602.1], [54.8, -611.2]), at = (u: number, d: number): Point => f.at(u, d), S: Point = at(0, 0), SE: Point = at(54.4, 0), NE: Point = at(63.4, -53.2), N: Point = at(37.5, -53.1), IN: Point = at(37.6, -21.4), W: Point = at(0, -21.4)
  street(m, S, SE, BRONZE); street(m, SE, NE, STONE)
  for (const [a, b, low, columns] of [[NE, N, PODIUM, 6], [N, IN, PODIUM, 8], [IN, W, PODIUM, 9], [W, S, 0, 5]] as const) back(m, m.at(a, b), low, columns)
  m.slab([S, SE, NE, N, IN, W], EAVES, RED, 0.9)
  hut(m, f, [34.8, 45.6, -21.2, -10.1], EAVES, 22, STONE, TERRACE)
  closer(m, 1, () => {
    const along: Point = [0.986, -0.167]
    field(m, at(3, -19.4), along, 28, 5.4, 10, 2, EAVES, 0.62)
    field(m, at(9, -12.4), along, 23, 5, 8, 2, EAVES, 0.6)
    field(m, at(5, -4.6), along, 45, 2, 16, 1, EAVES)
    field(m, at(39.5, -51.4), along, 20, 18.5, 7, 7, EAVES, 0.55)
    field(m, at(48.5, -31), along, 8, 14, 3, 5, EAVES, 0.5)
  })
  podium(m, f)
  hall(m, f)
}

/** A front of the offices: shops in the shade, a floor of stone, and three rows of panes between ribs, each bay with its own cap. */
function street(m: Mason, from: Point, to: Point, wall: Paint): void {
  const l = m.at(from, to), bays = 7, step = l / bays
  m.panel(0, l, 0, ARCADE, 0, SHADE); m.panel(0, l, ARCADE, PODIUM, 0, STONE); m.panel(0, l, PODIUM, EAVES, 0, wall)
  for (let i = 0; i < bays; i += 1) {
    const a = i * step, b = a + step, pane = (step - 1) / 5, top = EAVES + (i % 2 ? 1.5 : 1.15)
    m.box(a, a + 0.9, 0, EAVES + 1, 0, 0.35, RIB)
    m.block(a + 0.9, b, EAVES - 0.1, top, -0.5, 0.6, RIB); m.back(a, a + 0.9, EAVES, EAVES + 1, -0.3, RIB); m.quad([a, EAVES + 1, 0.35], [a + 0.9, EAVES + 1, 0.35], [a + 0.9, EAVES + 1, -0.3], [a, EAVES + 1, -0.3], RIB)
    if (m.random() < 0.75) m.panel(a + 1.4, b - 0.5, 0.5, 3.3, 0.05, SHOP)
    closer(m, 1, () => { m.block(a + 0.9, b, ARCADE - 0.5, ARCADE, 0, 0.5, RIB); m.panel(a + 1.4, b - 0.5, 0, 0.5, 0.06, MULLION) })
    for (let k = 0; k < 5; k += 1) {
      const u = a + 0.95 + (k + 0.5) * pane
      if (k < 4) light(m, a + 0.95 + ((k + 0.5) * (step - 1)) / 4, 1.3, 6.1, 7.8, 5, BLIND)
      for (let j = 0; j < 3; j += 1) light(m, u, pane - 0.12, PODIUM + j * STOREY + 1.1, PODIUM + j * STOREY + 2.7, 4, BLIND)
      closer(m, 1, () => m.panel(u + pane / 2 - 0.06, u + pane / 2 + 0.06, PODIUM, EAVES, 0.13, wall === STONE ? RIB : MULLION))
    }
  }
}

function back(m: Mason, l: number, low: number, columns: number): void {
  m.panel(0, l, low, EAVES + 0.9, 0, STONE); m.back(0, l, EAVES, EAVES + 0.9, -0.3, STONE)
  m.quad([0, EAVES + 0.9, 0], [l, EAVES + 0.9, 0], [l, EAVES + 0.9, -0.3], [0, EAVES + 0.9, -0.3], RIB)
  for (let i = 0; i < columns; i += 1) for (let j = 0; j < 3; j += 1) light(m, ((i + 0.5) * l) / columns, 2.4, PODIUM + j * STOREY + 1.1, PODIUM + j * STOREY + 2.7, 5, BLIND)
}

function podium(m: Mason, f: Frame): void {
  // The white roof, cut round the well over the shops.
  const y = PODIUM
  for (const box of [[0, 22.9, -72.6, -21.4], [22.9, 30.4, -72.6, -50.8], [22.9, 30.4, -28.1, -21.4], [30.4, 37.6, -58, -21.4]] as const) deck(m, f, box, y, PALE, 0.8)
  deck(m, f, [37.6, 62, -58, -53.1], y, PALE, 0.8)
  let l = f.stand(m, 'left', 0, 1, -72.6, -21.4)
  m.panel(0, l, 0, y + 1, 0, STONE); m.back(0, l, y, y + 1, -0.3, STONE); m.quad([0, y + 1, 0], [l, y + 1, 0], [l, y + 1, -0.3], [0, y + 1, -0.3], RIB)
  for (let i = 0; i < 10; i += 1) { const u = ((i + 0.5) * l) / 10; light(m, u, 2.4, 6, 7.6, 6, BLIND); m.panel(u - 2, u + 2, 0.4, 3.4, 0.05, i % 3 === 1 ? SHOP : SHADE) }
  f.block(m, -1.6, 0, -72.5, -21.5, 3.9, 4.6, RIB, ['front', 'back', 'left']); deck(m, f, [-1.6, 0, -72.5, -21.5], 4.6, GREY)
  closer(m, 1, () => { f.stand(m, 'left', -1.6, 0, -72.5, -21.5); for (let u = 0.3; u < l; u += 5.1) m.block(u, u + 0.5, 0, 3.9, -0.5, 0, RIB) })
  l = f.stand(m, 'back', 0, 26.4, -72.6, 0)
  m.panel(0, l, 0, y + 1, 0, STONE); m.back(0, l, y, y + 1, -0.3, STONE); m.quad([0, y + 1, 0], [l, y + 1, 0], [l, y + 1, -0.3], [0, y + 1, -0.3], RIB)
  l = m.at(f.at(63.4, -53.2), f.at(62, -58))
  m.panel(0, l, 0, y + 0.6, 0, STONE)
  // The skylight: a low glass roof with its bars, and the light of the shops under it.
  f.block(m, 22.9, 30.4, -50.8, -28.1, y, y + 0.9, GREY)
  f.slope(m, [[22.9, y + 0.9, -50.8], [30.4, y + 0.9, -50.8], [30.4, y + 0.9, -28.1], [22.9, y + 0.9, -28.1]], WELL)
  closer(m, 1, () => {
    for (let d = -50.8; d < -28; d += 1.6) f.slope(m, [[22.9, y + 1.05, d], [30.4, y + 1.05, d], [30.4, y + 1.05, d + 0.2], [22.9, y + 1.05, d + 0.2]], BAR, 0.5, 0.5)
    for (const u of [22.9, 25.35, 27.8, 30.2]) f.slope(m, [[u, y + 1.06, -50.8], [u + 0.2, y + 1.06, -50.8], [u + 0.2, y + 1.06, -28.1], [u, y + 1.06, -28.1]], BAR, 0.5, 0.5)
  })
}

/** The hall to the north, blind but for one long window, and the canopy at its door. */
function hall(m: Mason, f: Frame): void {
  const top = 12.4, ring: readonly Point[] = [[26.4, -58], [62, -58], [60.3, -80], [52.2, -80], [52.2, -74.2], [26.4, -74.2]]
  flat(m, f, ring, top, RED, 0.9)
  ring.forEach(([u, d], i) => {
    const [v, e] = ring[(i + 1) % ring.length]!, l = m.at(f.at(u, d), f.at(v, e)), low = i === 0 || i === 5 ? PODIUM : 0
    m.panel(0, l, low, top + 0.7, 0, STONE); m.back(0, l, top, top + 0.7, -0.3, STONE)
    m.quad([0, top + 0.7, 0], [l, top + 0.7, 0], [l, top + 0.7, -0.3], [0, top + 0.7, -0.3], RIB)
    if (i !== 1) return
    m.panel(0, l, 0, 4.4, 0.04, SHADE)
    for (let k = 0; k < 4; k += 1) { light(m, 3.2 + k * 5.2, 4.6, 0.6, 3.6, 2); light(m, 3.2 + k * 5.2, 4.8, 6.6, 8.5, 6) }
  })
  f.block(m, 60.8, 67.9, -80, -57.3, 4.5, 5, RIB); deck(m, f, [60.8, 67.9, -80, -57.3], 5, PALE)
  f.stand(m, 'right', 60.8, 67.9, -80, -57.3)
  m.quad([0, 4.5, -7.1], [22.7, 4.5, -7.1], [22.7, 4.5, 0], [0, 4.5, 0], RIB, 0.5, 0.6)
  for (const u of [0.6, 7.6, 14.6, 21.6]) m.block(u, u + 0.5, 0, 4.5, -0.9, -0.4, RIB)
}
