/**
 * The Ermita del Pilar: a white front under a pediment, with three coats of arms, a
 * bell gable of two arches over its east corner, and behind it a nave of brick with
 * a row of arched windows that rises over a crumbling wall of rammed earth. The plan
 * is the cadastre's; heights and openings of the front and of the east side were
 * undone from the perspective of two photographs in Commons. The slopes of the roof
 * are where the aerial photograph of the IGN shows them. Guesses: how high the ridge
 * goes, that no photograph shows, the west wall, and the two floors of the pieces beside and behind it, that are the cadastre's.
 */
import { flat, foot } from './barrioKit'
import { LAMPLIT, lit, spandrels } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, curtain, Frame, type Local } from './santoDomingoKit'

const LIME = paint(0xc6beb0, 'plaster'), TRIM = paint(0xb5ab99, 'plaster'), FOOT = paint(0x4b4e52, 'plaster'), TILE = paint(0x9c6a4c, 'tile'), DARK = paint(0x6f594b, 'tile')
const BRICK = paint(0xa28360, 'plaster'), PALE = paint(0xb59a77, 'plaster'), EARTH = paint(0x86694b, 'plaster'), MUD = paint(0x75593f, 'plaster'), CARVED = paint(0x7d6550, 'plaster'), VOID = paint(0x100e0c, 'plaster')
const DOOR = paint(0x33231a, 'wood'), IRON = paint(0x23221f, 'plaster'), MARBLE = paint(0x9a9a98, 'plaster'), BRONZE = paint(0x3f4438, 'plaster'), RED = paint(0x84564a, 'plaster'), GREY = paint(0x77736c, 'plaster')

const F = new Frame([-634.7, -28.8], [-624.4, -29.3]), W = 10.31, MID = 5.2
/** The east side leans away from the square, and everything on it is told by how far from the corner it is. */
const E: Point = [-0.2497, -0.9683], LONG = 18.6
const LOW = [4.65, 5.33] as const, HIGH = [9.97, 10.42] as const, PEAK = 13.22, EAVES = 10.3, RIDGE = 12.1, ROWS = 8.73
/** Where the bell gable ends and the brick begins. */
const BRICKS = 3.84
const along = (t: number, out = 0): Point => F.at(W + E[0] * t - E[1] * out, E[1] * t + E[0] * out)
const east = (m: Mason, t0: number, t1: number, out = 0): number => m.at(along(t0, out), along(t1, out))
/** Where the ridge and the two eaves are, at each distance from the square. */
const ridge = (d: number): number => 5.23 + 0.1692 * (d + 0.45), right = (d: number): number => W + 0.258 * d, left = (d: number): number => 0.23 + 0.2066 * (d + 0.69)

