/**
 * What the monuments of the squares have in common: a pedestal that is the same from its four sides, a bar between two
 * spots and one body of bronze that every statue wears in its own way. Nobody comes nearer to most of them than a hundred
 * metres, so they are told by their stance and not by their faces.
 */
import type { Mason, Paint, Point } from './mason'
import { closer } from './santoDomingoKit'
import { limb, type Spot, sweep } from './squares'

export { closer, limb, type Spot, sweep }
export const ROUND = Math.PI * 2

/** Stands at a spot looking towards `heading`, clockwise from the north: `d` goes ahead and `u` to the right of who looks at it. */
export function facing(m: Mason, [x, z]: Point, heading: number): void {
  m.at([x, z], [x - Math.cos(heading), z - Math.sin(heading)])
}

/** (half its width, half its depth, height) from the bottom: what is as good from behind. Leaves the frame looking ahead. */
export function plinth(m: Mason, spot: Point, heading: number, profile: readonly Spot[], p: Paint, shade = 1): void {
  for (let k = 0; k < 4; k += 1) {
    facing(m, spot, heading + (k * Math.PI) / 2)
    const w = (k % 2) as 0 | 1, d = (1 - w) as 0 | 1
    for (let i = 0; i + 1 < profile.length; i += 1) {
      const a = profile[i]!, b = profile[i + 1]!
      m.quad([-a[w], a[2], a[d]], [a[w], a[2], a[d]], [b[w], b[2], b[d]], [-b[w], b[2], b[d]], p, 0.5, shade)
    }
  }
  facing(m, spot, heading)
}

/** A bar of flat sides between two spots, `w` across and `h` high. */
export function beam(m: Mason, a: Spot, b: Spot, w: number, h: number, p: Paint): void {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, l = Math.hypot(...e), [x, y, z] = [e[0] / l, e[1] / l, e[2] / l] as const
  // Across it and level; upright ones take the wall's own line.
  const flat = Math.hypot(x, z), s: Spot = flat > 0.2 ? [-z / flat, 0, x / flat] : [0, 0, 1]
  const t: Spot = [s[1] * z - s[2] * y, s[2] * x - s[0] * z, s[0] * y - s[1] * x]
  const at = (o: Spot, i: number, j: number): Spot => [0, 1, 2].map((k) => o[k]! + (s[k]! * i * w + t[k]! * j * h) / 2) as unknown as Spot
  for (const [i, j, k, n] of [[1, -1, 1, 1], [-1, 1, -1, -1], [1, 1, -1, 1], [-1, -1, 1, -1]] as const) m.quad(at(a, i, j), at(b, i, j), at(b, k, n), at(a, k, n), p)
}

/** From the shoulder to the elbow and the hand, in heights of the figure. */
export type Arm = readonly [Spot, Spot, Spot]
export const HANGING: readonly Arm[] = [-1, 1].map((s): Arm => [[s * 0.125, 0.8, 0], [s * 0.165, 0.635, -0.015], [s * 0.155, 0.48, 0.045]])

export interface Pose {
  /** How tall if it stood up, and the height it stands at. */
  h: number
  y: number
  u?: number
  d?: number
  /** Down to the feet, and not a pair of legs. */
  robe?: boolean
  arms?: readonly Arm[]
  /** Another metal for the head and the hands. */
  skin?: Paint
}

/** The spot of a place `d` ahead and `u` to the right, for what stands off the middle of its pedestal. */
export const beside = ([x, z]: Point, heading: number, u: number, d: number): Point => [x - Math.cos(heading) * u + Math.sin(heading) * d, z - Math.sin(heading) * u - Math.cos(heading) * d]

