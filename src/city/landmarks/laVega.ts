/**
 * The hospital of La Vega: a white block of five storeys to the south with a sixth stepped behind it,
 * one of seven to the north, and between them the cores of the lifts and the yards of two storeys.
 * Plan and storeys are the cadastre's, and what lies on the roofs is off the aerial photograph. From
 * the street have been seen the south front, with its slate tower in the middle, the west end and the
 * north block: two storeys of pale stone, three of navy slats behind white posts and, flying over them,
 * a grey box of two. The east end and the yards are taken to be like the rest. No sign is drawn.
 */
import { type Mason, paint, type Point } from './mason'
import { block, coolers, deck, exit, field, joints, level, light, mass, pane, ribbon, storeys } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const SKIN = { wall: paint(0xe0dfd9, 'plaster'), coping: paint(0xe9e8e3, 'plaster'), roof: paint(0x98938a, 'plaster') }, TOWER = { ...SKIN, wall: paint(0x59626e, 'plaster'), coping: paint(0x6d7682, 'plaster') }, STONE = { ...SKIN, wall: paint(0xd9d6cd, 'plaster') }
const SILL = paint(0xe9e8e3, 'plaster'), BLIND = paint(0xd9d4c8, 'plaster'), BASE = paint(0x6c6d6d, 'plaster'), WHITE = paint(0xe9e8e3, 'plaster'), SOFFIT = paint(0x9b958a, 'plaster')
const DUN = paint(0x9b9489, 'plaster'), RUST = paint(0x8b5a42, 'plaster'), SLAT = paint(0x4a525d, 'plaster'), NAVY = paint(0x333d55, 'plaster'), SEAM = paint(0x8f8c85, 'plaster'), PALE = paint(0xc6c8c8, 'plaster')
/** The front looks south, over the row of trees. */
const f = new Frame([-474, -908.2], [-409.6, -927.7]), L = 67.3
const [ONE, TWO, THREE, FOUR, FIVE, SIX, SEVEN] = [level(1), level(2), level(3), level(4), level(5), level(6), level(7)]
const WINDOWS = { pitch: 3.35, w: 2, sill: SILL, blind: BLIND, one: 3 }
const HIDDEN = Infinity

export function laVega(m: Mason): void {
  m.flood = { colour: [0.56, 0.49, 0.38], from: [0], reach: 8 }
  south(m)
  north(m)
  between(m)
  panels(m)
}

/** A ribbon in each storey, some of its panels dun, between bands of the wall. */
function bands(m: Mason, u0: number, u1: number, first: number, last: number): void {
  for (let k = first; k < last; k += 1) ribbon(m, u0, u1, level(k) + 1, level(k) + 2.55, { bay: 1.68, blank: DUN, every: 3, one: 4, blind: BLIND })
}

