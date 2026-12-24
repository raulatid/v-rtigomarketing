/** The Torres Gemelas Fuertes in lines: their corners on the plan, the curve of their glass and the way of their neon. `twinTowers.ts` raises them; the city hangs its glare from here, and one goes into them by it. */
import type { Point } from './ring'

/** Corners on the cadastral plan, named the same way in both towers. */
interface Plan {
  /** The pylon: its two corners towards the avenue, and the one next to the glass. */
  inner: Point; outer: Point; back: Point
  /** The bowed front: where it starts, its middle and its far end. */
  fin: Point; bow: Point; far: Point
  /** The rest of the block, round to where the lifts are. */
  rest: readonly Point[]
}
export const TOWERS: readonly Plan[] = [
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

export type Solid = readonly [number, number, number]
export const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
export const plus = (a: Point, ...steps: readonly (readonly [Point, number])[]): Point => steps.reduce<Point>((p, [d, k]) => [p[0] + d[0] * k, p[1] + d[1] * k], a)
export const unit = (a: Point): Point => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l] }

export function shape(plan: Plan) {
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
