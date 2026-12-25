/** The trams themselves: their shape, near and far, and what is told to the card about each one. */
import * as THREE from 'three'
import type { ExtraHost } from './extra'
import { Sight } from './nearField'
import { handOver } from './shape'
import type { Line, TrackSpot } from './tramLine'
import { Riders } from './tramRiders'
import { GLOW_FRAGMENT, GLOW_VERTEX, TRAIN_FRAGMENT, TRAIN_VERTEX } from './tramShader'

/** Metres from the middle of each module to its ends, joints included. `HALF` in `tramShader.ts` says the same. */
const MODULES = [4.1, 2.95, 2.1, 2.95, 4.1] as const
/** Nose to tail. */
export const LONG = MODULES.reduce((sum, half) => sum + half * 2, 0)
/** From the nose back to the middle of the three modules that have wheels. */
const BOGIES = [4.1, LONG / 2, LONG - 4.1] as const
const JOINT = 0.23

/** One going, or standing: what moves it and what is seen of it. */
export interface Tram {
  line: Line
  /** Where its nose is. */
  s: number
  speed: number
  doors: number
  brake: number
  seed: number
  /** x, z, y and yaw of each module, head first. */
  modules: Float32Array
}

/** Cross sections of the shell from the skirts up: half its width, height, how far the nose reaches there and how much of it is round. The last two are the roof inside its parapet. */
const RINGS: readonly (readonly [number, number, number, number])[] = [
  [1.13, 0.26, 3.96, 1.45], [1.185, 0.38, 4.07, 1.5], [1.2, 0.58, 4.1, 1.55], [1.2, 0.66, 4.05, 1.55], [1.2, 0.98, 4.02, 1.55], [1.2, 1.24, 3.93, 1.55], [1.198, 1.6, 3.77, 1.55], [1.19, 1.96, 3.57, 1.55],
  [1.175, 2.3, 3.34, 1.5], [1.155, 2.56, 3.12, 1.45], [1.115, 2.76, 2.9, 1.4], [1.045, 2.95, 2.62, 1.3], [0.95, 3.09, 2.3, 1.2], [0.86, 3.16, 2.0, 1.1], [0.8, 3.1, 1.86, 1.0], [0, 3.1, 1.5, 0.8],
]
const FAR_RINGS = [0, 2, 5, 8, 10, 13, 15] as const

class Shape {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly part: number[] = []
  private readonly index: number[] = []
  vertex(p: readonly number[], n: readonly number[], part: readonly [number, number, number, number]): number {
    this.position.push(p[0]!, p[1]!, p[2]!)
    this.normal.push(n[0]!, n[1]!, n[2]!)
    this.part.push(...part)
    return this.position.length / 3 - 1
  }
  /** A grid of points, each normal from its neighbours. `deck` says which rows are inside the parapet. */
  sheet(rows: readonly (readonly (readonly [number, number, number])[])[], part: (row: number, column: number) => readonly [number, number, number, number]): void {
    const at = (r: number, c: number): THREE.Vector3 => new THREE.Vector3(...rows[Math.max(0, Math.min(rows.length - 1, r))]![Math.max(0, Math.min(rows[0]!.length - 1, c))]!)
    const first = this.position.length / 3, wide = rows[0]!.length
    for (let r = 0; r < rows.length; r += 1) for (let c = 0; c < wide; c += 1) {
      const up = at(r + 1, c).sub(at(r - 1, c)), along = at(r, c + 1).sub(at(r, c - 1)), n = up.cross(along)
      if (n.lengthSq() < 1e-9) n.set(0, 1, 0)
      this.vertex(rows[r]![c]!, n.normalize().toArray(), part(r, c))
    }
    for (let r = 0; r + 1 < rows.length; r += 1) for (let c = 0; c + 1 < wide; c += 1) {
      const a = first + r * wide + c
      this.index.push(a, a + 1, a + wide + 1, a, a + wide + 1, a + wide)
    }
  }
  /** A box between two corners, or a bar from one point to another. */
  solid(geometry: THREE.BufferGeometry, module: number, kind: number): void {
    const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), first = this.position.length / 3
    for (let i = 0; i < p.count; i += 1) this.vertex([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], [module, 0, kind, 0])
    for (let i = 0; i < geometry.index!.count; i += 1) this.index.push(first + geometry.index!.getX(i))
    geometry.dispose()
  }
  block(module: number, kind: number, [x0, y0, z0]: readonly [number, number, number], [x1, y1, z1]: readonly [number, number, number]): void {
    this.solid(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), module, kind)
  }
  bar(module: number, kind: number, from: readonly [number, number, number], to: readonly [number, number, number], thick: number): void {
    const a = new THREE.Vector3(...from), way = new THREE.Vector3(...to).sub(a), length = way.length()
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()), middle = a.addScaledVector(way, 0.5)
    this.solid(new THREE.BoxGeometry(thick, length, thick).applyQuaternion(turn).translate(middle.x, middle.y, middle.z), module, kind)
  }
  build(): THREE.InstancedBufferGeometry {
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3))
    geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 4))
    geometry.setIndex(this.index)
    // Asked for after its points have gone to the card.
    geometry.computeBoundingSphere()
    return geometry
  }
}

