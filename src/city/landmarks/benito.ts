/**
 * San Benito: a hall of pale brick under roofs that rest on trusses, a second one
 * across it, gabled in red, and out of that a tower that ends in a house of
 * translucent sheet with the bells in it.
 * The plan is the cadastre's. Heights are counted in courses of brick, six
 * centimetres each, on three photographs of Commons, and carried up to the sheet by
 * their perspective: half a metre off on the brick, one metre at the very top. The
 * rooms to the west have only been seen from the street, so theirs is a guess.
 */
import { foot, MILK } from './barrioKit'
import { LAMPLIT, lit, pierced } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, curtain, Frame, type Local } from './santoDomingoKit'

const BRICK = paint(0xb49b86, 'brick'), DARK = paint(0x84705f, 'brick'), FOOT = paint(0x6b5b4e, 'brick'), STEEL = paint(0x7a4335, 'plaster'), RED = paint(0x7f2d30, 'plaster')
const TILE = paint(0xb0937a, 'tile'), CLAY = paint(0xa85f48, 'tile'), SHEET = paint(0x463d25, 'glow'), BAR = paint(0xb9b49c, 'metal'), CONCRETE = paint(0xb4b3ad, 'plaster')
const NAVY = paint(0x2a3350, 'plaster'), WHITE = paint(0xc9ccd2, 'plaster'), MESH = paint(0x33353f, 'plaster'), VOID = paint(0x0e0b0a, 'plaster'), WOOD = paint(0x8a5a30, 'wood'), FLAT = paint(0x9b9c98, 'plaster'), BRONZE = paint(0x3a2f26, 'metal')

/** The hall across: from the street behind to the square, with its ridge near the square. */
const S = 49.8, N = 63.7, WEST = -27.4, EAST = 8.1, RIDGE: Point = [2, 21.5], PITCH = 0.562
const over = (d: number): number => RIDGE[1] - Math.abs(d - RIDGE[0]) * PITCH
/** The nave, its side aisle and its porch. */
const NAVE = [-15.4, 0.5] as const, FROM = 19.6, EAVES = 13.8, TOP = 16.5, SILL = 9.5, AISLE = 7, PORCH = 10.6, LOW = 7.8
const MID = (NAVE[0] + NAVE[1]) / 2

/** A member of a truss, laid flat against what is behind it. */
function member(m: Mason, [ua, ya]: Point, [ub, yb]: Point, d: number, half = 0.11): void {
  const l = Math.hypot(ub - ua, yb - ya), x = (-(yb - ya) / l) * half, y = ((ub - ua) / l) * half, flip = x * (yb - ya) - y * (ub - ua) > 0
  const q: [Local, Local, Local, Local] = [[ua - x, ya - y, d], [ub - x, yb - y, d], [ub + x, yb + y, d], [ua + x, ya + y, d]]
  if (flip) m.quad(q[3], q[2], q[1], q[0], STEEL)
  else m.quad(...q, STEEL)
}

/** Along a wall, between the two lines of a truss: its screen, its posts and its diagonals. */
function truss(m: Mason, low: readonly Point[], high: (u: number) => number, d: number, screen: (() => void) | null, posts: readonly number[]): void {
  const foot = (u: number): number => { for (let i = 0; i + 1 < low.length; i += 1) { const [a, b] = [low[i]!, low[i + 1]!]; if (u <= b[0]) return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]) } return low[low.length - 1]![1] }
  screen?.()
  for (let i = 0; i + 1 < low.length; i += 1) member(m, low[i]!, low[i + 1]!, d + 0.12, 0.16)
  posts.forEach((u, i) => {
    member(m, [u, foot(u)], [u, high(u) - 0.2], d + 0.14)
    const next = posts[i + 1]
    if (next !== undefined) closer(m, 1, () => (i % 2 ? member(m, [u, high(u) - 0.3], [next, foot(next)], d + 0.13, 0.09) : member(m, [u, foot(u)], [next, high(next) - 0.3], d + 0.13, 0.09)))
  })
}

