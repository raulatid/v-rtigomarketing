/**
 * The pergola of the Plaza de la Universidad: a bow of concrete on two rows of round posts, with a
 * deep edge and plants all over it, round the square before the faculty of letters. Its line and its
 * width are off the aerial photograph and its height off the shadow it throws; the posts and how deep
 * the edge is have been seen from the square and are by eye.
 */
import { HEDGE } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { UNLIT } from './publicKit'
import { closer, WORLD } from './santoDomingoKit'

const BEAM = paint(0xbdb8ac, 'plaster'), POST = paint(0x9d9fa0, 'plaster')
/** The middle of the bow, from the west end to the east one. */
const LINE: readonly Point[] = [[177, -430.6], [179.6, -437.2], [184, -444], [189.6, -449.6], [196.4, -453.6], [204, -455.4], [211.6, -455.2], [219, -453.2], [226, -449.2], [232.4, -444], [237.6, -438.8]]
const HALF = 2.4, TOP = 5.6, EDGE = 0.8

export function pergola(m: Mason): void {
  m.flood = UNLIT
  // Across the bow at each of its points, square to the line that joins its neighbours.
  const across = LINE.map((_, i): Point => { const a = LINE[Math.max(0, i - 1)]!, b = LINE[Math.min(LINE.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] })
  const at = (i: number, o: number): Point => [LINE[i]![0] + across[i]![0] * o, LINE[i]![1] + across[i]![1] * o]
  LINE.forEach((_, i) => {
    m.at([0, 0], [1, 0])
    // Those of the two ends a step inside, under the slab.
    const j = i ? (i + 1 === LINE.length ? i - 1 : i) : 1, t = i === j ? 0 : 0.12
    for (const s of [-1, 1]) { const [a, b] = [at(i, s * (HALF - 0.75)), at(j, s * (HALF - 0.75))], [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; m.turned(x, z, 0, [[0.3, 0], [0.3, TOP - EDGE]], POST, 8) }
    if (i + 1 === LINE.length) return
    for (const s of [-1, 1]) {
      const a = at(i, s * HALF), b = at(i + 1, s * HALF), c = at(i + 1, s * (HALF - 0.5)), d = at(i, s * (HALF - 0.5)), outer = s > 0
      m.panel(0, outer ? m.at(a, b) : m.at(b, a), TOP - EDGE, TOP, 0, BEAM)
      m.slab(outer ? [a, b, c, d] : [d, c, b, a], TOP, BEAM, 0.85)
    }
    // What grows over it, a little higher in the middle.
    const w = HALF - 0.45, [a, b, c, d, e, g] = [at(i, -w), at(i + 1, -w), at(i, w), at(i + 1, w), at(i, 0), at(i + 1, 0)], y = TOP - 0.1, up = y + 0.45 + 0.2 * m.random(), p = HEDGE[i % 3]!
    WORLD.slope(m, [[a[0], y, a[1]], [b[0], y, b[1]], [g[0], up, g[1]], [e[0], up, e[1]]], p, 0.5, 0.7)
    WORLD.slope(m, [[c[0], y, c[1]], [d[0], y, d[1]], [g[0], up, g[1]], [e[0], up, e[1]]], p, 0.5, 0.7)
    // The slab that the posts carry, that shows from the ground.
    m.at([0, 0], [1, 0])
    const [n0, n1, s1, s0] = [at(i, -HALF), at(i + 1, -HALF), at(i + 1, HALF), at(i, HALF)], low = TOP - EDGE
    closer(m, 1, () => m.quad([n0[0], low, n0[1]], [n1[0], low, n1[1]], [s1[0], low, s1[1]], [s0[0], low, s0[1]], BEAM, 0.5, 0.6))
  })
  for (const [i, s] of [[0, 1], [LINE.length - 1, -1]] as const) { const a = at(i, -s * HALF), b = at(i, s * HALF), l = m.at(a, b); m.block(0, l, TOP - EDGE, TOP, -0.25, 0, BEAM) }
}
