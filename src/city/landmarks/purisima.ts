/**
 * La Purísima, by the railway: a square cream front in three pieces, each ending in
 * a parapet of pierced blocks, with a window of blue hexagons over its three doors.
 * Behind it, a roof that comes down much further on the east side than on the west.
 * The plan is the cadastre's. The front was undone from the perspective of the
 * cadastre's photograph, over a row of trees that hides its middle: where the
 * window ends and how tall the doors are, are guesses. The slopes are where the
 * aerial photograph of the IGN shows them, and as high as that front, that hides
 * them from the square, lets them be. The back has been looked at from the lane.
 */
import { foot } from './barrioKit'
import { house, LAMPLIT, lit, pierced } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, curtain, Frame } from './santoDomingoKit'

const CREAM = paint(0xc2ad86, 'plaster'), PALE = paint(0xbeb7a8, 'plaster'), WHITE = paint(0xc8c5bd, 'plaster'), FOOT = paint(0x767879, 'plaster'), RED = paint(0x8a5042, 'plaster'), TILE = paint(0xa56b4c, 'tile')
const VOID = paint(0x0f0e0d, 'plaster'), STAINED = paint(0x24385f, 'glow'), LEAD = paint(0xbdb9ad, 'plaster'), BLUE = paint(0x35557f, 'plaster'), GREY = paint(0x8e8d89, 'plaster'), IRON = paint(0x23221f, 'plaster'), TRIM = paint(0xb7a37f, 'plaster')

/** The front, from its east corner to the west one; the parish house goes on to the east. */
const F = new Frame([-1089.6, 1022.8], [-1114.4, 1026.3]), W = 18.7
const NAVE = [3.8, 14.8] as const, MID = 9.3, SET = -4.3, END = -35.1, LATTICE = 0.69
const HIGH = 11.84, LOW = 10.34, EAVES = 11.5, RIDGE = 13.2, EAST = 10.35, WEST = 9.9

/** A parapet of pierced blocks, on top of a wall that goes up to `y`. */
function lattice(m: Mason, l: number, y: number): void {
  m.box(0, l, y, y + 0.1, -0.2, 0.04, TRIM)
  m.panel(0, l, y + 0.1, y + LATTICE - 0.1, 0, PALE, 0.5, 0.8)
  m.back(0, l, y - 0.45, y + LATTICE - 0.1, -0.2, PALE, 0.7)
  m.box(0, l, y + LATTICE - 0.1, y + LATTICE, -0.24, 0.05, TRIM)
  closer(m, 2, () => { const n = Math.round(l / 0.34); for (let i = 0; i < n; i += 1) for (const k of [0, 1]) m.panel(((i + 0.24) * l) / n, ((i + 0.76) * l) / n, y + 0.14 + k * 0.23, y + 0.31 + k * 0.23, 0.015, VOID) })
}

/** A deep strip before the roof, whose three terraces keep behind their parapets. */
function front(m: Mason): void {
  for (const [a, b, top, out] of [[0, NAVE[0], LOW, 0], [NAVE[1], W, LOW, 0], [NAVE[0], NAVE[1], HIGH, 0.12]] as const) {
    const wall = top - LATTICE, centre = out > 0
    m.flood = { colour: [1, 0.82, 0.58], from: [0, centre ? 5 : 0], reach: 6 }
    const l = F.stand(m, 'front', a, b, SET, out)
    lit(m, l, [0], [wall], 3, 5)
    if (!centre) { m.panel(0, l, 0, wall, 0, CREAM); foot(m, 0, l, FOOT, 1.3) }
    else {
      const doors = [[6.17, 7.5], [8.14, 11.04], [11.62, 13]].map(([p, q]) => ({ u: (p! + q!) / 2 - a, w: q! - p! }))
      pierced(m, 0, l, 0, 5, 0, CREAM, doors, [{ y0: 0.12, y1: 4.6 }], 0.45, () => VOID)
      closer(m, 1, () => { for (const { u, w } of doors) for (let k = 0, n = Math.round(w / 0.3); k <= n; k += 1) m.box(u - w / 2 + (k * w) / n - 0.02, u - w / 2 + (k * w) / n + 0.02, 0.12, 3, -0.38, -0.33, IRON) })
      foot(m, 0, 6.17 - a, FOOT, 1.3)
      foot(m, 13 - a, l, FOOT, 1.3)
      m.panel(0, l, 5, wall, 0, CREAM)
      hexagons(m, MID - a, 3.11, 5.6, 9.84)
    }
    lattice(m, l, wall)
    for (const side of ['left', 'right'] as const) {
      const outer = centre || (side === 'left') === (a === 0), n = F.stand(m, side, a, b, SET, out)
      if (!outer) continue
      m.panel(0, n, centre ? LOW - 1 : 0, wall, 0, CREAM)
      if (!centre) foot(m, 0, n, FOOT, 1.3)
      lattice(m, n, wall)
    }
    F.stand(m, 'front', a, b, SET, out)
    m.quad([0, wall - 0.4, 0], [l, wall - 0.4, 0], [l, wall - 0.4, SET - out], [0, wall - 0.4, SET - out], RED)
  }
  // The mast of the loudspeakers that stand for bells.
  F.stand(m, 'front', 8.75, 9.75, -2.4, -2.4)
  m.box(-0.05, 0.05, 10.75, 16.7, -0.05, 0.05, IRON)
  closer(m, 1, () => { m.box(-0.12, 0.12, 10.75, 14.4, -0.12, -0.08, IRON); for (const s of [-1, 1]) m.box(Math.min(s * 0.12, s * 0.5), Math.max(s * 0.12, s * 0.5), 16, 16.4, -0.18, 0.18, GREY); m.turned(0, 0, 15.65, [[0.3, 0], [0.3, 0.12], [0.16, 0.5], [0, 0.55]], GREY, 6) })
}

