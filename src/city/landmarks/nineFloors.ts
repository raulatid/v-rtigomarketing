/**
 * The house of the Nueve Pisos, at the corner of Acisclo Díaz and the garden of San Esteban:
 * brick with white quoins and a white cornice, that carries at its corner the stone doorway of
 * an older building; nine floors to the street and six in the wings round its yard. Plan and
 * floors are the cadastre's and the roofs off the aerial photograph. The south and the wing to
 * the garden are as seen from the street, with their columns counted from the corner to the
 * second row of balconies; from there to the west end the front is taken to be the same the
 * other way round, and the west, the north and the yard to be like the wing.
 */
import { heightOf } from '../format'
import { type Mason, paint, type Point, RAIL } from './mason'
import { coolers, flat, hut, late, light, lifts, pane } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const BRICK = paint(0xbb9a82, 'brick'), WHITE = paint(0xe8e1d1, 'plaster'), STONE = paint(0xc9a877, 'ashlar'), CARVED = paint(0xd6b98a, 'plaster'), BASE = paint(0xa19a8e, 'ashlar'), YARD = paint(0xc9b69c, 'plaster'), BAND = paint(0x9a7a64, 'plaster'), BLIND = paint(0xd9d5c9, 'plaster'), BALUSTERS = paint(0xe8e1d1, 'baluster')
const BROWN = paint(0x7d6353, 'plaster'), PALE = paint(0xa5a698, 'plaster'), GREY = paint(0x85898a, 'plaster'), RED = paint(0x9a5444, 'plaster'), DOOR = paint(0x2c2320, 'plaster'), HALL = paint(0x9c7340, 'glow'), GRATE = paint(0x24242a, 'plaster')
const f = new Frame([-567.2, -354.2], [-529.4, -358.9]), L = 38.1, NINE = heightOf(9), SIX = heightOf(6), foot = (j: number): number => heightOf(j) + 0.22
const TALL: readonly Point[] = [[0, 0], [38.1, 0], [37.9, -16.9], [25.2, -16.8], [25.2, -12.6], [14.1, -12.6], [14.1, -16.8], [-0.3, -16.7]]

export function nineFloors(m: Mason): void {
  m.flood = { colour: [0.6, 0.44, 0.27], from: [0], reach: 6 }
  south(m)
  sides(m)
  m.flood = { colour: [0.26, 0.19, 0.12], from: [0], reach: 5 }
  yard(m)
  roofs(m)
}

/** A window as high as a door behind its rail, with a white key over it. */
function hole(m: Mason, u: number, y: number, w = 1.15): void {
  light(m, u, w, y, y + 2.15, 4, BLIND)
  closer(m, 1, () => {
    m.panel(u - w / 2 - 0.05, u + w / 2 + 0.05, y, y + 0.95, 0.16, RAIL)
    m.box(u - 0.16, u + 0.16, y + 2.15, y + 2.5, 0, 0.1, WHITE)
  })
}
function quoin(m: Mason, u: number, y0: number, y1: number, way: number): void {
  m.box(u - 0.5, u + 0.5, y0, y1, 0, 0.08, WHITE)
  closer(m, 2, () => { for (let y = y0; y < y1 - 0.5; y += 1.16) for (const s of way ? [way] : [-1, 1]) m.panel(u + Math.min(s * 0.5, s * 0.95), u + Math.max(s * 0.5, s * 0.95), y, y + 0.56, 0.08, WHITE) })
}
/** The doors to the street, under their flat white arches. */
function doors(m: Mason, at: readonly number[], w = 1.5): void {
  for (const u of at) {
    m.panel(u - w / 2, u + w / 2, 0.05, 3.1, 0.05, m.random() < 0.3 ? HALL : DOOR)
    closer(m, 1, () => { m.panel(u - 0.04, u + 0.04, 0.05, 3.1, 0.07, BASE); m.panel(u - w / 2, u + w / 2, 2.3, 2.4, 0.07, BASE); m.box(u - w / 2 - 0.25, u + w / 2 + 0.25, 3.1, 3.6, 0, 0.1, WHITE); m.box(u - 0.18, u + 0.18, 3.05, 3.7, 0, 0.16, WHITE) })
  }
}
function wall(m: Mason, u0: number, u1: number, top: number, floors: number): void {
  lifts(m, u0, u1, 0, top, BRICK)
  m.box(u0, u1, 0, 0.95, 0, 0.09, BASE)
  closer(m, 1, () => { for (let j = 1; j < floors; j += 1) m.box(u0, u1, heightOf(j) - 0.12, heightOf(j) + (j === 1 ? 0.2 : 0.1), 0, 0.12, j === 1 ? BASE : BAND) })
}
/** The white head of the tall block: a cornice on brackets and a parapet over it. */
function crown(m: Mason, l: number): void {
  m.panel(0, l, NINE - 0.1, NINE + 1.5, 0, WHITE)
  m.cornice(-0.4, l + 0.4, NINE + 0.1, 0.55, 0.75, WHITE, 0, true)
  m.back(0, l, NINE, NINE + 1.5, -0.35, WHITE)
  m.quad([0, NINE + 1.5, 0], [l, NINE + 1.5, 0], [l, NINE + 1.5, -0.35], [0, NINE + 1.5, -0.35], WHITE, 0.5, 0.9)
}

