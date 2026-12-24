/**
 * The Torres Gemelas Fuertes, in Las Atalayas: each a bowed front of blue glass, a concrete pylon standing before
 * it with a spire on top, and between the two the cube that carries the group's sign. One is the other seen in a mirror.
 * At night the pylons are washed in electric blue and a line of neon draws the glass and the spires.
 */
import { BIRD, RISE, WORD } from './fuertesMark'
import { type Flood, IRON, type Mason, paint, type Point } from './mason'
import { GLASS_TOP, minus, neon, plus, PYLON_TOP, shape, type Solid, SPIRE, TOWERS, unit } from './towersPlan'

/** The foot and the top of the cube with the sign. */
const UNDER = GLASS_TOP - 2.2, OVER = PYLON_TOP - 2.7
/** Height of each pour of the pylon; the lamps are set as often, so it burns the same from the foot up. */
const POUR = 6
const NIGHT: Flood = { colour: [0, 0, 0], from: [0], reach: 1 }
const LEVELS = Array.from({ length: 17 }, (_, i) => i * POUR)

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
