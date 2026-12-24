/**
 * San Basilio el Grande: a low tent of tiles over seven sides, cut open on the
 * square by a white gable, with a small one of metal on its crown. Before it a
 * chapel with a painted front, and to the south the parish house.
 * The plan is the cadastre's, and the slopes are where the aerial photograph of the
 * IGN shows them. Heights come from the cadastre's own photograph of the front, a
 * few decimetres off. Nobody has photographed the sides to the garden nor the end
 * of the house: those are guesses. So is where the concrete frame with the cross
 * stands, with its height, its width and the way it faces: only its shape is known.
 */
import { foot, MILK } from './barrioKit'
import { LAMPLIT, lit, pierced } from './conventKit'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, curtain, Frame, type Local } from './santoDomingoKit'

const OCHRE = paint(0xa58a6c, 'plaster'), WHITE = paint(0xcfcbc2, 'plaster'), FOOT = paint(0x6d5a48, 'plaster'), STONE = paint(0xc0b096, 'brick'), RED = paint(0x7a3029, 'plaster'), TILE = paint(0x9a5a4a, 'tile')
const ROOF = paint(0x8f8d88, 'plaster'), GUTTER = paint(0xb7b2aa, 'plaster'), VOID = paint(0x100d0c, 'plaster'), DOOR = paint(0x6d8a92, 'metal'), IRON = paint(0x23221f, 'metal'), GLASS = paint(0x1c2740, 'metal'), CONCRETE = paint(0xb0906a, 'plaster')
const PINK = paint(0xb9929c, 'plaster'), BLUE = paint(0x5668a6, 'plaster'), GOLD = paint(0xb4882e, 'metal'), PALE = paint(0xb7c0c4, 'plaster'), ROBE = paint(0x8a4a30, 'plaster')

/** The crown of the tent, and the ring of its eaves: the west corner first, and round by the south. */
const CROWN: Local = [3.9, 8, -14.5], EAVES = 4.15
const WEST: Point = [4.2, -29.8], SOUTH: Point = [-10.3, -21.8], EAST: Point = [-10.2, -9.5], CUT: Local = [-1.2, 6.15, -9.3], CUT2: Local = [9, 6.15, -9.2], NOTCH: Local = [13.6, 5.15, -8.2], NORTH: Point = [18.5, -9.8], BACK: Point = [19.3, -21.7]
/** The gable that looks at the square: how far its roof comes out, and its two slopes. */
const VERGE = -2.4, RIDGE = 7.45, LOW = 6.15, HALF = 5.1

const eave = ([u, d]: Point): Local => [u, EAVES, d]

/** A wall between two corners of the plan, up to where the roof is at each. */
function wall(m: Mason, f: Frame, a: Point, b: Point, y0: number, ya: number, yb: number, p: Paint): number {
  const l = m.at(f.at(...a), f.at(...b))
  m.quad([0, y0, 0], [l, y0, 0], [l, yb, 0], [0, ya, 0], p)
  return l
}

/** The red board under the edge of a roof, seen from both sides. */
function board(m: Mason, f: Frame, a: Local, b: Local, p: Paint, deep = 0.35): void {
  const { flood } = m
  m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
  for (const [q, r] of [[a, b], [b, a]] as const) { const l = m.at(f.at(q[0], q[2]), f.at(r[0], r[2])); m.quad([0, q[1] - deep, 0], [l, r[1] - deep, 0], [l, r[1] + 0.05, 0], [0, q[1] + 0.05, 0], p) }
  m.flood = flood
}

