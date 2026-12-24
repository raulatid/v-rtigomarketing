/**
 * The house of Díaz Cassou, in the calle de Santa Teresa: the best of what the time of the
 * modernists left in Murcia. A round corner with a bay of wood and glass under a turret
 * crowned with stepped battlements, a front of pale brick with trefoil windows and one like
 * an eye, and yellow walls to the sides. Its plan is off the cadastre; what is on it, as it
 * is seen from the street and in the photographs of Commons. The heights are by eye, and the
 * walls to the south, that no photograph shows, are plain.
 */
import { GLASS, type Mason, type Opening, paint, type Point, RAIL } from './mason'
import { flat, late, pane, UNLIT } from './publicKit'
import { closer, Frame } from './santoDomingoKit'

const PALE = paint(0xdccd9f, 'plaster'), BRICK = paint(0xc2b092, 'brick'), STONE = paint(0xd6c6a6, 'plaster'), YELLOW = paint(0xe0a42c, 'plaster'), WOOD = paint(0x5f3c22, 'wood'), MARBLE = paint(0x3a423d, 'ashlar'), IRON = paint(0x1c1c1e, 'iron'), TILE = paint(0x8a6148, 'tile'), CREAM = paint(0xd8c7ac, 'plaster'), SHUTTER = paint(0x6e5437, 'plaster'), DOOR = paint(0x5f635f, 'plaster'), TERRACE = paint(0x96604a, 'plaster')

/** The front, from its round corner on the east to the low house on the west; `d` comes out to the street. */
const f = new Frame([-580.7, -282.9], [-594.8, -282])
const LONG = 14.13, FIRST = 4.3, SECOND = 8.6, EAVES = 12.7, C: Point = [1.3, -1.9], R = 1.95
const BAYS = [4.7, 8.5, 12.3] as const

export function diazCassou(m: Mason): void {
  m.flood = UNLIT
  street(m)
  corner(m)
  turret(m)
  rest(m)
  annex(m)
}

/** The spot at an angle of the round corner; from 90, that looks to the street, to 180, that looks east. */
const round = (angle: number, r: number): Point => [C[0] + Math.cos((angle * Math.PI) / 180) * r, C[1] + Math.sin((angle * Math.PI) / 180) * r]
/** A face after another round it, each drawn as a wall of its own. */
function faces(m: Mason, r: number, from: number, to: number, n: number, draw: (l: number, i: number) => void): void {
  for (let i = 0; i < n; i += 1) { const a = from + ((to - from) * i) / n, b = from + ((to - from) * (i + 1)) / n; draw(m.at(f.at(...round(a, r)), f.at(...round(b, r))), i) }
}