/** What the roofs hang over: the edge of the slab they are laid on. */
function verge(m: Mason, line: readonly Point[], d: number): void {
  for (let i = 0; i + 1 < line.length; i += 1) { const [[ua, ya], [ub, yb]] = [line[i]!, line[i + 1]!]; m.quad([ua, ya - 0.45, d], [ub, yb - 0.45, d], [ub, yb, d], [ua, ya, d], CONCRETE); m.quad([ua, ya - 0.45, d - 0.8], [ub, yb - 0.45, d - 0.8], [ub, yb - 0.45, d], [ua, ya - 0.45, d], STEEL, 0.5, 0.6) }
}

function hall(m: Mason, f: Frame): void {
  m.flood = { colour: [1, 0.78, 0.55], from: [0, SILL], reach: 6 }
  // To the south, over the nave: all red.
  let l = f.stand(m, 'left', S, N, WEST, EAST)
  const at = (d: number): number => d - WEST
  for (const [d0, d1] of [[WEST, NAVE[0]], [NAVE[0], MID], [MID, NAVE[1]], [NAVE[1], RIDGE[0]], [RIDGE[0], EAST]] as const) m.quad([at(d0), 3.5, 0], [at(d1), 3.5, 0], [at(d1), over(d1) - 0.1, 0], [at(d0), over(d0) - 0.1, 0], RED)
  // The square: a wall of brick with one door, and a deep square window high up.
  l = f.stand(m, 'front', S, 56.7, WEST, EAST)
  lit(m, l, [0, SILL], [17.4], 3.5, 5)
  pierced(m, 0, l, 0, over(EAST), 0, BRICK, [{ u: 3.1, w: 0.95 }], [{ y0: 9.6, y1: 11.9 }], 0.6, () => VOID)
  m.panel(3.5, 5.8, 0.05, 2.5, 0.05, CONCRETE)
  foot(m, 0, l, FOOT, 0.7)
  verge(m, [[-0.4, over(EAST + 0.5) + 0.35], [l, over(EAST + 0.5) + 0.35]], 0.5)
  // The street behind, where the roof comes down to one storey.
  l = f.stand(m, 'back', S, N, WEST, EAST)
  lit(m, l, [0], [4.6], 4, 5)
  pierced(m, 0, l, 0, over(WEST) - 0.1, 0, BRICK, [2.6, 9.8].map((u) => ({ u, w: 1.9 })), [{ y0: 1.5, y1: 3 }], 0.3, (i) => (i ? VOID : LAMPLIT))
  m.panel(5.6, 6.7, 0.05, 2.4, 0.04, WOOD)
  foot(m, 0, l, FOOT, 0.7)
  // To the north, under the long slope: brick up to the truss, and over it a screen painted like a drystone wall.
  l = f.stand(m, 'right', S, N, WEST, EAST)
  const u = (d: number): number => EAST - d, high = (x: number): number => over(EAST - x) - 0.1, chord: Point[] = [[u(0), 16.2], [u(-21.6), 3.95], [u(WEST), 4]]
  lit(m, l, [0, SILL], [], 4, 5)
  curtain(m, chord, 0, 0, BRICK)
  for (const [i, d] of [0.1, -12.5, -20.4].entries()) { const top = [15.9, 9, 4.5][i]!; m.panel(u(d), u(d) + 0.5, 0.35, top, 0.03, VOID) }
  foot(m, u(0), l, FOOT, 0.7)
  truss(m, chord, high, -0.25, () => {
    const cuts = [0, -5.4, -10.8, -16.2, -21.6, -24.5, WEST], low = (d: number): number => (d > -21.6 ? 16.2 + d * ((16.2 - 3.95) / 21.6) : 4)
    cuts.slice(1).forEach((b, i) => { const a = cuts[i]!; m.quad([u(a), low(a), -0.25], [u(b), low(b), -0.25], [u(b), high(u(b)), -0.25], [u(a), high(u(a)), -0.25], NAVY) })
    // Its courses, white and never quite level.
    const rows = 9
    for (let j = 0; j < rows; j += 1) cuts.slice(1).forEach((b, i) => {
      const a = cuts[i]!, y = (d: number, k: number): number => { const t = (j + 0.35 + 0.22 * Math.sin(d * 1.9 + j * 2.1)) / rows + k; return low(d) + (high(u(d)) - low(d)) * Math.min(1, t) }
      m.quad([u(a), y(a, 0), -0.22], [u(b), y(b, 0), -0.22], [u(b), y(b, 0.055), -0.22], [u(a), y(a, 0.055), -0.22], WHITE)
      closer(m, 1, () => { for (let k = 0; k < 5; k += 1) { const d = a + ((b - a) * (k + 0.3 + 0.5 * m.random())) / 5; m.quad([u(d), y(d, 0.05), -0.22], [u(d) + 0.13, y(d, 0.05), -0.22], [u(d) + 0.13, y(d, 0.115), -0.22], [u(d), y(d, 0.115), -0.22], WHITE) } })
    })
  }, [0.2, -3.6, -7.2, -10.8, -14.4, -18, -21.6, -24.5, -27.2].map(u))
  // An arched recess with two strips of glass brick, behind the canopy.
  const c = u(-6.3)
  for (const [r, d, p] of [[3.4, 0.02, DARK], [2.7, 0.04, BRICK], [2, 0.06, DARK]] as const) { m.panel(c - r, c + r, 0.1, 6, d, p); m.arch(c, 6, 0.01, 0.01, r, d - 0.02, d, p, 8) }
  for (const s of [-1, 1]) m.panel(c + s * 1.35 - 0.24, c + s * 1.35 + 0.24, 0.6, 5.6, 0.09, MILK)
  m.arch(c, 6, 1.1, 1.1, 0.48, 0.05, 0.09, MILK, 8)
  canopy(m, f)
  m.weather = null
  m.flood = { colour: [0.9, 0.68, 0.45], from: [0], reach: 5 }
  const [r, h] = RIDGE, a = S - 0.35, b = N + 0.7
  f.slope(m, [[a, over(WEST - 0.5), WEST - 0.5], [b, over(WEST - 0.5), WEST - 0.5], [b, over(0), 0], [a, over(0), 0]], TILE)
  f.slope(m, [[a, over(0), 0], [56.7, over(0), 0], [56.7, h, r], [a, h, r]], TILE)
  f.slope(m, [[a, over(EAST + 0.5), EAST + 0.5], [56.7, over(EAST + 0.5), EAST + 0.5], [56.7, h, r], [a, h, r]], TILE)
  l = f.stand(m, 'right', S, b, WEST, EAST)
  verge(m, [[u(0), over(0)], [u(WEST - 0.5), over(WEST - 0.5)]], 0)
  l = f.stand(m, 'left', a, N, WEST, EAST)
  verge(m, [[at(WEST - 0.5), over(WEST - 0.5)], [at(r), h], [at(EAST + 0.5), over(EAST + 0.5)]], 0)
}

