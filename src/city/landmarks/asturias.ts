/**
 * The Pabellón Príncipe de Asturias: a white hall under a much larger flat roof
 * of lattice, that flies over its four sides and hangs from two rows of eight
 * masts. Eight pillars hold it before the park and slanted struts, two by two, before
 * the square behind. Body of the cadastre; the roof, its skylight, the masts (by
 * their shadow), the stairs and the yards, off the aerial photographs. The
 * fronts from the street, counted and not measured: the height of their bands
 * is a guess, and so are the outermost struts, behind the trees. It has its name
 * in blue on both fronts, deep under the eaves, where no visitor gets to see it.
 */
import { type Mason, paint, type Point } from './mason'
import { deck, hut, late, pane, UNLIT } from './publicKit'
import { closer, Frame } from './santoDomingoKit'
import { beam } from './sculpt'

const WHITE = paint(0xdedcd4, 'plaster'), SHEET = paint(0xc9c3b6, 'plaster'), SHADE = paint(0x8f8d86, 'plaster'), BEIGE = paint(0xa89579, 'plaster'), VOID = paint(0x17181a, 'plaster'), TUBE = paint(0xe4e4df, 'metal')
const GREEN = paint(0x7c9a80, 'plaster'), COURT = paint(0x59685f, 'plaster'), BLUE = paint(0x3f9b8f, 'plaster'), RED = paint(0xa8261f, 'lacquer'), CLAY = paint(0xa04a2c, 'plaster')

/** To the park, from its western corner to its northern one; `d` runs back from it, below nought. */
const f = new Frame([-761.8, -1413.3], [-722.4, -1447])
const WIDE = 51.85, DEEP = 67.2, BAY = WIDE / 7
/** The hall stands four metres behind its pillars. */
const FRONT = -4, BASE = 1.6, SOFFIT = 10.7, TOP = 12.8, MAST = 11.4
/** The roof: u0, u1, d0, d1. */
const ROOF = [-4.6, 55.8, -77.2, 4.2] as const

export function asturias(m: Mason): void {
  m.flood = UNLIT
  for (const side of ['front', 'back'] as const) face(m, f.stand(m, side, 0, WIDE, -DEEP, FRONT), side === 'front')
  for (const side of ['left', 'right'] as const) flank(m, f.stand(m, side, 0, WIDE, -DEEP, FRONT))
  roof(m)
  masts(m)
  around(m)
}

/** The two fronts: the box of the name over three bays of glass, and two more bays at each side. */
function face(m: Mason, l: number, park: boolean): void {
  m.panel(0, l, 0, SOFFIT, 0, WHITE)
  m.panel(2 * BAY, 5 * BAY, 1.7, 7.4, 0.04, VOID)
  m.box(2 * BAY, 5 * BAY, 7.4, SOFFIT, 0, 1.8, WHITE)
  for (let i = 0; i < 7; i += 1) {
    const u = (i + 0.5) * BAY, middle = i > 1 && i < 5
    if (middle) pane(m, u, BAY - 0.9, { y0: 1.8, y1: 4 }, 0.08, 0.85)
    else if (park) m.panel(u - BAY / 2 + 0.5, u + BAY / 2 - 0.5, 3.4, 7.2, 0.05, BEIGE)
    else pane(m, u, BAY - 2, { y0: 5.6, y1: 6.8 }, 0.05, late(m, 3))
    pane(m, u, BAY - 1.2, { y0: 9.1, y1: 9.8 }, middle ? 1.84 : 0.05, late(m, 3))
  }
  closer(m, 1, () => {
    if (park) return pyramid(m, l / 2)
    for (const u of [2, 3, 4, 5]) m.box(u * BAY - 0.35, u * BAY + 0.35, BASE, 7.4, 0, 1.8, WHITE)
  })
}