function front(m: Mason): void {
  m.flood = { colour: [1, 0.86, 0.64], from: [0, 5.3], reach: 6 }
  const l = F.stand(m, 'front', 0, W, 0, 0)
  lit(m, l, [0, LOW[1]], [LOW[0], HIGH[0]], 3, 5)
  const door = [4.24, 6.07] as const
  m.panel(0, door[0], 0, LOW[0], 0, LIME)
  m.panel(door[1], W, 0, LOW[0], 0, LIME)
  m.panel(...door, 3.95, LOW[0], 0, LIME)
  m.panel(...door, 0, 3.95, -0.6, DOOR, 0.35)
  closer(m, 1, () => {
    m.quad([door[0], 0, 0], [door[0], 0, -0.6], [door[0], 3.95, -0.6], [door[0], 3.95, 0], LIME, 0.5, 0.7)
    m.quad([door[1], 0, -0.6], [door[1], 0, 0], [door[1], 3.95, 0], [door[1], 3.95, -0.6], LIME, 0.5, 0.7)
    for (const [a, b] of [[door[0] - 0.26, door[0]], [door[1], door[1] + 0.26]] as const) m.box(a, b, 0.5, 4.1, 0, 0.07, TRIM)
    m.box(door[0] - 0.4, door[1] + 0.4, 4.1, 4.24, 0, 0.2, TRIM)
    for (const u of [3.62, 6.7]) { m.box(u - 0.19, u + 0.19, 4.2, LOW[0], 0, 0.36, TRIM); m.box(u - 0.17, u + 0.17, 3.72, 4.2, 0, 0.2, TRIM) }
    for (const [a, b] of [[1.75, 3.15], [7.2, 8.6]] as const) { m.box(a, b, 3.2, 3.95, 0, 0.05, TRIM); m.panel(a + 0.06, b - 0.06, 3.26, 3.89, 0.06, MARBLE) }
  })
  m.panel(0, W, LOW[1], HIGH[0], 0, LIME)
  foot(m, 0, door[0], FOOT, 0.75)
  foot(m, door[1], W, FOOT, 0.75)
  for (const [y0, y1, out] of [[...LOW, 0.4], [...HIGH, 0.36]] as const) {
    m.mould(-0.1, W + 0.1, y0, [[0, 0], [out * 0.35, 0.12], [out * 0.5, (y1 - y0) * 0.55], [out, y1 - y0 - 0.14], [out, y1 - y0], [0, y1 - y0 + 0.02]], TRIM, 0, 2)
    // The three bays of the middle stand a hand forward.
    closer(m, 1, () => m.box(1.57, 8.79, y0 + 0.1, y1, 0, out + 0.08, TRIM))
  }
  // The window over the coats of arms, half a circle on its own cornice.
  const bow = (r: number, n: number): Point[] => Array.from({ length: n + 1 }, (_, i): Point => { const a = (i / n) * Math.PI; return [MID + Math.cos(a) * r, 8.42 + Math.sin(a) * r * 1.05] })
  m.figure([bow(0.78, 10)], 0.04, LAMPLIT)
  closer(m, 1, () => { m.arch(MID, 8.42, 0.78, 0.82, 0.3, 0, 0.09, TRIM, 10); m.box(3.94, 6.46, 8.2, 8.4, 0, 0.27, TRIM) })
  for (const [a, b, y0, y1] of [[4.37, 5.97, 5.75, 7.83], [1.93, 3.32, 5.9, 7.55], [7.02, 8.41, 5.9, 7.55]] as const) {
    m.panel(a, b, y0, y1, 0.05, TRIM)
    m.panel(a + 0.2, b - 0.2, y0 + 0.2, y1 - 0.2, 0.07, CARVED, 0.4)
    closer(m, 1, () => m.arms((a + b) / 2, y0 + 0.34, (b - a) * 0.6, (y1 - y0) * 0.62, 0.08, CARVED))
  }
  closer(m, 1, () => {
    for (const u of [2.62, 7.62]) { m.panel(u - 0.52, u + 0.52, 8.55, 9.4, 0.02, TRIM, 0.4, 0.8); m.box(u - 0.36, u + 0.36, 8.82, 8.95, 0.02, 0.1, LIME); for (const s of [-0.36, 0.36]) m.box(u + s - 0.06, u + s + 0.06, 8.68, 9.12, 0.02, 0.1, LIME) }
    for (const u of [3.75, 6.6]) m.turned(u, 0, LOW[1], [[0.24, 0], [0.24, 0.75], [0.16, 0.8], [0.2, 0.95], [0.1, 1.25], [0.17, 1.38], [0, 1.62]], TRIM, 6)
    m.box(0.35, 1.28, 5.42, 6.75, 0, 0.04, VOID)
  })
  // The pediment, with a round window that lights the choir.
  m.flood = { colour: [1, 0.86, 0.64], from: [HIGH[1]], reach: 4 }
  m.weather = null
  const y = HIGH[1]
  curtain(m, [[0, y], [MID, PEAK], [W, y]], y - 0.02, 0, LIME)
  m.disc(MID, 11.54, 0.56, 0.04, TRIM, 0.5, 14)
  m.disc(MID, 11.54, 0.37, 0.06, LAMPLIT, 0.5, 12)
  F.stand(m, 'back', 0, W, -0.55, 0)
  curtain(m, [[0, y], [W - MID, PEAK], [W, y]], 9, 0, LIME)
  for (const [a, b] of [[-0.1, MID], [W + 0.1, MID]] as const) F.slope(m, [[a, y + 0.1, -0.6], [a, y + 0.1, 0.34], [b, PEAK + 0.12, 0.34], [b, PEAK + 0.12, -0.6]], TRIM)
  F.stand(m, 'front', 0, W, 0, 0)
  for (const [ua, ya, ub, yb] of [[-0.1, y + 0.1, MID, PEAK + 0.12], [MID, PEAK + 0.12, W + 0.1, y + 0.1]] as const) {
    m.quad([ua, ya - 0.34, 0.34], [ub, yb - 0.36, 0.34], [ub, yb, 0.34], [ua, ya, 0.34], TRIM)
    m.quad([ua, ya - 0.34, 0], [ub, yb - 0.36, 0], [ub, yb - 0.36, 0.34], [ua, ya - 0.34, 0.34], TRIM, 0.5, 0.65)
  }
  m.box(MID - 0.04, MID + 0.04, PEAK, PEAK + 1.05, -0.1, -0.03, IRON)
  m.box(MID - 0.32, MID + 0.32, PEAK + 0.66, PEAK + 0.73, -0.1, -0.03, IRON)
}