function tent(m: Mason, f: Frame): void {
  m.weather = null
  const low = [WEST, SOUTH, EAST].map(eave), high = [NORTH, BACK, WEST].map(eave)
  const sides: readonly (readonly [Local, Local])[] = [[low[0]!, low[1]!], [low[1]!, low[2]!], [low[2]!, CUT], [CUT2, NOTCH], [NOTCH, high[0]!], [high[0]!, high[1]!], [high[1]!, high[2]!]]
  // Every side in two strips, or its tiles would all run the way of the first.
  for (const [a, b] of sides) {
    const mid: Local = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
    f.slope(m, [a, mid, CROWN, CROWN], TILE)
    f.slope(m, [mid, b, CROWN, CROWN], TILE)
    closer(m, 1, () => f.comb(m, a, CROWN, TILE))
  }
  // The gutter, pale all round but on the cut sides, where the board is red.
  for (const [i, [a, b]] of sides.entries()) {
    const cut = i === 2 || i === 3 || i === 4
    board(m, f, a, b, cut ? RED : GUTTER)
    if (!cut) { const n = Math.hypot(b[0] - a[0], b[2] - a[2]), x = (-(b[2] - a[2]) / n) * 0.45, z = ((b[0] - a[0]) / n) * 0.45, s = (a[0] - CROWN[0]) * x + (a[2] - CROWN[2]) * z > 0 ? 1 : -1; f.slope(m, [a, b, [b[0] - x * s, b[1] + 0.2, b[2] - z * s], [a[0] - x * s, a[1] + 0.2, a[2] - z * s]], GUTTER) }
  }
  m.flood = { colour: [1, 0.8, 0.58], from: [0], reach: 4.5 }
  const inward = ([u, d]: Point, k = 0.6): Point => { const l = Math.hypot(u - CROWN[0], d - CROWN[2]); return [u - ((u - CROWN[0]) / l) * k, d - ((d - CROWN[2]) / l) * k] }
  for (const [a, b] of [[BACK, WEST], [WEST, SOUTH], [SOUTH, EAST], [NORTH, BACK]] as const) {
    const l = wall(m, f, inward(a), inward(b), 0, EAVES + 0.1, EAVES + 0.1, WHITE), n = Math.max(2, Math.round(l / 4.4))
    lit(m, l, [0], [], 4, 5)
    foot(m, 0, l, FOOT, 0.8)
    for (let i = 0; i < n; i += 1) { const u = ((i + 0.5) * l) / n; m.panel(u - 0.35, u + 0.35, 1.7, 3.4, 0.03, i % 2 ? VOID : MILK) }
  }
  // Where it is cut the wall climbs with the roof.
  const [e, c, k, n] = [inward(EAST), inward([CUT[0], CUT[2]], 0.3), inward([CUT2[0], CUT2[2]], 0.3), inward([NOTCH[0], NOTCH[2]], 0.4)]
  wall(m, f, e, c, 0, EAVES + 0.1, 6.1, WHITE)
  wall(m, f, k, n, 0, 6.1, 5.1, WHITE)
  wall(m, f, n, inward(NORTH), 0, 5.1, EAVES + 0.1, WHITE)
}

/** The small tent of metal on the crown, lit from within under its brim, and its cross. */
function crown(m: Mason, f: Frame): void {
  const [cu, , cd] = CROWN, top = 9.55, brim = 7.95, r = 3.1
  const ring = [WEST, SOUTH, EAST, [CUT[0], CUT[2]], [9, -9.2], NORTH, BACK].map(([u, d]): Point => { const l = Math.hypot(u! - cu, d! - cd); return [cu + ((u! - cu) / l) * r, cd + ((d! - cd) / l) * r] })
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, mid: Local = [(a[0] + b[0]) / 2, brim, (a[1] + b[1]) / 2]
    const l = m.at(f.at(cu + (a[0] - cu) * 0.9, cd + (a[1] - cd) * 0.9), f.at(cu + (b[0] - cu) * 0.9, cd + (b[1] - cd) * 0.9))
    m.panel(0, l, 6.9, brim, 0, MILK)
    f.slope(m, [[a[0], brim, a[1]], mid, [cu, top, cd], [cu, top, cd]], RED, 0.4, 0.55)
    f.slope(m, [mid, [b[0], brim, b[1]], [cu, top, cd], [cu, top, cd]], RED, 0.6, 0.55)
    board(m, f, [a[0], brim, a[1]], [b[0], brim, b[1]], RED, 0.2)
  })
  f.stand(m, 'front', cu, cu + 1, cd, cd)
  m.box(-0.07, 0.07, top - 0.1, 11.7, -0.07, 0.07, IRON)
  m.box(-0.62, 0.62, 11, 11.14, -0.07, 0.07, IRON)
}