/** The canopy on the north side: two short slopes on a truss, and four round columns. */
function canopy(m: Mason, f: Frame): void {
  const c = -8.4, half = 6.4, out = N + 3.6, eave = 11, top = 14.7
  const l = f.stand(m, 'right', N, out - 0.4, c - half, c + half), w = l / 2, high = (x: number): number => top - (Math.abs(x - w) * (top - eave)) / half - 0.15
  m.flood = { colour: [1, 0.78, 0.55], from: [0], reach: 9 }
  truss(m, [[0.3, 10.1], [w - 3, 8.2], [w, 11.2], [w + 3, 8.2], [l - 0.3, 10.1]], high, -0.4, null, [0.3, w - 3, w, w + 3, l - 0.3])
  verge(m, [[-0.2, eave], [w, top], [l + 0.2, eave]], 0.3)
  for (const d of [-3.3, -4.9, -11.9, -13.5]) {
    m.at(f.at(out - 1, d), f.at(out, d))
    m.turned(0, 0, 0, [[0.27, 0], [0.27, Math.abs(d - c) > 4 ? 10 : 8.2]], CONCRETE, 8)
    closer(m, 1, () => m.box(-0.5, 0.5, 0, 0.25, -0.5, 0.5, CONCRETE))
  }
  m.weather = null
  for (const s of [-1, 1]) f.slope(m, [[N - 0.2, eave, c + s * half], [out, eave, c + s * half], [out, top, c], [N - 0.2, top, c]], TILE)
}

