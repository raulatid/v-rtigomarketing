/**
 * The Rincón de Pepe and the tower on its corner: ten storeys of red boards and grey
 * panels over a band of glass, and the hotel behind them, of seven. Outlines and
 * floors are the cadastre's, and what lies on the roofs is off the aerial photograph;
 * the height of a floor, three metres, is by eye. The strips of the tower are counted
 * from the street. Of the hotel only the fronts to the square and to Sancho have been
 * seen whole; the backs are plain. No name is drawn on either.
 */
import { type Mason, paint, type Point } from './mason'
import { deck, hut, light } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const BOARD = paint(0xbb5a3a, 'plaster'), PANEL = paint(0x676869, 'plaster'), PALE = paint(0xe2d8c4, 'plaster'), PINK = paint(0xc99a80, 'plaster'), BRICK = paint(0xa3593f, 'plaster'), SLAB = paint(0x6d6762, 'plaster'), STONE = paint(0x8d8378, 'plaster'), BLIND = paint(0xe8e6df, 'plaster'), MESH = paint(0x74767a, 'plaster')
const GRAVEL = paint(0xb3ab98, 'plaster'), CREAM = paint(0xd0bd98, 'plaster'), GREY = paint(0x7f8380, 'plaster'), TILE = paint(0x9d5442, 'tile'), DARK = paint(0x25272a, 'plaster'), SHOP = paint(0x9a7a4a, 'glow'), GLASS_BAND = paint(0x585a5c, 'plaster')
const BAND = 7.2, FIRST = 10.2, FLOOR = 3.05

export function rincon(m: Mason): void {
  m.flood = { colour: [0.32, 0.23, 0.14], from: [0], reach: 7 }
  tower(m)
  hotel(m)
}

/** What a front of the tower has from left to right: red boards, a column of windows over grey, one over white, or the balconies of the corner. */
type Strip = 'r' | 'w' | 'p' | 'b'
const WIDE: Record<Strip, number> = { r: 1.1, w: 1.25, p: 1.2, b: 3.6 }
const CORNERS: readonly (readonly [Point, string])[] = [[[145.3, 53.8], 'rwrwrwrwr'], [[148.3, 63], 'b'], [[150.6, 64.2], 'brprwrwr'], [[162.9, 57.9], ''], [[157, 46.4], 'rwrwwrwrb']]

function tower(m: Mason): void {
  const top = FIRST + 7 * FLOOR
  CORNERS.forEach(([from, strips], i) => {
    const l = m.at(from, CORNERS[(i + 1) % CORNERS.length]![0])
    // Shops, the floor over them, and a band of glass that leans out over both.
    m.panel(0, l, 0, FIRST, 0, STONE)
    m.block(0, l, BAND - 0.9, BAND, 0, 0.45, SLAB); m.panel(0, l, BAND, FIRST, 0.3, GLASS_BAND)
    if (l > 4) for (let u = 1; u < l - 1.6; u += 2.6) { m.panel(u - 0.4, u + 1.9, 0.4, 3, 0.04, m.random() < 0.7 ? SHOP : DARK); light(m, u + 0.8, 2, 4.3, 5.9, 5, BLIND); light(m, u + 0.8, 2.4, BAND + 0.3, FIRST - 0.3, 3, undefined, 0.3) }
    m.panel(0, l, FIRST, top + 0.5, 0, i === 3 ? PALE : PANEL)
    m.back(0, l, top, top + 0.5, -0.05, PALE)
    m.block(-0.35, l + 0.35, top + 0.5, top + 0.75, -0.6, 0.45, DARK)
    const kinds = [...strips] as Strip[], k = l / Math.max(1, kinds.reduce((s, c) => s + WIDE[c], 0))
    let u = 0
    for (const c of kinds) {
      const w = WIDE[c] * k, mid = u + w / 2
      if (c === 'r') m.box(u, u + w, FIRST, top + 0.5, 0, 0.16, BOARD)
      else for (let j = 0; j < 7; j += 1) {
        const y = FIRST + j * FLOOR
        if (c === 'b') { m.panel(u, u + w, y + 1.1, y + 2.75, 0.04, PALE); light(m, mid, w * 0.62, y + 1.1, y + 2.6, 4, BLIND, 0.05); m.block(u, u + w, y, y + 1.1, 0.05, 0.4, MESH) }
        else { if (c === 'p') m.panel(u, u + w, y, y + FLOOR, 0.03, PALE); light(m, mid, w * 0.86, y + 1.25, y + 2.6, 4, BLIND, 0.03) }
      }
      u += w
    }
  })
  const ring = CORNERS.map(([p]) => p)
  m.slab(ring, top, CREAM, 0.9)
  const f = new Frame([153.3, 62.9], [162.9, 57.9])
  hut(m, f, [0.3, 10.5, -4.9, -0.6], top, top + 2.9, PALE, GREY)
  hut(m, f, [3, 9.6, -11.4, -7.4], top, top + 1.4, BRICK, TILE)
}