/** The white gable over the square, with the red posts that hold its brim. */
function gable(m: Mason, f: Frame): void {
  const c = CROWN[0], a = c - HALF, b = c + HALF
  m.flood = { colour: [1, 0.82, 0.6], from: [3.6], reach: 5 }
  let l = f.stand(m, 'front', 0.57, 7.1, -8, -3.9)
  const roof = (u: number): number => RIDGE - 0.1 - (Math.abs(u - c) * (RIDGE - LOW)) / HALF
  curtain(m, [[0, roof(0.57)], [c - 0.57, roof(c)], [l, roof(7.1)]], 3, 0, WHITE)
  // Its splayed sides, all grille and glass, each with a balcony.
  for (const [from, to] of [[[-1.1, -7.2], [0.57, -3.9]], [[7.1, -3.9], [8.9, -7.2]]] as const) {
    l = wall(m, f, from, to, 3, roof(from[0]), roof(to[0]), WHITE)
    m.panel(0.4, l - 0.4, 4, 5.6, 0.03, LAMPLIT)
    closer(m, 1, () => { for (let u = 0.4; u < l - 0.3; u += 0.36) m.box(u, u + 0.05, 3.9, 5.7, 0.06, 0.12, RED); for (const y of [4, 4.8, 5.6]) m.box(0.4, l - 0.4, y, y + 0.05, 0.08, 0.14, RED) })
  }
  m.weather = null
  for (const [u, d] of [[a + 0.5, VERGE - 0.5], [b - 0.5, VERGE - 0.5]] as const) { f.stand(m, 'front', u, u + 1, d, d); m.box(-0.14, 0.14, 3.4, 6.2, -0.14, 0.14, RED) }
  for (const s of [-1, 1]) {
    const u = c + s * HALF, back = s < 0 ? CUT[2] : CUT2[2]
    f.slope(m, [[u, LOW, VERGE], [u, LOW, back], [c, RIDGE, -12], [c, RIDGE, VERGE]], TILE)
    board(m, f, [u, LOW, VERGE], [u, LOW, back], RED)
    board(m, f, [u, LOW, VERGE], [c, RIDGE, VERGE], RED, 0.42)
    // The brim seen from below.
    m.at(f.at(c, VERGE), f.at(c + 1, VERGE))
    const ends: readonly [Local, Local] = s < 0 ? [[-HALF, LOW - 0.3, -1.5], [0, RIDGE - 0.3, -1.5]] : [[0, RIDGE - 0.3, -1.5], [HALF, LOW - 0.3, -1.5]]
    m.quad(ends[0], ends[1], [ends[1][0], ends[1][1], 0], [ends[0][0], ends[0][1], 0], RED, 0.5, 0.6)
  }
  closer(m, 1, () => f.comb(m, [c, RIDGE, VERGE], [c, RIDGE, -12], TILE))
}

