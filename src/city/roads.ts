/**
 * What is painted and set on the roadway: lanes, arrows, zebra crossings, stop
 * lines, iron covers, and the tracks the traffic leaves in the snow. Laid out
 * from each street's own width, lanes and direction.
 */
import * as THREE from 'three'
import { intoBlocks } from './blocks'
import type { CityData } from './cityWorker'
import { LENS } from './glsl'
import { LAID, OLD_BRIDGE, SLOPE } from './grounds'
import { beside, CUTTINGS, DEEP, HALF, lengths, sunk } from './landmarks/underpassPlan'
import type { Materials } from './materials'
import { along, isRoad, type Path, type Spot, type Terrain } from './paths'
import { onlySeen } from './seen'
import { seeded } from './shape'
import type { Turns } from './turns'

const LEVEL = -0.13, ASPHALT = 0, KERB = 5, PAINT = 6, IRON = 7
/**
 * How far each thing is still drawn, in metres, through the lens of the first picture. The roadway itself, from anywhere;
 * then the zebras, whose bars are half a metre wide; then the lines, a hand wide and half a point of the screen from there;
 * and the iron covers, dark on dark. The shader lets each fade away before it is left out: `GROUND_VERTEX`.
 */
const REACH = [Infinity, 1100, 420, 180] as const
const ALWAYS = 0, BROAD = 1, LINE = 2, SMALL = 3
/** Side of what is drawn or not, in metres; and how long a painted line is at most, or no block would hold it. */
const BLOCK_SIDE = 64, LONGEST = 60

