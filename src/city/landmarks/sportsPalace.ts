/**
 * The Palacio de los Deportes (1994): walls of pale brick under a band of glass
 * and two of concrete, open frames at its four corners, porches with white
 * stairs to the north and to the south, and the great roof of earth colour whose
 * ends hang a step below the rest. Plan of the cadastre; the roof, the stairs and
 * the height, by its shadow, from the aerial photograph; the fronts from
 * photographs of the north, the south and the west. The east, which none shows,
 * is as the west.
 */
import { lit } from './conventKit'
import { type Mason, paint, type Paint, type Point, sides } from './mason'
import { late, pane, UNLIT } from './publicKit'
import { closer, Frame, type Local, WORLD } from './santoDomingoKit'

const BRICK = paint(0xb98f68, 'brick'), CONCRETE = paint(0xaaa59b, 'plaster'), WHITE = paint(0xd9d6cd, 'plaster'), EARTH = paint(0xa87f69, 'plaster'), RUST = paint(0x8a5f4c, 'plaster')
const TEAL = paint(0x1d3a40, 'glass'), FRAME = paint(0x5c6c6e, 'plaster'), FELT = paint(0x9b9a96, 'plaster'), FLUE = paint(0xb9b9b4, 'metal')

/** To the avenue of El Rocío, from its northern corner to its western one; `d` runs back from it, below nought. */
const f = new Frame([1390.4, -1159], [1301.4, -1114.4])
const LONG = 99.6, DEEP = 77.8, NOOK = 6.9
/** The porch, the glass band, the concrete over it, the eaves, the step of the ends and the ridge. */
const PORCH = 6.2, GLAZED = 11, BEAM = 13.4, EAVES = 16.2, STEP = 18.5, RIDGE = 20.2
/** How far the snow reaches from the foot of the step. */
const DRIFT = 2.8

export function sportsPalace(m: Mason): void {
  m.flood = { colour: [0.95, 0.74, 0.5], from: [0, PORCH], reach: 7 }
  for (const side of ['front', 'back'] as const) long(m, f.stand(m, side, 0, LONG, -DEEP, 0))
  for (const side of ['right', 'left'] as const) short(m, f.stand(m, side, 0, LONG, -DEEP, 0))
  for (const [ring, y, floor] of [[WEST, 5, FELT], [EAST, 4.6, FELT]] as const) terrace(m, ring, y, floor)
  corners(m)
  roof(m)
}

/** What the four fronts have over their first floor: brick between two upright strips of glass, the band and the beams. */
function upper(m: Mason, l: number, y0: number): void {
  const a = NOOK, b = l - NOOK, strip = 3.4
  lit(m, l, [0], [BEAM], 9, 9, 1)
  m.panel(a, b, y0, GLAZED, 0, BRICK)
  m.panel(a, b, GLAZED, EAVES - 0.7, 0, CONCRETE)
  m.weather = null
  const n = Math.round((b - a) / 6.6), w = (b - a) / n
  m.panel(a, b, GLAZED, BEAM, 0.03, TEAL, 0.3)
  closer(m, 1, () => {
    for (let i = 0; i < n; i += 1) pane(m, a + (i + 0.5) * w, w - 0.5, { y0: GLAZED, y1: BEAM }, 0.06, late(m, 3), TEAL)
    for (const u of [a + 3.2 + strip / 2, b - 3.2 - strip / 2]) for (let y = y0 + 0.4; y < GLAZED - 1; y += 2.4) pane(m, u, strip, { y0: y, y1: y + 2.2 }, 0.06, late(m, 6), TEAL)
  })
  m.box(a, b, BEAM, BEAM + 1.05, 0, 0.55, CONCRETE)
  m.box(a, b, BEAM + 1.35, EAVES - 0.7, 0, 0.8, CONCRETE)
  closer(m, 1, () => { for (let i = 0; i < n * 3; i += 1) if (i % 3) m.panel(a + (i * w) / 3 - 0.06, a + (i * w) / 3 + 0.06, GLAZED, BEAM, 0.12, FRAME) })
}

