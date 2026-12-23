/** A track one can travel: a point every metre, how high its rails lie and how fast its curves are taken. */
import type { Track } from './tramRoute'

/** Pavements and tramway lie at zero; where a street crosses it, the tramway goes down with the street. */
export const ROAD = -0.13
/** Rails, over whatever they are laid in. */
export const RAIL = 0.014
/** Seconds of comfort: metres a second squared across, going and stopping. */
const ACROSS = 0.95, FASTEST = 11.5, IN_STREETS = 8.5, BRAKE = 1.0

export interface TrackSpot { x: number; z: number; /** Along it. */ dx: number; dz: number; y: number }

/** Averages a list with its neighbours; past its ends it goes on as it was going. */
function soften(list: Float32Array, reach: number): Float32Array {
  const last = list.length - 1, weights = Array.from({ length: reach * 2 + 1 }, (_, i) => Math.exp(-3 * ((i - reach) / reach) ** 2)), sum = weights.reduce((a, b) => a + b, 0)
  const at = (i: number): number => i < 0 ? list[0]! + i * (list[1]! - list[0]!) : i > last ? list[last]! + (i - last) * (list[last]! - list[last - 1]!) : list[i]!
  return list.map((_, i) => weights.reduce((total, w, k) => total + w * at(i + k - reach), 0) / sum)
}

export class Line {
  readonly length: number
  readonly x: Float32Array
  readonly z: Float32Array
  /** Height of the tramway itself, with its ramps. */
  readonly bed: Float32Array
  /** The same for what runs on it, that takes the ramps gently. */
  private readonly y: Float32Array
  /** Metres a second, braking for the next curve included. */
  private readonly pace: Float32Array

  constructor(readonly track: Track) {
    const { points, roads } = track, n = points.length / 2, at = new Float32Array(n)
    for (let i = 1; i < n; i += 1) at[i] = at[i - 1]! + Math.hypot(points[i * 2]! - points[i * 2 - 2]!, points[i * 2 + 1]! - points[i * 2 - 1]!) / 10
    const count = Math.floor(at[n - 1]!) + 1
    this.length = count - 1
    const x = new Float32Array(count), z = new Float32Array(count)
    for (let i = 0, k = 0; i < count; i += 1) {
      while (k < n - 2 && at[k + 1]! < i) k += 1
      const t = (i - at[k]!) / (at[k + 1]! - at[k]!)
      x[i] = (points[k * 2]! + (points[k * 2 + 2]! - points[k * 2]!) * t) / 10
      z[i] = (points[k * 2 + 1]! + (points[k * 2 + 3]! - points[k * 2 + 1]!) * t) / 10
    }
    this.x = soften(x, 5)
    this.z = soften(z, 5)
    this.bed = new Float32Array(count)
    for (let i = 0; i < count; i += 1) {
      // Down once in the street: over the pavement a ramp would sink into it.
      let deep = 0
      for (let k = 0; k < roads.length; k += 2) deep = Math.max(deep, Math.min(1, Math.max(0, Math.min(i - roads[k]!, roads[k + 1]! - i) / 3)))
      this.bed[i] = ROAD * deep + RAIL
    }
    this.y = soften(this.bed, 7)
    const pace = (this.pace = new Float32Array(count))
    for (let i = 0; i < count; i += 1) {
      const a = Math.max(0, i - 4), b = Math.min(count - 1, i + 4), turn = Math.abs(this.heading(b) - this.heading(a)), bend = Math.min(turn, Math.PI * 2 - turn) / (b - a)
      const street = this.bed[i]! < RAIL - 0.05
      pace[i] = Math.min(street ? IN_STREETS : FASTEST, Math.sqrt(ACROSS / Math.max(bend, 1e-4)))
    }
    // The tail is still in the curve when the nose has left it.
    const held = pace.slice()
    for (let i = 0; i < count; i += 1) for (let k = 1; k < 30 && k <= i; k += 1) held[i] = Math.min(held[i]!, pace[i - k]!)
    for (let i = count - 2; i >= 0; i -= 1) held[i] = Math.min(held[i]!, Math.sqrt(held[i + 1]! ** 2 + 2 * BRAKE * 0.7))
    pace.set(held)
  }

  private heading(i: number): number {
    const a = Math.max(0, i - 1), b = Math.min(this.length, i + 1)
    return Math.atan2(this.x[b]! - this.x[a]!, this.z[b]! - this.z[a]!)
  }

  at(s: number, out: TrackSpot): TrackSpot {
    const { x, z, y } = this, p = Math.max(1, Math.min(this.length - 2.001, s)), i = Math.floor(p), t = p - i
    // Tangents of a curve through the points, so that nothing turns by jerks.
    const ax = (x[i + 1]! - x[i - 1]!) / 2, az = (z[i + 1]! - z[i - 1]!) / 2, bx = (x[i + 2]! - x[i]!) / 2, bz = (z[i + 2]! - z[i]!) / 2
    const dx = ax + (bx - ax) * t, dz = az + (bz - az) * t, long = Math.hypot(dx, dz)
    // Past the ends of the track, straight on.
    out.dx = dx / long
    out.dz = dz / long
    out.x = x[i]! + (x[i + 1]! - x[i]!) * t + (s - p) * out.dx
    out.z = z[i]! + (z[i + 1]! - z[i]!) * t + (s - p) * out.dz
    out.y = y[i]! + (y[i + 1]! - y[i]!) * t
    return out
  }
  paceAt(s: number): number { return this.pace[Math.max(0, Math.min(this.length, Math.round(s)))]! }

  /** The metre of the track nearest to a point. */
  nearest(px: number, pz: number): number {
    let best = Infinity, at = 0
    for (let i = 0; i <= this.length; i += 1) {
      const d = (this.x[i]! - px) ** 2 + (this.z[i]! - pz) ** 2
      if (d < best) { best = d; at = i }
    }
    return at
  }
  /** How far it reaches to its left and right there. */
  reachAt(s: number): readonly [number, number] {
    const { reach } = this.track
    let k = 0
    while (k < reach.length - 6 && reach[k + 3]! < s) k += 3
    const t = Math.max(0, Math.min(1, (s - reach[k]!) / (reach[k + 3]! - reach[k]!)))
    return [(reach[k + 1]! + (reach[k + 4]! - reach[k + 1]!) * t) / 10, (reach[k + 2]! + (reach[k + 5]! - reach[k + 2]!) * t) / 10]
  }
  bedAt(s: number): number {
    const { beds } = this.track
    let k = 0
    while (k < beds.length - 2 && beds[k + 2]! <= s) k += 2
    return beds[k + 1]!
  }
}
