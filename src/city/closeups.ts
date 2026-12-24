/**
 * The windows with somebody in them, and Vértigo's own front: lights among thousands from the air. Pressed, the eye goes up
 * to them; there the hand leans it a little to each side, to see the room behind, and leaving goes back to where it was.
 */
import * as THREE from 'three'
import { heightOf, PARAPET, WALL_FIELDS } from './format'
import { spot, rim, TENTH } from './landmarks/hispaniaPlan'
import { CORNERS, TOP, WIDE } from './landmarks/officePlan'
import { ALONG, HALF, LINTEL, MIDDLE, SILL } from './playerWindow'

type V3 = readonly [x: number, y: number, z: number]
/** Its middle, the way it faces on the plan, and the metres round its middle that have to be in the picture. */
export interface Sight { name: string; at: V3; out: readonly [x: number, z: number]; wide: number; high: number }

const [[AX, AZ], [BX, BZ]] = [CORNERS[1], CORNERS[2]], LONG = Math.hypot(BX - AX, BZ - AZ)
const [HX, HZ] = spot([4.36, 20.9]), [OX, OZ] = spot([4.36, 21.9])
export const SIGHTS: readonly Sight[] = [
  { name: 'player', at: MIDDLE, out: [-ALONG[1], ALONG[0]], wide: HALF * 2, high: LINTEL - SILL },
  { name: 'hispania', at: [HX, rim(TENTH) + 0.5, HZ], out: [OX - HX, OZ - HZ], wide: 2.3, high: 1.5 },
  { name: 'office', at: [(AX + BX) / 2, TOP / 2, (AZ + BZ) / 2], out: [(AZ - BZ) / LONG, (BX - AX) / LONG], wide: WIDE, high: TOP },
]

/** How much of the picture it takes up. */
const SHARE = 0.68
/** Farther than this it is not told from any other light. */
const FAR = 460
/** Pixels round its middle where it is pressed, at the least. */
const LEAST = { finger: 26, mouse: 13 } as const
/** How far the hand leans the eye, in radians: to the sides, down and up. */
const LEAN = { side: 0.4, down: -0.12, up: 0.3 } as const
/** Shares of the way there: how close two fingers bring it, and how far they take it before it is leaving. */
const REACH = { near: 0.62, far: 1.16, gone: 1.3 } as const

const clamp = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value))
/** Of a flight: it leaves and arrives without a jolt. */
const gentle = (t: number): number => t * t * t * (t * (t * 6 - 15) + 10)

/** Whether a house stands between the eye and a point. */
export function covered(walls: Float32Array, eye: THREE.Vector3, [x, y, z]: V3): boolean {
  const dx = x - eye.x, dz = z - eye.z
  for (let i = 0; i < walls.length; i += WALL_FIELDS) {
    const ax = walls[i]! - eye.x, az = walls[i + 1]! - eye.z, ex = walls[i + 2]! - walls[i]!, ez = walls[i + 3]! - walls[i + 1]!, cross = dx * ez - dz * ex
    if (Math.abs(cross) < 1e-6) continue
    const along = (ax * ez - az * ex) / cross, across = (ax * dz - az * dx) / cross
    if (along > 0 && along < 1 && across >= 0 && across <= 1 && eye.y + (y - eye.y) * along < heightOf(walls[i + 7]!) + PARAPET) return true
  }
  return false
}

