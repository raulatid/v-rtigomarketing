/**
 * Across the river, where the bridge lands: the old flour mill of La Constancia,
 * of rubble and brick; the block of flats of pale stone that wraps it, with its
 * bays of steel and a thin canopy round the attic; and the two of ten floors
 * across the street, one clad in cream and the other of brown brick with awnings.
 * Outlines and floors from the cadastre and roofs from the aerial photograph;
 * how wide each window is and the colours, by eye.
 */
import { heightOf } from '../format'
import { type Flood, GLASS, type Mason, type Opening, paint, type Point } from './mason'
import { closer } from './santoDomingoKit'

const CREAM = paint(0xd3c6ab, 'ashlar'), SMOOTH = paint(0xdccfb4, 'plaster'), PLAIN = paint(0xcdc0a6, 'plaster'), STEEL = paint(0x5d6a78, 'metal'), GREY = paint(0x8f959a, 'plaster'), CANOPY = paint(0xc9cac8, 'plaster')
const TILE = paint(0xb06a48, 'tile'), DECK = paint(0xa99a84, 'plaster'), HUT = paint(0xc2b8a6, 'plaster'), DARK = paint(0x2a2826, 'plaster')
const RUBBLE = paint(0xa88e66), BRICK = paint(0xb07a52, 'brick'), WOOD = paint(0x6a4a34, 'lacquer'), OLD_TILE = paint(0x9a6a52, 'tile'), IRON = paint(0x15181b, 'rail')
const CLAD = paint(0xdccfb3, 'plaster'), BROWN = paint(0x8c7766, 'brick'), WHITE = paint(0xdcd8cd, 'plaster'), BLIND = paint(0xd9d6cc, 'plaster'), NAVY = paint(0x2f3a48, 'metal'), AWNING = paint(0x1f6a49, 'lacquer'), RED = paint(0x9c5a49, 'plaster')
const STREET: Flood = { colour: [0.58, 0.46, 0.31], from: [0], reach: 10 }
const base = (k: number): number => k ? heightOf(k) : 0
const TOP = base(7), RIDGE = TOP + 1.5

/** Corners of the flats, by what they look at. */
const NW: Point = [-134.3, 258.8], NE: Point = [-86.9, 261.8], SE: Point = [-95.2, 275.5], ELBOW: Point = [-135.2, 274], TIP: Point = [-96, 276.9], SW: Point = [-136.2, 291.7], S: Point = [-124.4, 295.9]
/** The attic, clockwise from its north west corner, and where the tiles of each side end. */
const ATTIC: readonly Point[] = [[-131.6, 262.1], [-112.7, 263.4], [-92.4, 264.3], [-99.3, 276.6]], INNER: readonly Point[] = [[-127, 267.2], [-112.4, 268.3], [-100.6, 269], [-104.8, 276.1]]
const MILL: readonly Point[] = [[-123.1, 278.3], [-116.5, 278.7], [-103.6, 281.9], [-99.4, 282.9], [-110.1, 301], [-124.4, 295.9]]

export function constancia(m: Mason): void {
  const { ledge } = m
  m.flood = STREET
  m.ledge = 1
  river(m)
  front(m, NW, ELBOW, [0.16], [0.48, 0.64, 0.8], [0.93], 6)
  front(m, ELBOW, SW, [0.45], [0.1, 0.24, 0.72, 0.88], [], 7)
  front(m, SE, NE, [0.82, 0.18], [0.42, 0.55], [], 6)
  blank(m, SW, S, 0, 7, 3.4)
  blank(m, TIP, SE, 0, 6, 9)
  blank(m, [-124.9, 274.7], TIP, 0, 7, 3.6)
  blank(m, S, MILL[0]!, 5, 7, 4.2)
  attic(m)
  mill(m)
  clad(m)
  brown(m)
  m.ledge = ledge
}

