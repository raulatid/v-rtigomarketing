/**
 * The Torres Gemelas Fuertes, in Las Atalayas: each a bowed front of blue glass, a concrete pylon standing before
 * it with a spire on top, and between the two the cube that carries the group's sign. One is the other seen in a mirror.
 * At night the pylons are washed in electric blue and a line of neon draws the glass and the spires.
 */
import { BIRD, RISE, WORD } from './fuertesMark'
import { type Flood, IRON, type Mason, paint, type Point } from './mason'

/** Corners on the cadastral plan, named the same way in both towers. */
interface Plan {
  /** The pylon: its two corners towards the avenue, and the one next to the glass. */
  inner: Point; outer: Point; back: Point
  /** The bowed front: where it starts, its middle and its far end. */
  fin: Point; bow: Point; far: Point
  /** The rest of the block, round to where the lifts are. */
  rest: readonly Point[]
}
const TOWERS: readonly Plan[] = [
  {
    inner: [900.12, -781.63], outer: [895.94, -780.56], back: [894.6, -787.16], fin: [892.82, -791.75], bow: [888.5, -800.1], far: [886.4, -815.36],
    rest: [[897.16, -818.13], [900.1, -802.8], [904.72, -803.99], [907, -792.13], [903.66, -787.03]],
  },
  {
    inner: [905.79, -779.21], outer: [906.48, -773.66], back: [912.58, -774.79], fin: [917.11, -775.6], bow: [926.9, -773.9], far: [938.84, -777.03],
    rest: [[936.43, -789.55], [922.6, -786], [921.44, -792], [910.22, -789.12], [907.05, -782.03]],
  },
]
export const GLASS_TOP = 76, PYLON_TOP = 84, SPIRE = 98
/** The foot and the top of the cube with the sign. */
const UNDER = GLASS_TOP - 2.2, OVER = PYLON_TOP - 2.7
/** Height of each pour of the pylon; the lamps are set as often, so it burns the same from the foot up. */
const POUR = 6
const NIGHT: Flood = { colour: [0, 0, 0], from: [0], reach: 1 }
const LEVELS = Array.from({ length: 17 }, (_, i) => i * POUR)

type Solid = readonly [number, number, number]
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const plus = (a: Point, ...steps: readonly (readonly [Point, number])[]): Point => steps.reduce<Point>((p, [d, k]) => [p[0] + d[0] * k, p[1] + d[1] * k], a)
const unit = (a: Point): Point => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l] }

function shape(plan: Plan) {
  const { inner, outer, back, fin, bow, far, rest } = plan
  const pylon: Point[] = [outer, inner, plus(inner, [minus(back, outer), 1]), back]
  // Towards the glass, and in towards the lifts.
  const along = unit(minus(back, outer)), inwards = unit(minus(inner, outer))
  const share = Math.hypot(...minus(bow, fin)) / (Math.hypot(...minus(bow, fin)) + Math.hypot(...minus(far, bow)))
  const curve = (t: number): Point => {
    const a = ((t - share) * (t - 1)) / share, b = (t * (t - 1)) / (share * (share - 1)), c = (t * (t - share)) / (1 - share)
    return [a * fin[0] + b * bow[0] + c * far[0], a * fin[1] + b * bow[1] + c * far[1]]
  }
  const front = Array.from({ length: 15 }, (_, i) => curve(i / 14))
  const middle: Point = [(pylon[0]![0] + pylon[2]![0]) / 2, (pylon[0]![1] + pylon[2]![1]) / 2]
  // It stands before the fin and as far as its other side.
  const cube: Point[] = [[0.15, -1.75], [0.15, 4.3], [6.55, 4.3], [6.55, -1.75]].map(([a, i]) => plus(back, [along, a!], [inwards, i!]))
  return { pylon, along, inwards, curve, front, middle, cube, body: [...front, ...rest] }
}

