/**
 * The underpass of Atalayas: two ramps between walls of concrete, their mouths, and the three holes in the roundabouts that give
 * light to the road below. Plan and depth are those of the aerial photograph (`underpassPlan.ts`); its asphalt is laid by
 * `../roads.ts`. Nobody has photographed the inside for us: concrete and two lines of lamps, as in any other.
 */
import { type Mason, paint, type Point } from './mason'
import { halfway, UNLIT } from './publicKit'
import type { Local } from './santoDomingoKit'
import { beside, CUTTINGS, DEEP, HALF, INSIDE, lengths, WELLS } from './underpassPlan'

const WALL = paint(0x85827b, 'plaster'), COPING = paint(0xb4b0a6, 'plaster'), ROAD = paint(0x191a1c, 'plaster'), NIGHT = paint(0x050506, 'glow'), LAMP = paint(0xe8b878, 'glow')
/** How high and how thick the parapet is, how thick what goes over the road, and how far apart the beams of the holes. */
const TOP = 0.95, THICK = 0.36, LID = 1.05, APART = 1.65

/** A wall from `a` to `b` that looks to its right, over a road that goes down from `ya` to `yb`, with its parapet over the street. */
function bank(m: Mason, a: Point, b: Point, ya: number, yb: number): void {
  const l = m.at(a, b)
  m.quad([0, ya, 0], [l, yb, 0], [l, TOP, 0], [0, TOP, 0], WALL)
  m.quad([0, TOP, 0], [l, TOP, 0], [l, TOP, -THICK], [0, TOP, -THICK], COPING)
  halfway(m, () => m.panel(0, m.at(b, a), 0, TOP, THICK, WALL))
}

export function underpass(m: Mason): void {
  m.flood = UNLIT
  for (const line of CUTTINGS) {
    const at = lengths(line), left = beside(line, -HALF), right = beside(line, HALF), end = line.length - 1, y = at.map((s) => (-DEEP * s) / at[end]! - 0.13)
    for (let i = 0; i < end; i += 1) {
      bank(m, left[i]!, left[i + 1]!, y[i]!, y[i + 1]!)
      bank(m, right[i + 1]!, right[i]!, y[i + 1]!, y[i]!)
      // The low wall between those who go and those who come.
      halfway(m, () => {
        for (const [a, b, ya, yb] of [[line[i]!, line[i + 1]!, y[i]!, y[i + 1]!], [line[i + 1]!, line[i]!, y[i + 1]!, y[i]!]] as const) {
          const l = m.at(a, b), low = (h: number, d: number): [Local, Local] => [[0, ya + h, d], [l, yb + h, d]], [p, q] = low(0, 0.3), [r, s] = low(0.85, 0.12), [t, v] = low(0.85, 0)
          m.quad(p, q, s, r, WALL)
          m.quad(r, s, v, t, COPING)
        }
      })
    }
    // Where the three begin, one sees how thick they are.
    m.at(left[0]!, left[1]!)
    m.quad([0, -0.2, -THICK], [0, -0.2, 0], [0, TOP, 0], [0, TOP, -THICK], WALL)
    const e = m.at(right[1]!, right[0]!)
    m.quad([e, -0.2, 0], [e, -0.2, -THICK], [e, TOP, -THICK], [e, TOP, 0], WALL)
    halfway(m, () => { m.at(line[0]!, line[1]!); m.quad([0, -0.2, -0.3], [0, -0.2, 0.3], [0, 0.72, 0.12], [0, 0.72, -0.12], WALL) })
    // The mouth, that whoever goes down has before them.
    const l = m.at(left[end]!, right[end]!), floor = y[end]!
    m.panel(0, l, -LID, TOP, 0, WALL)
    m.quad([0, TOP, 0], [l, TOP, 0], [l, TOP, -THICK], [0, TOP, -THICK], COPING)
    m.panel(0, l, floor, -LID, -INSIDE, NIGHT)
    halfway(m, () => {
      m.quad([0, floor, 0], [l, floor, 0], [l, floor, -INSIDE], [0, floor, -INSIDE], ROAD, 0.5, [0.8, 0.8, 0.1, 0.1], [[0, 0.3, 0.95], [0, 0.3, 0.95], [0, 0.3, 0.95], [0, 0.3, 0.95]])
      m.quad([0, -LID, -INSIDE], [l, -LID, -INSIDE], [l, -LID, 0], [0, -LID, 0], WALL, 0.5, [0.1, 0.1, 0.7, 0.7])
      m.quad([0, floor, 0], [0, floor, -INSIDE], [0, -LID, -INSIDE], [0, -LID, 0], WALL, 0.5, [0.9, 0.1, 0.1, 0.9])
      m.quad([l, floor, -INSIDE], [l, floor, 0], [l, -LID, 0], [l, -LID, -INSIDE], WALL, 0.5, [0.1, 0.9, 0.9, 0.1])
      for (const u of [l * 0.25, l * 0.75]) for (let d = 1.5; d < INSIDE - 2; d += 3.4) m.quad([u - 0.25, -LID - 0.04, -d - 1.7], [u + 0.25, -LID - 0.04, -d - 1.7], [u + 0.25, -LID - 0.04, -d], [u - 0.25, -LID - 0.04, -d], LAMP, 0.9)
      m.at(right[end]!, left[end]!)
      m.panel(0, l, 0, TOP, THICK, WALL)
    })
  }
  // What tells the tall lorries that they do not fit.
  halfway(m, () => {
    const l = m.at([614.4, -723.6], [618.2, -740.2])
    for (const u of [0, l - 0.3]) m.box(u, u + 0.3, 0, 5.2, -0.15, 0.15, COPING)
    m.box(0, l, 4.7, 5.2, -0.15, 0.15, COPING)
  })
  for (const ring of WELLS) {
    ring.forEach((a, i) => bank(m, a, ring[(i + 1) % ring.length]!, -DEEP, -DEEP))
    m.slab(ring, -DEEP, ROAD, 0.3)
    halfway(m, () => beams(m, ring))
  }
}

/** The beams across a hole, square to its straight wall: from edge to edge of the ring. */
function beams(m: Mason, ring: readonly Point[]): void {
  const [ox, oz] = ring.at(-1)!, [ex, ez] = ring[0]!, l = Math.hypot(ex - ox, ez - oz), ux = (ex - ox) / l, uz = (ez - oz) / l
  const local = ring.map(([x, z]): Point => [(x - ox) * ux + (z - oz) * uz, (z - oz) * ux - (x - ox) * uz]), us = local.map(([u]) => u)
  for (let u = Math.min(...us) + APART; u < Math.max(...us) - 0.4; u += APART) {
    const cut = local.flatMap(([a, va], i) => { const [b, vb] = local[(i + 1) % local.length]!; return a > u === b > u ? [] : [va + ((vb - va) * (u - a)) / (b - a)] })
    const v0 = Math.min(...cut), v1 = Math.max(...cut), at = (v: number): Point => [ox + ux * u - uz * v, oz + uz * u + ux * v]
    const long = m.at(at(v0), at(v1))
    m.block(0, long, -1.1, -0.45, -0.17, 0.17, WALL)
  }
}