class Sheet {
  readonly position: number[] = []
  /** What each corner is and how far it is drawn, or how it lies across the lane. */
  readonly about: number[] = []
  readonly index: number[][] = [[], [], [], []]
  polygon(points: readonly Point[], kind: number, fineness: number, y = LEVEL + 0.008): void {
    this.corners(points.map(([x, z]) => [x, y, z] as const), kind, fineness)
  }
  /** Three of them or more, x, height and z, going round. */
  corners(at: readonly (readonly [number, number, number])[], kind: number, fineness = ALWAYS): void {
    const first = this.position.length / 3
    for (const corner of at) { this.position.push(...corner); this.about.push(kind, REACH[fineness]! & 255, REACH[fineness]! >> 8, 0) }
    for (let i = 1; i + 1 < at.length; i += 1) this.index[fineness]!.push(first, first + i, first + i + 1)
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
  // A quarter of the city in each, so that none is much to send to the card at once; but a telephone would rather have less to ask for in each picture.
  const marks = Array.from({ length: small ? 1 : 4 }, () => new Sheet()), tracks = new Sheet()
  const sheetAt = (x: number, z: number): Sheet => marks[small ? 0 : (x < 0 ? 0 : 1) + (z < 0 ? 0 : 2)]!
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
  const lay = (at: Spot, shape: readonly (readonly [number, number])[], kind: number, fineness: number, turn = 1): void => {
    const { x, z, dx, dz } = at, fx = dx * turn, fz = dz * turn, ring = shape.map(([f, s]) => [x + fx * f - fz * s, z + fz * f + fx * s] as const)
    const deep = sunk(x, z), [a, , b] = ring
    // The line along the kerb of the street above would stick out over the ramp.
    if (!deep && sunk((a![0] + b![0]) / 2, (a![1] + b![1]) / 2, 0.3)) return
    if (deep) sheetAt(x, z).corners(ring.map(([px, pz]) => [px, LEVEL + 0.02 + sunk(px, pz, 1), pz] as const), kind, fineness)
    else sheetAt(x, z).polygon(ring, kind, fineness)
  }
  /** The full lines of a street, five metres at each step: as long as it goes straight on, they are one. */
  const lines: { at: Spot; from: number; to: number; s: number; half: number }[] = []
  const unroll = (at: Spot, s: number, half: number): void => {
    const last = lines.find((one) => one.s === s), ahead = last ? (at.x - last.at.x) * at.dx + (at.z - last.at.z) * at.dz : 0
    const straight = last && ahead > last.to - 3 && ahead < last.to + 3 && ahead + 2.52 - last.from < LONGEST && last.at.dx * at.dx + last.at.dz * at.dz > 0.9999999 && Math.abs((at.x - last.at.x) * at.dz - (at.z - last.at.z) * at.dx) < 0.005
    if (straight && !sunk(at.x, at.z, 4)) { last.to = ahead + 2.52; return }
    if (last) finish(last)
    lines.push({ at: { ...at }, from: -2.52, to: 2.52, s, half })
  }
  const finish = (one: (typeof lines)[number]): void => {
    lay(one.at, bar(one.from, one.to, one.s - one.half, one.s + one.half), PAINT, LINE)
    lines.splice(lines.indexOf(one), 1)
  }
  const bar = (f0: number, f1: number, s0: number, s1: number): [number, number][] => [[f0, s0], [f1, s0], [f1, s1], [f0, s1]]

  for (const path of roads) {
    yield
    const { lanes, width } = path, lane = (width - 0.8) / lanes, first = -width / 2 + 0.4
    // Tracks in the snow, all along.
    ribbon(path, first, lane, lanes)
    for (let s = 2; s < path.length - 2; s += 5) {
      along(path, s, spot)
      if ((terrain.kind(spot.x, spot.z) !== 3 && !sunk(spot.x, spot.z)) || !clear(spot.x, spot.z)) { while (lines.length) finish(lines[0]!); continue }
      if (lanes > 1) {
        for (let i = 1; i < lanes; i += 1) {
          // Both ways: a full line down the middle. One way: dashes.
          if (path.way === 0 && i === lanes / 2) unroll(spot, first + i * lane, 0.06)
          else lay(spot, bar(-1, 1, first + i * lane - 0.055, first + i * lane + 0.055), PAINT, LINE)
        }
        for (const side of [first + 0.08, first + lanes * lane - 0.08]) unroll(spot, side, 0.05)
      }
      if (random() < 0.09) cover(spot, (random() - 0.5) * (width - 2), random() < 0.75 ? 0.31 : 0.42)
      if (random() < 0.12) lay(spot, bar(-0.32, 0.32, width / 2 - 0.36, width / 2 - 0.04), IRON, SMALL)
    }
    while (lines.length) finish(lines[0]!)
    // Arrows before each junction, for whoever comes that way.
    if (path.length > 45 && (lanes > 1 || path.kind < 8)) {
      for (const way of path.way === 0 ? [1, -1] as const : [path.way]) {
        const s = way > 0 ? path.length - 17 : 17
        along(path, s, spot)
        if (terrain.kind(spot.x, spot.z) !== 3 || !clear(spot.x, spot.z, 2)) continue
        const mine = path.way === 0 ? Math.max(1, Math.floor(lanes / 2)) : lanes
        for (let i = 0; i < mine; i += 1) {
          const off = width / 2 - 0.4 - (i + 0.5) * lane, right = i === 0 && mine > 1
          lay(spot, bar(-2.2, right ? 0.6 : 1, off - 0.075, off + 0.075), PAINT, LINE, way)
          if (right) {
            lay(spot, bar(0.45, 0.6, off, off + 0.55), PAINT, LINE, way)
            lay(spot, [[0.05, off + 0.5], [1.0, off + 0.5], [0.525, off + 1.05]], PAINT, LINE, way)
          }
          lay(spot, [[0.9, off - 0.3], [0.9, off + 0.3], [2.2, off]], PAINT, LINE, way)
        }
      }
    }
  }

  // --- Zebra crossings, with the line where cars wait --------------------------------------
  for (let i = 0; i < c.length; i += 5) {
    yield
    const width = c[i + 4]! / 10, at: Spot = { x: c[i]!, z: c[i + 1]!, dx: c[i + 2]!, dz: c[i + 3]! }
    const n = Math.max(2, Math.floor((width - 0.3) / 1)), from = -(n - 0.5) / 2
    for (let k = 0; k < n; k += 1) lay(at, bar(-1.9, 1.9, from + k, from + k + 0.5), PAINT, BROAD)
    if (width > 5.6) lay(at, bar(-3.3, -2.9, -width / 2 + 0.3, width / 2 - 0.3), PAINT, BROAD)
  }

  function cover(at: Spot, s: number, r: number): void {
    lay(at, Array.from({ length: 14 }, (_, k) => [Math.cos((k / 14) * Math.PI * 2) * r, s + Math.sin((k / 14) * Math.PI * 2) * r] as const), IRON, SMALL)
  }
  function ribbon(path: Path, first: number, lane: number, lanes: number): void {
    const seed = random() * 100, total = lane * lanes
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
      const corner = tracks.position.length / 3
      for (const [p, across] of [[l, 0], [r, total]] as const) { tracks.position.push(p[0], LEVEL + 0.004 + down, p[1]); tracks.about.push(across, lane, seed) }
      if (i) tracks.index[ALWAYS]!.push(corner - 2, corner - 1, corner + 1, corner - 2, corner + 1, corner)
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
    const sheet = sheetAt(ring[0]![0], ring[0]![1]), over = wider(ring, 0.2), foot = wider(ring, 0.8)
    sheet.polygon(over, ASPHALT, ALWAYS, LAID)
    over.forEach(([x, z], i) => { const k = (i + 1) % ring.length; sheet.corners([[x, LAID, z], [over[k]![0], LAID, over[k]![1]], [foot[k]![0], LEVEL, foot[k]![1]], [foot[i]![0], LEVEL, foot[i]![1]]], ASPHALT) })
  }
  for (const { from, to, near, far, lean } of CHEVRONS) {
    const sheet = sheetAt(from, far(from)), y = LAID + 0.03
    for (let x = from; x < to; x += 1.5) sheet.polygon([[x, near(x)], [x + 0.5, near(x + 0.5)], [x + 0.5 - lean, far(x + 0.5 - lean)], [x - lean, far(x - lean)]], PAINT, BROAD, y)
    sheet.polygon([[from - lean, far(from - lean) - 0.06], [to, far(to) - 0.06], [to, far(to) + 0.06], [from - lean, far(from - lean) + 0.06]], PAINT, LINE, y)
  }
  {
    const { from: [x0, z0], to: [x1, z1], half } = OLD_BRIDGE, l = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, sheet = sheetAt(x0, z0)
    const at = (s: number, d: number, y: number): readonly [number, number, number] => [x0 + ux * s - uz * d, y, z0 + uz * s + ux * d]
    const strip = (d0: number, d1: number, y: number, kind: number): void => {
      sheet.corners([at(0, d0, LEVEL + y), at(SLOPE, d0, LAID + y), at(SLOPE, d1, LAID + y), at(0, d1, LEVEL + y)], kind)
      sheet.corners([at(SLOPE, d0, LAID + y), at(l - SLOPE, d0, LAID + y), at(l - SLOPE, d1, LAID + y), at(SLOPE, d1, LAID + y)], kind)
      sheet.corners([at(l - SLOPE, d0, LAID + y), at(l, d0, LEVEL + y), at(l, d1, LEVEL + y), at(l - SLOPE, d1, LAID + y)], kind)
    }
    strip(-half, half, 0.004, ASPHALT)
    strip(-0.07, 0.07, 0.03, PAINT)
    for (const s of [-1, 1]) strip(s * (half + 0.18), s * half, 0.03, KERB)
  }

  // Down the ramps of the underpass, and a bit into the dark. They begin a step before the street ends, or the dark would show between the two.
  for (const [[ax, az], ...rest] of CUTTINGS.map((line) => [...line])) {
    const [bx, bz] = rest[0]!, step = 0.4 / Math.hypot(bx - ax, bz - az), line = [[ax - (bx - ax) * step, az - (bz - az) * step] as const, ...rest]
    const at = lengths(line), left = beside(line, -HALF), right = beside(line, HALF), y = at.map((s) => LEVEL - (DEEP * s) / at.at(-1)!), sheet = sheetAt(line[0]![0], line[0]![1])
    for (let i = 1; i < line.length; i += 1) sheet.corners([[left[i - 1]![0], y[i - 1]!, left[i - 1]![1]], [left[i]![0], y[i]!, left[i]![1]], [right[i]![0], y[i]!, right[i]![1]], [right[i - 1]![0], y[i - 1]!, right[i - 1]![1]]], ASPHALT)
  }

  const group = new THREE.Group()
  for (const sheet of marks) {
    yield
    if (sheet.position.length) group.add(meshOf(sheet, materials.mark, 1, new THREE.BufferAttribute(Uint8Array.from(sheet.about), 4), 'aInfo', (camera) => REACH.map((far) => (far * camera.projectionMatrix.elements[5]!) / LENS)))
  }
  yield
  const faded = [(materials.track.uniforms.uFaded!.value as THREE.Vector2).y]
  group.add(meshOf(tracks, materials.track, 2, new THREE.BufferAttribute(Float32Array.from(tracks.about), 3), 'aLane', () => faded))
  return group
}

function meshOf({ position, index }: Sheet, material: THREE.Material, order: number, about: THREE.BufferAttribute, named: string, reach: (camera: THREE.Camera) => ArrayLike<number>): THREE.Mesh {
  const geometry = new THREE.BufferGeometry(), at = Float32Array.from(position), all = Uint32Array.from(index.flat())
  let end = 0
  const ends = index.map((some) => (end += some.length)), blocks = intoBlocks(all, at, ends, BLOCK_SIDE)
  geometry.setAttribute('position', new THREE.BufferAttribute(at, 3))
  geometry.setAttribute(named, about)
  geometry.setIndex(new THREE.BufferAttribute(all, 1))
  geometry.computeBoundingSphere()
  const mesh = onlySeen(new THREE.Mesh(geometry, material), reach)
  mesh.userData.blocks = blocks
  mesh.matrixAutoUpdate = false
  mesh.renderOrder = order
  return mesh
}