function south(m: Mason): void {
  mass(m, f, block(0, L, -15.3, 0), (i) => (i === 2 ? TWO : 0), FIVE, SKIN, (l, i) => {
    if (i === 2) { storeys(m, l, 2, 5, WINDOWS); return }
    m.panel(0, l, 0, 0.9, 0.04, BASE)
    if (i) {
      // The ends are blind but for one slit of windows, a little past the middle.
      for (let k = 1; k < 5; k += 1) light(m, l * 0.6, 1.5, level(k) + 0.5, level(k) + 2.75, 3)
      for (const u of [2.4, 5, 11.6]) pane(m, u, 0.9, { y0: 1.7, y1: 2.6 }, 0.05, m.random() * 0.8)
      joints(m, 0, l, 0.9, FIVE + 0.9, 2.55, [ONE, TWO, THREE, FOUR, FIVE], PALE)
      return
    }
    for (const [a, b] of [[1.2, 29.6], [37, l - 1.2]] as const) {
      bands(m, a, b, 1, 5)
      ribbon(m, a, b, 1.1, 3.1, { bay: 1.68, blank: PALE, every: 4, one: 3 })
    }
    // The jambs that close it like a frame, and the rail over it.
    for (const u of [0, l - 0.8]) m.box(u, u + 0.8, 0, FIVE + 1.3, 0, 0.4, WHITE)
    closer(m, 1, () => { m.box(0.8, l - 0.8, FIVE + 1.2, FIVE + 1.28, -0.1, -0.02, BASE); for (let u = 2; u < l - 1; u += 2.1) m.box(u - 0.03, u + 0.03, FIVE + 0.9, FIVE + 1.2, -0.1, -0.04, BASE) })
  })
  // The sixth storey, with the tower of the entrance, that comes up over its porch.
  const ring: readonly Point[] = [[7.3, -5], [24.5, -5], [24.5, -1.5], [29.8, -1.5], [29.8, 0.6], [36.8, 0.6], [36.8, -1.5], [47.4, -1.5], [47.4, -5], [61.5, -5], [61.5, -10.3], [54.5, -10.3], [54.5, -13.1], [11.8, -13.1], [11.8, -10.3], [7.3, -10.3]]
  mass(m, f, ring, (i) => (i > 2 && i < 6 ? HIDDEN : FIVE), SIX, SKIN, (l) => { if (l > 4) ribbon(m, 0.4, l - 0.4, FIVE + 0.95, FIVE + 2.4, { bay: 1.68, blank: DUN, every: 3, one: 4 }) })
  mass(m, f, block(29.8, 36.8, -6, 0.6), (i) => [ONE, 0, SIX, 0][i]!, SIX + 1.1, TOWER, (l, i) => {
    if (i) return
    for (let k = 1; k < 6; k += 1) { ribbon(m, 0.9, l - 0.9, level(k) + 0.9, level(k) + 2.5, { bay: 1.75, blank: SLAT, every: 0, one: 2 }); closer(m, 1, () => m.box(0.75, l - 0.75, level(k) + 0.76, level(k) + 0.9, 0, 0.12, PALE)) }
    closer(m, 2, () => { for (let y = ONE + 0.2; y < SIX + 1.8; y += 0.33) for (const [a, b] of [[0, 0.7], [l - 0.7, l]] as const) m.panel(a, b, y, y + 0.09, 0.03, SLAT) })
  }, 0.8)
  // The way in under it: warm brick, with the light of the hall behind the glass.
  let l = m.at(f.at(29.8, 0), f.at(36.8, 0))
  m.panel(0, l, 0, ONE, 0.02, RUST)
  for (const u of [2.3, 3.7, 5.1]) pane(m, u, 1.3, { y0: 0.05, y1: 2.9 }, 0.06, 0.72)
  closer(m, 1, () => { for (const u of [1.6, 3, 4.4, 5.8]) m.box(u - 0.05, u + 0.05, 0, 2.95, 0.04, 0.16, BASE) })
  deck(m, f, [28.6, 38, 0.3, 3.6], 3.75, SKIN.roof, 0.85)
  f.block(m, 28.6, 38, 0.3, 3.6, 3.35, 3.75, WHITE, ['front', 'left', 'right'])
  l = f.stand(m, 'front', 28.6, 38, 0.3, 3.6)
  m.quad([0, 3.35, -3.3], [l, 3.35, -3.3], [l, 3.35, 0], [0, 3.35, 0], SOFFIT, 0.5, 0.8)
  for (const u of [0.4, l - 0.4]) m.block(u - 0.18, u + 0.18, 0, 3.35, -0.5, -0.14, WHITE)
}

/** Two storeys of stone with irregular joints and ribbons cut in them. */
function plinth(m: Mason, l: number): void {
  ribbon(m, 1.2, l - 1.2, 1.2, 2.7, { bay: 1.9, blank: DUN, every: 3, one: 3 })
  ribbon(m, 1.2, l - 1.2, ONE + 0.95, ONE + 2.4, { bay: 1.9, blank: DUN, every: 4, one: 3 })
  closer(m, 1, () => {
    for (const y of [0.55, 3.35, 4.45, 6.95]) m.panel(0, l, y - 0.03, y + 0.03, 0.03, SEAM)
    for (const [y0, y1, step] of [[0, 1.2, 1.7], [2.7, 4.45, 2.3], [ONE + 2.4, TWO + 0.9, 1.9]] as const) for (let u = step * (0.4 + m.random()); u < l - 0.4; u += step * (0.6 + 0.9 * m.random())) m.panel(u - 0.03, u + 0.03, y0, y1, 0.035, SEAM)
  })
}
/** Three storeys of navy slats between white posts, and over them the box that flies; before `from` they have the strip of five storeys. */
function crowned(m: Mason, l: number, long: boolean): void {
  const from = long ? 22.6 : 0
  m.panel(from, l, TWO, FIVE, 0.03, NAVY)
  for (let k = 2; k < 5; k += 1) ribbon(m, from + 0.5, l - 0.5, level(k) + 0.8, level(k) + 2.4, { bay: long ? 3.35 : 2.7, blank: NAVY, every: 3, one: 4, d: 0.03 })
  closer(m, 2, () => { for (let y = TWO + 1.6; y < FIVE - 0.2; y += 0.42) m.panel(from, l, y, y + 0.07, 0.13, BASE) })
  const n = Math.max(2, Math.round((l - from) / 6.7))
  for (let i = 0; i <= n; i += 1) { const u = from + 0.25 + ((l - from - 0.5) * i) / n; m.box(u - 0.25, u + 0.25, TWO, FIVE, 0, 0.45, WHITE) }
  m.box(long ? -0.8 : 0, long ? l + 0.8 : l, FIVE - 0.25, SEVEN + 0.9, 0, 0.8, PALE)
  if (long) for (const k of [5, 6]) for (let u = 1.6; u < l - 0.8; u += 2.4) light(m, u, 0.95, level(k) + 1.1, level(k) + 2.05, 4, undefined, 0.8)
  else for (const k of [5, 6]) light(m, l * 0.4, 0.7, level(k) + 0.4, level(k) + 2.7, 2, undefined, 0.8)
  closer(m, 1, () => { for (let u = 2.8; u < l - 0.4; u += 2.4) m.panel(u - 0.03, u + 0.03, FIVE - 0.25, SEVEN + 0.9, 0.83, SEAM); m.panel(0, l, SIX - 0.03, SIX + 0.03, 0.83, SEAM) })
}