/** The door to the park, a tent of glass with red bars. */
function pyramid(m: Mason, c: number): void {
  const half = 3, out = 3, y = 6, tip = [c, y, 0.1] as const, a = [c - half, BASE, out] as const, b = [c + half, BASE, out] as const
  m.quad([c - half, BASE, 0.1], a, tip, tip, WHITE, 0.5, 0.6)
  m.quad(a, b, tip, tip, WHITE, 0.5, 0.8)
  m.quad(b, [c + half, BASE, 0.1], tip, tip, WHITE, 0.5, 0.6)
  closer(m, 2, () => { for (const [p, q] of [[a, tip], [b, tip], [a, b], [[c, BASE, out], tip]] as const) beam(m, p, q, 0.22, 0.22, RED) })
}

/** The sides: a gallery half way up, that is all shadow, and a line of windows under the eaves. */
function flank(m: Mason, l: number): void {
  m.panel(0, l, 0, SOFFIT, 0, WHITE)
  m.panel(5, l - 5, 4.6, 6.6, 0.05, VOID)
  m.panel(5, l - 5, 4.6, 5.5, 0.12, WHITE, 0.5, 0.9)
  closer(m, 1, () => {
    const n = 8, w = l / n
    for (let i = 0; i < n; i += 1) pane(m, (i + 0.5) * w, w - 1.4, { y0: 9.1, y1: 9.8 }, 0.05, late(m, 3))
    for (const [i, u] of [0.2, 0.42, 0.66, 0.84].entries()) pane(m, u * l, i % 2 ? 1.8 : 4.2, { y0: 0.1, y1: 2.6 }, 0.05, i % 2 ? 0.1 : 0.8)
  })
}

function roof(m: Mason): void {
  const [u0, u1, d0, d1] = ROOF, in0 = 2.4
  deck(m, f, ROOF, TOP, SHEET)
  deck(m, f, [u0 + in0, u1 - in0, d0 + in0, d1 - in0], SOFFIT, SHADE, -1)
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, u0, u1, d0, d1), n = Math.round(l / 3.7), w = l / n, edge = TOP - 0.35
    m.panel(0, l, edge, TOP, 0, WHITE)
    // The lattice stands in for its own shadow from afar, and gets its bars nearer.
    m.quad([in0, SOFFIT, -in0], [l - in0, SOFFIT, -in0], [l, edge, 0], [0, edge, 0], SHADE, 0.5, 0.8)
    closer(m, 1, () => {
      const bar = (a: number, b: number): void => m.quad([Math.min(Math.max(b - 0.08, in0), l - in0), SOFFIT, 0.04 - in0], [Math.min(Math.max(b + 0.08, in0), l - in0), SOFFIT, 0.04 - in0], [a + 0.08, edge, 0.04], [a - 0.08, edge, 0.04], TUBE)
      for (let i = 0; i < n; i += 1) { bar(i * w + 0.1, (i + 0.5) * w); bar((i + 1) * w - 0.1, (i + 0.5) * w) }
      m.panel(in0, l - in0, SOFFIT, SOFFIT + 0.16, 0.06 - in0, TUBE)
    })
  }
  // The skylight over the court.
  const [a, b, c, e] = [10.5, 41.6, -49, -34.4], low = TOP + 0.6, high = TOP + 2.2
  f.block(m, a, b, c, e, TOP, low, WHITE)
  f.gabled(m, a, b, c, e, low, high, SHEET, 0)
  for (const side of ['left', 'right'] as const) { const l = f.stand(m, side, a, b, c, e); m.quad([0, low, 0], [l, low, 0], [l / 2, high, 0], [l / 2, high, 0], WHITE) }
  closer(m, 1, () => { for (const u of [4.3, 14.5, 24.9, 35.9, 45.7]) hut(m, f, [u - 0.4, u + 0.4, -61.5, -60.7], TOP, TOP + 0.8, VOID, VOID) })
}

/** Before the front, so that all it draws goes by `u` and `d` themselves. */
const square = (m: Mason): void => { m.at(f.at(0, 0), f.at(WIDE, 0)) }