function street(m: Mason): void {
  const l = f.stand(m, 'front', 0, LONG, -5, 0), from = 1.6
  const ground = BAYS.map((u, i): Opening => ({ u, y0: i === 1 ? 0.1 : 1.15, y1: 3.4, w: 1.6, depth: 0.35, joinery: i === 1 ? WOOD : IRON }))
  m.wall(from, l, 0, FIRST, 0, PALE, ground)
  for (const [a, b] of [[from, 7.6], [9.4, l]] as const) m.box(a, b, 0, 0.95, 0, 0.08, MARBLE)
  const first = BAYS.map((u): Opening => ({ u, y0: FIRST + 0.25, y1: 7.6, w: 1.5, arch: 0.7, depth: 0.3, joinery: WOOD }))
  m.wall(from, l, FIRST, SECOND, 0, BRICK, first)
  const second: Opening[] = [{ u: BAYS[0], y0: 9.3, y1: 11.4, w: 1.4, arch: 0.6, depth: 0.3, joinery: WOOD }, { u: BAYS[1], y0: 9.1, y1: 11.5, w: 3, arch: 1.35, depth: 0.45, joinery: WOOD }, { u: BAYS[2], y0: 9.3, y1: 11.4, w: 1.4, arch: 0.6, depth: 0.3, joinery: WOOD }]
  m.wall(from, l, SECOND, EAVES, 0, BRICK, second)
  // White round every opening, with the three lobes of its head.
  for (const o of [...first, second[0]!, second[2]!]) {
    m.surround(o, 0.26, 0, 0.1, STONE)
    closer(m, 1, () => { for (const s of [-1, 1]) m.disc(o.u + s * 0.5, o.y1 - 0.42, 0.2, 0.04, STONE, 0.5, 10) })
  }
  m.surround(second[1]!, 0.36, 0, 0.16, STONE)
  closer(m, 1, () => { for (const s of [-0.55, 0.55]) m.column(BAYS[1] + s, -0.12, 9.1, 11.1, 0.1, STONE, 8, 0) })
  // The long balcony of pierced stone on its corbels, and the short one of the eye.
  m.box(3.2, l - 0.4, FIRST - 0.1, FIRST + 0.16, 0, 0.95, STONE)
  m.box(BAYS[1] - 1.9, BAYS[1] + 1.9, SECOND + 0.1, SECOND + 0.32, 0, 0.75, STONE)
  closer(m, 1, () => {
    m.balustrade(3.2, l - 0.4, FIRST + 0.16, 0.95, 0.85, STONE, 5)
    m.railing(BAYS[1] - 1.9, BAYS[1] + 1.9, SECOND + 0.32, 0.95, 0.66, 0.72, RAIL)
    for (const u of [3.5, 5.9, 7.3, 9.7, 11.1, 13.4]) m.mould(u - 0.14, u + 0.14, FIRST - 0.85, [[0, 0], [0.3, 0.2], [0.75, 0.75]], STONE)
  })
  m.panel(from, l, SECOND - 0.1, SECOND + 0.1, 0.04, STONE)
  // The frieze lets the loft breathe, and little brackets carry the eaves.
  m.panel(from, l, 11.95, EAVES, 0.05, STONE)
  m.panel(from, l, EAVES, EAVES + 0.55, 0, STONE)
  closer(m, 1, () => { for (let u = from + 0.5; u < l - 0.3; u += 1.15) { m.panel(u - 0.22, u + 0.22, 12.1, 12.45, 0.08, MARBLE); m.mould(u + 0.5, u + 0.66, 12.1, [[0, 0], [0.25, 0.1], [0.8, 0.6]], WOOD) } })
}

/** The bay that everybody photographs, the balcony on top of it and the round room behind. */
function corner(m: Mason): void {
  const BAY = 2.55, A = 220, B = 50, N = 8
  m.at(f.at(0, 0), f.at(1, 0))
  m.turned(C[0], C[1], 0, [[R + 0.06, 0], [R + 0.06, 0.95]], MARBLE, 16)
  m.turned(C[0], C[1], 0.95, [[R, 0], [R, FIRST - 0.95 - 0.9], [BAY, FIRST - 0.95 + 0.1]], PALE, 16)
  m.turned(C[0], C[1], SECOND, [[R, 0], [R, EAVES - SECOND]], BRICK, 16)
  faces(m, BAY, A, B, N, (l) => {
    m.panel(0, l, FIRST + 0.05, FIRST + 0.95, 0, WOOD)
    m.glaze({ u: l / 2, y0: FIRST + 0.95, y1: 8.05, w: l }, () => m.panel(0, l, FIRST + 0.95, 8.05, -0.03, GLASS, 0.8))
    m.box(0, 0.09, FIRST + 0.95, 8.05, -0.06, 0.05, WOOD)
    m.box(l - 0.09, l, FIRST + 0.95, 8.05, -0.06, 0.05, WOOD)
    m.panel(0, l, 8.05, SECOND, 0, WOOD)
    closer(m, 1, () => {
      for (const y of [6.1, 7.2]) m.box(0.09, l - 0.09, y, y + 0.08, -0.05, 0.04, WOOD)
      m.railing(0.02, l - 0.02, FIRST + 0.95, 0.6, 0.06, 0.1, RAIL)
    })
  })
  // Two steps of floor, and its railing.
  flat(m, f, Array.from({ length: 13 }, (_, i) => round(A + ((B - A) * i) / 12, BAY + 0.25)), SECOND + 0.14, STONE)
  faces(m, BAY + 0.25, A, B, N, (l) => { m.panel(0, l, SECOND - 0.12, SECOND + 0.14, 0, STONE); closer(m, 1, () => m.railing(0, l, SECOND + 0.14, 1, -0.1, -0.04, RAIL)) })
  faces(m, R + 0.05, 172, 98, 3, (l) => {
    m.panel(l * 0.08, l * 0.92, SECOND + 0.2, 11.75, 0, STONE)
    pane(m, l / 2, l * 0.58, { y0: SECOND + 0.3, y1: 11.3 }, 0.04, late(m, 2))
    closer(m, 1, () => m.box(l / 2 - 0.03, l / 2 + 0.03, SECOND + 0.3, 11.3, 0.02, 0.09, WOOD))
  })
  // Region, country and Europe, on their poles.
  closer(m, 1, () => {
    const FLAGS = [[paint(0x8c1220, 'plaster')], [paint(0xb01722, 'plaster'), paint(0xe8b21c, 'plaster'), paint(0xb01722, 'plaster')], [paint(0x1b3a8c, 'plaster')]] as const
    faces(m, BAY + 0.28, 165, 105, 3, (l, i) => {
      m.box(l / 2 - 0.02, l / 2 + 0.02, SECOND + 0.6, SECOND + 2.3, 0.02, 0.06, IRON)
      const bands = FLAGS[i]!, h = 0.8 / bands.length
      bands.forEach((p, k) => { const y = SECOND + 2.25 - (k + 1) * h; m.block(l / 2 + 0.02, l / 2 + 0.95, y, y + h, 0.03, 0.05, p) })
    })
  })
}

