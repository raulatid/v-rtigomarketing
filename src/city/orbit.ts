/**
 * The city held by hand from above: a point on the ground, and the eye at the
 * end of a string from it. Every order moves a goal and the eye follows it, so
 * a hand that lets go still leaves the city turning a moment.
 */
export interface Pose { x: number; y: number; z: number; atX: number; atY: number; atZ: number }

interface Hold { yaw: number; pitch: number; reach: number; x: number; z: number }

/** The string's length, in metres. */
export const REACH = { near: 95, far: 760 }
/** Its angle over the ground: from just above the roofs to nearly straight down. */
export const PITCH = { low: 0.17, high: 1.42 }
/** The eye keeps over the roofs, which are seldom higher. */
export const CEILING = 46
/** How far from the tower the point on the ground may wander. */
const ROAM = 950
/** Left alone this long, the city goes back to turning by itself. */
const PATIENCE = 5
const DRIFT = 0.016

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value))

export class Orbit {
  private readonly now: Hold = { yaw: 0, pitch: 0.4, reach: 400, x: 0, z: 0 }
  private readonly goal: Hold = { ...this.now }
  private idle = 0
  private way = 1

  /** Takes over from wherever the eye is, without a jolt. */
  take({ x, y, z, atX, atY, atZ }: Pose): void {
    const dx = x - atX, dy = y - atY, dz = z - atZ
    Object.assign(this.now, { yaw: Math.atan2(dz, dx), pitch: Math.atan2(dy, Math.hypot(dx, dz)), reach: Math.hypot(dx, dy, dz), x: atX, z: atZ })
    Object.assign(this.goal, this.now)
    this.idle = 0
  }

  /** The hand drags the city `right` and `down`, in radians. */
  turn(right: number, down: number): void {
    this.goal.yaw += right
    this.goal.pitch = clamp(this.goal.pitch + down, PITCH.low, PITCH.high)
    if (Math.abs(right) > 0.0005) this.way = Math.sign(right)
    this.idle = 0
  }

  /** Over one goes away, under one comes closer. Whoever was taken up further than the hand goes can only come back from there. */
  zoom(times: number): void {
    this.goal.reach = clamp(this.goal.reach * times, REACH.near, Math.max(REACH.far, this.goal.reach))
    this.idle = 0
  }
  /** How long the string is going to be. */
  get reach(): number { return this.goal.reach }

  /** It does not go back to turning by itself for now. */
  rest(): void { this.idle = 0 }

  /** Slides the ground under the hand, in shares of the string. */
  pan(right: number, down: number): void {
    const { yaw, reach } = this.goal, s = Math.sin(yaw), c = Math.cos(yaw)
    this.centre(this.goal.x + (-right * s - down * c) * reach, this.goal.z + (right * c - down * s) * reach)
  }

  centre(x: number, z: number): void {
    const away = Math.hypot(x, z), share = away > ROAM ? ROAM / away : 1
    this.goal.x = x * share
    this.goal.z = z * share
    this.idle = 0
  }

  /** Moves on by `elapsed` seconds. `still` for whoever asked for no motion: it obeys, and does not drift. */
  step(elapsed: number, still: boolean): void {
    this.idle += elapsed
    if (!still) this.goal.yaw += this.way * DRIFT * elapsed * clamp((this.idle - PATIENCE) / 3, 0, 1)
    const ease = still ? 1 : 1 - Math.exp(-elapsed * 7)
    for (const key of ['yaw', 'pitch', 'reach', 'x', 'z'] as const) this.now[key] += (this.goal[key] - this.now[key]) * ease
  }

  /** `up` is the height it looks at from afar; from close by it looks at the street. */
  pose(up: number): Pose {
    const { yaw, pitch, reach, x, z } = this.now
    const atY = up * clamp((reach - REACH.near) / 280, 0.15, 1), flat = Math.cos(pitch) * reach
    return { x: x + Math.cos(yaw) * flat, y: Math.max(CEILING, atY + Math.sin(pitch) * reach), z: z + Math.sin(yaw) * flat, atX: x, atY, atZ: z }
  }
}