/** The long side: one half and the same half turned round, and a bay in the middle. */
function river(m: Mason): void {
  front(m, NE, NW, [0.047, 0.475, 0.953], [0.2, 0.252, 0.304, 0.645, 0.697, 0.749], [0.12, 0.38, 0.57, 0.83], 6)
}
/** Glass on the street, low arches over it, a sill as deep as a balcony, and three floors of bays and of windows in boxes of steel. `bays`, `boxes` and `slits` say where, from end to end. */
function front(m: Mason, a: Point, b: Point, bays: readonly number[], boxes: readonly number[], slits: readonly number[], floors: number): void {
  const l = m.at(a, b), n = Math.max(1, Math.round(l / 5.8)), step = l / n, row = (y0: number, y1: number, w: number, arch = 0): Opening[] => Array.from({ length: n }, (_, i) => ({ u: (i + 0.5) * step, y0, y1, w, arch, joinery: STEEL }))
  m.wall(0, l, 0, base(1), 0, CREAM, row(0.2, 3.3, step - 1.1))
  m.box(0, l, 3.5, base(1), 0, 0.1, STEEL)
  m.wall(0, l, base(1), base(2), 0, CREAM, row(base(1) + 0.35, base(2) - 0.5, step - 1.9, 0.55))
  m.wall(0, l, base(2), base(3), 0, SMOOTH, row(base(2) + 0.9, base(3) - 0.5, step - 2.4))
  // The deep sill, that leans back.
  m.quad([0, base(2) - 0.25, 0.1], [l, base(2) - 0.25, 0.1], [l, base(2) + 0.75, 0.95], [0, base(2) + 0.75, 0.95], GREY, 0.5, 0.8)
  m.quad([0, base(2) + 0.75, 0.95], [l, base(2) + 0.75, 0.95], [l, base(2) + 0.75, 0], [0, base(2) + 0.75, 0], GREY)
  for (let k = 3; k < floors; k += 1) m.wall(0, l, base(k), base(k + 1), 0, SMOOTH, slits.map((t) => ({ u: t * l, y0: base(k) + 0.9, y1: base(k) + 2.4, w: 0.95, joinery: STEEL })))
  for (const t of bays) bay(m, Math.max(2.1, Math.min(l - 2.1, t * l)), base(3) + 0.05, base(6) - 0.15)
  for (const t of boxes) for (let k = 3; k < 6; k += 1) {
    const u = t * l, y = base(k) + 0.85
    m.box(u - 0.85, u + 0.85, y, y + 1.65, 0, 0.32, STEEL)
    m.panel(u - 0.72, u + 0.72, y + 0.12, y + 1.53, 0.34, GLASS, m.random())
  }
  if (floors > 6) for (const t of boxes) pane(m, t * l, base(6) + 0.9, 1.3, 1.4)
  // The rail of the terrace round the attic; and where there is none, the edge of the roof.
  m.box(0, l, base(floors) - 0.15, base(floors) + (floors < 7 ? 0.95 : 0.4), -0.18, 0.06, CREAM)
  m.quad([l, base(floors), -0.18], [0, base(floors), -0.18], [0, base(floors) + 0.9, -0.18], [l, base(floors) + 0.9, -0.18], PLAIN)
}
/** A bay two panes wide over three floors. */
function bay(m: Mason, u: number, y0: number, y1: number): void {
  const l = u - 2, r = u + 2, d = 0.7, h = (y1 - y0) / 3
  for (let k = 0; k < 3; k += 1) {
    const y = y0 + k * h, tone = m.random()
    m.box(l, r, y, y + 0.75, 0, d, STEEL)
    m.glaze({ u, y0: y + 0.75, y1: y + h, w: 4 }, () => {
      m.panel(l, r, y + 0.75, y + h, d - 0.04, GLASS, tone)
      m.quad([l, y + 0.75, 0], [l, y + 0.75, d - 0.04], [l, y + h, d - 0.04], [l, y + h, 0], GLASS, tone)
      m.quad([r, y + 0.75, d - 0.04], [r, y + 0.75, 0], [r, y + h, 0], [r, y + h, d - 0.04], GLASS, tone)
    })
    closer(m, 2, () => { for (const x of [l, l + 1, u, r - 1, r]) m.box(x - 0.05, x + 0.05, y + 0.75, y + h, d - 0.08, d + 0.02, STEEL) })
  }
  m.box(l - 0.05, r + 0.05, y1 - 0.12, y1 + 0.1, 0, d + 0.06, STEEL)
}
/** Windows and nothing else, for what nobody looks at. */
function blank(m: Mason, a: Point, b: Point, from: number, to: number, every: number, wall = PLAIN): void {
  const l = m.at(a, b), n = Math.max(1, Math.floor(l / every))
  m.panel(0, l, base(from), base(to), 0, wall)
  for (let k = from; k < to; k += 1) for (let i = 0; i < n; i += 1) pane(m, ((i + 0.5) * l) / n, base(k) + 1, Math.min(1.4, l * 0.5), 1.4)
}
/** A window flush with the wall, as those years made them: glass, or the blind down in front of it. */
function pane(m: Mason, u: number, y: number, w: number, h: number, shut = 0): void {
  const down = m.random() < shut ? h * (0.45 + 0.55 * m.random()) : 0, l = u - w / 2, r = u + w / 2
  if (down < h - 0.2) m.glaze({ u, y0: y, y1: y + h, w }, () => m.panel(l, r, y, y + h, 0.04, GLASS, m.random()))
  if (down) m.panel(l, r, y + h - down, y + h, 0.09, BLIND)
  closer(m, 2, () => {
    m.box(l - 0.06, r + 0.06, y - 0.08, y, 0, 0.12, WHITE)
    for (const [a, b, c, d] of [[l - 0.05, r + 0.05, y + h - 0.04, y + h + 0.05], [l - 0.05, l + 0.03, y, y + h], [r - 0.03, r + 0.05, y, y + h], [u - 0.03, u + 0.03, y, y + h - down]] as const) m.panel(a, b, c, d, 0.1, WHITE)
  })
}
/** The edge of a flat roof, a metre over it: its coping and the side that looks in. */
function brim(m: Mason, l: number, y: number): void {
  m.box(-0.05, l + 0.05, y + 0.85, y + 1, -0.22, 0.06, WHITE)
  m.quad([l, y, -0.2], [0, y, -0.2], [0, y + 0.85, -0.2], [l, y + 0.85, -0.2], WHITE)
}