function trainShape(close: boolean): THREE.InstancedBufferGeometry {
  const shape = new Shape(), rings = close ? RINGS : FAR_RINGS.map((i) => RINGS[i]!), steps = close ? 14 : 5
  const deckOf = (y: number, w: number): number => (w <= 0.8 && y > 3 ? 1 : 0)
  for (const [k, half] of MODULES.entries()) {
    const end = half - JOINT, kind = 0
    if (k === 0 || k === 4) {
      // From the joint along one side, round the nose and back along the other.
      const turn = k === 0 ? 1 : -1
      const rows = rings.map(([w, y, nose, round]) => {
        const side = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
          const a = (i / steps) * (Math.PI / 2)
          return [w * Math.cos(a) ** (2 / 2.3), nose - round + round * Math.sin(a) ** (2 / 2.5)]
        })
        side[steps]![0] = 0
        const whole = [[w, -end], ...side, ...side.slice(0, -1).reverse().map(([x, z]) => [-x, z]), [-w, -end]]
        return whole.map(([x, z]): [number, number, number] => [x! * turn, y, z! * turn])
      })
      shape.sheet(rows, (r) => [k, 0, kind, deckOf(rings[r]![1], rings[r]![0])])
    } else {
      for (const side of [1, -1]) shape.sheet(rings.map(([w, y]) => [[w * side, y, -end * side], [w * side, y, end * side]]), (r) => [k, 0, kind, deckOf(rings[r]![1], rings[r]![0])])
    }
    // Short of the nose, that is ahead in the first module and behind in the last.
    shape.block(k, 2, [-1.0, 0.07, k === 4 ? 1.0 - end : 0.05 - end], [1.0, 0.36, k === 0 ? end - 1.0 : end - 0.05])
    if (!close) continue
    // What closes each module behind the bellows.
    for (const z of k === 0 ? [-end] : k === 4 ? [end] : [-end, end]) shape.block(k, 2, [-1.12, 0.3, z - 0.01], [1.12, 2.7, z + 0.01])
    // Machines on the roof, between its parapets.
    const units: readonly (readonly [number, number, number])[] = k === 2 ? [[-1.5, -0.9, 0.55]] : k === 1 || k === 3 ? [[-2.3, -0.35, 0.62], [0.2, 2.2, 0.62]] : k === 0 ? [[-3.3, -1.2, 0.62], [-0.8, 0.7, 0.5]] : [[1.2, 3.3, 0.62], [-0.7, 0.8, 0.5]]
    for (const [z0, z1, wide] of units) shape.block(k, 3, [-wide, 3.08, z0], [wide, 3.3, z1])
  }
  // Bellows: bent between one module and the next by the card.
  const loop = [[1.04, 0.36], [1.09, 0.8], [1.09, 2.3], [1.03, 2.72], [0.88, 2.95], [0.6, 3.02]] as const, whole = [...loop, [0, 3.03] as const, ...[...loop].reverse().map(([x, y]) => [-x, y] as const)]
  for (let k = 0; k < 4; k += 1) {
    const many = close ? 4 : 1
    shape.sheet(whole.map(([x, y]) => Array.from({ length: many + 1 }, (_, i): [number, number, number] => [x, y, i / many])), (_, c) => [k, c / many, 1, 0])
  }
  // The pantograph, up against the wire.
  const arm = (a: readonly [number, number, number], b: readonly [number, number, number], thick: number): void => shape.bar(2, 4, a, b, thick)
  for (const x of [-0.42, 0.42]) arm([x, 3.3, -0.45], [x, 3.3, 1.0], 0.05)
  arm([0, 3.32, 0.75], [0, 4.45, -0.75], 0.085)
  arm([0, 4.45, -0.75], [0, 5.5, 0.5], 0.055)
  if (close) for (const x of [-0.42, 0.42]) arm([x, 3.3, 0.75], [0, 3.36, 0.75], 0.05)
  if (close) for (const x of [-0.3, 0.3]) arm([0, 4.5, -0.72], [x, 5.5, 0.5], 0.028)
  for (const z of [0.36, 0.64]) {
    arm([-0.6, 5.58, z], [0.6, 5.58, z], 0.045)
    if (close) for (const x of [-1, 1]) arm([x * 0.6, 5.58, z], [x * 0.85, 5.44, z], 0.035)
  }
  return handOver(shape.build())
}