/** To the avenue and to the park: the porch on its posts, two stairs up to it, and a low arch of glass in the middle. */
function long(m: Mason, l: number): void {
  const c = l / 2, a = 14.5, b = l - 14.5, out = 6
  upper(m, l, PORCH)
  m.panel(NOOK, l - NOOK, 0, PORCH, 0, WHITE)
  closer(m, 1, () => {
    for (let i = 0; i < 9; i += 1) pane(m, c + (i - 4) * 5.4, 4.4, { y0: 0.2, y1: 3.6 }, 0.06, Math.abs(i - 4) < 3 ? 0.85 : 0.2)
    for (let i = 0; i <= 8; i += 1) { const u = a + 1.2 + (i * (b - a - 2.4)) / 8; m.block(u - 0.4, u + 0.4, 0, PORCH - 1.1, out - 1.5, out - 0.7, CONCRETE) }
  })
  m.block(a, b, PORCH - 1.1, PORCH, 0.05, out, CONCRETE)
  m.quad([a, PORCH - 1.1, 0], [b, PORCH - 1.1, 0], [b, PORCH - 1.1, out], [a, PORCH - 1.1, out], CONCRETE, 0.5, 0.6)
  // A bow of six flat pieces, as low as it is wide.
  for (let i = 0; i < 6; i += 1) {
    const at = (k: number): Point => { const t = k / 3 - 1; return [c + t * 9.5, PORCH + 2.7 * Math.sqrt(1 - t * t)] }, [ua, ya] = at(i), [ub, yb] = at(i + 1)
    m.quad([ua, PORCH, 0.08], [ub, PORCH, 0.08], [ub, yb, 0.08], [ua, ya, 0.08], TEAL, 0.75)
  }
  for (const s of [-1, 1]) {
    const u0 = c + s * 10 - 3.6, u1 = u0 + 7.2, far = out + 12.4
    m.quad([u0, 0, far], [u1, 0, far], [u1, PORCH, out], [u0, PORCH, out], WHITE)
    for (const [u, w] of [[u0, -1], [u1, 1]] as const) {
      const inner = u - w * 0.35, top = (d: number): number => (PORCH * (far - d)) / (far - out) + 1
      const wall = (x: number, way: number): void => { const [p, q] = way > 0 ? [far, out] as const : [out, far] as const; m.quad([x, 0, p], [x, 0, q], [x, top(q), q], [x, top(p), p], WHITE, 0.5, 0.9) }
      wall(u, w); wall(inner, -w)
      const [l0, r0] = w > 0 ? [inner, u] as const : [u, inner] as const
      m.quad([l0, top(far), far], [r0, top(far), far], [r0, top(out), out], [l0, top(out), out], WHITE)
      m.panel(l0, r0, 0, top(far), far, WHITE)
    }
    closer(m, 2, () => { for (let k = 1; k < 9; k += 1) { const d = far - (k * (far - out)) / 9, y = (k * PORCH) / 9; m.panel(u0 + 0.35, u1 - 0.35, y - 0.1, y + 0.32, d + 0.05, CONCRETE) } })
  }
}

/** Over the terraces: portholes in the brick, and a round stair that ends in three flues. */
function short(m: Mason, l: number): void {
  const c = l / 2 - 0.3
  upper(m, l, 0)
  closer(m, 1, () => {
    for (const s of [-1, 1]) for (const [u, n] of [[c + s * 9.5, 2], [c + s * (l / 2 - NOOK - 1.6), 3]] as const) for (let k = 0; k < n; k += 1) {
      const y = 9.2 - (n - 1 - k) * 2.6 + (n === 3 ? 1 : 0)
      m.disc(u, y, 0.85, 0.05, WHITE, 0.5, 10)
      m.disc(u, y, 0.62, 0.1, TEAL, late(m, 3), 10)
    }
  })
  const wall: readonly Point[] = [[3.6, 0], [3.6, 5.2], [3.1, 11.6]]
  m.turned(c, 0, 0, wall, BRICK, 10)
  m.turned(c, 0, 11.6, [[3.4, 0], [3.4, 1.5], [0, 1.6]], WHITE, 10)
  closer(m, 1, () => { for (const [u, d] of [[-1.1, 0.6], [1, 0.4], [0, 1.6]] as const) m.turned(c + u, d, 13.1, [[0.35, 0], [0.35, 3.6]], FLUE, 6) })
}

