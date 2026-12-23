/**
 * What is painted and set on the roadway: lanes, arrows, zebra crossings, stop
 * lines, iron covers, and the tracks the traffic leaves in the snow. Laid out
 * from each street's own width, lanes and direction.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import type { Materials } from './materials'
import { along, isRoad, type Path, type Spot, type Terrain } from './paths'
import { seeded } from './shape'

const LEVEL = -0.13, PAINT = 6, IRON = 7
/** Side of the square each mesh covers, in metres: what is behind the eye is not drawn. */
const CELL = 512

class Sheet {
  readonly position: number[] = []
  readonly info: number[] = []
  readonly lane: number[] = []
  polygon(points: readonly (readonly [number, number])[], kind: number, y = LEVEL + 0.008): void {
    for (let i = 1; i + 1 < points.length; i += 1) {
      for (const [x, z] of [points[0]!, points[i]!, points[i + 1]!]) { this.position.push(x, y, z); this.info.push(kind, 0, 0, 0) }
    }
  }
}

export function buildRoads(data: CityData, paths: Path[], terrain: Terrain, materials: Materials): THREE.Group {
  const random = seeded(4030)
  const cells = new Map<string, { marks: Sheet; tracks: Sheet }>()
  const cellAt = (x: number, z: number): { marks: Sheet; tracks: Sheet } => {
    const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`
    let cell = cells.get(key)
    if (!cell) { cell = { marks: new Sheet(), tracks: new Sheet() }; cells.set(key, cell) }
    return cell
  }
  const roads = paths.filter((p) => isRoad(p) && p.kind < 11)
  const spot: Spot = { x: 0, z: 0, dx: 1, dz: 0 }

  // --- Where lanes stop: junctions and crossings ------------------------------------------
  const arms = new Map<string, { arms: number; reach: number }>()
  const keyOf = (x: number, z: number): string => `${Math.round(x)},${Math.round(z)}`
  for (const path of roads) {
    const n = path.at.length
    for (let i = 0; i < n; i += 1) {
      const key = keyOf(path.points[i * 2]!, path.points[i * 2 + 1]!), arm = arms.get(key) ?? { arms: 0, reach: 0 }
      arm.arms += i === 0 || i === n - 1 ? 1 : 2
      arm.reach = Math.max(arm.reach, path.width / 2 + 1.5)
      arms.set(key, arm)
    }
  }
  const stops: number[] = []
  for (const [key, arm] of arms) if (arm.arms > 2) { const [x, z] = key.split(',').map(Number); stops.push(x!, z!, arm.reach) }
  const c = data.crossings
  for (let i = 0; i < c.length; i += 5) stops.push(c[i]!, c[i + 1]!, 3.6)
  const grid = new Map<string, number[]>()
  for (let i = 0; i < stops.length; i += 3) {
    const key = `${Math.floor(stops[i]! / 32)},${Math.floor(stops[i + 1]! / 32)}`, list = grid.get(key)
    if (list) list.push(i)
    else grid.set(key, [i])
  }
  const clear = (x: number, z: number, more = 0): boolean => {
    const gx = Math.floor(x / 32), gz = Math.floor(z / 32)
    for (let i = -1; i <= 1; i += 1) for (let j = -1; j <= 1; j += 1) {
      for (const o of grid.get(`${gx + i},${gz + j}`) ?? []) if (Math.hypot(stops[o]! - x, stops[o + 1]! - z) < stops[o + 2]! + more) return false
    }
    return true
  }

  /** A shape in the lane's own axes: `f` metres ahead, `s` to the right. */
  const lay = (at: Spot, shape: readonly (readonly [number, number])[], kind: number, turn = 1): void => {
    const { x, z, dx, dz } = at, fx = dx * turn, fz = dz * turn
    cellAt(x, z).marks.polygon(shape.map(([f, s]) => [x + fx * f - fz * s, z + fz * f + fx * s] as const), kind)
  }
  const bar = (f0: number, f1: number, s0: number, s1: number): [number, number][] => [[f0, s0], [f1, s0], [f1, s1], [f0, s1]]

  for (const path of roads) {
    const { lanes, width } = path, lane = (width - 0.8) / lanes, first = -width / 2 + 0.4
    // Tracks in the snow, all along.
    ribbon(path, first, lane, lanes)
    for (let s = 2; s < path.length - 2; s += 5) {
      along(path, s, spot)
      if (terrain.kind(spot.x, spot.z) !== 3 || !clear(spot.x, spot.z)) continue
      if (lanes > 1) {
        for (let i = 1; i < lanes; i += 1) {
          // Both ways: a full line down the middle. One way: dashes.
          if (path.way === 0 && i === lanes / 2) lay(spot, bar(-2.52, 2.52, first + i * lane - 0.06, first + i * lane + 0.06), PAINT)
          else lay(spot, bar(-1, 1, first + i * lane - 0.055, first + i * lane + 0.055), PAINT)
        }
        for (const side of [first + 0.08, first + lanes * lane - 0.08]) lay(spot, bar(-2.52, 2.52, side - 0.05, side + 0.05), PAINT)
      }
      if (random() < 0.09) cover(spot, (random() - 0.5) * (width - 2), random() < 0.75 ? 0.31 : 0.42)
      if (random() < 0.12) lay(spot, bar(-0.32, 0.32, width / 2 - 0.36, width / 2 - 0.04), IRON)
    }
    // Arrows before each junction, for whoever comes that way.
    if (path.length > 45 && (lanes > 1 || path.kind < 8)) {
      for (const way of path.way === 0 ? [1, -1] as const : [path.way]) {
        const s = way > 0 ? path.length - 17 : 17
        along(path, s, spot)
        if (terrain.kind(spot.x, spot.z) !== 3 || !clear(spot.x, spot.z, 2)) continue
        const mine = path.way === 0 ? Math.max(1, Math.floor(lanes / 2)) : lanes
        for (let i = 0; i < mine; i += 1) {
          const off = width / 2 - 0.4 - (i + 0.5) * lane, right = i === 0 && mine > 1
          lay(spot, bar(-2.2, right ? 0.6 : 1, off - 0.075, off + 0.075), PAINT, way)
          if (right) {
            lay(spot, bar(0.45, 0.6, off, off + 0.55), PAINT, way)
            lay(spot, [[0.05, off + 0.5], [1.0, off + 0.5], [0.525, off + 1.05]], PAINT, way)
          }
          lay(spot, [[0.9, off - 0.3], [0.9, off + 0.3], [2.2, off]], PAINT, way)
        }
      }
    }
  }

  // --- Zebra crossings, with the line where cars wait --------------------------------------
  for (let i = 0; i < c.length; i += 5) {
    const width = c[i + 4]! / 10, at: Spot = { x: c[i]!, z: c[i + 1]!, dx: c[i + 2]!, dz: c[i + 3]! }
    const n = Math.max(2, Math.floor((width - 0.3) / 1)), from = -(n - 0.5) / 2
    for (let k = 0; k < n; k += 1) lay(at, bar(-1.9, 1.9, from + k, from + k + 0.5), PAINT)
    if (width > 5.6) lay(at, bar(-3.3, -2.9, -width / 2 + 0.3, width / 2 - 0.3), PAINT)
  }

  function cover(at: Spot, s: number, r: number): void {
    lay(at, Array.from({ length: 14 }, (_, k) => [Math.cos((k / 14) * Math.PI * 2) * r, s + Math.sin((k / 14) * Math.PI * 2) * r] as const), IRON)
  }
  function ribbon(path: Path, first: number, lane: number, lanes: number): void {
    const seed = random() * 100, total = lane * lanes
    let before: { l: [number, number]; r: [number, number] } | null = null
    for (let i = 0; i < path.at.length; i += 1) {
      // Mitred at every bend, so that the strip neither opens nor folds.
      const x = path.points[i * 2]!, z = path.points[i * 2 + 1]!
      along(path, Math.max(0, path.at[i]! - 0.01), spot)
      const ax = spot.dx, az = spot.dz
      along(path, Math.min(path.length, path.at[i]! + 0.01), spot)
      let mx = ax + spot.dx, mz = az + spot.dz
      const m = Math.hypot(mx, mz) || 1
      mx /= m
      mz /= m
      const grow = Math.min(1.6, 1 / Math.max(0.4, mx * ax + mz * az))
      const l: [number, number] = [x - mz * first * grow, z + mx * first * grow], r: [number, number] = [x - mz * (first + total) * grow, z + mx * (first + total) * grow]
      if (before) {
        const sheet = cellAt(x, z).tracks, y = LEVEL + 0.004
        for (const [p, across] of [[before.l, 0], [before.r, total], [r, total], [before.l, 0], [r, total], [l, 0]] as const) {
          sheet.position.push(p[0], y, p[1])
          sheet.lane.push(across, lane, seed)
        }
      }
      before = { l, r }
    }
  }

  const group = new THREE.Group()
  for (const { marks, tracks } of cells.values()) {
    if (tracks.position.length) {
      const mesh = meshOf(tracks, materials.track, 2)
      mesh.geometry.setAttribute('aLane', new THREE.BufferAttribute(Float32Array.from(tracks.lane), 3))
      group.add(mesh)
    }
    if (marks.position.length) {
      const mesh = meshOf(marks, materials.mark, 1)
      mesh.geometry.setAttribute('aInfo', new THREE.BufferAttribute(Uint8Array.from(marks.info), 4))
      group.add(mesh)
    }
  }
  return group
}

function meshOf(sheet: Sheet, material: THREE.Material, order: number): THREE.Mesh {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(sheet.position), 3))
  geometry.computeBoundingSphere()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.matrixAutoUpdate = false
  mesh.renderOrder = order
  return mesh
}
