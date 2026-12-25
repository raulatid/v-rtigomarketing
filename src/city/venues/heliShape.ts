/**
 * The body of the helicopter as numbers, one for whoever sees it from the city and for whoever sits in it: a round of points at each
 * place along it. In its own metres: x ahead, y up from its middle, z to the right.
 */
const { abs, cos, max, min, PI, sign, sin } = Math

/** Along it from the tail boom to the nose: half as wide as there, its top and its bottom. */
const RINGS = [
  [-1.95, 0.42, 0.74, -0.12], [-1.45, 0.66, 0.90, -0.62], [-0.7, 0.78, 0.98, -0.94], [0.2, 0.81, 1.0, -1.02], [0.8, 0.80, 0.95, -1.02], [1.2, 0.77, 0.80, -1.0], [1.6, 0.68, 0.54, -0.95], [1.95, 0.52, 0.20, -0.85], [2.25, 0.28, -0.16, -0.68], [2.4, 0.03, -0.40, -0.46],
] as const
/** Where the body begins and ends. */
export const TAIL = RINGS[0][0], NOSE = RINGS[RINGS.length - 1]![0]
function ring(x: number): readonly [wide: number, top: number, bottom: number] {
  let i = 0
  while (i < RINGS.length - 2 && RINGS[i + 1]![0] < x) i += 1
  const a = RINGS[i]!, b = RINGS[i + 1]!, before = RINGS[max(0, i - 1)]!, after = RINGS[min(RINGS.length - 1, i + 2)]!, h = b[0] - a[0], t = max(0, min(1, (x - a[0]) / h))
  return [1, 2, 3].map((k) => {
    const m0 = ((b[k]! - before[k]!) / (b[0] - before[0])) * h, m1 = ((after[k]! - a[k]!) / (after[0] - a[0])) * h, t2 = t * t, t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * a[k]! + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k]! + (t3 - t2) * m1
  }) as unknown as readonly [number, number, number]
}
const round = (v: number): number => sign(v) * abs(v) ** 0.74

/**
 * A point of its skin. `u`: along it, at the height of the sills; the posts lean back from there up, more the nearer to the nose. `t`:
 * from the middle of the belly, 0, by the side to the middle of the roof, 1. `s`: which side. `off`: metres off it, inwards if negative.
 */
export function skin(u: number, t: number, s: number, off = 0): readonly [number, number, number] {
  const a = PI * (t - 0.5), up = sin(a), lean = max(0, up) * max(0, Math.min(1, (u - 0.55) / 0.9)) * 0.30
  const x = max(TAIL, min(NOSE, u - lean)), [wide, top, bottom] = ring(x), high = (top - bottom) / 2 + off, w = max(0.006, wide + off)
  return [x, (top + bottom) / 2 + round(up) * high, s * round(max(0, cos(a))) * w]
}
/** How high its skin is over that point of its plan. */
export function crownAt(x: number, z: number): number {
  const [wide, top, bottom] = ring(max(TAIL, min(NOSE, x))), c = min(1, abs(z) / wide) ** (1 / 0.74)
  return (top + bottom) / 2 + round(Math.sqrt(1 - c * c)) * ((top - bottom) / 2)
}
/** The housing of its engines and of the foot of its mast. `v`: from its front to its back; `a`: round it, from one side over the top. Narrow between the two windows overhead, and as wide as both engines behind them. */
export function cowl(v: number, a: number, off = 0): readonly [number, number, number] {
  const x = 0.84 - v * 2.81, k = max(0, min(1, (0.20 - x) / 0.52)), wide = (0.15 * min(1, v / 0.09) ** 0.5 + 0.36 * k * k * (3 - 2 * k)) * max(0.05, min(1, (1.02 - v) / 0.55)) ** 0.5 + 0.01 + off, high = 0.40 * sin(PI * min(1, 0.06 + v * 0.80)) ** 0.7 + off
  return [x, max(0.86 + sin(a) * high - 0.12 * v, crownAt(x, cos(a) * wide) - 0.012), -cos(a) * wide]
}
/** The boom of the tail: how thick it is, and how high its middle, from where the body leaves it to its end. */
export const BOOM = { from: -1.8, to: -5.75 } as const
export const boom = (t: number): { x: number; y: number; r: number } => ({ x: BOOM.from + (BOOM.to - BOOM.from) * t, y: 0.36 + 0.16 * t, r: 0.36 - 0.21 * Math.sqrt(t) })
/** The ring in which the fan of the tail turns, and the axle of the rotor. */
export const FAN = { x: -6.28, y: 0.55, r: 0.52 } as const
export const HUB = { x: 0.05, y: 1.52, blades: 4 } as const
/** The windows of a side, between two posts and two strings of the skin, and how round their corners are: all alike, or each, from the lower one ahead round by the upper one. */
export const PANES: readonly (readonly [u0: number, u1: number, t0: number, t1: number, corner: number | readonly [number, number, number, number]])[] = [
  // The windshield, half of it to each side of the middle post; the window of the door; the one of the door behind; the one over the head; the one at one's feet; and the shell at the back.
  [1.17, 2.36, 0.450, 0.9895, [0.07, 0.03, 0.09, 0.12]], [0.22, 1.10, 0.440, 0.815, 0.13], [-1.02, 0.10, 0.455, 0.800, 0.13], [0.16, 0.78, 0.850, 0.960, 0.07], [1.44, 2.02, 0.170, 0.375, 0.10], [-1.72, -1.16, 0.475, 0.780, 0.10],
]
/** The three screens of the desk: the middle of each from the middle of its foot, and half of its width and of its height. Between the first two there is room for the lever. */
export const SCREENS: readonly (readonly [x: number, y: number, wide: number, high: number])[] = [[0.290, 0.205, 0.130, 0.112], [-0.030, 0.205, 0.128, 0.112], [-0.335, 0.205, 0.145, 0.112]]
