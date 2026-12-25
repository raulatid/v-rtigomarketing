/** What the tram runs on and under: the tramway, the platforms of its stops, the masts and the wire. */
import * as THREE from 'three'
import { intoBlocks } from './blocks'
import type { ExtraHost } from './extra'
import { MAP_MIN, MAP_SIZE } from './format'
import { Crowd } from './nearField'
import { onlySeen } from './seen'
import { handOver, own, part, rod, weld } from './shape'
import { Line, RAIL, type TrackSpot } from './tramLine'
import { WAY_FRAGMENT, WAY_VERTEX, WIRE_FRAGMENT, WIRE_VERTEX } from './tramWayShader'

/** From the middle of a track to the edge of its platform: the train, and a hand. */
export const EDGE = 1.27
export const PLATFORM = 0.29
/** The platforms, by the metres they take along the outbound track; ramps included. */
export interface Stop { name: 'juan-carlos' | 'circular' | 'marina'; from: number; to: number }
const RAMP = 4.5
/** Clear of the plaza, whose masts belong to it (`circular.ts`). */
const PLAZA = { x: -192.2, z: -874.6, radius: 75 } as const
export const WIRE = 5.62
/** The masts that `circularGarden.ts` stands between the tracks round the island: how many to the turn, where they begin, and the arms' ends. */
const RING = { many: 26, first: 3, radius: 63.2, arm: 1.9, height: WIRE } as const

type Point = readonly [number, number, number]
const spot = (): TrackSpot => ({ x: 0, z: 0, dx: 0, dz: 1, y: 0 })