/** Cross sections of the light on the ground, by module and metres past its end: before the nose, at each joint and behind the tail. */
const ROWS: readonly (readonly [number, number])[] = [[0, 18], [0, 14], [0, 10], [0, 6], [0, 3], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 6]]
/** The metre of the track under each, from the nose back. */
const UNDER = ROWS.map(([k, z]) => (k ? MODULES.slice(0, k).reduce((sum, half) => sum + half * 2, 0) + z : -z))
function glowShape(): THREE.InstancedBufferGeometry {
  const geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(ROWS.flatMap(([k, z]) => [5, k, z, 0, k, z, -5, k, z]), 3))
  geometry.setIndex(ROWS.slice(1).flatMap((_, r) => [0, 1].flatMap((c) => { const a = r * 3 + c; return [a, a + 1, a + 4, a, a + 4, a + 3] })))
  return geometry
}

const FIELDS = 40
/**
 * How the ground lies under the light of a tram, which is not how the tram does: where a street crosses, the tramway
 * goes down with it, and a sheet as low as the nose would stay under the grass until the wheels climb. A height for
 * each of `ROWS`, never under the ground between it and its neighbours; and the first two stretches of grass, from
 * and to, in metres ahead of the middle of the tram, the other way round where there are setts between the rails.
 */