function south(m: Mason): void {
  m.at(f.at(0, 0), f.at(L, 0))
  wall(m, 0, L, NINE, 9)
  crown(m, L)
  for (const [u, way] of [[0.5, 1], [8.1, 0], [30, 0], [L - 0.5, -1]] as const) quoin(m, u, 0, NINE - 0.1, way)
  for (let j = 1; j < 9; j += 1) {
    const y = foot(j)
    for (const u of [2.9, 5.7, 17.4, 20.7, ...(j < 3 ? [] : [32.7, 35.4])]) hole(m, u, y)
    for (const u0 of [9, 22.6]) {
      for (const u of [1.5, 5]) light(m, u0 + u, 1.5, y, y + 2.25, 4, BLIND)
      m.box(u0, u0 + 6.5, y - 0.3, y - 0.04, 0, 1.05, WHITE)
      if (j === 1 && u0 === 9) m.panel(u0, u0 + 6.5, y - 0.04, y + 0.95, 1, BALUSTERS)
      else m.railing(u0 + 0.05, u0 + 6.45, y - 0.04, 1, 0, 1)
    }
  }
  doors(m, [2.9, 5.7, 10.5, 14, 17.4, 20.7, 24, 27.6])
  portal(m, 34.05)
}

/** The old doorway: an arch between pilasters, a broken pediment, and an oval window with its grate in a frame of leaves. */
function portal(m: Mason, u: number): void {
  m.box(u - 3.3, u + 3.3, 0, 9.3, 0, 0.14, STONE)
  const head: Point[] = Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return [u + Math.cos(a) * 1.45, 2.5 + Math.sin(a) * 1.45] })
  m.panel(u - 1.45, u + 1.45, 0.05, 2.5, 0.17, HALL)
  for (let i = 0; i + 1 < head.length; i += 1) m.quad([head[i]![0], 2.5, 0.17], [head[i + 1]![0], 2.5, 0.17], [...head[i + 1]!, 0.17], [...head[i]!, 0.17], HALL)
  m.arch(u, 2.5, 1.45, 1.45, 0.4, 0.14, 0.42, CARVED)
  for (const s of [-1, 1]) {
    m.box(u + s * 1.65 - 0.2, u + s * 1.65 + 0.2, 0, 2.5, 0.14, 0.4, CARVED)
    m.pilaster(u + s * 2.5, 0.6, 0, 4.1, 0.14, 0.3, CARVED)
    closer(m, 1, () => m.turned(u + s * 2.5, 0.5, 4.75, [[0.34, 0], [0.2, 0.25], [0.36, 0.7], [0.1, 1.1], [0, 1.5]], CARVED, 8))
    // The halves of the pediment, that curl up to the window.
    m.arch(u + s * 1.75, 4.7, 1.05, 0.75, 0.24, 0.14, 0.5, CARVED, 6)
  }
  m.cornice(u - 3.2, u + 3.2, 4.2, 0.5, 0.45, CARVED, 0.14)
  m.disc(u, 6.7, 1.3, 0.2, CARVED, 0.5, 16)
  m.panel(u - 0.72, u + 0.72, 5.65, 7.65, 0.22, GRATE)
  closer(m, 1, () => {
    m.panel(u - 0.75, u + 0.75, 5.6, 7.7, 0.45, RAIL)
    m.relief(u, 8.35, 2.1, 1, 0.2, CARVED, 10)
    for (const s of [-1, 1]) m.relief(u + s * 1.25, 6.7, 0.55, 2.2, 0.2, CARVED, 6)
    for (const x of [-0.9, -0.3, 0.3, 0.9]) m.panel(u + x - 0.05, u + x + 0.05, 0.05, 3.6, 0.2, DOOR)
    m.panel(u - 1.45, u + 1.45, 2.4, 2.55, 0.21, DOOR)
  })
}

