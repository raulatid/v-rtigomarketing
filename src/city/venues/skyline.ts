/**
 * The roofs that stand round something, to know whether it is seen from the air: what cannot be seen is not pressed. For each stretch of
 * the horizon it keeps the one that stands highest over it, how far off and how high. `../wheel.ts` has the same for its axle.
 */
import { heightOf, WALL_FIELDS } from '../format'

const { atan2, ceil, floor, hypot, PI } = Math
const STRETCHES = 72

export class Skyline {
  private readonly roofs = new Float32Array(STRETCHES * 2)

  /** `x`, `y`, `z`: of the thing, in the city's metres. `clear`: how far round it nothing counts, being itself or its own yard. */
  constructor(walls: Float32Array, private readonly x: number, private readonly y: number, private readonly z: number, clear: number, reach = 400) {
    const { roofs } = this
    for (let i = 0; i < walls.length; i += WALL_FIELDS) {
      const ax = walls[i]! - x, az = walls[i + 1]! - z, high = heightOf(walls[i + 7]!) - y
      if (Math.abs(ax) > reach || Math.abs(az) > reach || high <= 0) continue
      const dx = walls[i + 2]! - x - ax, dz = walls[i + 3]! - z - az, n = ceil(hypot(dx, dz) / 2) + 1
      for (let k = 0; k <= n; k += 1) {
        const px = ax + (dx * k) / n, pz = az + (dz * k) / n, far = hypot(px, pz), at = this.stretch(px, pz)
        if (far > clear && (!roofs[at] || high / far > roofs[at + 1]! / roofs[at]!)) { roofs[at] = far; roofs[at + 1] = high }
      }
    }
  }
  private stretch(x: number, z: number): number { return (floor(((atan2(z, x) + PI) / (PI * 2)) * STRETCHES) % STRETCHES) * 2 }

  /** Whether a building is between that eye and it, by more than the ridge of a roof. */
  hides(eye: { x: number; y: number; z: number }): boolean {
    const dx = eye.x - this.x, dz = eye.z - this.z, away = hypot(dx, dz), at = this.stretch(dx, dz), far = this.roofs[at]!
    return far > 0 && away > far && ((eye.y - this.y) * far) / away < this.roofs[at + 1]! - 1
  }
}