function layLight({ line, s }: Tram, out: Float32Array, at: number): void {
  const { bed, length, track: { beds } } = line, last = UNDER.length - 1
  for (let i = 0; i <= last; i += 1) {
    const ahead = Math.ceil(s - UNDER[Math.max(0, i - 1)]!), behind = Math.floor(s - UNDER[Math.min(last, i + 1)]!)
    let high = -1
    for (let m = behind; m <= ahead; m += 1) high = Math.max(high, bed[Math.max(0, Math.min(length, m))]!)
    out[at + i] = high
  }
  const from = s - UNDER[last]!, to = s - UNDER[0]!, middle = s - LONG / 2
  out.fill(1e4, at + 12, at + 16)
  let n = 0
  for (let k = beds.length - 2; k >= 0 && n < 2; k -= 2) {
    const kind = beds[k + 1]!, a = beds[k]!, b = beds[k + 2] ?? length
    if ((kind !== 1 && kind !== 3) || a >= to || b <= from) continue
    out[at + 12 + n * 2] = (kind === 1 ? a : b) - middle
    out[at + 13 + n * 2] = (kind === 1 ? b : a) - middle
    n += 1
  }
}
/** Up to so many trams at once, in one draw. */
class Rank {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>
  private readonly rows: THREE.InstancedInterleavedBuffer
  private used = 0
  constructor(geometry: THREE.InstancedBufferGeometry, material: THREE.Material, many: number) {
    this.rows = new THREE.InstancedInterleavedBuffer(new Float32Array(many * FIELDS), FIELDS)
    this.rows.setUsage(THREE.DynamicDrawUsage)
    for (let i = 0; i < 5; i += 1) geometry.setAttribute(`aM${i}`, new THREE.InterleavedBufferAttribute(this.rows, 4, i * 4))
    geometry.setAttribute('aState', new THREE.InterleavedBufferAttribute(this.rows, 4, 20))
    for (let i = 0; i < 4; i += 1) geometry.setAttribute(`aLie${i}`, new THREE.InterleavedBufferAttribute(this.rows, 4, 24 + i * 4))
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.visible = false
  }
  start(): void { this.used = 0 }
  add(tram: Tram): void {
    const at = this.used * FIELDS, { array } = this.rows
    ;(array as Float32Array).set(tram.modules, at)
    array[at + 20] = tram.doors
    array[at + 21] = tram.brake
    array[at + 22] = tram.speed
    array[at + 23] = tram.seed
    layLight(tram, array as Float32Array, at + 24)
    this.used += 1
  }
  finish(): void {
    this.mesh.geometry.instanceCount = this.used
    this.mesh.visible = this.used > 0
    if (!this.used) return
    this.rows.clearUpdateRanges()
    this.rows.addUpdateRange(0, this.used * FIELDS)
    this.rows.needsUpdate = true
  }
}

const SPOT: TrackSpot = { x: 0, z: 0, dx: 0, dz: 1, y: 0 }
/** Sets the five modules on the track: three on their wheels, and the other two hung between them. */
export function setDown(tram: Tram): void {
  const { modules, line, s } = tram
  for (let i = 0; i < 3; i += 1) {
    const at = i * 8
    // Two axles, not one point: so it goes into a curve little by little.
    line.at(s - BOGIES[i]! + 0.9, SPOT)
    const { x, z, y } = SPOT
    line.at(s - BOGIES[i]! - 0.9, SPOT)
    modules[at] = (x + SPOT.x) / 2
    modules[at + 1] = (z + SPOT.z) / 2
    modules[at + 2] = (y + SPOT.y) / 2
    modules[at + 3] = Math.atan2(x - SPOT.x, z - SPOT.z)
  }
  for (const k of [1, 3]) {
    const a = (k - 1) * 4, b = (k + 1) * 4, ha = MODULES[k - 1]!, hb = MODULES[k + 1]!
    const ax = modules[a]! - Math.sin(modules[a + 3]!) * ha, az = modules[a + 1]! - Math.cos(modules[a + 3]!) * ha
    const bx = modules[b]! + Math.sin(modules[b + 3]!) * hb, bz = modules[b + 1]! + Math.cos(modules[b + 3]!) * hb
    modules[k * 4] = (ax + bx) / 2
    modules[k * 4 + 1] = (az + bz) / 2
    modules[k * 4 + 2] = (modules[a + 2]! + modules[b + 2]!) / 2
    modules[k * 4 + 3] = Math.atan2(ax - bx, az - bz)
  }
}

