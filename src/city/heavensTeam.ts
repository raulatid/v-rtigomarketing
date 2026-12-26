/** Father Christmas, his sleigh, the nine that pull it, and an airliner. In metres, facing +z, each on its own ground. */
import type * as THREE from 'three'
import { Clay, mix, type Ring, type Tint } from './heavensClay'

const COAT: Tint = [0.2, 0.115, 0.062], PALE: Tint = [0.37, 0.27, 0.18], HORN: Tint = [0.56, 0.43, 0.27], HOOF: Tint = [0.03, 0.025, 0.02]
const RED: Tint = [0.62, 0.022, 0.02], FUR: Tint = [0.88, 0.88, 0.9], GOLD: Tint = [0.95, 0.6, 0.16], BLACK: Tint = [0.02, 0.018, 0.018], SKIN: Tint = [0.68, 0.36, 0.25]

/** Where in its stride the leader is, for the lamp on its nose to go with it. */
export const LEAD_BEAT = 0.44
/** How far ahead of the sleigh each pair runs; the last one, alone, is the one with the nose. */
export const PAIRS = [3.5, 6.1, 8.7, 11.3, 13.8] as const
export const LEADER = PAIRS.length
export const LENGTH = 15.2
export const NOSE = [0, 1.47, 1.24] as const

function reindeer(clay: Clay): void {
  clay.limb = 0
  clay.body([[0, 1.09, -0.66, 0.05, 0.06], [0, 1.09, -0.58, 0.15, 0.17], [0, 1.09, -0.36, 0.185, 0.215], [0, 1.04, -0.05, 0.2, 0.235], [0, 1.03, 0.24, 0.19, 0.245], [0, 1.08, 0.46, 0.15, 0.22], [0, 1.14, 0.57, 0.08, 0.13]], COAT, 10, 12)
  // The mane hangs lighter under the neck.
  clay.body([[0, 1.03, 0.36, 0.14, 0.22], [0, 1.2, 0.56, 0.135, 0.225], [0, 1.4, 0.74, 0.105, 0.165], [0, 1.57, 0.85, 0.08, 0.1], [0, 1.64, 0.88, 0.05, 0.05]], PALE, 9, 7)
  clay.body([[0, 1.58, 0.76, 0.06, 0.07], [0, 1.62, 0.88, 0.08, 0.092], [0, 1.56, 1.05, 0.056, 0.064], [0, 1.49, 1.19, 0.046, 0.05], [0, 1.47, 1.24, 0.03, 0.034]], COAT, 8, 7)
  clay.body([[0, 1.14, -0.64, 0.05], [0, 1.24, -0.72, 0.055], [0, 1.27, -0.8, 0.015]], FUR, 5, 3)
  for (const s of [-1, 1]) {
    clay.body([[s * 0.06, 1.66, 0.83, 0.03, 0.02], [s * 0.16, 1.7, 0.79, 0.045, 0.02], [s * 0.23, 1.72, 0.76, 0.01]], COAT, 5, 3)
    // Antlers: a beam that goes back, up and forward again, and its tines.
    const beam = (rings: readonly Ring[], steps: number): void => { clay.body(rings, HORN, 5, steps) }
    beam([[s * 0.05, 1.68, 0.85, 0.03], [s * 0.17, 1.88, 0.68, 0.028], [s * 0.33, 2.12, 0.6, 0.026], [s * 0.42, 2.4, 0.72, 0.024], [s * 0.36, 2.62, 0.96, 0.012]], 9)
    beam([[s * 0.07, 1.74, 0.82, 0.024], [s * 0.09, 1.84, 1.05, 0.022], [s * 0.06, 2, 1.18, 0.01]], 4)
    beam([[s * 0.2, 1.93, 0.66, 0.022], [s * 0.27, 2.06, 0.88, 0.02], [s * 0.25, 2.24, 1, 0.01]], 4)
    beam([[s * 0.35, 2.16, 0.6, 0.02], [s * 0.42, 2.3, 0.42, 0.01]], 2)
    beam([[s * 0.42, 2.38, 0.71, 0.02], [s * 0.5, 2.6, 0.64, 0.01]], 2)
    clay.limb = s < 0 ? 1 : 2
    clay.body([[s * 0.1, 1.06, 0.37, 0.075, 0.1], [s * 0.115, 0.8, 0.38, 0.058, 0.062], [s * 0.115, 0.55, 0.39, 0.04], [s * 0.115, 0.2, 0.37, 0.03], [s * 0.115, 0.08, 0.4, 0.038]], COAT, 6, 8)
    clay.body([[s * 0.115, 0.09, 0.4, 0.04], [s * 0.115, 0, 0.43, 0.045, 0.055]], HOOF, 6, 1)
    clay.limb = s < 0 ? 3 : 4
    clay.body([[s * 0.1, 1.1, -0.45, 0.09, 0.15], [s * 0.12, 0.84, -0.41, 0.075, 0.1], [s * 0.12, 0.55, -0.55, 0.042, 0.05], [s * 0.12, 0.2, -0.52, 0.032], [s * 0.12, 0.08, -0.48, 0.038]], COAT, 6, 9)
    clay.body([[s * 0.12, 0.09, -0.48, 0.04], [s * 0.12, 0, -0.45, 0.045, 0.055]], HOOF, 6, 1)
    clay.limb = 0
  }
  // Red leather, and gold where it catches the lanterns.
  clay.body([[0, 1.03, 0.12, 0.208, 0.258], [0, 1.03, 0.2, 0.208, 0.262]], RED, 10, 1, 0.12)
  clay.body([[0, 1.045, -0.3, 0.203, 0.236], [0, 1.045, -0.24, 0.206, 0.242]], RED, 10, 1, 0.12)
  clay.body([[0, 1.21, 0.49, 0.137, 0.203], [0, 1.25, 0.54, 0.133, 0.195]], RED, 10, 1, 0.12)
  for (const s of [-1, 0, 1]) clay.ball(s * 0.1, 1.11 - (s ? 0 : 0.05), 0.68 - Math.abs(s) * 0.05, 0.038, GOLD, 0.55, 5)
}