/** The window: blue glass between bars of concrete that draw hexagons. */
function hexagons(m: Mason, u: number, half: number, y0: number, y1: number): void {
  m.panel(u - half, u + half, y0, y1, 0.03, STAINED)
  const bar = (a: Point, b: Point, w = 0.075): void => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (-(b[1] - a[1]) / l) * w, y = ((b[0] - a[0]) / l) * w
    m.quad([a[0] - x, a[1] - y, 0.06], [b[0] - x, b[1] - y, 0.06], [b[0] + x, b[1] + y, 0.06], [a[0] + x, a[1] + y, 0.06], LEAD)
  }
  const w = (half * 2) / 5, r = w / Math.sqrt(3), rows = Math.ceil((y1 - y0) / (1.5 * r))
  closer(m, 1, () => {
    for (let j = 0; j < rows; j += 1) for (let i = 0; i < 5 + (j % 2); i += 1) {
      const c = u - half + (i + (j % 2 ? 0 : 0.5)) * w, y = y1 - r - j * 1.5 * r
      const at = (k: number): Point => { const t = (k * Math.PI) / 3 + Math.PI / 6; return [Math.max(u - half, Math.min(u + half, c + Math.cos(t) * r)), Math.max(y0, y + Math.sin(t) * r)] }
      for (const k of [0, 1, 5]) { const [p, q] = [at(k), at(k + 1)]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.1) bar(p, q) }
    }
  })
  for (const [a, b, c, d] of [[u - half - 0.12, u + half + 0.12, y1, y1 + 0.16], [u - half - 0.12, u + half + 0.12, y0 - 0.16, y0], [u - half - 0.12, u - half, y0, y1], [u + half, u + half + 0.12, y0, y1]] as const) m.box(a, b, c, d, 0, 0.12, TRIM)
}

function nave(m: Mason): void {
  m.flood = { colour: [0.95, 0.76, 0.52], from: [0], reach: 6 }
  const over = LOW - LATTICE
  // West: an aisle with a flat roof, and over it the wall of the nave.
  let l = F.stand(m, 'right', NAVE[1], W, END, SET)
  lit(m, l, [0], [WEST], 5, 5)
  m.panel(0, l, 0, WEST, 0, CREAM)
  foot(m, 0, l, FOOT, 1)
  m.box(0, l, WEST, WEST + 0.14, -0.3, 0.06, TRIM)
  m.back(0, l, WEST - 0.6, WEST + 0.1, -0.24, CREAM, 0.7)
  l = F.stand(m, 'right', 0, NAVE[1], END, SET)
  m.panel(0, l, WEST - 0.7, EAVES, 0, CREAM)
  F.stand(m, 'front', NAVE[1], W, END, SET)
  m.quad([0, WEST - 0.6, 0], [W - NAVE[1], WEST - 0.6, 0], [W - NAVE[1], WEST - 0.6, END - SET], [0, WEST - 0.6, END - SET], RED)
  // East: one slope over nave and aisle, down to the lane beside the house.
  l = F.stand(m, 'left', 0, NAVE[1], END, SET)
  lit(m, l, [0], [EAST], 5, 5)
  m.panel(0, l, 0, EAST, 0, CREAM)
  foot(m, 0, l, FOOT, 1)
  // What the roof shows over the terraces of the front.
  l = F.stand(m, 'front', 0, NAVE[1], END, SET)
  curtain(m, [[0, EAST], [MID, RIDGE], [l, EAVES]], over - 0.5, 0, CREAM)
  l = F.stand(m, 'back', 0, W, END, SET)
  lit(m, l, [0], [EAST], 5, 5)
  curtain(m, [[0, WEST], [W - NAVE[1], WEST]], 0, 0, CREAM)
  curtain(m, [[W - NAVE[1], EAVES], [W - MID, RIDGE], [W, EAST]], 0, 0, CREAM)
  foot(m, 0, l, FOOT, 1)
  closer(m, 1, () => { m.panel(W - MID - 0.7, W - MID + 0.7, 9.9, 11.7, 0.03, TRIM, 0.4, 0.75) })
  m.weather = null
  const e = (EAST - RIDGE) / MID, w = (EAVES - RIDGE) / (NAVE[1] - MID)
  F.slope(m, [[-0.5, EAST + e * 0.5 + 0.05, END - 0.35], [-0.5, EAST + e * 0.5 + 0.05, SET + 0.1], [MID, RIDGE + 0.05, SET + 0.1], [MID, RIDGE + 0.05, END - 0.35]], TILE)
  F.slope(m, [[NAVE[1] + 0.5, EAVES + w * 0.5 + 0.05, END - 0.35], [NAVE[1] + 0.5, EAVES + w * 0.5 + 0.05, SET + 0.1], [MID, RIDGE + 0.05, SET + 0.1], [MID, RIDGE + 0.05, END - 0.35]], TILE)
  closer(m, 1, () => F.comb(m, [MID, RIDGE + 0.05, END - 0.35], [MID, RIDGE + 0.05, SET + 0.1], TILE))
  // The apse, lower, under its own flat brim.
  m.flood = { colour: [0.95, 0.76, 0.52], from: [0], reach: 6 }
  const arc = Array.from({ length: 7 }, (_, i): Point => { const t = (i / 6) * Math.PI; return [MID + Math.cos(t) * 3.95, END - Math.sin(t) * 2.9] }), top = 9
  for (let i = 0; i < 6; i += 1) {
    const [a, b] = [arc[i]!, arc[i + 1]!], n = m.at(F.at(...a), F.at(...b))
    m.panel(0, n, 0, top, 0, CREAM)
    foot(m, 0, n, FOOT, 1)
    m.box(-0.1, n + 0.1, top - 0.25, top, 0, 0.4, TRIM)
    if (i === 1 || i === 4) m.panel(n / 2 - 0.32, n / 2 + 0.32, 4.6, 8.2, 0.03, i === 1 ? LAMPLIT : VOID)
    F.slope(m, [[a[0], top, a[1]], [b[0], top, b[1]], [MID, top + 0.35, END], [MID, top + 0.35, END]], RED)
  }
}