function hotel(m: Mason): void {
  const f = new Frame([162.9, 57.9], [184.3, 46.7]), top = 22.6, low = 16.4, at = (u: number, d: number): Point => f.at(u, d)
  const main: readonly Point[] = [at(0, 0), at(24.2, 0), at(24, -2.9), at(59.1, -5.1), at(57.6, -16.2), at(58.1, -20.6), at(26.7, -26.9), at(25.4, -16.8), at(-0.5, -17.4)]
  m.slab(main, top, GRAVEL, 0.8)
  main.forEach((a, i) => {
    const l = m.at(a, main[(i + 1) % main.length]!), from = i === 2 ? low : 0
    if (i === 8) { m.panel(0, l, 0, top + 0.8, 0, PALE); return }
    m.panel(0, l, from, top + 0.8, 0, [PALE, PALE, PINK, PINK, PINK, BOARD, STONE, PANEL][i]!)
    m.back(0, l, top, top + 0.8, -0.3, PALE)
    m.quad([0, top + 0.8, 0], [l, top + 0.8, 0], [l, top + 0.8, -0.3], [0, top + 0.8, -0.3], PALE)
    if (i === 0) { m.panel(0, l, 0, 7, 0.04, BRICK); rows(m, l, 9, 0, 7, 1.5) }
    if (i === 2) rows(m, l, 11, 5, 7, 1.6)
    if (i === 5 || i === 7) {
      // Boards and columns of windows, over a floor of glass under its slab.
      m.panel(0, l, 0, 4, 0.03, STONE); m.block(0, l, 3.7, 4.4, 0, 0.5, SLAB); m.panel(0, l, 4.4, 6.8, 0.04, DARK)
      const n = i === 5 ? 10 : 8, step = l / n
      for (let k = 0; k < n; k += 1) {
        const u = (k + 0.5) * step
        if (i === 7) m.box(u - step / 2, u - step / 2 + 1.2, 6.9, top + 0.8, 0, 0.14, BOARD)
        light(m, u, step * 0.8, 4.5, 6.6, 3, undefined, 0.03)
        light(m, u, step * 0.75, 0.7, 3, 3, undefined, 0.02)
        for (let j = 2; j < 7; j += 1) light(m, u + (i === 7 ? 0.5 : 0), 1.3, 1.9 + j * 3.05, 3.5 + j * 3.05, 4, BLIND)
      }
    }
    if (i === 6) for (let j = 2; j < 7; j += 1) light(m, l * 0.6, 1.4, 1.9 + j * 3.05, 3.2 + j * 3.05, 6, BLIND)
  })
  // The lower piece along Cánovas del Castillo, with a strip of dark panes on its roof.
  const piece: readonly Point[] = [at(24.2, 0), at(59.5, -2.1), at(59.1, -5.1), at(24, -2.9)]
  m.slab(piece, low, GREY, 0.8)
  for (const i of [0, 1, 3]) {
    const l = m.at(piece[i]!, piece[(i + 1) % 4]!)
    m.panel(0, l, 0, low + 0.7, 0, PINK); m.back(0, l, low, low + 0.7, -0.25, PINK); m.quad([0, low + 0.7, 0], [l, low + 0.7, 0], [l, low + 0.7, -0.25], [0, low + 0.7, -0.25], PALE)
    if (i) continue
    m.panel(0, l, 0, 3.4, 0.03, BRICK); rows(m, l, 11, 1, 5, 1.6)
  }
  roof(m, f, top)
}

function rows(m: Mason, l: number, columns: number, from: number, to: number, w: number): void {
  for (let j = from; j < to; j += 1) for (let i = 0; i < columns; i += 1) light(m, ((i + 0.5) * l) / columns, w, j * 3.05 + 1.5, j * 3.05 + 3 - (j ? 0 : 0.4), 4, BLIND)
}

/** The strip of tile to the north, the beams over the terrace, and the machinery. */
function roof(m: Mason, f: Frame, y: number): void {
  f.slope(m, [[26.6, y + 0.9, -26.6], [51, y + 0.9, -21.7], [51, y + 2.6, -17.5], [26, y + 2.6, -22.4]], TILE)
  f.stand(m, 'front', 26, 51, -30, -17.5)
  hut(m, f, [27, 34, -20.8, -17], y, y + 2.4, PALE, GREY)
  hut(m, f, [-0.2, 5.4, -10.4, -3.6], y, y + 2.8, BRICK, TILE)
  hut(m, f, [19.5, 23.6, -13.5, -9.4], y, y + 2.6, BRICK, TILE)
  closer(m, 1, () => {
    for (const d of [-16.4, -13.8, -11.4]) f.block(m, 1.4, 19, d, d + 0.6, y + 2.4, y + 2.8, PALE)
    for (const d of [-16.4, -13.8, -11.4]) { deck(m, f, [1.4, 19, d, d + 0.6], y + 2.8, PALE); for (const u of [1.6, 10, 18.4]) f.block(m, u, u + 0.3, d + 0.1, d + 0.4, y, y + 2.4, PALE) }
    for (const [u, d, w] of [[8, -6, 2.4], [12, -7.4, 1.8], [15.5, -5, 2.6], [30, -14.6, 2.2], [35, -15.6, 3], [40, -13.4, 2], [44, -15.8, 2.6], [49, -13.6, 2.2], [54, -15.2, 1.8]] as const) hut(m, f, [u, u + w, d, d + 1.5], y, y + 1.5, GREY, PALE)
    f.slope(m, [[24.6, 16.5, -2.4], [58.6, 16.5, -4.5], [58.7, 16.5, -3.4], [24.7, 16.5, -1.2]], DARK, 0.5, 0.5)
  })
}