/** One body for all of them, `h` tall. */
export function person(m: Mason, p: Paint, pose: Pose): void {
  const { h, robe = false } = pose, at = place(pose)
  if (robe) round(m, pose, [[0.15, 0], [0.155, 0.02], [0.125, 0.25], [0.104, 0.48], [0.098, 0.6], [0.125, 0.72], [0.135, 0.79], [0.09, 0.84], [0.035, 0.865], [0.036, 0.9]], p, 16, 0.09, 0.78)
  else {
    round(m, pose, [[0.085, 0.46], [0.1, 0.5], [0.088, 0.6], [0.115, 0.72], [0.13, 0.79], [0.08, 0.84], [0.034, 0.862], [0.034, 0.9]], p, 12, 0, 0.72)
    for (const s of [-1, 1]) {
      limb(m, at([s * 0.052, 0.5, 0]), at([s * 0.06, 0.27, 0.012]), 0.062 * h, 0.046 * h, p)
      limb(m, at([s * 0.06, 0.28, 0.012]), at([s * 0.064, 0.03, -0.01]), 0.046 * h, 0.032 * h, p)
      limb(m, at([s * 0.064, 0.022, -0.03]), at([s * 0.075, 0.018, 0.085]), 0.03 * h, 0.022 * h, p, 5)
    }
  }
  if (robe) mass(m, pose, p, 0, 0.84, 0.17, 0.12)
  else {
    for (const s of [-1, 1]) mass(m, { ...pose, u: (pose.u ?? 0) + s * 0.058 * h }, p, 0, 0.5, 0.046, 0.055, 4, 1)
    mass(m, pose, p, 0.45, 0.84, 0.12, 0.15)
  }
  above(m, p, pose, 0, HANGING)
}

/**
 * What is left of a figure from across the city, inside what is seen of it nearer: a few plain sides, as tall as they
 * have to be to count at that distance. In heights of the figure.
 */
export function mass(m: Mason, pose: Pose, p: Paint, y0: number, y1: number, r0: number, r1: number, n = 4, squash = 0.7): void {
  const at = place(pose), { across } = m, turn = n === 4 ? Math.PI / 4 : Math.PI / 2
  const put = (k: number, r: number, y: number): Spot => { const a = turn + (k / n) * ROUND; return at([Math.cos(a) * r, y, Math.sin(a) * r * squash]) }
  m.across = true
  for (let k = 0; k < n; k += 1) m.quad(put(k + 1, r0, y0), put(k, r0, y0), put(k, r1, y1), put(k + 1, r1, y1), p)
  m.across = across
}

/** How much lower the head of who sits is, and where the hands rest. */
export const SEATED = 0.23
const LAP: readonly Arm[] = [-1, 1].map((s): Arm => [[s * 0.125, 0.8, 0], [s * 0.17, 0.64, 0.01], [s * 0.085, 0.53, 0.15]])

/** The same one on a block, with a robe or a long coat over the knees. */
export function seated(m: Mason, p: Paint, pose: Pose): void {
  const { h, y, u = 0, d = 0 } = pose, at = place(pose)
  m.block(u - 0.14 * h, u + 0.14 * h, y, y + 0.22 * h, d - 0.15 * h, d + 0.1 * h, p)
  round(m, pose, [[0.14, 0.2], [0.142, 0.27], [0.105, 0.37], [0.118, 0.49], [0.132, 0.56], [0.085, 0.61], [0.035, 0.632], [0.035, 0.67]], p, 12, 0, 0.8)
  for (const s of [-1, 1]) {
    limb(m, at([s * 0.06, 0.26, 0]), at([s * 0.08, 0.275, 0.22]), 0.078 * h, 0.07 * h, p)
    limb(m, at([s * 0.08, 0.3, 0.215]), at([s * 0.085, 0.02, 0.235]), 0.07 * h, 0.062 * h, p)
    limb(m, at([s * 0.085, 0.02, 0.24]), at([s * 0.095, 0.018, 0.33]), 0.032 * h, 0.022 * h, p, 5)
  }
  // The cloth between the shins.
  m.quad(at([-0.09, 0.015, 0.285]), at([0.09, 0.015, 0.285]), at([0.08, 0.3, 0.27]), at([-0.08, 0.3, 0.27]), p, 0.5, 0.7)
  mass(m, pose, p, 0.2, 0.61, 0.15, 0.15)
  mass(m, { ...pose, d: d + 0.13 * h }, p, 0, 0.32, 0.19, 0.17)
  above(m, p, pose, SEATED, LAP)
}