export function createCloseups(camera: THREE.PerspectiveCamera, walls: Float32Array, still: boolean) {
  const from = new THREE.Vector3(), way = new THREE.Vector3(), to = new THREE.Vector3(), at = new THREE.Vector3(), fromTurn = new THREE.Quaternion(), turn = new THREE.Quaternion()
  const goal = { side: 0, up: 0, reach: 1 }, now = { ...goal }
  let on: Sight | null = null, share = 0, time = 1, clock = 0

  /** Metres from it to have it whole in the picture, upright or lying down. */
  const away = ({ wide, high }: Sight): number => {
    const half = Math.tan((camera.fov * Math.PI) / 360)
    return Math.max(high, wide / camera.aspect) / (2 * half * SHARE)
  }
  return {
    get on(): Sight | null { return on },
    /** On the way there: nobody is to be kept waiting for by anything heavy. */
    get moving(): boolean { return on !== null && share < 1 },
    /** The one under a point of the picture (-1 to 1 both ways), if it can be seen from here. `tall`: of the picture, in CSS pixels. */
    under(right: number, up: number, tall: number, finger: boolean): Sight | null {
      if (on) return null
      const eye = camera.position, least = finger ? LEAST.finger : LEAST.mouse
      return SIGHTS.find((sight) => {
        const [x, y, z] = sight.at, dx = eye.x - x, dz = eye.z - z, far = Math.hypot(dx, eye.y - y, dz)
        if (far > FAR || dx * sight.out[0] + dz * sight.out[1] < far * 0.12) return false
        to.set(x, y, z).project(camera)
        const pixels = tall / (2 * Math.tan((camera.fov * Math.PI) / 360) * far)
        if (Math.abs(to.x - right) * camera.aspect * tall > 2 * Math.max(least, (sight.wide * pixels) / 2) || Math.abs(to.y - up) * tall > 2 * Math.max(least, (sight.high * pixels) / 2)) return false
        return !covered(walls, eye, [x + sight.out[0] * 0.6, y, z + sight.out[1] * 0.6])
      }) ?? null
    },
    go(sight: Sight): void {
      on = sight
      share = 0
      Object.assign(goal, { side: 0, up: 0, reach: 1 })
      Object.assign(now, goal)
      at.set(...sight.at)
      from.copy(camera.position)
      fromTurn.copy(camera.quaternion)
      const far = from.distanceTo(at)
      // It was seen from there, so nothing stands on that line: the way goes by it nearly to the end, and turns to face it.
      way.copy(from).sub(at).multiplyScalar(Math.min(0.4, (away(sight) * 3) / far)).add(at)
      time = clamp(1.7 + far / 260, 2, 3.4)
    },
    drop(): void { on = null },
    lean(right: number, down: number): void {
      goal.side = clamp(goal.side - right * 0.5, -LEAN.side, LEAN.side)
      goal.up = clamp(goal.up + down * 0.5, LEAN.down, LEAN.up)
    },
    /** False when it has been taken so far off that it is leaving. */
    zoom(times: number): boolean {
      if (share < 1) return true
      if (goal.reach * times > REACH.gone) return false
      goal.reach = clamp(goal.reach * times, REACH.near, REACH.gone)
      return true
    },
    /** Puts the camera where it goes. */
    step(elapsed: number): void {
      if (!on) return
      clock += elapsed
      share = still ? 1 : Math.min(1, share + elapsed / time)
      const ease = still ? 1 : 1 - Math.exp(-elapsed * 6)
      // Let go past the end of its string, it comes back.
      goal.reach -= Math.max(0, goal.reach - REACH.far) * ease * 0.5
      for (const key of ['side', 'up', 'reach'] as const) now[key] += (goal[key] - now[key]) * ease
      // Whoever looks breathes.
      const side = now.side + (still ? 0 : Math.sin(clock * 0.31) * 0.035), up = now.up + (still ? 0 : Math.sin(clock * 0.23 + 1) * 0.014)
      const [ox, oz] = on.out, reach = away(on) * now.reach, flat = Math.cos(up) * reach, a = Math.cos(side) * flat, b = Math.sin(side) * flat
      to.set(at.x + ox * a - oz * b, at.y + Math.sin(up) * reach, at.z + oz * a + ox * b)
      const t = gentle(share), u = 1 - t, { position } = camera
      position.set(0, 0, 0).addScaledVector(from, u * u).addScaledVector(way, 2 * u * t).addScaledVector(to, t * t)
      camera.lookAt(at)
      if (share < 1) camera.quaternion.copy(turn.slerpQuaternions(fromTurn, camera.quaternion, gentle(Math.min(1, share * 1.7))))
    },
  }
}

export type Closeups = ReturnType<typeof createCloseups>