/** The nave: two slopes on trusses whose screens stand over the aisle, and the low porch before it. */
function nave(m: Mason, f: Frame): void {
  const [d0, d1] = NAVE
  m.flood = { colour: [0.95, 0.72, 0.5], from: [0, SILL], reach: 5 }
  for (const side of ['front', 'back'] as const) {
    const l = f.stand(m, side, FROM, S, d0, d1), n = 8
    lit(m, l, [SILL], [EAVES], 4, 6)
    m.panel(0, l, side === 'front' ? AISLE : 4, SILL, 0, BRICK)
    truss(m, [[0, SILL], [l, SILL]], () => EAVES, -0.1, () => m.panel(0, l, SILL, EAVES, -0.1, MESH), Array.from({ length: n + 1 }, (_, i) => 0.1 + ((l - 0.2) * i) / n))
    verge(m, side === 'front' ? [[-0.5, EAVES + 0.1], [l, EAVES + 0.1]] : [[0, EAVES + 0.1], [l + 0.5, EAVES + 0.1]], 0.75)
  }
  let l = f.stand(m, 'left', FROM, S, d0, d1)
  m.panel(0, l, LOW, SILL, 0, BRICK)
  truss(m, [[0, SILL], [l, SILL]], (u) => TOP - (Math.abs(u - l / 2) * (TOP - EAVES)) / (l / 2), -0.1, () => { m.panel(0, l, SILL, EAVES, -0.1, MESH); m.quad([0, EAVES, -0.1], [l, EAVES, -0.1], [l / 2, TOP, -0.1], [l / 2, TOP, -0.1], MESH) }, [0.2, l / 4, l / 2, (l * 3) / 4, l - 0.2])
  // To the west it ends higher than the slope of the hall.
  l = f.stand(m, 'right', FROM, S, d0, d1)
  curtain(m, [[l / 2, TOP - 0.05], [l, EAVES]], 11, 0, BRICK)
  m.weather = null
  f.gabled(m, FROM - 0.6, S, d0, d1, EAVES, TOP, TILE, 0.8)
  l = f.stand(m, 'left', FROM - 0.6, S, d0 - 0.8, d1 + 0.8)
  verge(m, [[0, EAVES - 0.25], [l / 2, TOP], [l, EAVES - 0.25]], 0)
  // The lantern that lights the altar, along the ridge.
  f.block(m, 20.4, 33, MID - 1.1, MID + 1.1, TOP - 0.5, TOP + 0.75, MESH)
  f.slope(m, [[20.2, TOP + 0.75, MID - 1.3], [33.2, TOP + 0.75, MID - 1.3], [33.2, TOP + 0.75, MID + 1.3], [20.2, TOP + 0.75, MID + 1.3]], FLAT)
  // The aisle, blind to the square but for its slots.
  m.flood = { colour: [1, 0.78, 0.55], from: [0], reach: 6 }
  l = f.stand(m, 'front', 13, S, d1, EAST)
  lit(m, l, [0], [AISLE], 4, 5)
  m.panel(0, l, 0, AISLE, 0, BRICK)
  foot(m, 0, l, FOOT, 0.7)
  for (let u = 4.4; u < l; u += 5.1) { m.panel(u, u + 0.45, 0.4, AISLE - 0.6, 0.03, VOID); m.box(u + 0.45, u + 1.15, 0, AISLE - 0.3, 0, 0.12, BRICK) }
  m.box(-0.1, l, AISLE - 0.15, AISLE + 0.12, -0.3, 0.18, CONCRETE)
  l = f.stand(m, 'left', 13, S, d1, EAST)
  m.quad([0, 0, 0], [l, 0, 0], [l, AISLE, 0], [0, SILL, 0], BRICK)
  m.weather = null
  f.slope(m, [[13, AISLE + 0.05, EAST], [S, AISLE + 0.05, EAST], [S, SILL - 0.1, d1], [13, SILL - 0.1, d1]], FLAT)
  closer(m, 1, () => { for (let u = 16.7; u < S; u += 3.7) f.slope(m, [[u - 0.12, AISLE + 0.18, EAST], [u + 0.12, AISLE + 0.18, EAST], [u + 0.12, SILL + 0.03, d1], [u - 0.12, SILL + 0.03, d1]], CONCRETE) })
  porch(m, f)
}