function masts(m: Mason): void {
  square(m)
  for (const d of [-DEEP, -17]) for (let i = 0; i < 8; i += 1) {
    const u = i * BAY
    m.turned(u, d, TOP, [[0.28, 0], [0.16, MAST]], TUBE, 5)
    closer(m, 2, () => { for (const s of [-1, 1]) beam(m, [u, TOP + MAST - 0.3, d], [u, TOP, d + s * 7], 0.08, 0.08, TUBE) })
  }
}

/** The terraces that the hall stands on, their stairs, the pillars, the struts and the sunken courts. */
function around(m: Mason): void {
  const back = -75.5
  f.block(m, 0, WIDE, FRONT, 3.8, 0, BASE, WHITE, ['front', 'left', 'right'])
  deck(m, f, [0, WIDE, FRONT, 3.8], BASE, SHADE)
  f.block(m, 0, WIDE, back, -DEEP, 0, BASE, WHITE, ['back', 'left', 'right'])
  deck(m, f, [0, WIDE, back, -DEEP], BASE, SHADE)
  for (let i = 0; i < 8; i += 1) { const u = Math.min(Math.max(i * BAY, 0.35), WIDE - 0.35); f.block(m, u - 0.35, u + 0.35, -0.7, 0, BASE, SOFFIT, WHITE) }
  // Four steps all along the back and, to the park, one flight between the courts.
  for (let i = 0; i < 4; i += 1) {
    const y = BASE - (i + 1) * 0.32
    f.block(m, 0, WIDE, back - (i + 1) * 0.65, back - i * 0.65, 0, y, WHITE, ['back', 'left', 'right'])
    deck(m, f, [0, WIDE, back - (i + 1) * 0.65, back - i * 0.65], y, SHADE)
    f.block(m, 20.4, 27.4, 3.8 + i, 4.8 + i, 0, y, WHITE, ['front', 'left', 'right'])
    deck(m, f, [20.4, 27.4, 3.8 + i, 4.8 + i], y, SHADE)
  }
  // The ramp of the northern corner.
  f.slope(m, [[50.6, 0, -87], [55.1, 0, -87], [54.3, BASE, back], [49.8, BASE, back]], SHADE)
  square(m)
  m.quad([50.6, 0, -87], [49.8, 0, back], [49.8, BASE, back], [49.8, BASE, back], WHITE)
  m.quad([54.3, 0, back], [55.1, 0, -87], [54.3, BASE, back], [54.3, BASE, back], WHITE)
  m.panel(WIDE, 54.3, 0, BASE, back, WHITE)
  const court = (u0: number, u1: number, d1: number, floor: typeof GREEN): void => {
    for (const [a, b, c, e] of [[u0, u0 + 0.3, 3.8, d1], [u1 - 0.3, u1, 3.8, d1], [u0 + 0.3, u1 - 0.3, d1 - 0.3, d1]] as const) hut(m, f, [a, b, c, e], 0, 1.5, WHITE, WHITE)
    deck(m, f, [u0 + 0.3, u1 - 0.3, 3.8, d1 - 0.3], 0.12, floor)
  }
  court(-4, 19.4, 11.8, GREEN)
  court(28.1, 54, 13.8, COURT)
  hut(m, f, [57, 61, -66.4, -61.8], 0, 4, WHITE, SHEET)
  closer(m, 1, () => {
    for (const u of [30, 44]) deck(m, f, [u, u + 6, 5.6, 11.6], 0.15, BLUE)
    // The struts meet the eaves where the masts are, and one another between them.
    square(m)
    for (let i = 1; i < 7; i += 1) for (const s of [-1, 1]) beam(m, [i * BAY + s * (BAY / 2 - 0.4), 0.5, -78.3], [i * BAY, SOFFIT + 1.2, -76.2], 0.26, 0.26, TUBE)
    const POT: readonly Point[] = [[0.4, 0], [0.62, 1.1], [0, 1.1]]
    closer(m, 2, () => { for (let i = 0; i < 7; i += 1) m.turned((i + 0.5) * BAY, -78.7, 0, POT, CLAY, 7) })
  })
}