/** The chapel on the square: a front of tiles with the saint in it, higher than the roof behind. */
function chapel(m: Mason, f: Frame): void {
  const W = 7.59, c = W / 2, TOP = 6, SIDE = 4.55
  m.flood = { colour: [1, 0.82, 0.6], from: [0, 3.2], reach: 5 }
  let l = f.stand(m, 'front', 0, W, -3.9, 0)
  lit(m, l, [0], [], 3.8, 5)
  pierced(m, 0, l, 0, SIDE, 0, OCHRE, [{ u: c, w: 2.2 }], [{ y0: 0.05, y1: 2.65 }], 0.25, () => IRON)
  curtain(m, [[0, SIDE], [c, TOP], [l, SIDE]], SIDE - 0.1, 0, OCHRE)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) { const u = c + s * (0.2 + i * 0.21); m.panel(u - 0.075, u + 0.075, 0.75, 2.6, -0.2, DOOR) }
    m.box(c + s * 1.24 - 0.14, c + s * 1.24 + 0.14, 0, 2.93, 0, 0.05, STONE)
    m.box(c + s * (c - 0.14) - 0.14, c + s * (c - 0.14) + 0.14, 0, 2.75, 0, 0.05, STONE)
    foot(m, s < 0 ? 0 : c + 1.4, s < 0 ? c - 1.4 : l, FOOT, 0.5)
  }
  m.box(c - 1.38, c + 1.38, 2.65, 2.93, 0, 0.06, STONE)
  // The painted tiles: blue scrolls on pink round a gold wreath.
  const rake = (u: number): number => TOP - 0.22 - (Math.abs(u - c) * (TOP - SIDE)) / c
  for (const [a, b] of [[c - 2.5, c], [c, c + 2.5]] as const) m.quad([a, 3.6, 0.03], [b, 3.6, 0.03], [b, rake(b), 0.03], [a, rake(a), 0.03], PINK)
  m.disc(c, 4.7, 0.92, 0.04, GOLD, 0.5, 14)
  m.disc(c, 4.7, 0.78, 0.05, PALE, 0.5, 14)
  m.quad([c - 0.3, 4.05, 0.06], [c + 0.3, 4.05, 0.06], [c + 0.16, 5.15, 0.06], [c - 0.16, 5.15, 0.06], ROBE)
  m.disc(c, 5.25, 0.14, 0.07, PALE, 0.5, 8)
  closer(m, 1, () => { for (const s of [-1, 1]) for (const [u, y, r] of [[1.2, 3.95, 0.24], [1.35, 4.65, 0.3], [1.85, 4.1, 0.3], [2.15, 4.6, 0.22], [1, 5.2, 0.16]] as const) m.ring(c + s * u, y, r, 0.09, 0.03, 0.05, BLUE) })
  closer(m, 2, () => { for (const y of [1.27, 2.3]) for (const [a, b] of [[0.3, c - 1.4], [c + 1.4, l - 0.3]] as const) m.box(a, b, y, y + 0.03, 0, 0.01, FOOT) })
  // The coping, and the cross on its point.
  for (const [ua, ub, ya, yb] of [[-0.05, c, SIDE, TOP], [c, l + 0.05, TOP, SIDE]] as const) { m.quad([ua, ya - 0.02, 0.1], [ub, yb - 0.02, 0.1], [ub, yb + 0.1, 0.1], [ua, ya + 0.1, 0.1], STONE); m.quad([ua, ya + 0.1, 0.1], [ub, yb + 0.1, 0.1], [ub, yb + 0.1, -0.3], [ua, ya + 0.1, -0.3], STONE) }
  m.box(c - 0.06, c + 0.06, TOP, 8, -0.16, -0.04, IRON)
  m.box(c - 0.64, c + 0.64, 7.38, 7.5, -0.16, -0.04, IRON)
  l = f.stand(m, 'back', 0, W, -0.3, 0)
  curtain(m, [[0, SIDE], [c, TOP], [l, SIDE]], 3.6, 0, OCHRE)
  for (const side of ['left', 'right'] as const) { l = f.stand(m, side, 0, W, -3.95, 0); m.panel(0, l, 0, 3.75, 0, OCHRE); m.quad(...(side === 'left' ? [[l - 0.3, 3.75, 0], [l, 3.75, 0], [l, SIDE, 0], [l - 0.3, SIDE, 0]] as const : [[0, 3.75, 0], [0.3, 3.75, 0], [0.3, SIDE, 0], [0, SIDE, 0]] as const), OCHRE); foot(m, 0, l, FOOT, 0.5) }
  m.weather = null
  f.gabledAcross(m, 0, W, -4.2, -0.3, 3.75, 5, TILE, 0.15)
}

/** The yard to the north of the chapel, from end to end. */
const W2 = [7.6, 17.2] as const