/** The bowed terraces at both ends (cadastre and OpenStreetMap), one of them roofed and with its skylights. */
const WEST: readonly Point[] = [[1311, -1095], [1300.9, -1089.8], [1301.8, -1085.8], [1302.9, -1081.7], [1304.4, -1077.4], [1306.2, -1073.4], [1308, -1070], [1310.9, -1065.7], [1313.4, -1062.3], [1316.2, -1059.2], [1326.4, -1064.2]]
const EAST: readonly Point[] = [[1417.2, -1110.6], [1430.8, -1117.8], [1427.6, -1128.2], [1422.8, -1138.6], [1416.1, -1147.4], [1400.6, -1141.6]]
function terrace(m: Mason, ring: readonly Point[], y: number, floor: Paint): void {
  for (const [a, b] of sides(ring)) {
    const l = m.at(a, b), n = Math.max(1, Math.floor(l / 4.6))
    if (l > 30) continue
    m.panel(0, l, 0, y, 0, WHITE)
    m.block(0, l, y, y + 1, -0.3, 0, WHITE)
    closer(m, 1, () => { for (let i = 0; i < n; i += 1) pane(m, ((i + 0.5) * l) / n, 1.2, { y0: 1.4, y1: 2.6 }, 0.05, late(m, 4)) })
  }
  m.slab(ring, y, floor)
  if (ring === EAST) closer(m, 1, () => {
    for (let i = 0; i < 4; i += 1) for (let j = 0; j < 2; j += 1) {
      const [x, z] = [1407 + i * 3.1 + j * 8, -1138.5 + i * 6.4 - j * 3.6]
      WORLD.block(m, x, x + 2, z, z + 2, y, y + 0.7, WHITE)
      m.slab([[x, z], [x + 2, z], [x + 2, z + 2], [x, z + 2]], y + 0.7, FRAME)
    }
  })
  else {
    WORLD.block(m, 1307.5, 1311, -1084, -1078, y, y + 1.8, FLUE)
    m.slab([[1307.5, -1084], [1311, -1084], [1311, -1078], [1307.5, -1078]], y + 1.8, FLUE)
  }
}

/** Each corner in its own measures: along its long front and into the building. */
type Corner = (a: number, b: number) => Point
const CORNERS: readonly Corner[] = [(a, b) => [a, -b], (a, b) => [LONG - a, -b], (a, b) => [a, b - DEEP], (a, b) => [LONG - a, b - DEEP]]
/** Whether what goes from `p` to `q` looks out to its corner, whichever hand that corner is of. */
const outward = (at: Corner, p: Point, q: Point): boolean => { const o = at(0, 0); return (q[0] - p[0]) * (o[1] - p[1]) - (q[1] - p[1]) * (o[0] - p[0]) > 0 }
/** Where the roof stops short of the corner. */
const BITE: readonly Point[] = [[22.5, 0], [22.5, 9], [16.9, 9.5], [9.6, 17.1], [9.7, 22.1], [0, 22.5]]