/** Strips of ground, corner by corner. */
class Paving {
  private readonly position: number[] = []
  private readonly way: number[] = []
  private readonly index: number[] = []
  /** Corners go round: left and right at one end, right and left at the other. */
  quad(kind: number, ...corners: readonly (readonly [Point, number, number, number])[]): void {
    const at = this.position.length / 3
    for (const [p, across, run, half] of corners) {
      this.position.push(...p)
      this.way.push(across, run, kind, half)
    }
    this.index.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  /** A strip between two cross sections, with the sides that show where the ground beside it is lower. */
  strip(kind: number, a: Section, b: Section): void {
    this.quad(kind, [a.left, a.over[0], a.run, a.half], [a.right, a.over[1], a.run, a.half], [b.right, b.over[1], b.run, b.half], [b.left, b.over[0], b.run, b.half])
    for (const [i, side] of (['left', 'right'] as const).entries()) {
      const p = a[side], q = b[side]
      this.quad(5, [p, 0, a.run, 0], [[p[0], a.foot[i]!, p[2]], 0, a.run, 0], [[q[0], b.foot[i]!, q[2]], 0, b.run, 0], [q, 0, b.run, 0])
    }
  }
  build(material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BufferGeometry(), position = new Float32Array(this.position), index = new Uint32Array(this.index)
    // Two kilometres of it: only the stretches in the picture.
    const blocks = intoBlocks(index, position, [index.length], 60), all = [Infinity]
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
    geometry.setAttribute('aWay', new THREE.Float32BufferAttribute(this.way, 4))
    geometry.setIndex(new THREE.BufferAttribute(index, 1))
    geometry.computeBoundingSphere()
    const mesh = onlySeen(new THREE.Mesh(handOver(geometry), material), () => all)
    mesh.userData.blocks = blocks
    mesh.matrixAutoUpdate = false
    return mesh
  }
}
interface Section { left: Point; right: Point; over: readonly [number, number]; run: number; half: number; /** How far down its sides go. */ foot: readonly [number, number] }

function layTrack(paving: Paving, line: Line, mask: Uint8Array): void {
  const road = (x: number, z: number): boolean => mask[Math.floor(z - MAP_MIN.z) * MAP_SIZE + Math.floor(x - MAP_MIN.x)] === 3
  /** Beside a pavement it only stands out by the thickness of a finger; beside a roadway, by a kerb. The mask goes by whole metres. */
  const foot = (x: number, z: number, nx: number, nz: number): number => (road(x + nx * 0.3, z + nz * 0.3) && road(x + nx * 0.9, z + nz * 0.9) && road(x + nx * 1.5, z + nz * 1.5) ? -0.2 : -0.002)
  const { roads, beds } = line.track, cuts = new Set<number>([0, line.length]), at = spot()
  for (let k = 0; k < roads.length; k += 2) for (const s of [roads[k]!, roads[k]! + 3, roads[k + 1]! - 3, roads[k + 1]!]) if (s > 0 && s < line.length) cuts.add(s)
  for (let k = 0; k < beds.length; k += 2) cuts.add(beds[k]!)
  // Close together in the curves, far apart in the avenues.
  for (let s = 0, last = 0; s < line.length; s += 1) {
    line.at(last, at)
    const { dx, dz } = at
    line.at(s, at)
    if (cuts.has(s) || s - last >= 12 || dx * at.dx + dz * at.dz < 0.9992) { cuts.add(s); last = s }
  }
  const section = (s: number): Section => {
    const [left, right] = line.reachAt(s), y = line.bed[Math.round(s)]!
    line.at(s, at)
    const { dx, dz } = at, lx = at.x + dz * left, lz = at.z - dx * left, rx = at.x - dz * right, rz = at.z + dx * right
    return { left: [lx, y, lz], right: [rx, y, rz], over: [left, -right], run: s, half: 0, foot: [foot(lx, lz, dz, -dx), foot(rx, rz, -dz, dx)] }
  }
  const stations = [...cuts].sort((a, b) => a - b).map(section)
  for (let i = 1; i < stations.length; i += 1) paving.strip(line.bedAt(stations[i - 1]!.run + 0.5), stations[i - 1]!, stations[i]!)
}

/** Across a platform, from the edge of one track to that of the other. */
export function acrossStop(out: Line, back: Line, s: number): { left: Point; right: Point } {
  const a = out.at(s, spot()), b = back.at(back.nearest(a.x + a.dz * 4, a.z - a.dx * 4), spot())
  // Square to the platform: where the other track is, right across.
  const gap = (b.x - a.x) * a.dz - (b.z - a.z) * a.dx
  return { right: [a.x + a.dz * EDGE, 0, a.z - a.dx * EDGE], left: [a.x + a.dz * (gap - EDGE), 0, a.z - a.dx * (gap - EDGE)] }
}

function layPlatform(paving: Paving, out: Line, back: Line, { from, to }: Stop): void {
  const cuts = [from, from + RAMP, ...Array.from({ length: Math.ceil((to - from) / 5) }, (_, i) => from + RAMP + 3 + i * 5).filter((s) => s < to - RAMP - 1), to - RAMP, to]
  const sections = cuts.map((s): Section => {
    const { left, right } = acrossStop(out, back, s), y = RAIL + (PLATFORM - RAIL) * Math.max(0, Math.min(1, (s - from) / RAMP, (to - s) / RAMP)), half = Math.hypot(left[0] - right[0], left[2] - right[2]) / 2
    return { left: [left[0], y, left[2]], right: [right[0], y, right[2]], over: [half, -half], run: s, half, foot: [-0.2, -0.2] }
  })
  for (let i = 1; i < sections.length; i += 1) paving.strip(4, sections[i - 1]!, sections[i]!)
}

export function buildWay(host: ExtraHost, out: Line, back: Line, stops: readonly Stop[]) {
  const { shared, materials } = host, group = new THREE.Group()
  const paving = new Paving()
  layTrack(paving, out, host.data.mask)
  layTrack(paving, back, host.data.mask)
  for (const stop of stops) layPlatform(paving, out, back, stop)
  group.add(paving.build(new THREE.ShaderMaterial({
    uniforms: shared, vertexShader: WAY_VERTEX, fragmentShader: WAY_FRAGMENT, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -8,
  })))

  // --- Masts and wire -----------------------------------------------------------------
  const masts: number[] = [], arms: number[] = [], wires: number[] = [], a = spot(), b = spot()
  const inPlaza = (x: number, z: number): boolean => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.radius
  const inStreet = (line: Line, s: number): boolean => line.bed[Math.max(0, Math.min(line.length, Math.round(s)))]! < RAIL - 0.01
  const wire = (p: Point, q: Point, thick: number): void => { wires.push(...p, ...q, thick) }
  /** Turns from mast to mast round the island, or null where its arms do not reach. */
  const ringed = (x: number, z: number): number | null => {
    const deg = (Math.atan2(x - PLAZA.x, z - PLAZA.z) / Math.PI) * 180, r = Math.hypot(x - PLAZA.x, z - PLAZA.z)
    return Math.abs(r - RING.radius) < 3.4 && deg > -98 && deg < 84 ? (deg - RING.first) / (360 / RING.many) : null
  }
  // Those of Juan Carlos I are round and pale; the rest, square and black.
  const pale = (x: number, z: number): number => (x < -225 && z < -1040 ? 1 : 0)
  /** An arm from a mast to over a track, and the stay that holds it. */
  const arm = (x: number, z: number, toX: number, toZ: number): void => {
    const reach = Math.hypot(toX - x, toZ - z)
    arms.push(x, z, Math.atan2(-(toZ - z) / reach, (toX - x) / reach), reach, pale(x, z))
    wire([x, 7.75, z], [toX, 6.32, toZ], 0.028)
  }
  for (const [line, other] of [[out, back], [back, out]] as const) {
    let before: Point | null = null, stagger = 1
    for (let s = 4; s < line.length - 2;) {
      line.at(s, a)
      const { x, z, dx, dz } = a
      other.at(other.nearest(x, z), b)
      const gap = Math.hypot(b.x - x, b.z - z)
      const between = gap < 9, clear = !inPlaza(x, z) && !inStreet(line, s) && !inStreet(line, s + 2) && !inStreet(line, s - 2)
      // One mast for both tracks while they run together, put up by the outbound; otherwise one each, on the inner side.
      if (clear && between && gap > 3.3 && line === out) {
        const mx = (x + b.x) / 2, mz = (z + b.z) / 2
        masts.push(mx, mz, Math.atan2(dx, dz), pale(mx, mz))
        arm(mx, mz, x, z)
        arm(mx, mz, b.x, b.z)
      } else if (clear && !between || (clear && gap <= 3.3)) {
        const aside = gap <= 3.3 ? -1.95 : 1.95, mx = x + dz * aside, mz = z - dx * aside
        masts.push(mx, mz, Math.atan2(dx, dz), pale(mx, mz))
        arm(mx, mz, x, z)
      }
      stagger = -stagger
      const next: Point = [x + dz * 0.16 * stagger, WIRE + a.y - RAIL, z - dx * 0.16 * stagger]
      if (before) wire(before, next, 0.016)
      before = next
      const turn = ringed(x, z)
      if (turn !== null && Math.abs(turn - Math.round(turn)) < 0.06) {
        // From the end of the island's own arm down to the wire.
        const angle = ((Math.round(turn) * 360) / RING.many + RING.first) * Math.PI / 180, r = RING.radius + Math.sign(Math.hypot(x - PLAZA.x, z - PLAZA.z) - RING.radius) * RING.arm
        wire([PLAZA.x + Math.sin(angle) * r, RING.height, PLAZA.z + Math.cos(angle) * r], [next[0], next[1] + 0.03, next[2]], 0.034)
      }
      // As far as the wire can go before the curve takes the track from under it.
      let ahead = 6
      while (ahead < 34 && Math.abs((line.at(s + ahead, b).x - x) * dz - (b.z - z) * dx) < 0.55) {
        ahead += 0.5
        // It is held at each mast of the island.
        const there = ringed(line.at(s + ahead, b).x, b.z)
        if (there !== null && Math.abs(there - Math.round(there)) < 0.02) break
      }
      s += ahead
    }
  }
  const strands = wireMesh(shared, wires)
  const square = part(rod(0.17, 0.19, 8.1, 4), own(), { at: [0, 4.05, 0], turn: [0, Math.PI / 4, 0] })
  const round = part(rod(0.095, 0.15, 8.1, 10), own(), { at: [0, 4.05, 0] })
  const foot = (): THREE.BufferGeometry => part(rod(0.29, 0.29, 0.05, 4), own(0.8), { at: [0, 0.03, 0], turn: [0, Math.PI / 4, 0] })
  const poles = [square, round].map((shape) => new Crowd(weld([shape, foot(), part(rod(0.2, 0.2, 0.12, 8), own(0.7), { at: [0, 7.75, 0] })]), materials.prop, 90, true))
  const lying = [0, 0, Math.PI / 2] as const
  // A metre long: each is stretched to its reach.
  const brackets = new Crowd(weld([
    part(rod(0.04, 0.04, 1.02, 6), own(), { at: [0.5, 6.3, 0], turn: lying }),
    part(rod(0.024, 0.024, 0.62, 5), own(0.8), { at: [0.79, 5.98, 0], turn: [0, 0, 0.62], scale: [1, 1.25, 1] }),
    part(rod(0.05, 0.05, 0.10, 6), { colour: [0.16, 0.05, 0.03] }, { at: [0.16, 6.3, 0], turn: lying }),
    part(rod(0.018, 0.018, 0.30, 5), own(0.7), { at: [0.9, 5.7, 0], turn: [0, 0, 1.2] }),
  ]), materials.prop, 150, true)
  const crowds = [...poles, brackets]
  for (const crowd of crowds) {
    crowd.mesh.visible = false
    group.add(crowd.mesh)
  }
  group.add(strands)
  const BLACK = [0.022, 0.023, 0.025] as const, GREY = [0.30, 0.33, 0.31] as const, REACH = 330

  let lastX = Infinity, lastZ = Infinity
  /** Deals the masts out round the eye. */
  const near = (eye: THREE.Vector3): void => {
    if (Math.hypot(eye.x - lastX, eye.z - lastZ) < 8) return
    lastX = eye.x
    lastZ = eye.z
    for (const crowd of crowds) crowd.start()
    for (let i = 0; i < masts.length; i += 4) {
      const x = masts[i]!, z = masts[i + 1]!, light = masts[i + 3]!
      if (Math.abs(x - eye.x) < REACH && Math.abs(z - eye.z) < REACH) poles[light]!.add(x, 0, z, masts[i + 2]!, 1, 1, 1, light ? GREY : BLACK)
    }
    for (let i = 0; i < arms.length; i += 5) {
      const x = arms[i]!, z = arms[i + 1]!
      if (Math.abs(x - eye.x) < REACH && Math.abs(z - eye.z) < REACH) brackets.add(x, 0, z, arms[i + 2]!, arms[i + 3]!, 1, 1, GREY)
    }
    let some = false
    for (const crowd of crowds) {
      crowd.finish()
      crowd.mesh.visible = crowd.mesh.count > 0
      some ||= crowd.mesh.visible
    }
    strands.visible = some
  }
  for (const child of group.children) child.matrixAutoUpdate = false
  return { group, near, masts }
}

function wireMesh(shared: ExtraHost['shared'], wires: readonly number[]): THREE.Mesh {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  const rows = new THREE.InstancedInterleavedBuffer(new Float32Array(wires), 7)
  geometry.setAttribute('aFrom', new THREE.InterleavedBufferAttribute(rows, 3, 0))
  geometry.setAttribute('aTo', new THREE.InterleavedBufferAttribute(rows, 4, 3))
  geometry.instanceCount = wires.length / 7
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: shared, vertexShader: WIRE_VERTEX, fragmentShader: WIRE_FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide }))
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  mesh.visible = false
  return mesh
}