/** Two slopes on a truss whose lower line bends like a wing, over four pairs of columns; behind, the door. */
function porch(m: Mason, f: Frame): void {
  const [d0, d1] = NAVE, c = MID, half = (d1 - d0) / 2
  m.flood = { colour: [1, 0.8, 0.58], from: [0], reach: 8 }
  for (const [side, x0, x1] of [['front', 13, FROM], ['back', 13, FROM]] as const) { const l = f.stand(m, side, x0, x1, d0, d1); lit(m, l, [0], [LOW], 4, 5); m.panel(0, l, side === 'front' ? AISLE : 0, LOW, 0, BRICK) }
  let l = f.stand(m, 'left', 13, FROM, d0, d1)
  lit(m, l, [0], [LOW], 4, 5)
  pierced(m, 0, l, 0, LOW, 0, BRICK, [{ u: l / 2, w: 3 }], [{ y0: 0.05, y1: 3 }], 0.3, () => WOOD)
  m.box(l / 2 - 2.8, l / 2 + 2.8, 3, 3.25, 0, 0.35, CONCRETE)
  m.quad([0, LOW, 0], [l, LOW, 0], [l / 2, PORCH, 0], [l / 2, PORCH, 0], BRICK)
  l = f.stand(m, 'left', 0.4, FROM, d0 - 0.3, d1 + 0.3)
  const w = l / 2, high = (u: number): number => PORCH - (Math.abs(u - w) * (PORCH - LOW)) / half - 0.15
  truss(m, [[0.2, 6.3], [w - 3.8, 5.7], [w, 7.2], [w + 3.8, 5.7], [l - 0.2, 6.3]], high, 0, () => { m.quad([0.2, 6.3, -0.1], [w - 3.8, 5.7, -0.1], [w, 7.2, -0.1], [w, high(w), -0.1], MESH); m.quad([w - 3.8, 5.7, -0.1], [w - 3.8, 5.7, -0.1], [w, high(w), -0.1], [0.2, high(0.2), -0.1], MESH); m.quad([w, 7.2, -0.1], [w + 3.8, 5.7, -0.1], [l - 0.2, high(l - 0.2), -0.1], [w, high(w), -0.1], MESH); m.quad([w + 3.8, 5.7, -0.1], [l - 0.2, 6.3, -0.1], [l - 0.2, high(l - 0.2), -0.1], [l - 0.2, high(l - 0.2), -0.1], MESH) }, [0.2, w - 3.8, w, w + 3.8, l - 0.2])
  for (const [side, x] of [['front', d1], ['back', d0]] as const) { const k = f.stand(m, side, 0.4, 13, x, x); truss(m, [[0, 6.3], [k, 6.3]], () => LOW, 0, null, [0.1, k / 3, (k * 2) / 3, k - 0.1]) }
  for (const s of [-1, 1]) for (const o of [4.7, 6.7]) for (const u of [0.8, 11.8]) {
    m.at(f.at(u, c + s * o), f.at(u + 1, c + s * o))
    m.turned(0, 0, 0, [[0.3, 0], [0.3, 5.9]], CONCRETE, 8)
  }
  m.weather = null
  f.gabled(m, -0.3, FROM, d0, d1, LOW, PORCH, TILE, 0.7)
  l = f.stand(m, 'left', -0.3, FROM, d0 - 0.7, d1 + 0.7)
  verge(m, [[0, LOW - 0.25], [l / 2, PORCH], [l, LOW - 0.25]], 0)
  for (const [d, side] of [[d1, 'front'], [d0, 'back']] as const) { const k = f.stand(m, side, -0.3, 13, d - 0.7, d + 0.7); verge(m, [[0, LOW - 0.2], [k, LOW - 0.2]], 0.02) }
}