/** To the south, the rooms with their terrace, and the house under its one tiled roof. */
function rooms(m: Mason, f: Frame): void {
  m.flood = { colour: [1, 0.8, 0.58], from: [0], reach: 4 }
  let l = f.stand(m, 'front', -9.1, 0, -9.9, -4)
  lit(m, l, [0], [3.66], 4, 5)
  pierced(m, 0, l, 0, 3.66, 0, OCHRE, [{ u: 1.4, w: 1.2 }, { u: 3.3, w: 0.6 }, { u: 6.2, w: 1.7 }], [{ y0: 1.3, y1: 2.35 }], 0.15, (i) => (i === 2 ? LAMPLIT : VOID))
  closer(m, 2, () => { for (const [u, w] of [[1.4, 1.4], [3.3, 0.8], [6.2, 1.9]] as const) for (let x = u - w / 2; x <= u + w / 2; x += 0.16) m.box(x, x + 0.03, 1.2, 2.45, 0.05, 0.08, RED) })
  foot(m, 0, l, FOOT, 0.4)
  l = f.stand(m, 'back', -9.1, 0, -4.25, -4)
  m.panel(0, l, 3.2, 3.66, 0, OCHRE)
  m.box(-0.05, l, 3.66, 3.72, 0, 0.25, STONE)
  // To the north of the chapel, a yard under a flat roof.
  l = f.stand(m, 'front', W2[0], W2[1], -9.8, -4)
  m.panel(0, l, 0, 3.6, 0, OCHRE)
  foot(m, 0, l, FOOT, 0.5)
  l = f.stand(m, 'right', W2[0], W2[1], -9.8, -4)
  m.panel(0, l, 0, 3.6, 0, OCHRE)
  m.weather = null
  f.slope(m, [[-9.1, 3.3, -9.6], [0.6, 3.3, -9.6], [0.6, 3.3, -4.2], [-9.1, 3.3, -4.2]], ROOF)
  f.slope(m, [[0, 3.4, -8.2], [W2[0], 3.4, -8.2], [W2[0], 3.4, -3.8], [0, 3.4, -3.8]], ROOF)
  f.slope(m, [[W2[0], 3.6, -9.8], [W2[1], 3.6, -9.8], [W2[1], 3.6, -4], [W2[0], 3.6, -4]], ROOF)
  for (const u of [-7.6, -5.8]) { f.block(m, u - 0.45, u + 0.45, -5, -4.5, 3.3, 4.5, PALE); f.slope(m, [[u - 0.45, 4.5, -5], [u + 0.45, 4.5, -5], [u + 0.45, 4.5, -4.5], [u - 0.45, 4.5, -4.5]], PALE) }
  house(m, f)
}

function house(m: Mason, f: Frame): void {
  const S = -29.1, JOG = -15.8, N = -9.1, EAST_SIDE = -4, TOP = 4.2, HIP = 5.5, MID = -9
  m.flood = { colour: [1, 0.8, 0.58], from: [0], reach: 4.5 }
  let l = f.stand(m, 'front', S, N, -14, EAST_SIDE)
  lit(m, l, [0], [3.2, 9.6, 16.4], 4, 5)
  pierced(m, 0, l, 0, TOP, 0, OCHRE, [3.2, 9.6, 16.4].map((u) => ({ u, w: 2.3 })), [{ y0: 1.2, y1: 2.6 }], 0.15, (i) => (i === 1 ? LAMPLIT : VOID))
  closer(m, 2, () => { for (const u of [3.2, 9.6, 16.4]) for (let x = u - 1.25; x <= u + 1.25; x += 0.17) m.box(x, x + 0.03, 1.1, 2.7, 0.05, 0.08, RED) })
  foot(m, 0, l, FOOT, 0.4)
  l = f.stand(m, 'left', S, JOG, -14, EAST_SIDE)
  curtain(m, [[0, TOP], [MID + 14, HIP], [l, TOP]], 0, 0, OCHRE)
  foot(m, 0, l, FOOT, 0.4)
  for (const u of [2.4, 7.3]) m.panel(u - 0.7, u + 0.7, 1.3, 2.5, 0.03, u > 5 ? LAMPLIT : VOID)
  l = f.stand(m, 'back', S, JOG, -14, EAST_SIDE)
  m.panel(0, l, 0, TOP, 0, OCHRE)
  foot(m, 0, l, FOOT, 0.4)
  for (const u of [3, 7, 11]) m.panel(u - 0.6, u + 0.6, 1.3, 2.5, 0.03, VOID)
  // The narrow half goes on under the slope to the street only, and ends in a wall.
  l = f.stand(m, 'right', S, JOG, -14, -9.9)
  m.quad([0, 0, 0], [l, 0, 0], [l, TOP, 0], [0, HIP - 0.25, 0], OCHRE)
  l = f.stand(m, 'back', JOG, N, -9.9, EAST_SIDE)
  m.panel(0, l, 0, HIP, 0, OCHRE)
  foot(m, 0, l, FOOT, 0.4)
  l = f.stand(m, 'right', JOG, N, -9.9, EAST_SIDE)
  m.quad([0, 3, 0], [l, 3, 0], [l, HIP, 0], [0, TOP, 0], OCHRE)
  m.weather = null
  const o = 0.55, drop = o * 0.26
  f.slope(m, [[S - 0.4, TOP - drop, EAST_SIDE + o], [N + 0.2, TOP - drop, EAST_SIDE + o], [N + 0.2, HIP, MID], [S - 0.4, HIP, MID]], TILE)
  f.slope(m, [[S - 0.4, TOP - drop, -14 - o], [JOG + 0.2, TOP - drop, -14 - o], [JOG + 0.2, HIP, MID], [S - 0.4, HIP, MID]], TILE)
  f.slope(m, [[JOG, HIP - 0.25, -10.1], [N + 0.2, HIP - 0.25, -10.1], [N + 0.2, HIP, MID], [JOG, HIP, MID]], TILE)
  closer(m, 1, () => f.comb(m, [S - 0.4, HIP, MID], [N + 0.2, HIP, MID], TILE))
  board(m, f, [S - 0.4, TOP - drop, EAST_SIDE + o], [N + 0.2, TOP - drop, EAST_SIDE + o], RED)
  board(m, f, [N + 0.2, TOP - drop, EAST_SIDE + o], [N + 0.2, HIP, MID], RED)
  board(m, f, [S - 0.4, TOP - drop, EAST_SIDE + o], [S - 0.4, HIP, MID], RED)
  board(m, f, [S - 0.4, TOP - drop, -14 - o], [S - 0.4, HIP, MID], RED)
  board(m, f, [S - 0.4, TOP - drop, -14 - o], [JOG + 0.2, TOP - drop, -14 - o], RED)
}