function attic(m: Mason): void {
  // The terrace in front of it, and its walls.
  m.slab([NW, [-112.6, 260.2], [-112.7, 263.4], ATTIC[0]!, [-132.3, 274.2], [-135.2, 274]], base(6), DECK, 0.8)
  m.slab([[-112.6, 260.2], NE, SE, TIP, ATTIC[3]!, ATTIC[2]!, [-112.7, 263.4]], base(6), DECK, 0.8)
  for (const [a, b] of [[ATTIC[2]!, ATTIC[1]!], [ATTIC[1]!, ATTIC[0]!], [ATTIC[0]!, [-132.3, 274.2] as Point], [ATTIC[3]!, ATTIC[2]!], [[-132.3, 274.2] as Point, ELBOW]] as const) {
    const l = m.at(a, b), n = Math.max(1, Math.round(l / 3.4))
    m.wall(0, l, base(6), TOP, 0, PLAIN, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * l) / n, y0: base(6) + 0.1, y1: TOP - 0.5, w: 2, joinery: STEEL })))
  }
  // A sheet of steel over the terrace at each end of the river side, and round the corners.
  for (const [a, b] of [[NE, NW], [NW, ELBOW], [SE, NE]] as const) {
    const l = m.at(a, b)
    for (const [u0, u1] of a === NE ? [[0, 14.5], [25, l]] as const : [[0, l]] as const) {
      m.box(u0, u1, TOP - 0.05, TOP + 0.2, -3, 0.25, CANOPY)
      m.quad([u0, TOP - 0.05, -3], [u1, TOP - 0.05, -3], [u1, TOP - 0.05, 0.25], [u0, TOP - 0.05, 0.25], GREY, 0.5, 0.7)
      closer(m, 1, () => { for (let u = u0 + 0.6; u < u1; u += 4.6) m.box(u - 0.07, u + 0.07, base(6) + 0.9, TOP, -0.12, 0.02, STEEL) })
    }
  }
  // Tiles that climb from the canopy, and a terrace behind them full of machines.
  m.at([0, 0], [1, 0])
  const slope = (a: Point, b: Point, c: Point, d: Point): void => m.quad([b[0], TOP + 0.1, b[1]], [a[0], TOP + 0.1, a[1]], [d[0], RIDGE, d[1]], [c[0], RIDGE, c[1]], TILE)
  const west: Point = [-132.3, 274.2], inner: Point = [-127.6, 274.5], south: Point = [-129.2, 294.2]
  for (let i = 0; i < 3; i += 1) slope(ATTIC[i]!, ATTIC[i + 1]!, INNER[i + 1]!, INNER[i]!)
  slope(west, ATTIC[0]!, INNER[0]!, inner)
  slope(SW, ELBOW, inner, south)
  // Where one starts further out than the other.
  m.quad([west[0], TOP + 0.1, west[1]], [ELBOW[0], TOP + 0.1, ELBOW[1]], [inner[0], RIDGE, inner[1]], [inner[0], RIDGE, inner[1]], PLAIN)
  const back: readonly (readonly [Point, Point])[] = [[INNER[0]!, INNER[1]!], [INNER[1]!, INNER[2]!], [INNER[2]!, INNER[3]!], [inner, INNER[0]!], [south, inner]]
  for (const [a, b] of back) m.panel(0, m.at(b, a), TOP, RIDGE, 0, HUT)
  // The gable ends of the two that stop short.
  m.at([0, 0], [1, 0])
  for (const [a, b, c] of [[ATTIC[3]!, INNER[3]!, INNER[3]!], [SW, south, south]] as const) m.quad([a[0], TOP, a[1]], [b[0], TOP, b[1]], [c[0], RIDGE, c[1]], [a[0], TOP + 0.1, a[1]], PLAIN)
  m.slab([INNER[0]!, INNER[1]!, INNER[2]!, INNER[3]!, [-113.4, 275.4], [-124.9, 274.7], MILL[0]!, S, south, inner], TOP + 0.05, DECK, 0.75)
  for (const [x, z, w, d, h] of [[-121, 270.8, 4, 2.6, 2.6], [-104.4, 271.6, 3, 4, 2.7], [-125.6, 283.6, 2.6, 5, 2.4]] as const) hut(m, x, z, w, d, TOP, TOP + h)
  closer(m, 1, () => { for (const [x, z] of [[-117.4, 271], [-114.6, 272.6], [-110.8, 271.4], [-126, 290.6], [-125.8, 279.4]] as const) hut(m, x, z, 1.1, 0.8, TOP, TOP + 1) })
}
function hut(m: Mason, x: number, z: number, w: number, d: number, y0: number, y1: number): void {
  const ring: readonly Point[] = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]]
  ring.forEach((p, i) => m.panel(0, m.at(ring[(i + 1) % 4]!, p), y0, y1, 0, HUT))
  m.slab(ring, y1, DECK, 0.8)
}