/** The bell gable, that stands on the east wall right behind the corner. */
function bells(m: Mason): void {
  const [a, b] = [1.01, BRICKS] as const, arches = [[1.28, 2.17], [2.58, 3.37]] as const, thick = 0.62, sill = 9.68, crown = 11.1
  m.flood = { colour: [1, 0.86, 0.64], from: [ROWS], reach: 4 }
  m.weather = null
  // Its two faces: the second is what the nave sees.
  for (const face of [0, 1]) {
    if (face) m.at(along(b, -thick), along(a, -thick))
    else east(m, a, b)
    const l = b - a, holes = face ? arches.map(([p, q]) => [b - q, b - p] as const).reverse() : arches.map(([p, q]) => [p - a, q - a] as const)
    m.panel(0, l, face ? EAVES - 0.4 : HIGH[0] - 1.4, sill, 0, LIME)
    m.panel(0, l, crown, 11.5, 0, LIME)
    let from = 0
    for (const [p, q] of holes) {
      m.panel(from, p, sill, crown, 0, LIME)
      spandrels(m, (p + q) / 2, q - p, crown, (q - p) / 2, 0, thick, LIME, 8)
      m.quad([p, sill, 0], [p, sill, -thick], [p, crown, -thick], [p, crown, 0], LIME, 0.5, 0.7)
      m.quad([q, sill, -thick], [q, sill, 0], [q, crown, 0], [q, crown, -thick], LIME, 0.5, 0.7)
      from = q
    }
    m.panel(from, l, sill, crown, 0, LIME)
    curtain(m, [[0, 11.86], [l * 0.18, 11.9], [l / 2, 12.17], [l * 0.82, 11.9], [l, 11.86]], 11.5, 0, LIME)
    closer(m, 1, () => { m.box(-0.05, l + 0.05, 11.42, 11.54, 0, 0.09, TRIM); if (!face) for (const y of [8.28, 8.64]) m.box(0, l, y - 0.09, y, 0, 0.09, TRIM) })
  }
  for (const t of [a, b]) { const [p, q] = [along(t, t === a ? 0 : -thick), along(t, t === a ? -thick : 0)]; const l = m.at(q, p); m.panel(0, l, EAVES - 0.4, 11.86, 0, LIME) }
  east(m, a, b)
  const top: readonly Point[] = [[0, 11.86], [0.51, 11.9], [1.415, 12.17], [2.32, 11.9], [b - a, 11.86]]
  for (let i = 0; i < 4; i += 1) { const [p, q] = [top[i]!, top[i + 1]!]; m.quad([p[0], p[1], 0.04], [q[0], q[1], 0.04], [q[0], q[1], -thick - 0.04], [p[0], p[1], -thick - 0.04], TRIM) }
  for (const u of [0.16, b - a - 0.16]) { m.block(u - 0.17, u + 0.17, 11.8, 12.08, -thick / 2 - 0.2, -thick / 2 + 0.2, LIME); m.turned(u, -thick / 2, 12.06, [[0.1, 0], [0.19, 0.12], [0.19, 0.24], [0, 0.4]], LIME, 7) }
  for (const [p, q] of arches) { m.box((p + q) / 2 - a - 0.42, (p + q) / 2 - a + 0.42, 10.72, 10.8, -0.36, -0.28, DOOR); m.turned((p + q) / 2 - a, -0.32, 10.02, [[0.32, 0], [0.26, 0.12], [0.18, 0.5], [0, 0.7]], BRONZE, 8) }
  m.box(1.4, 1.44, 12.1, 13.3, -0.32, -0.28, IRON)
}

