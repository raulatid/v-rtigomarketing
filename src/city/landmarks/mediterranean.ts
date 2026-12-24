/**
 * The roundabout of Primero de Mayo: Jean Miotte's homage to the Mediterranean (2007), sheets of white steel that open
 * like wings, and beside it the pit with its curved wall. Places, from the aerial photograph; the height, by the length
 * of the shadow of its tip there and, in a photograph, by the width of the slab it stands on.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { facing, type Spot, sweep } from './sculpt'

const STEEL = paint(0xe4e5e4, 'plaster'), CONCRETE = paint(0xbcb8ae, 'plaster'), WALL = paint(0xd9d6cd, 'plaster'), RAIL = paint(0x7f8488, 'rail'), PIT = paint(0x3a4047, 'plaster')
const SPOT: Point = [971.6, -641.8]
/** As seen from the avenue: whoever looks at it from there looks north-east. */
const HEADING = (225 * Math.PI) / 180

export function mediterranean(m: Mason): void {
  m.flood = { colour: [0.2, 0.2, 0.2], from: [0], reach: 6 }
  facing(m, SPOT, HEADING)
  m.block(-4.4, 4.4, 0, 0.35, -3, 3, CONCRETE)
  // Lamps in the ground on both sides: a white thing on a white ground is told by its light.
  m.flood = { colour: [1.15, 1.12, 1.05], from: [0], reach: 13 }
  // The tall wing on the left, the broad one that leans to the right over it, and what they stand on.
  sheet(m, [[-1.9, 0.35], [-2.3, 3.2], [-2.7, 5.6], [-2.2, 7.4], [-1.5, 9.8], [-1.2, 12.5]], [[1.2, 0.35], [1.2, 3], [0.95, 5.4], [0.5, 7.4], [-0.3, 9.9], [-1.15, 12.6]], 1.5, -0.9)
  sheet(m, [[-0.9, 0.35], [-0.75, 3], [0.1, 5.6], [1.4, 7.4], [3.4, 9], [5.6, 10.7]], [[2.1, 0.35], [1.9, 2.4], [2.9, 4.6], [3.9, 6.5], [4.8, 8.4], [5.7, 10.8]], -1.3, 0.9)
  sheet(m, [[-4.2, 0.35], [-3.5, 1.6], [-2.9, 2.9]], [[-0.4, 0.35], [-0.6, 2], [-1, 3.1]], 1.2, 0.5)
  sheet(m, [[0.6, 0.35], [0.8, 0.9], [1.1, 1.5]], [[4.4, 0.35], [3.1, 0.9], [2, 1.5]], 0.9, -0.4)
  pit(m)
}

/** Between two edges from the bottom to the tip, `belly` metres out of its plane along the middle. Told on both faces, each before its own lamps. */
function sheet(m: Mason, left: readonly Point[], right: readonly Point[], belly: number, d: number): void {
  const n = left.length - 1, across = 4
  const at = (i: number, k: number): Spot => {
    const [a, y] = left[i]!, [b, v] = right[i]!, t = k / across
    return [a + (b - a) * t, y + (v - y) * t, d + belly * Math.sin(Math.PI * t) * (1 - 0.5 * (i / n))]
  }
  for (const f of [1, -1]) {
    facing(m, SPOT, HEADING + (f > 0 ? 0 : Math.PI))
    const put = (i: number, k: number): Spot => { const [u, y, z] = at(i, k); return [u * f, y, z * f + 0.03] }
    // Rounded by the light alone: the sheet has no edges but its own.
    const out = (i: number, k: number): Spot => {
      const a = put(i, Math.max(0, k - 1)), b = put(i, Math.min(across, k + 1)), c = put(Math.max(0, Math.min(i, n - 1) - 1), k), e = put(Math.min(n - 1, i + 1), k)
      const p = [(b[0] - a[0]) * f, b[1] * f - a[1] * f, (b[2] - a[2]) * f], q = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]
      const v = [p[1]! * q[2]! - p[2]! * q[1]!, p[2]! * q[0]! - p[0]! * q[2]!, p[0]! * q[1]! - p[1]! * q[0]!], l = Math.hypot(...v) || 1
      return [v[0]! / l, v[1]! / l, v[2]! / l]
    }
    // Both faces fold along the same diagonal, or each would come through the other.
    for (let i = 0; i < n; i += 1) for (let k = 0; k < across; k += 1) {
      const j: readonly (readonly [number, number])[] = f > 0 ? [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]] : [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]
      const [a, b, c, e] = j.map((w) => put(...w)) as [Spot, Spot, Spot, Spot]
      m.quad(a, b, c, e, STEEL, 0.5, 1, j.map((w) => out(...w)) as [Spot, Spot, Spot, Spot])
    }
  }
}

/** Half a circle dug in the paving, dark from above, with a white wall and a railing round it. */
function pit(m: Mason): void {
  const middle: Point = [970.2, -637.6], from = 2.78, to = 4.7, r = 12.6
  m.flood = { colour: [0.3, 0.28, 0.24], from: [0], reach: 3 }
  arc(m, middle, from, to, [[r + 0.4, 0], [r + 0.4, 1.05], [r, 1.05], [r, 0.06]], WALL)
  arc(m, middle, from, to, [[r + 0.2, 1.05], [r + 0.2, 1.9]], RAIL)
  const at = (a: number, k: number): Point => [middle[0] + Math.sin(a) * k, middle[1] - Math.cos(a) * k], ends = [at(from, r), at(to, r)] as const
  // Its long straight side, by the sculpture, and the short one to the east.
  const corner: Point = [977.4, -629.9]
  for (const [a, b] of [[corner, ends[1]], [ends[0], corner]] as const) {
    const l = m.at(a, b)
    m.block(0, l, 0, 0.9, -0.3, 0, WALL)
    m.panel(0, l, 0.9, 1.75, -0.15, RAIL, 0.2)
  }
  m.at([0, 0], [1, 0])
  const lying: Spot = [0.48, 0.3, 0.82], n = 16
  for (let i = 0; i < n; i += 1) {
    const a = i ? at(from + ((to - from) * (i - 1)) / (n - 1), r) : corner, b = at(from + ((to - from) * i) / (n - 1), r), o: Point = [(corner[0] + ends[1][0]) / 2, (corner[1] + ends[1][1]) / 2]
    m.quad([o[0], 0.07, o[1]], [a[0], 0.07, a[1]], [b[0], 0.07, b[1]], [b[0], 0.07, b[1]], PIT, 0.5, 0.35, [lying, lying, lying, lying])
  }
}
const arc = (m: Mason, c: Point, from: number, to: number, profile: readonly Point[], p: Paint): void => sweep(m, c, from - Math.PI / 2, to - Math.PI / 2, 18, profile, p)