/** Head and shoulders, `h` tall. */
export function bust(m: Mason, p: Paint, pose: Pose): void {
  round(m, pose, [[0.25, 0], [0.29, 0.16], [0.34, 0.3], [0.31, 0.38], [0.17, 0.46], [0.11, 0.5], [0.105, 0.6]], p, 16, 0, 0.66)
  round(m, pose, [[0.09, 0.52], [0.145, 0.6], [0.175, 0.74], [0.165, 0.87], [0.1, 0.97], [0, 1]], pose.skin ?? p, 12, 0, 1.12)
  mass(m, pose, p, 0, 0.47, 0.36, 0.34)
  mass(m, pose, pose.skin ?? p, 0.35, 0.99, 0.13, 0.12, 4, 1)
}

const place = ({ h, y, u = 0, d = 0 }: Pose) => ([a, b, c]: Spot): Spot => [u + a * h, y + b * h, d + c * h]
/** A turned piece in heights of the figure. */
export function round(m: Mason, { h, y, u = 0, d = 0 }: Pose, profile: readonly Point[], p: Paint, n: number, folds = 0, squash = 1, back = 0): void {
  m.turned(u, d - back * h, y, profile.map(([r, t]): Point => [r * h, t * h]), p, n, folds, squash)
}
function above(m: Mason, p: Paint, pose: Pose, drop: number, idle: readonly Arm[]): void {
  const { h, skin = p, arms = idle } = pose, at = place({ ...pose, y: pose.y - drop * h })
  round(m, { ...pose, y: pose.y - drop * h }, [[0.03, 0.865], [0.05, 0.885], [0.061, 0.925], [0.056, 0.965], [0.034, 0.99], [0, 1]], skin, 10, 0, 1.12)
  mass(m, { ...pose, y: pose.y - drop * h }, skin, 0.72, 0.99, 0.06, 0.055, 4, 1)
  // An arm that hangs is lost against the body from there; one that reaches out is not.
  for (const [shoulder, , hand] of arms) if (Math.abs(hand[0]) > 0.19 || hand[1] > 0.9) {
    const { across } = m
    m.across = true
    limb(m, at(shoulder), at(hand), 0.036 * h, 0.034 * h, p, 3)
    m.across = across
  }
  for (const [shoulder, elbow, hand] of arms) {
    limb(m, at(shoulder), at(elbow), 0.044 * h, 0.034 * h, p, 6)
    limb(m, at(elbow), at(hand), 0.034 * h, 0.022 * h, p, 6)
    limb(m, at(hand), at([hand[0] * 0.94, hand[1] + (hand[1] - elbow[1]) * 0.22, hand[2] + (hand[2] - elbow[2]) * 0.22]), 0.024 * h, 0.018 * h, skin, 5)
  }
}

/** Rings from the outside in, of (radius, height, light) round a spot, where no snow lies: it goes by the normal, and these lie down. The outer one may be as ragged as the edge of a thaw. */
export function bare(m: Mason, [x, z]: Point, n: number, rings: readonly Spot[], p: Paint, ragged = 0): void {
  const lying: Spot = [0.48, 0.3, 0.82]
  m.at([0, 0], [1, 0])
  for (let i = 0; i + 1 < rings.length; i += 1) for (let k = 0; k < n; k += 1) {
    const [r, y, light] = rings[i]!, [s, v, dim] = rings[i + 1]!, a = (k / n) * ROUND, b = ((k + 1) / n) * ROUND
    const at = (radius: number, height: number, t: number): Spot => [x + Math.cos(t) * radius, height, z + Math.sin(t) * radius]
    const thaw = (t: number): number => (i ? r : r * (1 + ragged * (Math.sin(t * 3 + 1) + 0.7 * Math.sin(t * 7) + 0.5 * Math.sin(t * 13 + 2))))
    m.quad(at(thaw(b), y, b), at(thaw(a), y, a), at(s, v, a), at(s, v, b), p, 0.5, [light, light, dim, dim], [lying, lying, lying, lying])
  }
}