/** The east side: white wall, the door of the street in its ring of brick, and over it the clerestory. */
function side(m: Mason): void {
  m.flood = { colour: [1, 0.82, 0.56], from: [0], reach: 6 }
  const l = east(m, 0, LONG), door = [2.95, 4.75] as const
  lit(m, l, [0], [7.7], 4, 5)
  m.panel(0, door[0], 0, 5, 0, LIME)
  m.panel(...door, 0, 5, -0.5, DOOR, 0.35)
  m.panel(door[1], LONG, 0, 5, 0, LIME)
  spandrels(m, 3.85, 1.8, 5, 1.0, 0, 0.5, LIME, 8)
  closer(m, 1, () => {
    for (const [u, s] of [[door[0], 1], [door[1], -1]] as const) m.quad(...(s > 0 ? [[u, 0, 0], [u, 0, -0.5], [u, 5, -0.5], [u, 5, 0]] : [[u, 0, -0.5], [u, 0, 0], [u, 5, 0], [u, 5, -0.5]]) as [Local, Local, Local, Local], LIME, 0.5, 0.65)
    m.arch(3.85, 4, 0.9, 0.95, 0.3, 0, 0.05, PALE, 10)
    for (const [a, b] of [[door[0] - 0.3, door[0]], [door[1], door[1] + 0.3]] as const) m.box(a, b, 0.5, 4, 0, 0.05, PALE)
    for (const k of [0, 1, 2]) m.box(door[0] - 0.5 - k * 0.25, door[1] + 0.3 + k * 0.1, 0, 0.5 - k * 0.17, 0, 0.35 + k * 0.32, GREY)
  })
  foot(m, 0, door[0], FOOT, 0.75)
  m.panel(0, LONG, 5, ROWS, 0, LIME)
  m.panel(0, 1.01, ROWS, HIGH[0], 0, LIME)
  m.box(0, 1.01, HIGH[0], HIGH[1], 0, 0.3, TRIM)
  m.box(-0.2, 0.75, LOW[0], LOW[1], 0, 0.36, TRIM)
  // The little eaves that begin where the bell gable ends.
  m.quad([3.84, 7.62, 0.42], [6.1, 7.62, 0.42], [6.1, 7.94, 0], [3.84, 7.94, 0], DARK)
  m.quad([3.84, 7.55, 0], [6.1, 7.55, 0], [6.1, 7.62, 0.42], [3.84, 7.62, 0.42], PALE, 0.5, 0.5)
  // The clerestory: seven arches, between two courses of brick.
  m.weather = null
  m.flood = { colour: [0.72, 0.62, 0.48], from: [ROWS], reach: 3 }
  m.panel(BRICKS, LONG, ROWS, EAVES, 0, BRICK)
  for (let k = 0; k < 7; k += 1) {
    const u = 5.52 + k * 1.69
    m.panel(u - 0.36, u + 0.36, ROWS + 0.12, 9.55, 0.03, k % 3 === 1 ? LAMPLIT : VOID)
    closer(m, 1, () => { m.disc(u, 9.55, 0.36, 0.032, k % 3 === 1 ? LAMPLIT : VOID, 0.5, 12); m.arch(u, 9.55, 0.36, 0.36, 0.2, 0, 0.05, PALE, 6) })
  }
  closer(m, 1, () => { m.box(BRICKS, LONG, ROWS - 0.1, ROWS, 0, 0.12, PALE); m.box(BRICKS, LONG, 9.98, 10.1, 0, 0.12, PALE); m.box(BRICKS, LONG, 10.1, EAVES, 0, 0.24, PALE) })
}