/** The bowed fronts, the western tower's first: their curve, from the blue fin at 0 to the neon at 1, and the way they face. */
export const fronts = (): { curve: (t: number) => Point; out: Point }[] => TOWERS.map((plan) => {
  const { curve, inwards } = shape(plan)
  return { curve, out: [-inwards[0], -inwards[1]] }
})

/** The neon, tube by tube. The glare round it is hung with the street lamps', in `christmas.ts`. */
export function neon(): [Solid, Solid][] {
  return TOWERS.flatMap((plan) => {
    const { pylon, front, middle, inwards } = shape(plan), tubes: [Solid, Solid][] = [], y = GLASS_TOP + 1.3
    const edge = front.map((p) => plus(p, [inwards, -0.45]))
    for (let i = 2; i + 1 < edge.length; i += 1) tubes.push([[edge[i]![0], y, edge[i]![1]], [edge[i + 1]![0], y, edge[i + 1]![1]]])
    const [x, z] = edge.at(-1)!
    tubes.push([[x, 4, z], [x, y, z]])
    pylon.forEach((p, i) => {
      const q = pylon[(i + 1) % 4]!
      tubes.push([[p[0], PYLON_TOP, p[1]], [middle[0], SPIRE, middle[1]]], [[p[0], PYLON_TOP + 0.1, p[1]], [q[0], PYLON_TOP + 0.1, q[1]]])
    })
    return tubes
  })
}

export function twinTowers(m: Mason): void {
  const concrete = paint(0xc9c6be, 'plaster'), dim = paint(0x8a8da0, 'plaster'), blue = paint(0x173a80, 'curtain'), joint = paint(0x5f6170, 'plaster')
  // Its concrete, as blue light leaves it.
  const lit = paint(0x9aa0c4, 'plaster')
  const line = paint(0x7f92ff, 'glow'), red = paint(0xb40303, 'glow'), pale = paint(0xf6f2ff, 'glow'), gold = paint(0xffc640, 'glow')
  for (const plan of TOWERS) {
    const { pylon, along, inwards, front, middle, cube, body } = shape(plan)
    m.flood = NIGHT
    walls(m, body, 0, GLASS_TOP, blue, 0, 19, 0.17)
    walls(m, body, 0, 5.4, concrete, 0.12)
    walls(m, body, GLASS_TOP - 0.2, GLASS_TOP + 1.1, concrete, 0.18)
    m.slab(body, GLASS_TOP + 0.6, paint(0x8c8b88, 'plaster'))

    // Between glass and pylon, a dark slot with the lifts, set back behind both.
    const slot = [plus(plan.fin, [inwards, 1.7]), plus(plan.back, [inwards, 1.7]), pylon[2]!, plan.rest.at(-1)!]
    walls(m, slot, 0, GLASS_TOP + 2, paint(0x10141c, 'curtain'), 0, 19, 0.12)
    m.slab(slot, GLASS_TOP + 2, concrete)
    m.flood = { colour: [0.01, 0.03, 0.4], from: LEVELS, reach: 60 }
    const edge = unit(minus(front[1]!, front[0]!))
    walls(m, [plus(plan.fin, [inwards, -0.5]), plus(plan.fin, [edge, 1.25], [inwards, -0.5]), plus(plan.fin, [edge, 1.25], [inwards, 0.3]), plus(plan.fin, [inwards, 1.7])], 0, UNDER, lit, 0, POUR)

    // The pylon, pour by pour.
    m.flood = { colour: [0.02, 0.05, 1.05], from: LEVELS, reach: 60 }
    walls(m, pylon, 0, PYLON_TOP, lit, 0, POUR)
    for (let y = POUR; y < PYLON_TOP; y += POUR) walls(m, pylon, y - 0.07, y + 0.07, joint, 0.02)
    m.flood = { colour: [0.01, 0.03, 0.42], from: [0, PYLON_TOP, SPIRE - 1], reach: 60 }
    ring(pylon).forEach((a, i, all) => {
      const b = all[(i + 1) % 4]!
      m.at([0, 0], [1, 0])
      const top: Solid = [middle[0], SPIRE, middle[1]]
      m.quad([a[0], PYLON_TOP, a[1]], [b[0], PYLON_TOP, b[1]], top, top, lit)
    })
    m.flood = NIGHT
    m.at(middle, plus(middle, [along, 1]))
    m.turned(0, 0, SPIRE - 0.3, [[0.09, 0], [0.05, 2.6], [0, 2.7]], IRON, 6)

    // The cube, and on its outer faces the sign of Grupo Fuertes, lit from within: the triangle, its bird and the name.
    m.flood = { colour: [0.05, 0.06, 0.3], from: [UNDER], reach: 30 }
    walls(m, cube, UNDER, OVER, dim)
    m.slab(cube, OVER, dim)
    m.flood = NIGHT
    ring(cube).forEach((a, i, all) => {
      const b = all[(i + 1) % 4]!, l = m.at(a, b), out: Point = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
      if (out[0] * inwards[0] + out[1] * inwards[1] > 0.5 || out[0] * along[0] + out[1] * along[1] < -0.5) return
      const wide = 5, foot = UNDER + 2.15
      const placed = (ring: readonly number[]): Point[] => Array.from({ length: ring.length / 2 }, (_, k) => [l / 2 + ring[k * 2]! * wide, foot + ring[k * 2 + 1]! * wide])
      const triangle = (more: number): Point[] => placed([-0.5 - more * 1.9, -more, 0.5 + more * 1.9, -more, 0, RISE + more * 1.75])
      m.figure([triangle(0.026)], 0.12, pale)
      m.figure([triangle(0)], 0.2, red)
      m.figure(BIRD.map(placed), 0.3, gold)
      m.least = 1
      for (const letter of WORD) m.figure(letter.map(placed), 0.2, pale)
      m.least = 0
    })
  }
  m.at([0, 0], [1, 0])
  for (const [a, b] of neon()) tube(m, a, b, 0.17, line)
}

