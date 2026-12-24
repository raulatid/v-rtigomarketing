/**
 * What the Hispania stands on: shops as tall as two floors, two more of
 * offices, the pillars that sew them together (one of them turned to the square
 * like a keel) and, beside it, the canopy over the door with the name of the
 * house in gilt letters.
 */
import { belt, block, CONCRETE, DARK, flat, JOINT, planks, STREET } from './hispaniaKit'
import { BELT, type Line, pushed, rim, spot } from './hispaniaPlan'
import { type Flood, GLASS, type Mason, paint, type Point } from './mason'
import { closer } from './santoDomingoKit'

const PINE = paint(0x7d4429, 'wood'), SASH = paint(0x4a2718, 'wood'), GILT = paint(0xc79a45, 'metal'), LAMP = paint(0xd8b483, 'glow'), WHITE = paint(0xd9d5cb, 'plaster'), STEEL = paint(0x9a9c9e, 'metal'), HEDGE = paint(0x3f5a2a, 'leaf')
const RED = paint(0x7d1f1c, 'plaster'), BOARD = paint(0x857b6d)
const PORCH: Flood = { colour: [1.0, 0.72, 0.42], from: [0], reach: 6 }

/** The outline of the two floors of offices. */
const BASE: Line = [[-1.3, 0], [-1.3, 0.9], [-2.6, 0.9], [-2.6, 4], [-3.9, 4], [-3.9, 8.3], [-5.1, 8.3], [-5.1, 13.6], [-6.3, 13.6], [-6.3, 17.1], [-5.2, 17.1], [-5.2, 19.6], [4.6, 19.6], [4.6, 18], [13.2, 18], [13.2, 16.3], [15.1, 16.3], [15.1, 15.7], [17.6, 15.7], [17.6, 13.5], [22, 13.5], [22, 11.2], [26.1, 11.2], [26.1, 0]]
/** From the pavement to the first concrete, where the shop is, and the bar between its glass and the mezzanine's. */
const HEAD = 4.5, IN = 0.75, BAR = 2.85

export function foot(m: Mason): void {
  const plane = pushed(BASE, 0.27), shop = pushed(BASE, IN), top = rim(3) - BELT
  for (const floor of [1, 2]) belt(m, BASE, rim(floor) - (floor === 1 ? BELT : 1.7), rim(floor))
  for (const [y0, y1, home] of [[rim(1) - 0.3, rim(2) - BELT + 0.02, 0.3], [rim(2) - 0.3, top + 0.1, 0.45]] as const) plane.slice(1).forEach((b, i) => {
    const l = m.at(spot(plane[i]!), spot(b)), n = Math.round((l - 0.6) / 1.7)
    if (n < 1) { m.panel(0, l, y0, y1, 0, PINE, 0.5, 0.6); return }
    const lit = m.random() < home, w = (l - 0.6) / n
    m.panel(0, 0.3, y0, y1, 0, PINE, 0.5, 0.6)
    m.panel(l - 0.3, l, y0, y1, 0, PINE, 0.5, 0.6)
    m.panel(0.3, l - 0.3, y0, y1, 0, GLASS, lit ? 0.66 + 0.3 * m.random() : 0.55 * m.random())
    closer(m, 2, () => {
      for (let k = 0; k <= n; k += 1) m.panel(0.27 + k * w, 0.35 + k * w, y0, y1, 0.04, SASH)
      m.panel(0.3, l - 0.3, y1 - 0.12, y1, 0.045, SASH)
    })
  })
  // Shops: glass from the plinth to a white bar, and more of it over it, for the mezzanine.
  shop.slice(1).forEach((b, i) => {
    const l = m.at(spot(shop[i]!), spot(b)), n = Math.max(1, Math.round(l / 2.3)), w = l / n, open = l > 1.3
    m.panel(0, l, 0, open ? 0.4 : HEAD, 0, BOARD, 0, 0.8)
    if (!open) return
    for (const [y0, y1] of [[0.4, BAR], [BAR + 0.3, HEAD + 0.1]] as const) m.panel(0, l, y0, y1, 0, GLASS, 0.66 + 0.3 * m.random())
    m.panel(0, l, BAR, BAR + 0.3, 0.02, WHITE, 0.5, 0.8)
    closer(m, 1, () => { for (let k = 0; k <= n; k += 1) m.box(Math.max(0, k * w - 0.06), Math.min(l, k * w + 0.06), 0.4, HEAD, 0, 0.1, k % 2 ? STEEL : SASH) })
  })
  flat(m)
  for (const [u0, u1, v0, v1] of [[-6.2, -5.3, 13.7, 17], [-5, -4, 8.4, 13.5], [-3.8, -3, 4.1, 8.3], [-5.1, 4.5, 18.7, 19.5], [4.6, 13.1, 17.1, 17.9], [13.1, 17.5, 14.8, 15.6], [17.6, 21.9, 12.6, 13.4], [22, 26, 10.3, 11.1], [25.2, 26, 0.1, 10.3]] as const) planks(m, u0, u1, v0, v1, HEAD + 0.02, 0.8)
  const lift = top + 0.2
  // At the corner of the Gran Vía, the keel by the door, and the lesser ones.
  pillar(m, [[-5.5, 16.9], [-5.8, 18.9], [-4.5, 20.3], [-2.9, 20.3], [-2.9, 19]], lift)
  pillar(m, [[3.7, 19.4], [5.3, 21], [7.7, 18.6], [7, 17.6]], lift)
  pillar(m, [[13.4, 15.6], [13.4, 16.6], [15.1, 16.6], [15.1, 15.6]], lift)
  pillar(m, [[16.9, 15.4], [17.7, 16.2], [19.6, 14.2], [18.9, 13.3]], lift)
  pillar(m, [[-4.9, 11.7], [-5.9, 12.2], [-5.9, 13.5], [-5, 13.9]], lift)
  pillar(m, [[24.9, 11.3], [26.3, 11.3], [26.3, 9.8], [25, 9.8]], lift)
  pillar(m, [[26, 5.9], [26.3, 5.9], [26.3, 4.7], [26, 4.7]], lift)
}

