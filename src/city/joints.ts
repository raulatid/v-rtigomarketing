/** Where the streets meet, and where people and cars can come from. */
import { Places } from './nearField'
import { along, type Path, type Spot } from './paths'

export type Joints = Map<string, { path: Path; s: number }[]>
export const jointKey = (x: number, z: number): string => `${Math.round(x)},${Math.round(z)}`
/** Which lines touch each point. */
export function jointsOf(list: Path[]): Joints {
  const joints: Joints = new Map()
  for (const path of list) {
    for (let i = 0; i < path.at.length; i += 1) {
      const key = jointKey(path.points[i * 2]!, path.points[i * 2 + 1]!)
      const joint = joints.get(key)
      if (joint) joint.push({ path, s: path.at[i]! })
      else joints.set(key, [{ path, s: path.at[i]! }])
    }
  }
  return joints
}
/** Where people and cars can come from: a spot every few metres of every line. */
export function startsOf(list: Path[], step: number): Places {
  const data: number[] = [], spot: Spot = { x: 0, z: 0, dx: 1, dz: 0 }
  for (const [i, path] of list.entries()) {
    for (let s = step / 2; s < path.length; s += step) { along(path, s, spot); data.push(spot.x, spot.z, i, s) }
  }
  return new Places(new Float32Array(data), 4)
}