/** In the garden, what they have for a belfry: a frame of concrete bars that ends in a cross. The aerial photograph does not tell it apart: it is put on the paved square beside the church, where it fits. */
function belfry(m: Mason): void {
  m.at([-1265.6, -1039.4], [-1261.8, -1036])
  const bar = (ax: number, ay: number, bx: number, by: number): void => {
    const l = Math.hypot(bx - ax, by - ay), x = (-(by - ay) / l) * 0.15, y = ((bx - ax) / l) * 0.15
    m.quad([ax - x, ay - y, 0.15], [bx - x, by - y, 0.15], [bx + x, by + y, 0.15], [ax + x, ay + y, 0.15], CONCRETE)
    m.quad([bx - x, by - y, -0.15], [ax - x, ay - y, -0.15], [ax + x, ay + y, -0.15], [bx + x, by + y, -0.15], CONCRETE)
    m.quad([ax + x, ay + y, 0.15], [bx + x, by + y, 0.15], [bx + x, by + y, -0.15], [ax + x, ay + y, -0.15], CONCRETE, 0.5, 0.8)
    m.quad([bx - x, by - y, 0.15], [ax - x, ay - y, 0.15], [ax - x, ay - y, -0.15], [bx - x, by - y, -0.15], CONCRETE, 0.5, 0.7)
  }
  m.flood = { colour: [1, 0.82, 0.6], from: [0], reach: 9 }
  bar(5, 0, 5, 9.6)
  bar(5.75, 8.9, 4.25, 8.9)
  bar(3.95, 0, 3.95, 7.4)
  bar(4.1, 7.3, 3.05, 7.3)
  bar(3.15, 7.4, 2.05, 0)
  bar(5, 5.4, 0.6, 5.4)
  bar(0.65, 5.5, 0.1, 4.95)
  bar(0.15, 5.05, 0.15, 0)
}

export function basilio(m: Mason): void {
  const f = new Frame([-1236.6, -1053], [-1239, -1060.2])
  tent(m, f)
  crown(m, f)
  gable(m, f)
  chapel(m, f)
  rooms(m, f)
  // The panels on the slope that looks south.
  f.slope(m, [[-5.4, 5.7, -15], [-5.4, 5.7, -12.6], [-2.2, 6.55, -12.6], [-2.2, 6.55, -15]], GLASS, 0.5, 0.4)
  f.slope(m, [[-4.6, 5.85, -11.8], [-4.6, 5.45, -9.1], [-1.8, 6.1, -9.1], [-1.8, 6.5, -11.8]], GLASS, 0.5, 0.4)
  belfry(m)
  m.weather = null
}