/** Over the eaves: a drum with small arched windows, and battlements that climb in steps to the middle of each. */
function turret(m: Mason): void {
  const DRUM = 2.1, TOP = 16.1, N = 9
  m.at(f.at(0, 0), f.at(1, 0))
  m.turned(C[0], C[1], EAVES - 0.1, [[R, 0], [R + 0.75, 0.25], [R + 0.75, 0.45], [DRUM, 0.6], [DRUM, TOP - EAVES - 0.5], [DRUM + 0.2, TOP - EAVES - 0.35], [DRUM + 0.2, TOP - EAVES + 0.1]], STONE, 18)
  flat(m, f, Array.from({ length: 18 }, (_, i) => round(i * -20, DRUM + 0.2)), TOP - 0.05, STONE)
  faces(m, DRUM + 0.03, 360, 0, N, (l) => {
    pane(m, l / 2, 0.6, { y0: 13.9, y1: 15 }, 0.02, late(m, 3))
    closer(m, 1, () => { m.arch(l / 2, 15, 0.3, 0.3, 0.14, 0, 0.08, STONE, 6); m.disc(l / 2, 15, 0.29, 0.03, GLASS, 0.3, 8) })
  })
  faces(m, DRUM + 0.2, 360, 0, N, (l) => {
    m.block(l * 0.08, l * 0.92, TOP - 0.05, TOP + 0.45, -0.3, 0, STONE)
    m.block(l * 0.24, l * 0.76, TOP + 0.45, TOP + 0.9, -0.3, 0, STONE)
    m.block(l * 0.38, l * 0.62, TOP + 0.9, TOP + 1.35, -0.3, 0, STONE)
  })
}

