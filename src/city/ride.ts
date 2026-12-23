/** The scooter's motion: throttle, brake, steering, and the walls it slides along. */
import type { Terrain } from './paths'

export interface Controls { throttle: number; steer: number; boost: boolean }
export const TOP_SPEED = 25 / 3.6
const BOOST_SPEED = 45 / 3.6
const RADIUS = 0.42

export interface Ride {
  x: number
  z: number
  /** Heading: 0 looks to the south (+z), growing towards the east. */
  yaw: number
  speed: number
  steer: number
  /** Seconds in a row pushing without moving. */
  stuck: number
}

export function advance(ride: Ride, controls: Controls, terrain: Terrain, step: number): void {
  const top = controls.boost ? BOOST_SPEED : TOP_SPEED
  const { throttle } = controls
  let push = 0
  if (throttle > 0) push = ride.speed < 0 ? 9 : ride.speed < top * throttle ? 4.6 * (1 - 0.55 * Math.max(0, ride.speed / top)) : -2.4
  else if (throttle < 0) push = ride.speed > 0.05 ? -9.5 : ride.speed > -1.6 ? -2.2 : 0
  else push = -Math.sign(ride.speed) * Math.min(1.5, Math.abs(ride.speed) / Math.max(step, 1e-3))
  ride.speed += push * step
  ride.steer += (controls.steer - ride.steer) * Math.min(1, step * 7)
  const pace = Math.abs(ride.speed)
  // Standing still it turns on a foot; at speed it draws a wider curve.
  const turn = pace < 0.4 ? 1.5 : 1.95 / (1 + pace * 0.115)
  ride.yaw -= ride.steer * turn * step * (ride.speed < -0.05 ? -1 : 1)

  const dx = Math.sin(ride.yaw) * ride.speed * step, dz = Math.cos(ride.yaw) * ride.speed * step
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3))
  const fromX = ride.x, fromZ = ride.z
  for (let i = 0; i < steps; i += 1) {
    const x = ride.x + dx / steps, z = ride.z + dz / steps
    if (terrain.fits(x, z, RADIUS)) { ride.x = x; ride.z = z; continue }
    // Along the wall, whichever of the two axes is free.
    if (terrain.fits(x, ride.z, RADIUS)) { ride.x = x; ride.speed *= 1 - 0.25 / steps }
    else if (terrain.fits(ride.x, z, RADIUS)) { ride.z = z; ride.speed *= 1 - 0.25 / steps }
    else { ride.speed *= 0.2; break }
  }
  const moved = Math.hypot(ride.x - fromX, ride.z - fromZ)
  ride.stuck = Math.abs(throttle) > 0.3 && moved < 0.12 * step ? ride.stuck + step : 0
}

/** The nearest place where the scooter fits and can move on. */
export function nearestFree(terrain: Terrain, x: number, z: number): { x: number; z: number } {
  for (let r = 0; r < 240; r += 1) {
    const n = Math.max(1, r * 6)
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r
      if (terrain.fits(px, pz, 1.1)) return { x: px, z: pz }
    }
  }
  return { x, z }
}