/** Outline of the two of ten floors, clockwise from the corner by the bridge: the first seven are of the one in cream. */
const WEST: readonly Point[] = [[-79.3, 271.2], [-85.3, 281.5], [-94.9, 297.8]], CORNER: Point = [-77, 270.2], EAST: Point = [-55.7, 277.6]
/** The shops stay as they were, and this starts over them. */
const FROM = 4.56, TEN = 10
/** Smooth cladding, rows of windows with the blinds down, and balconies on the corner that looks at the bridge. */
function clad(m: Mason): void {
  for (const [a, b, columns, from] of [[EAST, CORNER, [[2.4, 1.5], [5.4, 1.5], [8.4, 1.5], [11.2, 0.8]], 13.2], [WEST[0]!, WEST[1]!, [[2.4, 1.5], [5.3, 1.3], [7.9, 1.1], [10.2, 0.7]], 99]] as const) {
    const l = m.at(a, b)
    m.panel(0, l, FROM, base(TEN) + 0.9, 0, CLAD)
    m.box(0, l, base(2) - 0.3, base(2) + 0.05, 0, 0.45, WHITE)
    for (let k = 1; k < TEN; k += 1) {
      const y = base(k)
      for (const [u, w] of columns) pane(m, u, y + 1, w, 1.4, 0.55)
      if (from > l) continue
      if (k > 1) { m.box(from, l, y - 0.14, y + 0.06, 0, 1.15, WHITE); m.box(from, l, y + 0.06, y + 0.95, 1.05, 1.15, NAVY) }
      for (const t of [0.27, 0.73]) pane(m, from + (l - from) * t, y + 0.1, 3.1, 2.3, 0.3)
    }
    brim(m, l, base(TEN))
  }
  const l = m.at(CORNER, WEST[0]!)
  m.panel(0, l, FROM, base(TEN) + 0.9, 0, CLAD)
  brim(m, l, base(TEN))
  yard(m, [EAST, [-56.3, 278.8], [-61.3, 288.8], [-66, 287.4], [-70.7, 286.4], [-72.6, 284.5], [-77.5, 283.9]], CLAD)
  m.slab([WEST[0]!, CORNER, EAST, [-56.3, 278.8], [-61.3, 288.8], [-66, 287.4], [-70.7, 286.4], [-72.6, 284.5], [-79.2, 285], WEST[1]!], base(TEN), RED, 0.78)
  above(m, [[-73, 275.7], [-57.3, 280.7], [-61.3, 288.8], [-66, 287.4], [-70.7, 286.4], [-72.5, 284], [-76.9, 282.6]], CLAD, DECK)
}
const HUNG = [0, 0.35, 0.94] as const
/** Brown brick, bands of white in front of deep balconies, and green awnings let down over most. */
function brown(m: Mason): void {
  const l = m.at(WEST[1]!, WEST[2]!)
  m.panel(0, l, FROM, base(TEN) + 0.9, 0, BROWN)
  for (let k = 1; k < TEN; k += 1) {
    const y = base(k)
    for (const u of [7.1, 14.7]) pane(m, u, y + 1, 1, 1.35, 0.4)
    for (const [u0, u1] of [[0.8, 5.7], [8.5, 13.3], [16, l - 0.2]] as const) {
      pane(m, (u0 + u1) / 2, y + 0.1, (u1 - u0) * 0.8, 2.3, 0.2)
      if (k < 2) continue
      m.box(u0, u1, y - 0.14, y + 0.85, 0, 1, WHITE)
      // Too steep for the snow to stay.
      if (m.random() < 0.6) m.quad([u0, y + 1.5, 0.95], [u1, y + 1.5, 0.95], [u1, y + 2.7, 0.06], [u0, y + 2.7, 0.06], AWNING, 0.5, 1, [HUNG, HUNG, HUNG, HUNG])
    }
  }
  brim(m, l, base(TEN))
  yard(m, [[-79.5, 287.1], [-72.8, 290.9], [-78, 300], [-79.9, 302.9], [-87.3, 298.6], [-88.9, 301.3], WEST[2]!], BROWN)
  m.slab([WEST[1]!, [-79.2, 285], [-79.5, 287.1], [-72.8, 290.9], [-78, 300], [-79.9, 302.9], [-87.3, 298.6], [-88.9, 301.3], WEST[2]!], base(TEN), RED, 0.78)
  // The wall between the two terraces.
  const w = m.at(WEST[1]!, [-79.2, 285])
  m.box(0, w, base(TEN), base(TEN) + 1, -0.1, 0.1, WHITE)
  above(m, [[-84.2, 288.4], [-79.5, 287.1], [-72.8, 290.9], [-78, 300], [-87.6, 294.3]], BROWN, RED)
}
/** Whatever looks at the yard or at the neighbour. */
function yard(m: Mason, line: readonly Point[], wall: typeof CLAD): void {
  line.forEach((p, i) => {
    const q = line[i + 1]
    if (!q) return
    blank(m, q, p, 1, TEN, 4, wall)
    m.panel(0, m.at(q, p), base(TEN), base(TEN) + 0.9, 0, wall)
    brim(m, m.at(q, p), base(TEN))
  })
}
/** Two floors more, set back. */
function above(m: Mason, ring: readonly Point[], wall: typeof CLAD, roof: typeof CLAD): void {
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]!
    blank(m, q, p, TEN, TEN + 2, 3.6, wall)
    const l = m.at(q, p)
    m.panel(0, l, base(TEN + 2), base(TEN + 2) + 0.9, 0, wall)
    brim(m, l, base(TEN + 2))
  })
  m.slab(ring, base(TEN + 2), roof, 0.78)
  const [x, z] = ring.reduce(([a, b], [c, d]) => [a + c / ring.length, b + d / ring.length], [0, 0])
  hut(m, x, z, 3.4, 3, base(TEN + 2), base(TEN + 2) + 2.6)
}