/** The yellow walls, with wood in their windows, the tiles over them, and the glass that was added behind. */
function rest(m: Mason): void {
  const side = (a: Point, b: Point, columns: number, skip = 0, y1 = EAVES): void => {
    const l = m.at(f.at(...a), f.at(...b))
    m.panel(0, l, 0, y1, 0, YELLOW)
    m.panel(0, l, 0, 0.9, 0.05, MARBLE)
    for (let i = skip; i < columns; i += 1) for (const [y0, h] of [[1.3, 2.1], [FIRST + 0.6, 2.6], [SECOND + 0.6, 2.4]] as const) {
      const u = ((i + 0.5) * l) / columns
      pane(m, u, 1.15, { y0, y1: y0 + h }, 0.05, late(m, 4))
      closer(m, 1, () => { m.box(u - 0.72, u - 0.57, y0 - 0.1, y0 + h + 0.12, 0, 0.1, WOOD); m.box(u + 0.57, u + 0.72, y0 - 0.1, y0 + h + 0.12, 0, 0.1, WOOD); m.box(u - 0.57, u + 0.57, y0 + h, y0 + h + 0.12, 0, 0.1, WOOD); m.panel(u - 0.03, u + 0.03, y0, y0 + h, 0.08, WOOD) })
    }
    if (y1 === EAVES) { m.panel(0, l, 11.95, EAVES, 0.05, STONE); m.panel(0, l, EAVES, EAVES + (a[0] === LONG ? 0.55 : 0.35), 0, STONE) }
  }
  const TAIL = -17.2, east = (d: number): number => -0.6 + ((-1.2 - d) * 2.9) / 21.7
  side([east(TAIL), TAIL], [-0.41, -2.6], 5)
  side([LONG, 0], [14.5, -12.1], 2)
  side([14.5, -12.1], [10, -12.4], 1, 1)
  side([10, -12.4], [9.9, -10.5], 1, 1)
  side([9.9, -10.5], [7.1, -11], 1, 1)
  side([7.1, -11], [7.6, TAIL], 2, 2)
  m.panel(0, m.at(f.at(7.6, TAIL), f.at(east(TAIL), TAIL)), 7.6, EAVES, 0, YELLOW)
  // The box of glass of the offices.
  const u0 = east(-22.9), u1 = 8.1, TOP = 7.8
  for (const [a, b] of [[[u0, -22.9], [east(TAIL), TAIL]], [[7.6, TAIL], [u1, -22.8]], [[u1, -22.8], [u0, -22.9]]] as [Point, Point][]) {
    const l = m.at(f.at(...a), f.at(...b))
    for (const [y0, y1] of [[0.1, 3.7], [3.95, TOP - 0.3]] as const) { m.panel(0, l, y0, y1, 0, GLASS, late(m, 3)); m.panel(0, l, y1, y1 + 0.3, 0.04, STONE) }
  }
  flat(m, f, [[u0, -22.9], [east(TAIL), TAIL], [7.6, TAIL], [u1, -22.8]], TOP, STONE)
  // Deep eaves all round.
  const y = EAVES + 0.35
  const [a, b, c, d, high] = [-1.15, 15.35, -12.75, 0.95, y + 1.7], half = (d - c) / 2, mid = (c + d) / 2, r = [a + half, high, mid] as const, q = [b - half, high, mid] as const
  // The eaves stop short of the round corner, that has a cornice of its own: from one end of it to the other they are cut across, inside the drum.
  const front = [3.6, y, d] as const, flank = [a, y, -4.6] as const
  for (const four of [[front, [b, y, d], q, r], [[a, y, c], [b, y, c], q, r], [[b, y, c], [b, y, d], q, q], [[a, y, c], flank, r, r], [flank, front, r, r]] as const) f.slope(m, four, TILE)
  closer(m, 1, () => { f.comb(m, r, q, TILE); for (const [from, to] of [[[a, y, c], r], [[b, y, c], q], [[b, y, d], q]] as const) f.comb(m, from, to, TILE) })
  f.gabledAcross(m, 1.5, 7.4, TAIL - 0.4, -8, y, y + 1.05, TILE, 0.7)
  const l = m.at(f.at(7.6, TAIL), f.at(east(TAIL), TAIL))
  m.quad([0, EAVES, 0], [l, EAVES, 0], [l / 2, y + 1.05, 0], [l / 2, y + 1.05, 0], YELLOW)
}

/** The low house to the west: a blind wall with the door of the coaches, and a terrace on it between piers of brick. */
function annex(m: Mason): void {
  const TOP = 4, box = [LONG, 25.5, -7.2, -0.7] as const, [u0, u1, d0, d1] = box, l = f.stand(m, 'front', ...box), n = 4, piers = Array.from({ length: n + 1 }, (_, i) => 0.25 + ((l - 0.5) * i) / n)
  m.panel(0, l, 0, TOP, 0, CREAM)
  m.panel(5, 8.2, 0, 2.7, 0.04, SHUTTER)
  m.panel(10, 10.8, 0, 2.7, 0.04, DOOR)
  for (const u of piers) m.block(u - 0.22, u + 0.22, TOP, TOP + 1.3, -0.44, 0, BRICK)
  closer(m, 1, () => { for (let i = 0; i < n; i += 1) m.railing(piers[i]! + 0.22, piers[i + 1]! - 0.22, TOP, 1.1, -0.25, -0.19, RAIL); m.panel(0, l, 0, 0.5, 0.03, STONE) })
  f.block(m, u0, u1, d0, d1, 0, TOP, CREAM, ['right', 'back'])
  flat(m, f, [[u0, d1], [u1, d1], [u1, d0], [u0, d0]], TOP, TERRACE)
}