/** The parish house, its low wing towards the lane, and the wall of the yard on the other side. */
function around(m: Mason): void {
  m.flood = { colour: [1, 0.78, 0.52], from: [0], reach: 5 }
  const rows = [{ y0: 1.2, y1: 2.8 }, { y0: 4.6, y1: 6.1 }]
  house(m, F, [-12.4, -2, -22.2, -0.1], 7.3, 9.9, CREAM, TILE, TRIM, { front: { rows, every: 2.9, w: 1.1 }, left: { rows, every: 4.2, w: 1.1 }, back: { rows, every: 3.4, w: 1 } }, VOID, FOOT)
  m.flood = { colour: [0.95, 0.76, 0.52], from: [0], reach: 5 }
  for (const [u0, u1, d0, d1, y] of [[-7.8, -0.02, -38.2, -22.3, 7], [W + 0.05, 25, -38.2, -33.6, 3.6]] as const) {
    for (const side of ['front', 'right', 'back', 'left'] as const) {
      const l = F.stand(m, side, u0, u1, d0, d1)
      m.panel(0, l, 0, y, 0, WHITE)
      foot(m, 0, l, FOOT, 0.8)
      m.back(0.2, l - 0.2, y - 0.35, y, -0.2, WHITE, 0.7)
      m.quad([0, y, 0], [l, y, 0], [l - 0.2, y, -0.2], [0.2, y, -0.2], WHITE)
      if (side === 'back' && y > 5) for (let i = 0; i < 3; i += 1) m.panel(l / 2 + (i - 1) * 2.2 - 0.4, l / 2 + (i - 1) * 2.2 + 0.4, 4.9, 5.7, 0.04, i ? VOID : LAMPLIT)
    }
    F.stand(m, 'front', u0, u1, d0, d1)
    m.quad([0, y - 0.35, 0], [u1 - u0, y - 0.35, 0], [u1 - u0, y - 0.35, d0 - d1], [0, y - 0.35, d0 - d1], y > 5 ? RED : GREY)
  }
  for (const [u0, u1, d0, d1] of [[W, 25, -0.25, 0], [24.4, 24.65, -33.6, -0.25]] as const) {
    for (const side of ['front', 'right', 'back', 'left'] as const) { const l = F.stand(m, side, u0, u1, d0, d1); m.panel(0, l, 0, 3, 0, WHITE); if (l > 1) foot(m, 0, l, FOOT, 0.7) }
    F.slope(m, [[u0, 3, d0], [u1, 3, d0], [u1, 3, d1], [u0, 3, d1]], WHITE)
  }
  F.stand(m, 'front', W, 25, -0.25, 0)
  m.panel(1.4, 4.4, 0, 2.7, 0.05, BLUE)
}

export function purisima(m: Mason): void {
  front(m)
  nave(m)
  around(m)
  m.at([0, 0], [1, 0])
}