/** Heights and widths along the hull, from its high back to the curl of its front. */
const along = (values: readonly number[], t: number): number => {
  const s = t * (values.length - 1), i = Math.min(values.length - 2, Math.floor(s)), f = s - i
  return mix(values[i]!, values[i + 1]!, f * f * (3 - 2 * f))
}
function hull(t: number, side: number, out = 0): [number, number, number] {
  const rim = along([1.92, 1.74, 1.16, 0.92, 0.92, 1.18, 1.62], t), foot = along([0.72, 0.52, 0.44, 0.42, 0.44, 0.52, 0.78], t)
  const up = Math.abs(side) ** 2.3, wide = along([0.5, 0.62, 0.68, 0.68, 0.64, 0.56, 0.4], t) + out
  return [Math.sign(side) * wide * (1 - (1 - Math.abs(side)) ** 2.5), mix(foot, rim, up) - out * (1 - up), mix(-1.25, 1.2, t) + up * along([-0.34, -0.2, -0.05, 0, 0.04, 0.12, 0.34], t)]
}
/** Where the string of little lamps runs, for `heavensFlights.ts` to light it. */
export const rimAt = (t: number, side: number): [number, number, number] => hull(t, side, 0.03)
export const LANTERNS = [[-0.52, 1.72, 1.42], [0.52, 1.72, 1.42]] as const

function sleigh(clay: Clay): void {
  const { plain } = clay
  clay.sheet(plain ? 6 : 18, plain ? 8 : 16, false, (u, v) => hull(u, v * 2 - 1), RED, 0.03)
  for (const t of [0, 1]) clay.sheet(plain ? 1 : 4, plain ? 4 : 8, false, (u, v) => { const [x, y, z] = hull(t, v); return [x * (u * 2 - 1), y, z] }, RED, 0.03)
  const line = (at: (t: number) => readonly [number, number, number], r: number, steps: number, tint = GOLD, burn = 0.3): void => {
    const n = plain ? Math.ceil(steps / 3) : steps
    clay.body(Array.from({ length: n + 1 }, (_, i): Ring => [...at(i / n), r]), tint, 5, n, burn)
  }
  for (const s of [-1, 1]) {
    line((t) => hull(t, s, 0.01), 0.042, 18)
    line((t) => hull(mix(0.06, 0.94, t), s * 0.8, 0.02), 0.02, 14)
    line((t) => [s * 0.46, along([0.2, 0.14, 0.12, 0.12, 0.12, 0.16, 0.42, 0.8, 0.98, 0.84], t), along([-1.62, -1.2, -0.7, -0.1, 0.5, 1.2, 1.72, 1.82, 1.6, 1.46], t)], 0.036, 22)
    for (const z of [-0.85, -0.05, 0.75]) line((t) => [s * mix(0.46, 0.42, t), mix(0.12, 0.56, t), z + t * 0.05], 0.024, 2)
    const [x, y, z] = LANTERNS[s < 0 ? 0 : 1]
    clay.ball(x, y, z, 0.075, [1, 0.72, 0.34], 1, 6, 0.1)
    line((t) => [x, mix(1.45, y, t), z - 0.04 + t * 0.04], 0.016, 1)
  }
  for (const t of [0, 1]) line((v) => hull(t, 1, 0.01).map((c, i) => (i === 0 ? c * (1 - v * 2) : c)) as [number, number, number], 0.042, 2)
  // The sack behind him, fuller than it can hold.
  clay.body([[0, 0.72, -0.86, 0.36, 0.3], [0, 1.05, -0.88, 0.52, 0.4], [0.02, 1.5, -0.92, 0.53, 0.42], [0.03, 1.9, -0.9, 0.34, 0.3], [0.03, 2.06, -0.88, 0.13, 0.12], [0.03, 2.2, -0.86, 0.22, 0.19]], [0.36, 0.2, 0.085], 12, 14)
  clay.body([[0.03, 2.03, -0.88, 0.15, 0.14], [0.03, 2.09, -0.88, 0.15, 0.14]], GOLD, 8, 1, 0.2)
  for (const [x, y, z, size, tint] of [[-0.42, 1.66, -0.62, 0.3, [0.03, 0.28, 0.1]], [0.44, 1.6, -0.6, 0.27, [0.05, 0.13, 0.5]], [0.36, 1.9, -1.0, 0.24, [0.72, 0.7, 0.72]], [-0.34, 1.98, -0.98, 0.22, [0.6, 0.05, 0.22]]] as const) {
    clay.crate(x, y, z, size, size, size, tint)
    clay.crate(x, y, z, size * 1.03, size * 1.03, size * 0.2, GOLD, 0.15).crate(x, y, z, size * 0.2, size * 1.03, size * 1.03, GOLD, 0.15)
  }
}