function north(m: Mason): void {
  // The strip along the west half and the five storeys of the east one stand before its back.
  mass(m, f, [[0.3, -25.5], [27.4, -25.5], [27.4, -23.4], [50, -23.4], [50, -28.2], [67.4, -28.2], [67.4, -36.4], [0.3, -36.4]], (i) => (i > 4 ? 0 : TWO), SEVEN, STONE, (l, i) => {
    if (i < 5) { storeys(m, l, 2, 7, WINDOWS); return }
    if (i !== 6) plinth(m, l)
    crowned(m, l, i === 6)
  })
  mass(m, f, block(44.8, 67.5, -38, -36.4), (i) => (i ? 0 : HIDDEN), FIVE - 0.3, STONE, (l, i) => { if (i === 2) { plinth(m, l); m.panel(0, l, TWO + 1, FIVE - 0.3, 0.03, NAVY); for (let k = 2; k < 5; k += 1) ribbon(m, 0.5, l - 0.5, level(k) + 0.8, level(k) + 2.4, { bay: 2.7, blank: NAVY, every: 3, one: 4, d: 0.03 }); exit(m, 4); exit(m, 17) } }, 0)
  mass(m, f, block(0.4, 28.3, -38.2, -36.4), (i) => (i ? 0 : HIDDEN), TWO, STONE, (l, i) => { if (i !== 2) return; plinth(m, l); closer(m, 1, () => m.box(0, l, TWO + 1.55, TWO + 1.62, -0.2, -0.12, BASE)) })
  plinth(m, m.at(f.at(44.8, -36.4), f.at(28.3, -36.4)))
}

/** The cores of the lifts and the yards between the two blocks. */
function between(m: Mason): void {
  for (const [u0, u1, back] of [[12.7, 17.6, -25.5], [27.4, 40.9, -23.4], [51, 54.8, -28.2]] as const) mass(m, f, block(u0, u1, back, -15.3), (i) => [FIVE, TWO, HIDDEN, TWO][i]!, SEVEN, SKIN, (l, i) => { if (i) storeys(m, l, 3, 7, WINDOWS) })
  mass(m, f, block(0.2, 27.4, -23.4, -15.3), (i) => (i === 3 ? 0 : HIDDEN), TWO, SKIN, (l) => storeys(m, l, 0, 2, WINDOWS))
  mass(m, f, block(0.3, 27.4, -25.5, -23.4), (i) => [TWO, HIDDEN, HIDDEN, 0][i]!, FOUR, SKIN, (l, i) => { if (!i) storeys(m, l, 2, 4, WINDOWS) })
  mass(m, f, block(54.8, 67.3, -23.2, -15.3), (i) => (i === 1 ? 0 : HIDDEN), TWO, SKIN, (l) => storeys(m, l, 0, 2, WINDOWS))
  mass(m, f, block(54.8, 67.4, -28.2, -23.2), (i) => [TWO, 0, HIDDEN, HIDDEN][i]!, FOUR, SKIN, (l, i) => storeys(m, l, i ? 0 : 2, 4, WINDOWS))
  deck(m, f, [40.9, 51, -23.4, -15.3], THREE, SKIN.roof, 0.85)
}

function panels(m: Mason): void {
  const o = f.at(0, 0), e = f.at(1, 0), along: Point = [e[0] - o[0], e[1] - o[1]]
  for (const [u0, u1, d, y] of [
    [4, 22, -15, FIVE], [12.4, 22.4, -12.4, SIX], [7.8, 21.6, -8.6, SIX], [8.5, 23, -4.2, FIVE], [44, 54, -12.8, SIX], [43, 60.8, -9, SIX], [48.5, 60.5, -4.2, FIVE],
    [11, 26, -30, SEVEN], [11, 26, -33.4, SEVEN], [45, 55, -35.6, SEVEN], [45, 55, -33, SEVEN], [51, 60.5, -30.4, SEVEN], [56, 66.5, -26.8, FOUR], [33.5, 40.2, -22.6, SEVEN], [28, 36, -18.6, SEVEN],
  ] as const) field(m, f.at(u0, d), along, u1 - u0, 1.9, Math.round((u1 - u0) / 2.4), 1, y)
  coolers(m, f, [[3.4, -28, 2.2], [5.8, -30.4, 2], [3.6, -32.6, 2.2], [8, -27.6, 1.8], [30, -27, 2.2], [34.6, -31, 2], [41, -29.4, 2.4], [58, -34, 2.4], [62.4, -33.4, 2.2], [65, -30.4, 2]], SEVEN)
  coolers(m, f, [[62.8, -3.2, 2], [65.2, -6.2, 2], [64, -9.6, 1.8], [2.6, -3, 2], [3.6, -8, 1.8]], FIVE)
  coolers(m, f, [[27.6, -6.4, 2.2], [33, -8, 2.4], [38.6, -6, 2], [41, -10.6, 2]], SIX)
}
