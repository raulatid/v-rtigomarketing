/** The streets as lines one can travel, and the ground one can stand on. */
import { MAP_MIN, MAP_SIZE, PEDESTRIAN_CLASS, type CityIndex } from './format'

export interface Path {
  name: string
  festive: boolean
  width: number
  kind: number
  /** 1 along the line, -1 against it, 0 both ways. */
  way: -1 | 0 | 1
  lanes: number
  points: Float32Array
  /** Distance from the start at each point. */
  at: Float32Array
  length: number
}
export interface Spot { x: number; z: number; dx: number; dz: number }

export function readPaths(index: CityIndex): Path[] {
  return index.streets.flatMap(([name, festive, width, kind, line, way, lanes]) => {
    const points = Float32Array.from(line)
    const at = new Float32Array(points.length / 2)
    for (let i = 1; i < at.length; i += 1) {
      at[i] = at[i - 1]! + Math.hypot(points[i * 2]! - points[i * 2 - 2]!, points[i * 2 + 1]! - points[i * 2 - 1]!)
    }
    const length = at[at.length - 1]!
    return length > 1 ? [{ name: index.names[name]!, festive: festive === 1, width, kind, way, lanes: lanes || Math.max(1, Math.round((width - 0.8) / 3.1)), points, at, length }] : []
  })
}
export const isRoad = (path: Path): boolean => path.kind < PEDESTRIAN_CLASS

export function along(path: Path, s: number, out: Spot): Spot {
  const { at, points } = path
  let low = 0, high = at.length - 1
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (at[middle]! <= s) low = middle
    else high = middle
  }
  const span = at[low + 1]! - at[low]! || 1, t = (s - at[low]!) / span
  const x0 = points[low * 2]!, z0 = points[low * 2 + 1]!, x1 = points[low * 2 + 2]!, z1 = points[low * 2 + 3]!
  out.x = x0 + (x1 - x0) * t
  out.z = z0 + (z1 - z0) * t
  out.dx = (x1 - x0) / span
  out.dz = (z1 - z0) / span
  return out
}

export class Terrain {
  /** Before the stalls of the markets, x z and which way whoever buys there looks. */
  readonly counters: number[] = []
  constructor(private readonly mask: Uint8Array) {}
  /** 0 free, 1 wall, 2 water, 3 roadway; walls all round the map. */
  kind(x: number, z: number): number {
    const i = Math.floor(x - MAP_MIN.x), j = Math.floor(z - MAP_MIN.z)
    return i < 4 || j < 4 || i >= MAP_SIZE - 64 || j >= MAP_SIZE - 4 ? 1 : this.mask[j * MAP_SIZE + i]!
  }
  blocked(x: number, z: number): boolean {
    const kind = this.kind(x, z)
    return kind === 1 || kind === 2
  }
  fits(x: number, z: number, radius: number): boolean {
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4
      if (this.blocked(x + Math.cos(a) * radius, z + Math.sin(a) * radius)) return false
    }
    return !this.blocked(x, z)
  }
  /** Metres to the first wall, up to `most`. */
  reach(x: number, z: number, dx: number, dz: number, most: number): number {
    for (let d = 0.5; d < most; d += 0.5) if (this.kind(x + dx * d, z + dz * d) === 1) return d
    return most
  }
  block(x: number, z: number): void {
    const i = Math.floor(x - MAP_MIN.x), j = Math.floor(z - MAP_MIN.z)
    if (i >= 0 && j >= 0 && i < MAP_SIZE && j < MAP_SIZE) this.mask[j * MAP_SIZE + i] = 1
  }
}