/** The tower: brick with round windows, stepped at its head, and on it two little roofs of the same slope back to back. */
function tower(m: Mason, f: Frame): void {
  const u0 = 56.7, u1 = N - 0.05, d0 = 0, d1 = 8, HEAD = 24.9, STEP = 23.5, LEAST = 22.3
  m.flood = { colour: [1, 0.78, 0.55], from: [0, 11.7, 17.5], reach: 7 }
  // Between east and west its head goes down in three steps.
  const heads = [[d0, 3, LEAST], [3, 5.2, STEP], [5.2, d1, HEAD]] as const
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, u0, u1, d0, d1), low = side === 'front' || side === 'right' ? 0 : side === 'left' ? 17 : over(0) - 0.2
    lit(m, l, [0, 11.7], [], 3.5, 5)
    if (side === 'front') m.panel(0, l, 0, HEAD, 0, BRICK)
    else if (side === 'back') m.panel(0, l, low, LEAST, 0, BRICK)
    else for (const [a, b, y] of heads) m.panel(side === 'left' ? a : d1 - b, side === 'left' ? b : d1 - a, low, y, 0, BRICK)
    if (low) continue
    foot(m, 0, l, FOOT, 0.7)
    closer(m, 1, () => { for (const y of [5.85, 11.75]) m.panel(0, l, y, y + 0.1, 0.02, VOID) })
    if (side === 'front') for (const y of [8.8, 14.4, 21]) { m.disc(3.3, y, 0.62, 0.03, VOID, 0.4, 10); closer(m, 1, () => m.ring(3.3, y, 0.62, 0.16, 0, 0.06, BRICK)) }
  }
  f.slope(m, [[u0, LEAST, d0], [u1, LEAST, d0], [u1, LEAST, d1], [u0, LEAST, d1]], FLAT)
  m.weather = null
  m.flood = { colour: [1, 0.85, 0.6], from: [LEAST], reach: 9 }
  // Of the front one the longer slope looks at the square; of the one behind there is only one, that climbs to it.
  const TALL = 58.6, front = (d: number): number => (d < 2 ? 31 + ((d - 0.5) * 1.5) / 1.5 : 32.5 - ((d - 2) * 4.9) / 6), tall = (d: number): number => 30.4 + ((d - 0.5) * 6.3) / 7.5
  const pane = (x0: number, x1: number, y0: number, a: number, b: number): void => m.quad([x0, y0, -0.05], [x1, y0, -0.05], [x1, b, -0.05], [x0, a, -0.05], SHEET, 0.5, [0.75, 0.75, 1, 1])
  let l = f.stand(m, 'left', u0, u1, 0.3, d1)
  for (const [a, b, y] of [[0.3, 2, LEAST], [2, 3, LEAST], [3, 5.2, STEP]] as const) pane(a - 0.3, b - 0.3, y, front(a), front(b))
  // Under the end of that slope hangs the first bell, in the open.
  pane(4.9, l, 27, front(5.2), front(d1))
  l = f.stand(m, 'left', TALL, u1, 0.3, d1)
  pane(1.7, l, 27, tall(2), tall(d1))
  m.quad([0, 27, -0.05], [1.7, 27, -0.05], [1.7, tall(2), -0.05], [0, tall(0.3), -0.05], SHEET)
  l = f.stand(m, 'right', u0, u1, 0.3, d1)
  for (const [a, b, y] of heads) pane(d1 - b, d1 - Math.max(a, 0.3), y, tall(b), tall(Math.max(a, 0.3)))
  l = f.stand(m, 'back', u0, u1, 0.3, d1)
  pane(0, l, LEAST, tall(0.3), tall(0.3))
  l = f.stand(m, 'front', u0, u1, 0.3, d1)
  pane(0, TALL - u0, 25.9, front(d1), front(d1))
  pane(TALL - u0, l, 27.2, tall(d1), tall(d1))
  m.panel(0, l, HEAD, 27.2, -2.7, SHEET, 0.5, 0.6)
  const brim = 0.25
  for (const [a, b, g, x0, x1] of [[0.1, 2, front, u0 - brim, TALL], [2, d1 + 0.35, front, u0 - brim, TALL + 0.1], [0.1, d1 + 0.2, tall, TALL - 0.1, u1 + brim]] as const) {
    f.slope(m, [[x0, g(a) + 0.12, a], [x1, g(a) + 0.12, a], [x1, g(b) + 0.12, b], [x0, g(b) + 0.12, b]], STEEL, 0.5, 0.45)
  }
  l = f.stand(m, 'left', u0 - brim, u1, 0, d1)
  for (const [a, b] of [[0.1, 2], [2, 8.35]] as const) m.quad([a, front(a) - 0.3, 0], [b, front(b) - 0.3, 0], [b, front(b) + 0.12, 0], [a, front(a) + 0.12, 0], STEEL)
  f.stand(m, 'left', TALL - 0.1, u1, 0, d1)
  m.quad([3, tall(3) - 0.35, 0], [8.2, tall(8.2) - 0.35, 0], [8.2, tall(8.2) + 0.12, 0], [3, tall(3) + 0.12, 0], STEEL)
  f.stand(m, 'right', TALL, u1 + brim, 0, d1)
  m.quad([-0.2, tall(8.2) - 0.35, 0], [7.9, tall(0.1) - 0.35, 0], [7.9, tall(0.1) + 0.12, 0], [-0.2, tall(8.2) + 0.12, 0], STEEL)
  frame(m, f, u0, u1, d1, TALL, front, tall)
  for (const [u, d] of [[u0 + 0.5, 6.7], [59.9, 7.3], [62.2, 7.3]] as const) {
    m.at(f.at(u, d), f.at(u + (d > 7 ? 1 : 0), d + (d > 7 ? 0 : 1)))
    m.turned(0, 0, HEAD + 0.35, [[0.42, 0], [0.34, 0.25], [0.24, 0.65], [0.1, 0.85]], BRONZE, 8)
    m.box(-0.62, 0.62, HEAD + 1.15, HEAD + 1.5, -0.12, 0.12, STEEL)
  }
}

