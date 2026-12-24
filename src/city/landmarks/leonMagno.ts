/**
 * San León Magno (1975), which the cadastre leaves out: blind walls of pale
 * brick, a red roof on a strip of light, and a bell tower with its iron star.
 * Plan and heights are the architects' own drawings (José Luis Fernández del
 * Amo), the place and the size OpenStreetMap's, and the panels on the roof the
 * aerial photograph's.
 */
import { LAMPLIT, lit, pierced } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, Frame, type Local } from './santoDomingoKit'

const BRICK = paint(0xcdbfa6, 'brick'), WHITE = paint(0xd8d2c6, 'plaster'), GRAVEL = paint(0x8b8c86, 'plaster'), RED = paint(0x96483f, 'tile'), VOID = paint(0x0f0c0a, 'plaster')
const BARS = paint(0x4a3226, 'iron'), RUST = paint(0x3a2f29, 'plaster'), CELLS = paint(0x1a212c, 'plaster')

const UNLIT = { colour: [0, 0, 0], from: [0], reach: 1 } as const

/** Its front to the square, from the houses it leans on; `d` runs back from it, below nought. */
const FRONT: readonly [Point, Point] = [[-390.8, -654.5], [-370.2, -640]]
const TOP = 5.3, FLAT = 5, EAVES = 6.2, RIDGE = 8.6
/** The hall, with its two cut corners, and the ends of the ridge. */
const HALL: readonly Point[] = [[5, -4.76], [18.45, -4.76], [23.3, -9.4], [23.3, -18.8], [18.45, -23.7], [5, -23.7]]
const A: Local = [17.1, RIDGE, -9.5], B: Local = [17.1, RIDGE, -18.7], C: Local = [17.1, 6.9, -11.6], D: Local = [17.1, 6.9, -16.6]
/** Everything, wall by wall, from the corner of the square. */
const WALLS: readonly Point[] = [[0, 0], [18.45, 0], ...HALL.slice(1, 5), [0, -23.7]]
const TOWER = { u0: 19.5, u1: 22.3, d0: -4, d1: -1, y: 11.7 }

export function leonMagno(m: Mason): void {
  const f = new Frame(...FRONT)
  m.flood = { colour: [0.9, 0.68, 0.44], from: [0], reach: 5 }
  WALLS.forEach((a, i) => {
    const b = WALLS[(i + 1) % WALLS.length]!, l = m.at(f.at(...a), f.at(...b))
    lit(m, l, [0], [TOP], 4.6, 5, 1)
    if (i === 0) front(m, l)
    else m.panel(0, l, 0, TOP, 0, BRICK)
    m.block(0, l, FLAT, TOP + 0.08, -0.28, 0.03, WHITE)
  })
  // The way in from the other street, under its canopy.
  m.at(f.at(23.3, -23.7), f.at(0, -23.7))
  m.panel(11.6, 16.2, 0.1, 2.3, 0.05, VOID)
  m.box(11.2, 16.6, 2.3, 2.5, 0, 0.9, WHITE)
  m.weather = null
  m.slab([[0, 0], [18.45, 0], [18.45, -5.06], [5.3, -5.06], [5.3, -23.7], [0, -23.7]].map(([u, d]) => f.at(u!, d!)), FLAT, GRAVEL)
  hall(m, f)
  tower(m, f)
}

/** A wide gate and a glass door in one white frame, three windows with their bars over it, and the rest blind. */
function front(m: Mason, l: number): void {
  pierced(m, 0, l, 0, 2.75, 0, BRICK, [{ u: 2.4, w: 3.6 }, { u: 6.8, w: 4.4 }], [{ y0: 0.05, y1: 2.35 }], 0.9, (i) => (i ? VOID : LAMPLIT))
  pierced(m, 0, l, 2.75, TOP, 0, BRICK, [{ u: 3, w: 2.3 }, { u: 6.8, w: 3.9 }, { u: 11.5, w: 4 }], [{ y0: 3.05, y1: 4.1 }], 0.3, (i) => (i === 1 ? LAMPLIT : VOID))
  m.box(0.3, 9.3, 2.35, 2.75, 0, 0.35, WHITE)
  for (const u of [0.3, 4.2, 9]) m.box(u, u + 0.3, 0, 2.35, 0, 0.2, WHITE)
  closer(m, 1, () => { for (const [a, b] of [[1.85, 4.15], [4.85, 8.75], [9.5, 13.5]] as const) for (let u = a + 0.15; u < b; u += 0.3) m.box(u - 0.025, u + 0.025, 3.05, 4.1, 0, 0.05, BARS) })
  closer(m, 2, () => { for (let u = 4.75; u < 9; u += 0.22) m.box(u - 0.02, u + 0.02, 0.05, 2.35, -0.2, -0.15, BARS) })
}

