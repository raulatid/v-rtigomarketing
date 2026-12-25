/** What the palaces and public buildings of the old town are drawn with: lamps, roofs said in the city's own axes, and foliage in low relief. */
import { type Flood, type Mason, paint, type Paint, type Point } from './mason'

export const WARM = [1.0, 0.72, 0.42] as const, WHITE = [1.0, 0.86, 0.66] as const
export const flood = (colour: Flood['colour'], power: number, from: readonly number[] = [0], reach = 9): Flood =>
  ({ colour: [colour[0] * power, colour[1] * power, colour[2] * power], from, reach })
export const UNLIT = flood(WHITE, 0)
export const DARK_WOOD = paint(0x3a2618, 'wood'), VOID = paint(0x0b0a0a, 'plaster')

export type Spot = readonly [number, number, number]
export type Side = readonly [Point, Point]
/** Four corners, in their order round the block. */
export type Four = readonly [Point, Point, Point, Point]
export const mid = (a: Point, b: Point, t = 0.5): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const lift = (p: Point, y: number): Spot => [p[0], y, p[1]]
export const lengthOf = ([a, b]: Side): number => Math.hypot(b[0] - a[0], b[1] - a[1])
/** Where a side looks: its unit normal towards the street. */
export const facing = ([a, b]: Side): Point => { const l = lengthOf([a, b]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }

/** One plane, turned to face the sky, or away from `inside` when it stands `upright`, that says how lit it is. */
export function plane(m: Mason, a: Spot, b: Spot, c: Spot, d: Spot, p: Paint, inside?: Point, upright?: number): void {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const
  const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]] as const
  const good = inside ? n[0] * (a[0] - inside[0]) + n[2] * (a[2] - inside[1]) : n[1]
  // Under snow every slope is the same white: a little more sky to the south-west tells them apart.
  const shade = inside && upright ? upright : 0.68 + (0.42 * Math.sign(good) * (n[2] * 0.75 - n[0] * 0.66)) / (Math.hypot(...n) || 1)
  if (good >= 0) m.quad(a, b, c, d, p, 0.5, shade)
  else m.quad(b, a, d, c, p, 0.5, shade)
}
/** Two slopes, or four when `cut` pulls the ridge in. Its short ends are ab and cd. */
export function roof(m: Mason, [a, b, c, d]: Four, y: number, rise: number, p: Paint, cut = 0, end = p, upright?: number): void {
  m.at([0, 0], [1, 0])
  m.flood = UNLIT
  const e = mid(a, b), f = mid(c, d), r0 = lift(mid(e, f, cut), y + rise), r1 = lift(mid(e, f, 1 - cut), y + rise), heart = mid(e, f)
  plane(m, lift(b, y), lift(c, y), r1, r0, p)
  plane(m, lift(d, y), lift(a, y), r0, r1, p)
  plane(m, lift(a, y), lift(b, y), r0, r0, cut ? p : end, cut ? undefined : heart, upright)
  plane(m, lift(c, y), lift(d, y), r1, r1, cut ? p : end, cut ? undefined : heart, upright)
}
/** A leaf in low relief: two slopes from a raised rib, dark round the edge. Too steep to hold snow, whatever its angle. */
export function leaf(m: Mason, u: number, y: number, turn: number, long: number, wide: number, d: number, out: number, p: Paint): void {
  const c = Math.cos(turn), s = Math.sin(turn), at = (a: number, b: number, h: number): Spot => [u + c * a - s * b, y + s * a + c * b, d + h]
  const foot = at(-long / 2, 0, 0.005), tip = at(long / 2, 0, 0.005), rib = at(-long * 0.08, 0, out)
  for (const k of [-1, 1]) {
    const edge = at(-long * 0.1, (k * wide) / 2, 0.005), n: Spot = [-s * k * 0.62, c * k * 0.36, 0.7], shades = [0.7, 0.42, 0.7, 1] as const
    if (k < 0) m.quad(foot, edge, tip, rib, p, 0.5, shades, [n, n, n, n])
    else m.quad(tip, edge, foot, rib, p, 0.5, shades, [n, n, n, n])
  }
}
/** Foliage along a field: leaves at both sides of a stem that waves. */
export function carve(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, p: Paint, n: number, out = 0.08, share = 0.8): void {
  const wide = u1 - u0 > y1 - y0, length = wide ? u1 - u0 : y1 - y0, across = wide ? y1 - y0 : u1 - u0, step = length / n, long = Math.min(across * share, step * 1.5)
  for (let i = 0; i < n; i += 1) for (const k of [-1, 1]) {
    const t = (i + 0.5) * step, off = k * across * 0.22 + (i % 2 ? 1 : -1) * across * 0.07, turn = k * (0.75 + 0.5 * m.random()) + (wide ? 0 : Math.PI / 2)
    leaf(m, wide ? u0 + t : (u0 + u1) / 2 - off, wide ? (y0 + y1) / 2 + off : y0 + t, turn, long * (0.85 + 0.3 * m.random()), long * 0.5, d, out * (0.7 + 0.6 * m.random()), p)
  }
}