/** The bars that hold the sheet: one line to a storey, one post to a bay. */
function frame(m: Mason, f: Frame, u0: number, u1: number, d1: number, tallFrom: number, front: (d: number) => number, tall: (d: number) => number): void {
  const bar = (x0: number, x1: number, y0: number, y1: number): void => m.box(x0, x1, y0, y1, -0.04, 0.05, BAR)
  let l = f.stand(m, 'front', u0, u1, 0.3, d1)
  for (const x of [0, tallFrom - u0, l - 0.16]) bar(x, x + 0.16, 24.9, x ? tall(d1) : front(d1))
  for (const y of [27.1, 30.4, 34]) bar(y > 28 ? tallFrom - u0 : 0, l, y, y + 0.14)
  l = f.stand(m, 'right', u0, u1, 0.3, d1)
  for (const d of [0.4, 3, 5.5, d1]) bar(d1 - d, d1 - d + 0.15, d < 3 ? 22.3 : 24, tall(d))
  for (const [y, d] of [[25.6, 0.3], [28.6, 0.3], [31.4, 1.7], [34, 4.8]] as const) bar(0, d1 - d, y, y + 0.14)
  l = f.stand(m, 'back', u0, u1, 0.3, d1)
  for (const x of [0, l / 3, (l * 2) / 3, l - 0.15]) bar(x, x + 0.15, 22.3, 30.2)
  for (const y of [25.6, 28.6]) bar(0, l, y, y + 0.14)
  l = f.stand(m, 'left', u0, u1, 0.3, d1)
  for (const d of [0.3, 2.6, 5.2, d1 - 0.16]) bar(d - 0.3, d - 0.14, d > 5 ? 24.9 : 22.3, front(d))
  for (const y of [25.6, 28.6]) bar(0, y > 28 ? 6.2 : l, y, y + 0.14)
}