/** Rubble with the corners, the frames and a course at each floor in brick, and a roof of old tile that slopes four ways. */
function mill(m: Mason): void {
  const top = base(5), eaves: Point[] = [], ridge: readonly Point[] = [[-118.6, 286.6], [-118.4, 286.4], [-110.4, 288.4], [-108.2, 289], [-111.4, 292.6], [-118.4, 290.4]]
  MILL.forEach((p, i) => {
    const q = MILL[(i + 1) % MILL.length]!, l = m.at(q, p), n = Math.max(1, Math.round(l / 4.2)), seen = i === 3 || i === 4
    if (i === 5) return // against the flats
    for (let k = 0; k < 5; k += 1) {
      const openings: Opening[] = l < 5 ? [] : Array.from({ length: n }, (_, j) => ({ u: ((j + 0.5) * l) / n, y0: base(k) + (k ? 0.5 : 0.9), y1: base(k) + (k ? 2.5 : 3.4), w: 1.35, arch: seen && k < 3 ? 0.24 : 0, joinery: WOOD }))
      m.wall(0, l, base(k), base(k + 1), 0, RUBBLE, openings)
      m.box(0, l, base(k + 1) - 0.3, base(k + 1), 0, 0.12, BRICK)
      if (seen) for (const o of openings) { m.surround(o, 0.32, 0, 0.05, BRICK, false); if (k) closer(m, 1, () => { m.panel(o.u - 0.7, o.u + 0.7, o.y0, o.y0 + 0.95, 0.07, IRON) }) }
    }
    if (seen) for (const [u0, u1] of [[0, 0.7], [l - 0.7, l]] as const) m.box(u0, u1, 0, top, 0, 0.06, BRICK)
  })
  MILL.forEach(([x, z]) => { const c: Point = [-112.8, 288.8], l = Math.hypot(x - c[0], z - c[1]); eaves.push([x + ((x - c[0]) / l) * 0.6, z + ((z - c[1]) / l) * 0.6]) })
  m.at([0, 0], [1, 0])
  eaves.forEach((a, i) => { const j = (i + 1) % eaves.length, b = eaves[j]!, c = ridge[j]!, d = ridge[i]!; m.quad([b[0], top + 0.05, b[1]], [a[0], top + 0.05, a[1]], [d[0], top + 2.6, d[1]], [c[0], top + 2.6, c[1]], OLD_TILE) })
  m.slab(ridge, top + 2.6, DARK, 0.75)
  eaves.forEach((a, i) => { const b = eaves[(i + 1) % eaves.length]!; if (i !== 5) m.panel(0, m.at(b, a), top - 0.15, top + 0.07, 0, WOOD) })
}
