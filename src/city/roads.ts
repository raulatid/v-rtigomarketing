/**
 * What is painted and set on the roadway: lanes, arrows, zebra crossings, stop
 * lines, iron covers, and the tracks the traffic leaves in the snow. Laid out
 * from each street's own width, lanes and direction.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { LAID, OLD_BRIDGE, SLOPE } from './grounds'
import { beside, CUTTINGS, DEEP, HALF, lengths, sunk } from './landmarks/underpassPlan'
import type { Materials } from './materials'
import { along, isRoad, type Path, type Spot, type Terrain } from './paths'
import { seeded } from './shape'
import type { Turns } from './turns'

const LEVEL = -0.13, ASPHALT = 0, KERB = 5, PAINT = 6, IRON = 7
/** Side of the square each mesh covers, in metres: what is behind the eye is not drawn. */
const CELL = 512

class Sheet {
  readonly position: number[] = []
  readonly info: number[] = []
  readonly lane: number[] = []
  polygon(points: readonly Point[], kind: number, y = LEVEL + 0.008): void {
    for (let i = 1; i + 1 < points.length; i += 1) this.corners([points[0]!, points[i]!, points[i + 1]!].map(([x, z]) => [x, y, z] as const), kind)
  }
  /** Three or four of them, x, height and z. */
  corners(at: readonly (readonly [number, number, number])[], kind: number): void {
    for (const k of at.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]) { this.position.push(...at[k]!); this.info.push(kind, 0, 0, 0) }
  }
}
type Point = readonly [number, number]

/**
 * The islets of the roundabout by the Malecón as the map has them, wider than they
 * are (`landmarks/plano.ts` builds the real ones): clockwise with the north on
 * top. Asphalt goes over them, and the chevrons that keep the wheels off.
 */
const ISLETS: readonly (readonly Point[])[] = [
  [[-430.4, 132.1], [-429.6, 127.7], [-411.6, 129.7], [-400.4, 131.5], [-393, 132.8], [-397.5, 133.8], [-402.9, 133.8], [-417.2, 133]],
  [[-424.2, 121.2], [-422.7, 120.2], [-414.7, 117.6], [-411.1, 117.8], [-406.9, 118.5], [-402.4, 120.1], [-400.1, 121.3], [-396.9, 124.2], [-399.3, 124.6], [-410.7, 122.8]],
  [[-428.3, 139.3], [-406.7, 140.6], [-403, 140.8], [-398.5, 140.8], [-399.5, 142], [-403.2, 145.2], [-409, 147.1], [-412.1, 147.3], [-416.6, 146.3], [-422.8, 143.7], [-427.6, 140.3]],
]
/** From x to x: the line of the half moon, the line of the traffic, and which way the bars lean. */
const CHEVRONS = [
  { from: -420, to: -398.5, near: (x: number): number => 119.75 + (x + 417.5) * 0.1, far: (x: number): number => 121.25 + (x + 424.2) * 0.135, lean: 1.1 },
  { from: -423.5, to: -401.5, near: (x: number): number => 141.95 + Math.max(0, x + 413) * 0.045, far: (x: number): number => 139.6 + (x + 428.3) * 0.06, lean: 1.1 },
]