/** What leans on the nave from the street: two white buttresses like closets, and the old wall of earth under its row of tiles. */
function street(m: Mason): void {
  m.flood = { colour: [0.72, 0.62, 0.48], from: [0], reach: 5 }
  const lean = (t0: number, t1: number, out: number, y: number, p: typeof LIME, cap: typeof TILE, drop: number): void => {
    let n = east(m, t0, t1, out)
    lit(m, n, [0], [y], 4, 5)
    m.panel(0, n, 0, y, 0, p)
    n = m.at(along(t0), along(t0, out))
    m.panel(0, n, 0, y, 0, p)
    n = m.at(along(t1, out), along(t1))
    m.panel(0, n, 0, y, 0, p)
    m.weather = null
    east(m, t0, t1, out)
    m.quad([-0.08, y - drop * 0.3, 0.2], [t1 - t0 + 0.08, y - drop * 0.3, 0.2], [t1 - t0 + 0.08, y + drop, -out], [-0.08, y + drop, -out], cap)
  }
  lean(11.3, 13.5, 0.95, 8.45, LIME, DARK, 0.12)
  lean(17.2, LONG, 0.95, 8.1, LIME, DARK, 0.12)
  for (const [t0, t1, y] of [[6.15, 11.4, 6.05], [11.4, 13.6, 5.3], [13.6, LONG + 0.4, 4.9]] as const) {
    lean(t0, t1, 1.2, y, EARTH, TILE, 0.4)
    east(m, t0, t1, 1.2)
    // The middle stretch was mended with brick.
    if (y === 5.3) closer(m, 1, () => m.panel(0.2, 1.3, 0.8, y - 0.2, 0.02, BRICK, 0.4, 0.8))
    foot(m, 0, t1 - t0, MUD, 0.8)
  }
}

function nave(m: Mason): void {
  const near = -0.5, far = -18
  m.flood = { colour: [0.9, 0.74, 0.52], from: [0], reach: 5 }
  let l = m.at(F.at(left(far), far), F.at(left(near), near))
  lit(m, l, [0], [9.6], 5, 5)
  m.panel(0, l, 0, 9.95, 0, LIME)
  foot(m, 0, l, FOOT, 0.8)
  l = m.at(F.at(right(far), far), F.at(left(far), far))
  const mid = right(far) - ridge(far)
  curtain(m, [[0, EAVES], [mid, RIDGE], [l, 9.95]], 0, 0, LIME)
  m.weather = null
  const over = 0.4
  // Beside the bell gable the tiles stop at its back.
  const past = E[1] * BRICKS, pitch = (RIDGE - EAVES + 0.1) / (right(past) + over - ridge(past)), lift = 1.02 * pitch
  F.slope(m, [[right(far) + over, EAVES - 0.1, far - 0.3], [right(past) + over, EAVES - 0.1, past], [ridge(past), RIDGE, past], [ridge(far), RIDGE, far - 0.3]], TILE)
  F.slope(m, [[right(past) - 0.62, EAVES - 0.1 + lift, past], [right(near) - 0.62, EAVES - 0.1 + lift, near], [ridge(near), RIDGE, near], [ridge(past), RIDGE, past]], TILE)
  F.slope(m, [[left(far) - over, 9.83, far - 0.3], [left(near) - over, 9.83, near], [ridge(near), RIDGE, near], [ridge(far), RIDGE, far - 0.3]], DARK)
  closer(m, 1, () => F.comb(m, [ridge(far), RIDGE, far - 0.3], [ridge(near), RIDGE, near], TILE))
  // What the cadastre gives two floors, on its west side and behind it, against the houses next door.
  const inner = F.at(left(far), far), turn: Point = [-640.9, -46.1]
  for (const [ring, roof] of [
    [[[-634.7, -28.95], [-635.9, -32.6], [-637.1, -37.2], [-637.9, -37.6], [-640, -43.6], turn, inner, F.at(left(near), near)], RED],
    [[turn, [-641.5, -47.9], [-640.8, -48.2], [-641.8, -50.6], [-637.5, -51.9], [-637.1, -51.2], [-631.5, -52.7], [-630.9, -51.5], [-629.2, -47.9], F.at(right(far), far), inner], GREY],
  ] as const) {
    m.flood = { colour: [0.9, 0.74, 0.52], from: [0], reach: 5 }
    flat(m, ring, 0, 7.6, LIME, roof, 0.35, (l) => { if (l > 2) foot(m, 0, l, FOOT, 0.7, 0, 0.3) })
  }
  m.weather = null
}

export function pilar(m: Mason): void {
  front(m)
  side(m)
  bells(m)
  street(m)
  nave(m)
  m.at([0, 0], [1, 0])
}