/** The ring as the mason wants it: each wall's left end first, seen from outside. */
function ring(points: readonly Point[]): readonly Point[] {
  let area = 0
  points.forEach((a, i) => { const b = points[(i + 1) % points.length]!; area += a[0] * b[1] - b[0] * a[1] })
  return area > 0 ? [...points].reverse() : points
}

function walls(m: Mason, points: readonly Point[], y0: number, y1: number, p: ReturnType<typeof paint>, out = 0, rise = 19, tone = 0.5): void {
  const all = ring(points)
  all.forEach((a, i) => {
    const l = m.at(a, all[(i + 1) % all.length]!)
    if (l < 0.05) return
    if (out) m.box(-out * 0.5, l + out * 0.5, y0, y1, 0, out, p)
    else for (let y = y0; y < y1; y += rise) m.panel(0, l, y, Math.min(y1, y + rise), 0, p, tone)
  })
}

/** A square tube between two points of the city. The mason has to be standing at the origin. */
function tube(m: Mason, a: Solid, b: Solid, r: number, p: ReturnType<typeof paint>): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l] as const
  const side = Math.abs(d[1]) > 0.9 ? ([1, 0, 0] as const) : ([0, 1, 0] as const)
  const cross = (u: Solid, v: Solid): Solid => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const n = cross(d, side), k = Math.hypot(...n), n1: Solid = [n[0] / k, n[1] / k, n[2] / k], n2 = cross(d, n1)
  const corner = (o: Solid, i: number): Solid => {
    const s = i === 0 || i === 3 ? -r : r, t = i < 2 ? -r : r
    return [o[0] + n1[0] * s + n2[0] * t, o[1] + n1[1] * s + n2[1] * t, o[2] + n1[2] * s + n2[2] * t]
  }
  for (let i = 0; i < 4; i += 1) m.quad(corner(a, i), corner(a, (i + 1) % 4), corner(b, (i + 1) % 4), corner(b, i), p)
}