function sides(m: Mason): void {
  // To the garden, then to the north, and back by the west.
  const walls: readonly (readonly [Point, Point, number])[] = [[[38.1, 0], [37.4, -54.5], 17], [[37.4, -54.5], [-1, -54.7], 0], [[-1, -54.7], [0, 0], -17]], n = 12
  for (const [a, b, tall] of walls) {
    const l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1])), [t0, t1] = tall < 0 ? [l + tall, l] : [0, tall], from = Math.max(0, tall), to = l + Math.min(0, tall)
    wall(m, from, to, SIX, 6)
    m.box(from, to, SIX - 0.35, SIX + 0.9, 0, 0.12, BRICK); m.box(from, to, SIX + 0.9, SIX + 1.1, -0.3, 0.2, WHITE); m.back(from, to, SIX, SIX + 0.9, -0.3, BRICK)
    const columns = Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n)
    for (const u of columns) for (let j = 1; j < 6; j += 1) hole(m, u, foot(j))
    doors(m, columns)
    if (!tall) continue
    wall(m, t0, t1, NINE, 9)
    quoin(m, tall < 0 ? l - 0.5 : 0.5, 0, NINE - 0.1, tall < 0 ? -1 : 1)
    for (let i = 0; i < 5; i += 1) for (let j = 1; j < 9; j += 1) hole(m, t0 + 2.4 + i * 3.1, foot(j))
    doors(m, [t0 + 5.5, t0 + 11.7])
  }
  // Round the head of the tall block, over the wings and the yard.
  TALL.forEach((a, i) => {
    if (!i) return
    const b = TALL[(i + 1) % TALL.length]!, l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1]))
    if (i > 1 && i < TALL.length - 1) m.panel(0, l, i === 2 || i === 6 ? SIX : 0, NINE, 0, i === 2 || i === 6 ? BRICK : YARD)
    crown(m, l)
    if (l > 9 && i === 4) for (let j = 1; j < 9; j += 1) for (const u of [1.8, 5.5, 9.3]) light(m, u, 1.1, foot(j) + 0.8, foot(j) + 2.1, 5)
  })
  const ball = f.at(37.5, -0.6)
  m.at(ball, [ball[0] + 1, ball[1]])
  m.block(-0.45, 0.45, NINE + 1.5, NINE + 2.1, -0.45, 0.45, WHITE)
  m.turned(0, 0, NINE + 2.1, [[0.2, 0], [0.2, 0.15], [0.45, 0.35], [0.56, 0.7], [0.42, 1.1], [0, 1.26]], CARVED, 10)
}

function yard(m: Mason): void {
  for (const [a, b] of [[[14.1, -16.8], [14.1, -41]], [[25, -41], [25, -16.8]], [[14.1, -41], [25, -41]]] as const) {
    const l = m.at(f.at(a[0], a[1]), f.at(b[0], b[1])), n = Math.round(l / 3.4)
    lifts(m, 0, l, 0, SIX + 0.7, YARD, 0, 5); m.back(0, l, SIX, SIX + 0.7, -0.2, YARD)
    for (let i = 0; i < n; i += 1) for (let j = 1; j < 6; j += 1) pane(m, ((i + 0.5) * l) / n, 1.05, { y0: foot(j) + 0.8, y1: foot(j) + 2.1 }, 0.05, late(m, 5))
  }
  flat(m, f, [[14.1, -32], [25, -32], [25, -41], [14.1, -41]], heightOf(1), GREY, 0.9)
  const l = m.at(f.at(14.1, -32), f.at(25, -32)); m.panel(0, l, 0, heightOf(1), 0, YARD)
}

function roofs(m: Mason): void {
  flat(m, f, [[0, 0], [18.4, 0], [18.4, -12.6], [14.1, -12.6], [14.1, -16.8], [-0.3, -16.7]], NINE, BROWN, 0.85)
  flat(m, f, [[18.4, 0], [38.1, 0], [37.9, -16.9], [25.2, -16.8], [25.2, -12.6], [18.4, -12.6]], NINE, PALE, 0.85)
  flat(m, f, [[-0.3, -16.7], [14.1, -16.8], [14.1, -41], [25, -41], [25, -54.6], [-1, -54.7]], SIX, GREY, 0.85)
  flat(m, f, [[25, -16.8], [37.9, -16.9], [37.4, -54.5], [25, -54.6]], SIX, PALE, 0.85)
  hut(m, f, [6.1, 12.3, -15.3, -10.6], NINE, NINE + 2.9, BRICK, RED); hut(m, f, [27.1, 32.3, -15.2, -10.6], NINE, NINE + 2.9, BRICK, RED)
  hut(m, f, [6.6, 11.8, -42.6, -38.1], SIX, SIX + 2.8, BRICK, BROWN); hut(m, f, [26.8, 31.8, -43, -38.2], SIX, SIX + 2.8, BRICK, BROWN)
  coolers(m, f, [[29, -50, 1.8], [32, -50.6, 1.5], [8, -51, 1.6], [3, -25, 1.4], [33, -21, 1.6]], SIX)
}
