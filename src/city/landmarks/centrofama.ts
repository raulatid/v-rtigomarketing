/**
 * The Centrofama: offices in an L of five storeys over a shopping centre of two, with
 * its skylight, and the hall to the north. The plan is the cadastre's; the roofs, their
 * solar panels and the heights are off the aerial photograph, where the L throws a
 * shadow of twenty metres. Counted from the street: seven bays along the south, five
 * panes to each, and three rows of them over the shops. The front to the east shows
 * through its pines as rows of windows in pale stone, and its bays are taken from the
 * south. To the west and the north the first floor leans out over shops with their
 * shutters down, under a strip of windows; the gable has blind slabs of stone between
 * slots of dark glass. The doors, grilles and pipes of the blind walls are supposed.
 * No sign is drawn, nor the murals on the shutters, that are somebody's work.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { coolers, deck, exit, field, flat, grille, hut, joints, lifts, light, pipes, shutter } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const STONE = paint(0xdcbd8c, 'plaster'), RIB = paint(0xe6cda0, 'plaster'), BRONZE = paint(0x86714d, 'plaster'), MULLION = paint(0x4e483c, 'plaster'), BLIND = paint(0xe6e0d2, 'plaster'), SHADE = paint(0x26221d, 'plaster')
const RED = paint(0x94503f, 'plaster'), PALE = paint(0xd8ceb6, 'plaster'), TERRACE = paint(0xb0714f, 'plaster'), GREY = paint(0x85837d, 'plaster'), BAR = paint(0xc8c6be, 'plaster')
const SHOP = paint(0x8a6a3c, 'glow'), WELL = paint(0x4a4130, 'glow')
const JOINT = paint(0x9c8560, 'plaster'), RIBBED = paint(0xd3ccc0, 'plaster'), OCHRE = paint(0xcf9d57, 'plaster'), SOFFIT = paint(0xa39d92, 'plaster'), METAL = paint(0x9b9d9e, 'plaster'), AWNING = paint(0x3f4349, 'plaster'), BRONZE_DARK = paint(0x3b342a, 'plaster'), TUBE = paint(0xffe9c8, 'glow')
/** The lamps of the street, whose light is gone by the second floor, and those over the pavement of the shops. */
const STREET = { colour: [0.52, 0.38, 0.22], from: [0], reach: 4.2 } as const, LAMPS = { colour: [0.95, 0.72, 0.42], from: [2.6], reach: 3 } as const
const LOW = 4.3, SILL = 6.1, HEAD = 7.6, LEAN = 1.7
const ARCADE = 4.8, PODIUM = 8.7, STOREY = 3.4, EAVES = 18.9

export function centrofama(m: Mason): void {
  m.flood = STREET
  const f = new Frame([1.1, -602.1], [54.8, -611.2]), at = (u: number, d: number): Point => f.at(u, d), S: Point = at(0, 0), SE: Point = at(54.4, 0), NE: Point = at(63.4, -53.2), N: Point = at(37.5, -53.1), IN: Point = at(37.6, -21.4), W: Point = at(0, -21.4)
  street(m, S, SE, BRONZE); street(m, SE, NE, STONE)
  for (const [a, b, low, columns] of [[NE, N, PODIUM, 6], [N, IN, PODIUM, 8], [IN, W, PODIUM, 9]] as const) back(m, m.at(a, b), low, columns)
  gable(m, m.at(W, S))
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
  coolers(m, f, [[54.4, -46.5, 3.4], [56.7, -42, 2.6], [21.6, -14.6, 2.4], [7.5, -14.9, 2], [44, -29.6, 2.6], [5.2, -7.3, 2.2], [22.4, -7.4, 1.8], [52.4, -13.6, 2]], EAVES)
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
  lifts(m, 0, l, low, EAVES + 0.9, STONE); m.back(0, l, EAVES, EAVES + 0.9, -0.3, STONE)
  m.quad([0, EAVES + 0.9, 0], [l, EAVES + 0.9, 0], [l, EAVES + 0.9, -0.3], [0, EAVES + 0.9, -0.3], RIB)
  for (let j = 0; j < 3; j += 1) {
    // The windows of a floor run in one dark strip, as they do over the shops.
    m.panel(0.6, l - 0.6, PODIUM + j * STOREY + 1, PODIUM + j * STOREY + 2.8, 0.02, BRONZE_DARK)
    for (let i = 0; i < columns; i += 1) light(m, ((i + 0.5) * l) / columns, 2.4, PODIUM + j * STOREY + 1.1, PODIUM + j * STOREY + 2.7, 5, BLIND, 0.01)
  }
  joints(m, 0, l, low, EAVES + 0.9, l / columns / 2, [PODIUM + 3.6, PODIUM + 7, EAVES], JOINT)
}