function driver(clay: Clay): void {
  clay.body([[0, 0.9, -0.12, 0.3, 0.27], [0, 1.1, -0.09, 0.385, 0.37], [0, 1.34, -0.1, 0.375, 0.34], [0, 1.58, -0.14, 0.29, 0.23], [0, 1.72, -0.13, 0.13, 0.12]], RED, 12, 10, 0.05)
  clay.body([[0, 1.07, -0.09, 0.4, 0.385], [0, 1.16, -0.09, 0.4, 0.385]], BLACK, 12, 1)
  clay.body([[0, 1.16, 0.28, 0.05, 0.035], [0, 1.36, 0.25, 0.05, 0.035], [0, 1.6, 0.11, 0.045, 0.035]], FUR, 6, 4)
  clay.body([[0, 0.9, -0.12, 0.36, 0.33], [0, 0.97, -0.12, 0.39, 0.36]], FUR, 12, 1)
  for (const s of [-1, 1]) {
    clay.body([[s * 0.16, 0.98, 0.05, 0.14], [s * 0.18, 1.02, 0.36, 0.125], [s * 0.18, 0.86, 0.48, 0.11]], RED, 8, 5)
    clay.body([[s * 0.18, 0.88, 0.47, 0.125], [s * 0.17, 0.72, 0.5, 0.11], [s * 0.16, 0.7, 0.62, 0.085, 0.07]], BLACK, 8, 4)
  }
  // His left hand holds the reins; the other one waves.
  clay.body([[0.28, 1.57, -0.12, 0.11], [0.4, 1.33, 0.08, 0.105], [0.24, 1.24, 0.38, 0.085]], RED, 8, 6)
  clay.body([[0.25, 1.24, 0.36, 0.1], [0.22, 1.24, 0.42, 0.1]], FUR, 8, 1).ball(0.2, 1.24, 0.49, 0.075, FUR, 0, 7)
  clay.limb = 5
  clay.body([[-0.27, 1.57, -0.12, 0.115], [-0.5, 1.64, -0.06, 0.11], [-0.61, 1.95, 0, 0.09]], RED, 8, 6)
  clay.body([[-0.605, 1.93, 0, 0.105], [-0.62, 2.01, 0.005, 0.105]], FUR, 8, 1).ball(-0.64, 2.12, 0.01, 0.095, FUR, 0, 7, 0.11, 0.06)
  clay.limb = 0
  // Face, beard, and the hat that the wind carries back.
  clay.ball(0, 1.9, -0.06, 0.165, SKIN, 0.06, 10).ball(0, 1.88, 0.115, 0.036, [0.75, 0.25, 0.18], 0.06, 6)
  clay.ball(0, 1.9, -0.11, 0.178, FUR, 0, 10)
  clay.body([[0, 1.88, 0.03, 0.165, 0.09], [0, 1.76, 0.09, 0.19, 0.11], [0, 1.6, 0.15, 0.15, 0.085], [0, 1.42, 0.2, 0.03, 0.03]], FUR, 10, 7)
  clay.body([[0, 1.97, -0.07, 0.19, 0.185], [0, 2.04, -0.08, 0.19, 0.185]], FUR, 10, 1)
  clay.body([[0, 2.02, -0.08, 0.172], [0.01, 2.17, -0.13, 0.135], [0.03, 2.28, -0.27, 0.085], [0.06, 2.25, -0.46, 0.05], [0.08, 2.14, -0.6, 0.025]], RED, 9, 9, 0.05)
  clay.ball(0.08, 2.11, -0.63, 0.07, FUR, 0.1, 7)
}