/** The strip of light all round, and the roof: two hips over the cut corners, and to the east a step of glass at the ridge. */
function hall(m: Mason, f: Frame): void {
  m.flood = UNLIT
  HALL.forEach((a, i) => {
    const l = m.at(f.at(...a), f.at(...HALL[(i + 1) % HALL.length]!))
    m.panel(0, l, FLAT, EAVES, -0.26, i === 0 || i === 5 ? LAMPLIT : VOID)
    closer(m, 1, () => { for (let u = 0.6; u < l - 0.3; u += 1.2) m.box(u - 0.05, u + 0.05, TOP, EAVES, -0.26, -0.2, RUST) })
  })
  const eave = (k: number, out = 0.35): Local => {
    // Out from the wall as from its middle: near enough for a third of a metre.
    const [u, d] = HALL[k]!, x = u - 14.2, z = d + 14.2, r = Math.hypot(x, z)
    return [u + (x / r) * out * 1.3, EAVES, d + (z / r) * out * 1.3]
  }
  const [p0, p1, p2, p3, p4, p5] = [0, 1, 2, 3, 4, 5].map((k) => eave(k)) as [Local, Local, Local, Local, Local, Local]
  for (const four of [[p0, p5, B, A], [p0, p1, A, A], [p1, p2, A, A], [p2, p3, D, C], [p2, C, A, A], [p3, D, B, B], [p3, p4, B, B], [p4, p5, B, B]] as const) f.slope(m, four, RED)
  m.at(f.at(...at(A)), f.at(...at(B)))
  m.quad([0, RIDGE, 0], [2.1, C[1], 0], [7.1, D[1], 0], [9.2, RIDGE, 0], LAMPLIT)
  closer(m, 1, () => { for (const [a, b] of [[p0, A], [p1, A], [p2, A], [A, B], [p3, B], [p4, B], [p5, B]] as const) f.comb(m, a, b, RED) })
  // Three rows of panels turned to the south, whichever way the roof goes.
  for (const [a, b] of [[[5.6, -13.5], [14.2, -17.9]], [[5.9, -10.9], [15.4, -15.4]], [[7.1, -7.3], [13.7, -10.7]]] as const) {
    const on = (u: number): number => EAVES + ((u - 5) / 12.1) * 2.4, l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((a[1] - b[1]) / l) * 1.6, z = ((b[0] - a[0]) / l) * 1.6
    f.slope(m, [[a[0], on(a[0]) + 0.15, a[1]], [b[0], on(b[0]) + 0.15, b[1]], [b[0] - x, on(b[0] - x) + 0.75, b[1] - z], [a[0] - x, on(a[0] - x) + 0.75, a[1] - z]], CELLS)
  }
}
const at = ([u, , d]: Local): Point => [u, d]

/** A shaft of the same brick, open at the top for the bell, and the irons that end it. */
function tower(m: Mason, f: Frame): void {
  const { u0, u1, d0, d1, y } = TOWER
  m.flood = { colour: [0.95, 0.72, 0.46], from: [0, 8.6], reach: 5 }
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, u0, u1, d0, d1)
    lit(m, l, [0], [y], 2.8, 5, 1)
    if (side === 'front' || side === 'back') pierced(m, 0, l, 0, y, 0, BRICK, [{ u: l / 2, w: 1.1 }], [{ y0: 9.1, y1: 10.9 }], 0.6, () => VOID)
    else m.panel(0, l, 0, y, 0, BRICK)
  }
  m.weather = null
  m.flood = UNLIT
  m.slab([f.at(u0, d1), f.at(u1, d1), f.at(u1, d0), f.at(u0, d0)], y, WHITE)
  const u = (u0 + u1) / 2, d = (d0 + d1) / 2, l = m.at(f.at(u - 3, d), f.at(u + 3, d)), c = l / 2
  closer(m, 1, () => m.turned(c, 1.3, 9.5, [[0.42, 0], [0.3, 0.35], [0.22, 0.8], [0, 0.95]], RUST, 6))
  // Bent plates round the foot of the cross.
  for (const [a, b, h0, h1, o] of [[-1.5, -0.35, 0, 1.3, 0.4], [0.2, 1.7, 0.1, 1.5, 0.1], [-0.9, 0.5, 0.3, 1.8, -0.7]] as const) m.block(c + a, c + b, y + h0, y + h1, o, o + 0.12, RUST)
  m.block(c - 0.13, c + 0.13, y, y + 4.3, -0.13, 0.13, RUST)
  // Its arms cross like those of a star, a little down to each side.
  for (const s of [-1, 1]) {
    const [a, b] = [[c - 1.55, y + 2.9 + s * 0.55], [c + 1.55, y + 2.9 - s * 0.55]] as const
    for (const [p, q, o] of [[a, b, 0.12], [b, a, -0.12]] as const) m.quad([p[0], p[1] - 0.13, o], [q[0], q[1] - 0.13, o], [q[0], q[1] + 0.13, o], [p[0], p[1] + 0.13, o], RUST)
    m.quad([a[0], a[1] + 0.13, 0.12], [b[0], b[1] + 0.13, 0.12], [b[0], b[1] + 0.13, -0.12], [a[0], a[1] + 0.13, -0.12], RUST)
  }
}