/** The end of the south wing: three blind slabs of stone between slots of dark glass, over a terrace with its awnings. */
function gable(m: Mason, l: number): void {
  lifts(m, 0, l, 0, EAVES + 1, STONE); m.back(0, l, EAVES, EAVES + 1, -0.3, STONE); m.quad([0, EAVES + 1, 0], [l, EAVES + 1, 0], [l, EAVES + 1, -0.3], [0, EAVES + 1, -0.3], RIB)
  for (const u of [0.8, 6.3, 8.4, 14.3, 16.4]) {
    m.panel(u, u + 0.8, 5.5, EAVES - 0.4, 0.03, BRONZE)
    for (let j = 0; j < 4; j += 1) light(m, u + 0.4, 0.66, 6.3 + j * STOREY, 8 + j * STOREY, 5, undefined, 0.02)
  }
  for (const [u0, u1] of [[1.6, 6.3], [9.2, 14.3], [17.2, l - 0.2]] as const) {
    for (const [y0, y1] of [[8.5, 12], [12, 15.4], [15.4, EAVES - 0.4]] as const) m.panel(u0, u1, y0, y1, 0.2, RIB)
    for (const [u, a, b] of [[u0, 0.03, 0.2], [u1, 0.2, 0.03]] as const) m.quad([u, 8.5, a], [u, 8.5, b], [u, EAVES - 0.4, b], [u, EAVES - 0.4, a], RIB, 0.5, 0.8)
    joints(m, u0, u1, 8.5, EAVES - 0.4, 0.95, [10.2, 11.9, 13.6, 15.3, 17], JOINT, 0.2)
    m.panel(u0, u1, 6.9, 8.3, 0.06, AWNING)
  }
  // The canopy, the rooms behind it with their light, and three awnings let down before them.
  m.flood = LAMPS
  m.panel(0, l, 0, LOW, 0.02, SHADE)
  for (let u = 0.8; u < l - 4; u += 5) m.panel(u, u + 4.2, 0.5, 3.6, 0.05, SHOP)
  m.flood = STREET
  m.box(0, l, LOW + 0.1, 5.5, 0, 2.4, METAL)
  for (const u of [0.4, 5.2, 10]) { m.quad([u, 3.1, 4], [u + 4.5, 3.1, 4], [u + 4.5, LOW + 0.1, 2.4], [u, LOW + 0.1, 2.4], AWNING); closer(m, 1, () => m.panel(u, u + 4.5, 2.8, 3.1, 4, AWNING)) }
}

/** The shops under the first floor that leans out: shutters down and a few lit, lamps over the pavement, a strip of windows and the cladding. The wall of the shops starts `a` and ends `b` from the ends of the floor over it. */
function gallery(m: Mason, l: number, bays: number, wall: Paint, a: number, b: number): void {
  const top = PODIUM + 1, step = l / bays
  m.flood = LAMPS
  for (const [y0, y1] of [[0, 1.4], [1.4, LOW]] as const) m.panel(a, l - b, y0, y1, -LEAN, OCHRE)
  m.quad([0, LOW, -LEAN], [l, LOW, -LEAN], [l, LOW, 0], [0, LOW, 0], SOFFIT, 0.5, 0.9)
  for (let i = 0; i < bays; i += 1) {
    const from = Math.max(a, i * step) + 0.5, to = Math.min(l - b, (i + 1) * step) - 0.5
    if (i % 4 === 1) m.panel(from, to, 0.5, 3.4, 0.05 - LEAN, SHOP)
    else shutter(m, from, to, 0.05, 3.3, -LEAN)
    closer(m, 1, () => m.box((from + to) / 2 - 0.7, (from + to) / 2 + 0.7, LOW - 0.12, LOW - 0.02, -1, -0.75, TUBE))
  }
  m.flood = STREET
  m.panel(0, l, LOW, SILL, 0, wall); m.panel(0, l, SILL, HEAD, 0, BRONZE_DARK)
  m.box(0, l, HEAD, top, 0, 0.25, STONE); m.back(0, l, PODIUM, top, -0.3, STONE); m.quad([0, top, 0], [l, top, 0], [l, top, -0.3], [0, top, -0.3], RIB)
  for (let i = 0; i < bays; i += 1) {
    m.panel(i * step - (i ? 0.4 : 0), i * step + 0.4, SILL, HEAD, 0.05, STONE)
    for (let k = 0; k < 3; k += 1) light(m, i * step + 0.5 + (k + 0.5) * ((step - 1) / 3), (step - 1) / 3 - 0.14, SILL + 0.1, HEAD - 0.08, 6, BLIND)
  }
  joints(m, 0, l, LOW, SILL, 0.85, [], JOINT); joints(m, 0, l, HEAD, top, step / 2, [], JOINT, 0.25)
}