/** From the pavement up to what flies over it, with the boards of its formwork on end. */
function pillar(m: Mason, line: Line, y1: number): void {
  line.slice(1).forEach((b, i) => {
    const l = m.at(spot(line[i]!), spot(b))
    m.panel(0, l, 0, y1, 0, CONCRETE[(i * 2 + line.length) % CONCRETE.length]!, 0)
    closer(m, 2, () => {
      for (const y of [4.42, 7.2]) if (y < y1) m.panel(0, l, y, y + 0.025, 0.004, JOINT, 0)
      for (let u = 0.17 + 0.1 * m.random(); u < l - 0.05; u += 0.19) m.panel(u, u + 0.009, 0, y1, 0.003, JOINT, 0, 0.75)
    })
  })
}

/** The canopy, square to the front and out towards the square, and the door of the flats under it. */
export function door(m: Mason): void {
  const [u0, u1, v0, v1, y0, y1] = [7.05, 13.35, 16.6, 21.4, 2.68, 4.18], p = CONCRETE[4]!
  m.flood = PORCH
  const around: Line = [[u0, v0], [u0, v1], [u1, v1], [u1, v0]]
  around.slice(1).forEach((b, i) => {
    const l = m.at(spot(around[i]!), spot(b))
    m.panel(0, l, y0, y1, 0, p, 0)
    closer(m, 1, () => { m.box(-0.02, l + 0.02, y0 - 0.05, y0 + 0.05, -0.1, 0.03, STEEL); m.box(-0.02, l + 0.02, y1 - 0.02, y1 + 0.05, -0.12, 0.03, STEEL) })
    // Its name, on the three sides that are seen.
    closer(m, 1, () => {
      const h = 0.46, name = ['EDIFICIO', 'HISPANIA'], wide = i === 1 ? 0.315 : 0.27, long = (text: string): number => text.length * wide
      if (i === 1) { write(m, name[0]!, 0.24, y0 + 0.52, h, wide); wave(m, l / 2, y0 + 0.5, 0.48); write(m, name[1]!, l - 0.15 - long(name[1]!), y0 + 0.52, h, wide) }
      else { write(m, name[0]!, l / 2 - long(name[0]!) / 2, y0 + 0.82, 0.4, wide); write(m, name[1]!, l / 2 - long(name[1]!) / 2, y0 + 0.28, 0.4, wide) }
    })
  })
  flat(m)
  for (let i = 0; i < 4; i += 1) {
    const a = u0 + ((u1 - u0) * i) / 4, b = u0 + ((u1 - u0) * (i + 1)) / 4, dip = (i % 2) * 0.03
    m.quad([a, y1 - dip, v1], [b, y1 - dip, v1], [b, y1 - dip, v0], [a, y1 - dip, v0], p, 0)
    m.quad([a, y0 + dip, v0], [b, y0 + dip, v0], [b, y0 + dip, v1], [a, y0 + dip, v1], WHITE, 0.5, 0.9)
    closer(m, 1, () => { for (const v of [18.4, 20.3]) m.quad([(a + b) / 2 - 0.16, y0 - 0.01, v - 0.16], [(a + b) / 2 + 0.16, y0 - 0.01, v - 0.16], [(a + b) / 2 + 0.16, y0 - 0.01, v + 0.16], [(a + b) / 2 - 0.16, y0 - 0.01, v + 0.16], LAMP) })
  }
  // A low hedge grows on it.
  closer(m, 1, () => { for (const [a, b, c, d] of [[u0 + 0.25, u1 - 0.25, v1 - 0.95, v1 - 0.3], [u0 + 0.25, u0 + 0.9, 18.2, v1 - 0.95], [u1 - 0.9, u1 - 0.25, 18.2, v1 - 0.95]] as const) block(m, a, b, c, d, y1, y1 + 0.5, HEDGE) })
  // White ironwork before a lit hall, with a red panel to each side.
  const l = m.at(spot([7.4, 17.3]), spot([13, 17.3]))
  m.panel(0, l, 0, y0, 0, GLASS, 0.93)
  for (const [a, b] of [[0.1, 0.95], [l - 0.95, l - 0.1]] as const) m.panel(a, b, 0.1, y0 - 0.1, 0.05, RED)
  m.panel(0, l, 0, 0.1, 0.06, DARK)
  closer(m, 1, () => {
    for (let k = 0; k <= 4; k += 1) { const u = 1 + (k * (l - 2)) / 4; m.box(u - 0.05, u + 0.05, 0, y0, 0, 0.12, WHITE) }
    for (const y of [0.1, 1.05, 2.1, y0 - 0.08]) m.box(1, l - 1, y, y + 0.07, 0, 0.09, WHITE)
  })
  closer(m, 2, () => { for (let u = 1.14; u < l - 1; u += 0.14) m.panel(u, u + 0.025, 0.1, y0, 0.07, WHITE) })
  m.flood = STREET
}