/** The parish's rooms, on the street behind. */
function rooms(m: Mason, f: Frame): void {
  m.flood = { colour: [0.95, 0.72, 0.5], from: [0], reach: 5 }
  const [d0, d1] = [WEST, NAVE[0]]
  for (const [u0, u1, y] of [[14.4, 35, 9.4], [35, S, 5.4]] as const) for (const side of ['back', 'left', 'right', 'front'] as const) {
    if (side === 'front' || (side === 'right' && u1 === S)) continue
    const l = f.stand(m, side, u0, u1, d0, d1)
    lit(m, l, [0], [y], 4, 5, 1.1)
    if (side === 'right') { m.panel(0, l, 5, y, 0, BRICK); continue }
    if (side === 'left' && u0 === 35) continue
    const n = side === 'back' ? 3 : 2
    pierced(m, 0, l, 0, y, 0, BRICK, Array.from({ length: n }, (_, i) => ({ u: ((i + 0.5) * l) / n, w: l / n - 1.6 })), y > 6 ? [{ y0: 3.1, y1: 3.75 }, { y0: 6.6, y1: 7.7 }] : [{ y0: 3.3, y1: 3.95 }], 0.25, (i) => (i === 1 ? LAMPLIT : VOID))
    foot(m, 0, l, FOOT, 0.7)
    if (side === 'back') for (let i = 0; i < 2; i += 1) m.panel(l * (0.24 + i * 0.35), l * (0.24 + i * 0.35) + 2.2, 0.05, 2.6, 0.04, WOOD)
    m.box(0, l, y, y + 0.12, -0.3, 0.12, CONCRETE)
  }
  // Over the porch it has nothing beside it.
  m.panel(0, f.stand(m, 'front', 14.4, FROM, d0, d1), LOW - 0.4, 9.4, 0, BRICK)
  m.weather = null
  f.slope(m, [[14.4, 9.1, d0], [35, 9.1, d0], [35, 9.1, d1], [14.4, 9.1, d1]], FLAT)
  f.slope(m, [[35, 4.7, d0], [S, 4.7, d0], [S, 4.7, d1], [35, 4.7, d1]], FLAT)
  f.slope(m, [[36, 4.9, d0 + 0.3], [48.6, 4.9, d0 + 0.3], [48.6, 6.9, -20.8], [36, 6.9, -20.8]], CLAY)
  f.stand(m, 'front', 36, 48.6, d0, -20.8)
  m.panel(0, 12.6, 4.7, 6.9, 0, BRICK)
  f.block(m, 20.8, 26.8, -24.2, -20.2, 9.1, 9.9, MESH)
  f.slope(m, [[20.8, 9.9, -24.2], [26.8, 9.9, -24.2], [26.8, 9.9, -20.2], [20.8, 9.9, -20.2]], MESH)
  f.block(m, 19.6, 25.2, -19.6, -16.4, 9.1, 11.2, BRICK)
  f.slope(m, [[19.6, 11.2, -19.6], [25.2, 11.2, -19.6], [25.2, 11.2, -16.4], [19.6, 11.2, -16.4]], FLAT)
}

export function benito(m: Mason): void {
  const f = new Frame([583.4, 726.6], [560.4, 667.2])
  hall(m, f)
  nave(m, f)
  tower(m, f)
  rooms(m, f)
  m.weather = null
}
