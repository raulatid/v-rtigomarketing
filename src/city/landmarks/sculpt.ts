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
  /** How tall, and the height it stands at. */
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

/** One body for all of them, `h` tall. */
export function person(m: Mason, p: Paint, { h, y, u = 0, d = 0, robe = false, arms = HANGING, skin = p }: Pose): void {
  const at = ([a, b, c]: Spot): Spot => [u + a * h, y + b * h, d + c * h]
  const round = (profile: readonly Point[], paint: Paint, n: number, folds: number, squash: number): void =>
    m.turned(u, d, y, profile.map(([r, t]): Point => [r * h, t * h]), paint, n, folds, squash)
  if (robe) round([[0.15, 0], [0.155, 0.02], [0.125, 0.25], [0.104, 0.48], [0.098, 0.6], [0.125, 0.72], [0.135, 0.79], [0.09, 0.84], [0.035, 0.865], [0.036, 0.9]], p, 16, 0.09, 0.78)
  else {
    round([[0.085, 0.46], [0.1, 0.5], [0.088, 0.6], [0.115, 0.72], [0.13, 0.79], [0.08, 0.84], [0.034, 0.862], [0.034, 0.9]], p, 12, 0, 0.72)
    for (const s of [-1, 1]) {
      limb(m, at([s * 0.052, 0.5, 0]), at([s * 0.06, 0.27, 0.012]), 0.062 * h, 0.046 * h, p)
      limb(m, at([s * 0.06, 0.28, 0.012]), at([s * 0.064, 0.03, -0.01]), 0.046 * h, 0.032 * h, p)
      limb(m, at([s * 0.064, 0.022, -0.03]), at([s * 0.075, 0.018, 0.085]), 0.03 * h, 0.022 * h, p, 5)
    }
  }
  round([[0.03, 0.865], [0.05, 0.885], [0.061, 0.925], [0.056, 0.965], [0.034, 0.99], [0, 1]], skin, 10, 0, 1.12)
  for (const [shoulder, elbow, hand] of arms) {
    limb(m, at(shoulder), at(elbow), 0.044 * h, 0.034 * h, p, 6)
    limb(m, at(elbow), at(hand), 0.034 * h, 0.022 * h, p, 6)
    limb(m, at(hand), at([hand[0] * 0.94, hand[1] + (hand[1] - elbow[1]) * 0.22, hand[2] + (hand[2] - elbow[2]) * 0.22]), 0.024 * h, 0.018 * h, skin, 5)
  }
}