/** Bulbs of each one's lamps: two ahead, two behind and the sign over the windscreen. */
const LAMPS = 5
export function buildTrains({ shared, materials }: ExtraHost, many: number) {
  const group = new THREE.Group()
  const riders = new Riders(materials)
  const paint = new THREE.ShaderMaterial({ uniforms: { ...shared, uRiders: riders.sheet }, vertexShader: TRAIN_VERTEX, fragmentShader: TRAIN_FRAGMENT, side: THREE.DoubleSide })
  paint.addEventListener('dispose', () => riders.dispose())
  const near = new Rank(trainShape(true), paint, many), far = new Rank(trainShape(false), paint, many)
  const glow = new Rank(glowShape(), new THREE.ShaderMaterial({
    uniforms: shared, vertexShader: GLOW_VERTEX, fragmentShader: GLOW_FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -12,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }), many)
  glow.mesh.renderOrder = 3
  const position = new THREE.BufferAttribute(new Float32Array(many * LAMPS * 3), 3).setUsage(THREE.DynamicDrawUsage), bulb = new THREE.BufferAttribute(new Float32Array(many * LAMPS * 4), 4).setUsage(THREE.DynamicDrawUsage)
  const points = new THREE.BufferGeometry().setAttribute('position', position).setAttribute('aBulb', bulb).setAttribute('aBlink', new THREE.BufferAttribute(new Float32Array(many * LAMPS * 2), 2))
  const glare = new THREE.Points(points, materials.bulb)
  glare.frustumCulled = false
  glare.matrixAutoUpdate = false
  glare.renderOrder = 4
  near.mesh.onBeforeRender = (renderer) => riders.portray(renderer)
  const ranks = [near, far, glow]
  group.add(...ranks.map((rank) => rank.mesh), glare)

  // Asked in every picture: it needs no room for the next ones.
  const sight = new Sight(0, 0)
  /** Deals them out by how far each is from the eye. Their lamps, all of them: the river shows them too. */
  const deal = (trams: readonly Tram[], eye: THREE.Vector3, camera: THREE.Camera): void => {
    sight.look(camera)
    for (const rank of ranks) rank.start()
    let lamps = 0
    const lamp = (x: number, y: number, z: number, r: number, g: number, b: number, wide: number): void => {
      position.setXYZ(lamps, x, y, z)
      bulb.setXYZW(lamps, r, g, b, wide)
      lamps += 1
    }
    for (const tram of trams) {
      const m = tram.modules
      if (m[9]! < -1530) continue
      let away = Infinity
      for (let k = 0; k < 20; k += 8) away = Math.min(away, Math.hypot(m[k]! - eye.x, m[k + 1]! - eye.z, eye.y - 2) - 4)
      if (sight.sees(m[8]!, 2, m[9]!, LONG / 2 + 2, Math.hypot(m[8]! - eye.x, m[9]! - eye.z))) (away < 95 ? near : far).add(tram)
      if (away < 420 && sight.sees(m[8]!, 0, m[9]!, LONG / 2 + 20, away + LONG)) glow.add(tram)
      for (const [k, ahead] of [[0, 1], [16, -1]] as const) {
        const x = m[k]!, z = m[k + 1]!, y = m[k + 2]!, fx = Math.sin(m[k + 3]!) * ahead, fz = Math.cos(m[k + 3]!) * ahead, ex = eye.x - x - fx * 4, ez = eye.z - z - fz * 4
        // Seen from the side a lamp is a spark; from ahead it dazzles.
        const facing = Math.max(0, (ex * fx + ez * fz) / Math.max(1, Math.hypot(ex, ez, eye.y - y))), shade = z < -1486 ? 0 : 1
        for (const side of [-0.7, 0.7]) {
          const px = x + fx * 4.02 + fz * side, pz = z + fz * 4.02 - fx * side, much = shade * facing
          if (ahead > 0) lamp(px, y + 0.9, pz, 1.5 * much, 1.4 * much, 1.2 * much, 1.6)
          else lamp(px, y + 1.24, pz, (0.8 + tram.brake * 0.9) * much, 0.04 * much, 0.02 * much, 0.9)
        }
        if (ahead > 0) lamp(x + fx * 3.25, y + 2.56, z + fz * 3.25, 0.5 * shade * facing, 0.2 * shade * facing, 0.02, 0.7)
      }
    }
    for (const rank of ranks) rank.finish()
    points.setDrawRange(0, lamps)
    glare.visible = lamps > 0
    position.needsUpdate = bulb.needsUpdate = true
  }
  for (const child of group.children) child.matrixAutoUpdate = false
  return { group, deal }
}