export function* buildRoads(data: CityData, paths: Path[], terrain: Terrain, materials: Materials, small = false): Turns<THREE.Group> {
  const random = seeded(4030)
  // A telephone draws only what is near, and near is nearer in smaller squares.
  const side = small ? CELL / 2 : CELL, cells = new Map<string, { marks: Sheet; tracks: Sheet }>()
  const cellAt = (x: number, z: number): { marks: Sheet; tracks: Sheet } => {
    const key = `${Math.floor(x / side)},${Math.floor(z / side)}`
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
    yield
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
    const { x, z, dx, dz } = at, fx = dx * turn, fz = dz * turn, ring = shape.map(([f, s]) => [x + fx * f - fz * s, z + fz * f + fx * s] as const)
    const deep = sunk(x, z), [a, , b] = ring
    // The line along the kerb of the street above would stick out over the ramp.
    if (!deep && sunk((a![0] + b![0]) / 2, (a![1] + b![1]) / 2, 0.3)) return
    if (deep) for (let i = 1; i + 1 < ring.length; i += 1) cellAt(x, z).marks.corners([ring[0]!, ring[i]!, ring[i + 1]!].map(([px, pz]) => [px, LEVEL + 0.02 + sunk(px, pz, 1), pz] as const), kind)
    else cellAt(x, z).marks.polygon(ring, kind)
  }
  const bar = (f0: number, f1: number, s0: number, s1: number): [number, number][] => [[f0, s0], [f1, s0], [f1, s1], [f0, s1]]

  for (const path of roads) {
    yield
    const { lanes, width } = path, lane = (width - 0.8) / lanes, first = -width / 2 + 0.4
    // Tracks in the snow, all along.
    ribbon(path, first, lane, lanes)
    for (let s = 2; s < path.length - 2; s += 5) {
      along(path, s, spot)
      if ((terrain.kind(spot.x, spot.z) !== 3 && !sunk(spot.x, spot.z)) || !clear(spot.x, spot.z)) continue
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
    yield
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
    let before: { l: [number, number]; r: [number, number]; down: number } | null = null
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
      const deep = sunk(x, z), down = deep && deep + 0.02
      if (before) {
        const sheet = cellAt(x, z).tracks
        for (const [p, across, y] of [[before.l, 0, before.down], [before.r, total, before.down], [r, total, down], [before.l, 0, before.down], [r, total, down], [l, 0, down]] as const) {
          sheet.position.push(p[0], LEVEL + 0.004 + y, p[1])
          sheet.lane.push(across, lane, seed)
        }
      }
      before = { l, r, down }
    }
  }

  // --- Roadway where the packed ground has pavement ----------------------------------------
  /** A mitred copy of a clockwise outline, so many metres out. */
  const wider = (ring: readonly Point[], by: number): Point[] => ring.map((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!, l = Math.hypot(p[0] - a[0], p[1] - a[1]), k = Math.hypot(b[0] - p[0], b[1] - p[1])
    const x = (p[1] - a[1]) / l + (b[1] - p[1]) / k, z = -(p[0] - a[0]) / l - (b[0] - p[0]) / k, both = Math.max(0.7, (x * x + z * z) / 2)
    return [p[0] + (x / both) * by, p[1] + (z / both) * by]
  })
  for (const ring of ISLETS) {
    const { marks } = cellAt(ring[0]![0], ring[0]![1]), over = wider(ring, 0.2), foot = wider(ring, 0.8)
    marks.polygon(over, ASPHALT, LAID)
    over.forEach(([x, z], i) => { const k = (i + 1) % ring.length; marks.corners([[x, LAID, z], [over[k]![0], LAID, over[k]![1]], [foot[k]![0], LEVEL, foot[k]![1]], [foot[i]![0], LEVEL, foot[i]![1]]], ASPHALT) })
  }
  for (const { from, to, near, far, lean } of CHEVRONS) {
    const { marks } = cellAt(from, far(from)), y = LAID + 0.03
    for (let x = from; x < to; x += 1.5) marks.polygon([[x, near(x)], [x + 0.5, near(x + 0.5)], [x + 0.5 - lean, far(x + 0.5 - lean)], [x - lean, far(x - lean)]], PAINT, y)
    marks.polygon([[from - lean, far(from - lean) - 0.06], [to, far(to) - 0.06], [to, far(to) + 0.06], [from - lean, far(from - lean) + 0.06]], PAINT, y)
  }
  {
    const { from: [x0, z0], to: [x1, z1], half } = OLD_BRIDGE, l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, { marks } = cellAt(x0, z0)
    const at = (s: number, d: number, y: number): readonly [number, number, number] => [x0 + ux * s - uz * d, y, z0 + uz * s + ux * d]
    const strip = (d0: number, d1: number, y: number, kind: number): void => {
      marks.corners([at(0, d0, LEVEL + y), at(SLOPE, d0, LAID + y), at(SLOPE, d1, LAID + y), at(0, d1, LEVEL + y)], kind)
      marks.corners([at(SLOPE, d0, LAID + y), at(l - SLOPE, d0, LAID + y), at(l - SLOPE, d1, LAID + y), at(SLOPE, d1, LAID + y)], kind)
      marks.corners([at(l - SLOPE, d0, LAID + y), at(l, d0, LEVEL + y), at(l, d1, LEVEL + y), at(l - SLOPE, d1, LAID + y)], kind)
    }
    strip(-half, half, 0.004, ASPHALT)
    strip(-0.07, 0.07, 0.03, PAINT)
    for (const s of [-1, 1]) strip(s * (half + 0.18), s * half, 0.03, KERB)
  }

  // Down the ramps of the underpass, and a bit into the dark. They begin a step before the street ends, or the dark would show between the two.
  for (const [[ax, az], ...rest] of CUTTINGS.map((line) => [...line])) {
    const [bx, bz] = rest[0]!, step = 0.4 / Math.hypot(bx - ax, bz - az), line = [[ax - (bx - ax) * step, az - (bz - az) * step] as const, ...rest]
    const at = lengths(line), left = beside(line, -HALF), right = beside(line, HALF), y = at.map((s) => LEVEL - (DEEP * s) / at.at(-1)!), { marks } = cellAt(line[0]![0], line[0]![1])
    for (let i = 1; i < line.length; i += 1) marks.corners([[left[i - 1]![0], y[i - 1]!, left[i - 1]![1]], [left[i]![0], y[i]!, left[i]![1]], [right[i]![0], y[i]!, right[i]![1]], [right[i - 1]![0], y[i - 1]!, right[i - 1]![1]]], ASPHALT)
  }

  const group = new THREE.Group()
  for (const { marks, tracks } of cells.values()) {
    yield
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
