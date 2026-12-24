/** What hangs in the belfry and is not a bell: the ropes one rings with, and four lanterns on their chains. They go in the mesh of the room; what moves them is its shader. */
import { BELLS, FRONTS, HUNG, ROOM } from './belfryBells'
import { type Clay, ROPE, type Vec3 } from './belfryClay'
import { TIES } from './belfryRoom'

/** Where each lantern hangs from, how long its chain is, which way it was hung and how bright it burns: no two alike. */
export const LAMPS = [
  { at: [TIES, 66.93, TIES], long: 5.05, turn: 0.3, burns: 1 },
  { at: [-TIES, 66.93, TIES], long: 4.55, turn: 1.1, burns: 0.8 },
  { at: [-TIES, 66.93, -TIES], long: 5.2, turn: 0.7, burns: 0.62 },
  { at: [TIES, 66.93, -TIES], long: 4.7, turn: 0.05, burns: 0.9 },
] as const satisfies readonly { at: Vec3; long: number; turn: number; burns: number }[]

/** `first`: the number its shader knows them by, after the bells. */
export function hangLanterns(clay: Clay, first: number, fine: 1 | 2): void {
  LAMPS.forEach(({ at, long, turn }, i) => {
    const { out, right } = FRONTS[i]!
    clay.who = first + i
    clay.within(at, [right[0], 0, right[1]], [0, 1, 0], [-out[0], 0, -out[1]], () => {
      clay.matter = 'iron'
      // The chain: a rod with its links, that from below is all one sees of it.
      clay.rod([0, 0, 0], [0, 0.42 - long, 0], 0.0055, 4)
      const links = fine > 1 ? 16 : 10
      for (let k = 0; k < links; k += 1) { const y = -((k + 0.5) / links) * (long - 0.42), l = 0.035; clay.within([0, y, 0], [Math.cos(k * 1.57), 0, Math.sin(k * 1.57)], [0, 1, 0], [-Math.sin(k * 1.57), 0, Math.cos(k * 1.57)], () => clay.box(-0.013, 0.013, -l, l, -0.004, 0.004, 'yY')) }
      clay.within([0, -long, 0], [Math.cos(turn), 0, Math.sin(turn)], [0, 1, 0], [-Math.sin(turn), 0, Math.cos(turn)], () => {
        const a = 0.125, b = 0.095, y0 = -0.2, y1 = 0.17
        for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) clay.rod([x * b, y0, z * b], [x * a, y1, z * a], 0.009, 4)
        clay.box(-b - 0.015, b + 0.015, y0 - 0.025, y0, -b - 0.015, b + 0.015)
        clay.box(-a - 0.012, a + 0.012, y1, y1 + 0.018, -a - 0.012, a + 0.012)
        // Its roof, in two slopes, and the ring on top.
        const slope = (r0: number, h0: number, r1: number, h1: number): void => { for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) clay.within([0, 0, 0], [z, 0, -x], [0, 1, 0], [x, 0, z], () => clay.quad([-r0, h0, r0], [r0, h0, r0], [r1, h1, r1], [-r1, h1, r1])) }
        slope(a + 0.03, y1 + 0.018, 0.05, y1 + 0.13)
        slope(0.05, y1 + 0.13, 0.042, y1 + 0.18)
        slope(0.06, y1 + 0.18, 0.008, y1 + 0.24)
        clay.matter = 'glass'
        for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) clay.within([0, 0, 0], [z, 0, -x], [0, 1, 0], [x, 0, z], () => {
          const i0 = clay.vertex([-b, y0, b], [0, 0, 1], -0.5, 0), i1 = clay.vertex([b, y0, b], [0, 0, 1], 0.5, 0), i2 = clay.vertex([a, y1, a], [0, 0, 1], 0.6, 1), i3 = clay.vertex([-a, y1, a], [0, 0, 1], -0.6, 1)
          clay.face(i0, i1, i2)
          clay.face(i0, i2, i3)
        })
      })
    })
    clay.who = 255
  })
}

/** How a rope is felt: thin at the top, and at its end a knot, the hold and a tassel. */
const thick = (s: number, r: number): number => r * (s > 0.985 ? 0.5 : s > 0.955 ? 2.1 : s > 0.93 ? 1.15 : s > 0.9 ? 2.3 : 1)
export function layRopes(clay: Clay, fine: 1 | 2): void {
  const stops = fine > 1 ? [0, 0.08, 0.17, 0.27, 0.38, 0.5, 0.62, 0.73, 0.83, 0.895, 0.91, 0.925, 0.94, 0.965, 0.99, 1] : [0, 0.15, 0.32, 0.5, 0.68, 0.84, 0.9, 0.93, 0.97, 1], sides = fine > 1 ? 5 : 3
  clay.matter = 'rope'
  clay.what = ROPE
  BELLS.forEach((bell, k) => {
    clay.who = k
    const r = bell.level === 'great' ? 0.0125 : 0.0095, long = bell.level === 'high' ? 6 : 2.4, from = clay.corners
    for (const s of stops) for (let i = 0; i <= sides; i += 1) { const a = (i / sides) * Math.PI * 2; clay.vertex([s, thick(s, r), a], [0, 1, 0], a, s * long) }
    for (let j = 0; j + 1 < stops.length; j += 1) for (let i = 0; i < sides; i += 1) { const a = from + j * (sides + 1) + i, b = a + 1, c = b + sides + 1, d = c - 1; clay.face(a, b, c); clay.face(a, c, d) }
  })
  clay.who = 255
  clay.what = 0
}

/** Where the free end of a rope is when nobody holds it: within reach of a hand, clear of the bell. */
export function restOf(k: number): Vec3 {
  const { bell, pivot, mouth } = HUNG[k]!, { out, right } = FRONTS[bell.front], place = (u: number, w: number, y: number): Vec3 => [right[0] * u + out[0] * w, y, right[1] * u + out[1] * w]
  const u = pivot[0] * right[0] + pivot[2] * right[1]
  // Those of the great clappers go to a hook on the cheek of the opening.
  if (!bell.swings) return place(u + (bell.level === 'great' ? 1.44 : 0.7), 4.62, Math.max(ROOM.floor + 1.42, pivot[1] - mouth - 0.75))
  if (bell.level === 'great') return place(u + 0.55, 4.12, ROOM.floor + 1.12)
  if (bell.level === 'low') return place(u - bell.side * 0.32, 4.22, ROOM.floor + 1.2)
  return place(u - bell.side * 0.62, 3.95, ROOM.floor + 1.3)
}