function team(clay: Clay): void {
  sleigh(clay)
  driver(clay)
  // One is modelled, the leader; the rest are that one again.
  clay.unit = LEADER
  clay.beat = LEAD_BEAT
  const deer = clay.piece(() => reindeer(clay))
  clay.ball(0, NOSE[1], NOSE[2], 0.062, [1, 0.05, 0.03], 1, 8)
  PAIRS.forEach((_, i) => {
    const leader = i === LEADER - 1
    clay.unit = i + 1
    for (const x of leader ? [] : [-0.62, 0.62]) {
      // No two of them in step.
      clay.beat = (i * 0.37 + (x > 0 ? 0.13 : 0) + 0.01) % 1
      clay.again(deer, x)
    }
    clay.beat = 0
    // The traces go from each one to the next, and are stretched by both.
    for (const s of [-1, 1]) {
      clay.sheet(1, 3, true, (u, v) => {
        const a = v * Math.PI * 2, x = Math.cos(a) * 0.018, y = Math.sin(a) * 0.018
        return u > 0.5 ? [s * (leader ? 0.24 : 0.36) + x, 1.02 + y, -0.1] : i ? [s * 0.36 + x, 1.02 + y, -0.1] : [s * 0.42 + x, 0.85 + y, 1.35]
      }, RED, 0.1, [i, i + 1])
    }
  })
  clay.unit = 0
}

/** All of them twice: as they are, and for when the whole team is no longer than a finger. `whole`: the corners of the first. */
export function sculptTeam(): { geometry: THREE.BufferGeometry; whole: number } {
  const clay = new Clay()
  team(clay)
  const whole = clay.corners
  clay.plain = true
  team(clay)
  return { geometry: clay.build(), whole }
}

/** Wing tips, tail and belly: where an airliner carries its lights. */
export const SPAN = { x: 17, y: 1.5, z: -4.5 } as const
export function sculptPlane(): THREE.BufferGeometry {
  const clay = new Clay(), white: Tint = [0.62, 0.64, 0.68], grey: Tint = [0.4, 0.42, 0.46]
  clay.body([[0, -0.5, 18.4, 0.2], [0, -0.1, 17, 1.35], [0, 0, 14.5, 1.95], [0, 0, 6, 2], [0, 0, -6, 2], [0, 0.4, -12, 1.6], [0, 1.1, -18.6, 0.35]], white, 12, 14)
  const blade = (root: readonly [number, number, number, number], tip: readonly [number, number, number, number], thick: number): void => {
    // A root and a tip: x, y, leading edge, chord.
    clay.sheet(1, 6, true, (u, v) => {
      const [x, y, front, chord] = u < 0.5 ? root : tip, a = v * Math.PI * 2, h = Math.sin(a) * thick * chord
      return Math.abs(tip[0] - root[0]) > 1 ? [x, y + h, front - chord * (0.5 - 0.5 * Math.cos(a))] : [x + h, y, front - chord * (0.5 - 0.5 * Math.cos(a))]
    }, grey)
  }
  for (const s of [-1, 1]) {
    blade([s * 1.2, -0.9, 5.5, 7], [s * SPAN.x, SPAN.y - 1, -3, 1.8], 0.055)
    blade([s * SPAN.x, SPAN.y - 1, -3, 1.8], [s * SPAN.x, SPAN.y + 1.4, -4.6, 0.8], 0.05)
    blade([s * 0.4, 1, -14.2, 3.6], [s * 6.2, 1.6, -17.4, 1.5], 0.05)
    clay.body([[s * 5.7, -2.1, 5.6, 0.95], [s * 5.7, -2.1, 4, 1.1], [s * 5.7, -1.9, 1.2, 0.6]], grey, 8, 4)
    // The cabin, awake.
    for (let i = 0; i < 26; i += 1) if (i !== 12 && i !== 13) clay.sheet(1, 1, false, (u, v) => [s * 1.99, 0.42 + v * 0.42, 12.4 - i * 0.86 - u * 0.42], [1, 0.78, 0.46], 1)
  }
  blade([0, 1.6, -11.5, 6], [0.01, 7.6, -17, 2.2], 0.05)
  return clay.build()
}