/** Capitals of plain strokes on a grid of four by six, out of rectangles and slants. */
const STROKES: Record<string, readonly (readonly [number, number, number, number])[]> = {
  E: [[0, 0, 1, 6], [1, 5, 4, 6], [1, 2.5, 3.4, 3.5], [1, 0, 4, 1]], F: [[0, 0, 1, 6], [1, 5, 4, 6], [1, 2.5, 3.4, 3.5]], I: [[1.5, 0, 2.5, 6]], D: [[0, 0, 1, 6], [1, 5, 3.3, 6], [1, 0, 3.3, 1], [3, 0.7, 4, 5.3]],
  C: [[0, 0.7, 1, 5.3], [0.7, 5, 4, 6], [0.7, 0, 4, 1]], O: [[0, 0.7, 1, 5.3], [0.7, 5, 3.3, 6], [0.7, 0, 3.3, 1], [3, 0.7, 4, 5.3]], H: [[0, 0, 1, 6], [3, 0, 4, 6], [1, 2.5, 3, 3.5]], S: [[0, 5, 4, 6], [0, 3, 1, 5], [0, 2.5, 4, 3.5], [3, 1, 4, 2.5], [0, 0, 4, 1]],
  P: [[0, 0, 1, 6], [1, 5, 3.6, 6], [1, 2.3, 3.6, 3.3], [3, 3, 4, 5.4]], A: [], N: [[0, 0, 1, 6], [3, 0, 4, 6]],
}
const SLANTS: Record<string, readonly (readonly Point[])[]> = { A: [[[0, 0], [1.05, 0], [2.4, 6], [1.5, 6]], [[2.95, 0], [4, 0], [2.5, 6], [1.6, 6]], [[1, 1.4], [3, 1.4], [2.8, 2.3], [1.2, 2.3]]], N: [[[0.6, 6], [2.5, 0], [3.4, 0], [1.5, 6]]] }
function write(m: Mason, text: string, u: number, y: number, h: number, wide: number): void {
  ;[...text].forEach((letter, i) => {
    const at = ([a, b]: Point): Point => [u + i * wide + (a / 4) * wide * 0.72, y + (b / 6) * h]
    for (const [a, b, c, d] of STROKES[letter]!) m.figure([[at([a, b]), at([c, b]), at([c, d]), at([a, d])]], 0.05, GILT)
    for (const shape of SLANTS[letter] ?? []) m.figure([shape.map(at)], 0.05, GILT)
  })
}
/** The sign of the house between the two words: a square of gilt waves. */
function wave(m: Mason, u: number, y: number, side: number): void {
  for (let row = 0; row < 4; row += 1) for (let k = 0; k < 4; k += 1) {
    const a = u - side / 2 + (k * side) / 4, b = a + side / 4, low = y + (row * side) / 4, dip = (n: number): number => (n % 2 ? side * 0.09 : 0)
    m.figure([[[a, low + dip(k)], [b, low + dip(k + 1)], [b, low + dip(k + 1) + side * 0.12], [a, low + dip(k) + side * 0.12]]], 0.05, GILT)
  }
}
