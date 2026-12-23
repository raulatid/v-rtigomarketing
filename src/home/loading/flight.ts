/**
 * The first seconds of the city's own flight (`fly` in `createCity.ts`), so that the picture arrives exactly where the
 * city opens. Whoever changes that flight changes this one. On top of it, how far the eye has gone in towards the
 * tower: the loading screen leans in while the light comes down and draws back as it spreads.
 */
export type Vec = [number, number, number]
export interface Pose { eye: Vec; right: Vec; up: Vec; back: Vec }

/** `ENTRY` in `createCity.ts`: the second of the flight the city opens on, and the one in the plates. */
export const ENTRY = 14.9

/** `closer`: metres in from there, straight at what it looks at. */
export function poseAt(seconds: number, lookAt: number, closer = 0): Pose {
  const a = 2.16 + Math.sin(seconds * 0.021) * 0.55, r = 410 + Math.sin(seconds * 0.033) * 50
  const eye: Vec = [Math.cos(a) * r, 128 + Math.sin(seconds * 0.027 + 1) * 24, Math.sin(a) * r]
  const long = Math.hypot(eye[0], eye[1] - lookAt, eye[2]), flat = Math.hypot(eye[0], eye[2])
  const back: Vec = [eye[0] / long, (eye[1] - lookAt) / long, eye[2] / long]
  const right: Vec = [eye[2] / flat, 0, -eye[0] / flat]
  const up: Vec = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]]
  return { eye: [eye[0] - back[0] * closer, eye[1] - back[1] * closer, eye[2] - back[2] * closer], right, up, back }
}

/** From `far` away, closing at `pace`, to exactly there and at rest: `share`, 0 to 1 of `long` seconds. */
export function arrive(far: number, pace: number, long: number, share: number): number {
  const t = Math.min(1, share), u = t * t, w = u * t
  return (2 * w - 3 * u + 1) * far + (w - 2 * u + t) * pace * long
}