/** A blind wall as the hall has them: a white plinth, tall panels and a coping; at its foot, what a back door needs. */
function clad(m: Mason, l: number, low: number, top: number, foot: boolean): void {
  if (!low) { m.panel(0, l, 0, 1.4, 0.04, RIBBED); m.panel(0, l, 1.4, LOW, 0.04, RIBBED); joints(m, 0, l, 0, LOW, 1.3, [LOW], JOINT, 0.04) }
  lifts(m, 0, l, low || LOW, top, STONE); joints(m, 0, l, low || LOW, top, 1.7, [top - 2.6, top - 0.5], JOINT)
  m.back(0, l, top - 0.7, top, -0.3, STONE); m.quad([0, top, 0], [l, top, 0], [l, top, -0.3], [0, top, -0.3], RIB)
  if (!foot) return
  shutter(m, 1.6, 5.8, 0, 3.7); exit(m, 8.2); grille(m, 11, 14, 2.3, 3.5); grille(m, 15, 18, 2.3, 3.5); exit(m, 20.6)
  pipes(m, [0.7, 9.8, 19, l - 0.7], 0, top)
  grille(m, 12, 15, 9.4, 10.6)
}

function podium(m: Mason, f: Frame): void {
  // The white roof, cut round the well over the shops.
  const y = PODIUM
  for (const box of [[-LEAN, 13, -72.6, -21.4], [13, 22.9, -71.2, -21.4], [22.9, 30.4, -71.2, -50.8], [22.9, 30.4, -28.1, -21.4], [30.4, 37.6, -58, -21.4]] as const) deck(m, f, box, y, PALE, 0.8)
  deck(m, f, [37.6, 62, -58, -53.1], y, PALE, 0.8)
  let l = f.stand(m, 'left', -LEAN, 0, -72.6, -21.4)
  gallery(m, l, 10, STONE, LEAN, 0)
  l = f.stand(m, 'back', -LEAN, 13, -72.6, -21.4)
  gallery(m, l, 3, RIBBED, 0, LEAN)
  l = f.stand(m, 'front', -LEAN, 0, -72.6, -21.4)
  m.panel(0, l, LOW, y + 1, 0, STONE); m.back(0, l, y, y + 1, -0.3, STONE); m.quad([0, y + 1, 0], [l, y + 1, 0], [l, y + 1, -0.3], [0, y + 1, -0.3], RIB); pipes(m, [0.5], LOW, y + 0.6)
  // The stairs, that stand out to the north and one floor over it.
  for (const side of ['back', 'left', 'right'] as const) { l = f.stand(m, side, 13, 26.4, -76.6, -71.2); clad(m, l, 0, 12, false) }
  l = f.stand(m, 'front', 13, 26.4, -76.6, -71.2)
  m.panel(0, l, y, 12, 0, STONE); m.back(0, l, 11.3, 12, -0.3, STONE); m.quad([0, 12, 0], [l, 12, 0], [l, 12, -0.3], [0, 12, -0.3], RIB)
  deck(m, f, [13, 26.4, -76.6, -71.2], 11.3, GREY, 0.9)
  l = f.stand(m, 'back', 13, 26.4, -76.6, -71.2)
  exit(m, 3); grille(m, 6, 8.4, 2.4, 3.4); pipes(m, [0.5, l - 0.5], 0, 11.6)
  coolers(m, f, [[8.1, -66.5, 2.6], [7.6, -51.4, 3], [15.4, -52, 2], [17.3, -42.6, 1.6], [7, -36.2, 3.4], [16.1, -35.7, 2.4], [15.2, -66.3, 1.6]], y)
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
    clad(m, l, low, top + 0.7, i === 4)
    if (i === 2) m.panel(0.4, l - 0.4, 0.3, 4, 0.06, SHADE)
    if (i !== 1) return
    m.panel(0, l, 0, 4.4, 0.04, SHADE)
    for (let k = 0; k < 4; k += 1) { light(m, 3.2 + k * 5.2, 4.6, 0.6, 3.6, 2); light(m, 3.2 + k * 5.2, 4.8, 6.6, 8.5, 6) }
  })
  coolers(m, f, [[44.6, -71.6, 3], [48.7, -72.4, 1.8], [55.9, -61.4, 2.4], [56.9, -64.4, 2.4], [30, -63.8, 2]], top)
  f.block(m, 60.8, 67.9, -80, -57.3, 4.5, 5, RIB); deck(m, f, [60.8, 67.9, -80, -57.3], 5, PALE)
  f.stand(m, 'right', 60.8, 67.9, -80, -57.3)
  m.quad([0, 4.5, -7.1], [22.7, 4.5, -7.1], [22.7, 4.5, 0], [0, 4.5, 0], RIB, 0.5, 0.6)
  for (const u of [0.6, 7.6, 14.6, 21.6]) m.block(u, u + 0.5, 0, 4.5, -0.9, -0.4, RIB)
}