/** A post and two beams that close the square, a low room inside it, and the terraces of concrete under the roof. */
function corners(m: Mason): void {
  const deck = EAVES - 0.7
  for (const at of CORNERS) {
    const block = (a0: number, a1: number, b0: number, b1: number, y0: number, y1: number, p: Paint, lid = true): void => {
      const [p0, p1] = [at(a0, b0), at(a1, b1)], [u0, u1] = [Math.min(p0[0], p1[0]), Math.max(p0[0], p1[0])], [d0, d1] = [Math.min(p0[1], p1[1]), Math.max(p0[1], p1[1])]
      f.block(m, u0, u1, d0, d1, y0, y1, p)
      if (lid) m.slab([f.at(u0, d1), f.at(u1, d1), f.at(u1, d0), f.at(u0, d0)], y1, p)
    }
    block(0, NOOK, 0, NOOK, 0, PORCH, WHITE)
    block(0, 1, 0, 1, PORCH, deck, CONCRETE, false)
    block(0, NOOK, 0, 1, deck - 1.1, deck, CONCRETE)
    block(0, 1, 1, NOOK, deck - 1.1, deck, CONCRETE)
    // The walls behind the frame.
    for (const [p, q] of [[at(NOOK, 0), at(NOOK, NOOK)], [at(NOOK, NOOK), at(0, NOOK)]] as const) {
      const l = outward(at, p, q) ? m.at(f.at(...p), f.at(...q)) : m.at(f.at(...q), f.at(...p))
      m.panel(0, l, PORCH, deck, 0, BRICK)
      closer(m, 1, () => pane(m, l / 2, 3.4, { y0: PORCH + 0.6, y1: deck - 1.6 }, 0.06, late(m, 4), TEAL))
    }
    m.slab(([[NOOK, 0], ...BITE, [0, NOOK], [NOOK, NOOK]] as Point[]).map(([a, b]) => f.at(...at(a, b))), deck, CONCRETE)
    block(11.5, 21.4, 3.2, 6.4, deck, deck + 1.5, WHITE)
    block(3.2, 6.4, 11.5, 21.4, deck, deck + 1.5, WHITE)
  }
}

/** Two long slopes over the court and, at both ends, one that starts lower. The step between them is upright in the real one: bare under the snow it looked like a crack from the air, so here the snow has drifted against it. */
function roof(m: Mason): void {
  m.flood = UNLIT
  const half = DEEP / 2, on = (b: number): number => EAVES + ((RIDGE - EAVES) * b) / half, B = ((STEP - EAVES) / (RIDGE - EAVES)) * half
  const lay = (at: Corner, spots: readonly (readonly [number, number, number])[]): void => {
    const [p, q, r, s] = spots.map(([a, b, y]): Local => { const [u, d] = at(a, b); return [u, y, d] }) as [Local, Local, Local, Local]
    f.slope(m, [p, q, r, s ?? r], EARTH)
  }
  const height = ([a, b]: Point): number => (a < 1 || b < 1 ? EAVES : Math.max(on(b), 0) > EAVES + ((STEP - EAVES) * a) / 22.5 ? EAVES + ((STEP - EAVES) * a) / 22.5 : on(b))
  for (const at of [CORNERS[0]!, CORNERS[2]!]) lay(at, [[22.5, 0, EAVES], [LONG - 22.5, 0, EAVES], [LONG - 22.5, half, RIDGE], [22.5, half, RIDGE]])
  for (const at of CORNERS) {
    const tip = [22.5, B, STEP] as const, [, p1, p2, p3, p4, p5] = BITE.map((q): readonly [number, number, number] => [q[0], q[1], height(q)]) as [Spot3, Spot3, Spot3, Spot3, Spot3, Spot3]
    lay(at, [p1, p2, tip]); lay(at, [p2, p3, tip]); lay(at, [p3, p4, tip]); lay(at, [p4, p5, tip])
    lay(at, [tip, p5, [0, half, EAVES], [22.5, half, STEP]])
    lay(at, [tip, [22.5 - DRIFT, half, STEP - ((STEP - EAVES) * DRIFT) / 22.5], [22.5, half, RIDGE]])
    // Its edge over the corner, down to the concrete.
    for (let i = 0; i + 1 < BITE.length; i += 1) {
      const pair = [BITE[i]!, BITE[i + 1]!] as const, [a, b] = outward(at, at(...pair[0]), at(...pair[1])) ? pair : [pair[1], pair[0]], l = m.at(f.at(...at(...a)), f.at(...at(...b))), [ya, yb] = [height(a), height(b)]
      m.quad([0, EAVES - 0.7, 0], [l, EAVES - 0.7, 0], [l, yb, 0], [0, ya, 0], RUST)
    }
  }
  // The eaves of the four sides.
  for (const [side, from, to] of [['front', 22.5, LONG - 22.5], ['back', 22.5, LONG - 22.5], ['right', 22.5, DEEP - 22.5], ['left', 22.5, DEEP - 22.5]] as const) {
    f.stand(m, side, 0, LONG, -DEEP, 0)
    m.box(from, to, EAVES - 0.7, EAVES, 0, 0.9, RUST)
  }
}
type Spot3 = readonly [number, number, number]
