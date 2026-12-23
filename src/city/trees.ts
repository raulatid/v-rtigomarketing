/**
 * The trees of the city: bitter oranges, date palms, cypresses, the planes of
 * the avenues, their dark evergreens and the great figs. A tree is one geometry, bark, leaves, fruit
 * and garland together, so that it costs one draw per kind and distance. Its
 * measures are divided out: every instance brings its own radius and height.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import type { Materials, Shared } from './materials'
import { setByHand } from './grounds'
import { Places, Sight } from './nearField'
import { along, readPaths, type Spot } from './paths'
import { seeded } from './shape'

const ORANGE = 0, PALM = 1, CYPRESS = 2, PLANE = 3, FIG = 4, LAUREL = 5
type V3 = readonly [number, number, number]

// --- What stands where ---------------------------------------------------------------------

/**
 * The map knows where a tree is, seldom which. Read off the aerial photograph and the street
 * ones: along x0 z0 x1 z1, this many metres aside, the unnamed trees are of this kind and size.
 */
const KNOWN: readonly { line: readonly [number, number, number, number]; aside: number; kind: number; radius: number; height: number }[] = [
  { line: [-190, 118, -114, 123], aside: 5, kind: PALM, radius: 2.9, height: 15 }, // the town hall's front
  { line: [-226, 98, -226, 122], aside: 9, kind: FIG, radius: 8, height: 15 }, // the corner by the old bridge
  { line: [-250, 158, -100, 174], aside: 9, kind: FIG, radius: 6.4, height: 12.5 }, // over the river
  { line: [-60, 258, 330, 420], aside: 7, kind: LAUREL, radius: 3.6, height: 8.5 }, // the other bank
  { line: [-420, 170, -340, 168], aside: 9, kind: FIG, radius: 6, height: 11 },
  { line: [-146, -570, -113, -388], aside: 13, kind: PLANE, radius: 4.6, height: 15.5 }, // Alfonso X
  { line: [-333, -228, -323, -158], aside: 7, kind: PLANE, radius: 5.8, height: 14.5 }, // Gran Vía by San Esteban
  { line: [-326, -420, -313, -230], aside: 14, kind: LAUREL, radius: 2.7, height: 8.2 }, // Gran Vía
  { line: [-80, -323, -80, -322], aside: 4, kind: FIG, radius: 9.4, height: 15 }, // Santo Domingo
  { line: [-66, -323, -64, -321], aside: 4, kind: FIG, radius: 5.5, height: 11 },
  { line: [-64, -315, -42, -303], aside: 5, kind: PALM, radius: 3.4, height: 11 },
  { line: [-83, -298, -80, -294], aside: 5, kind: PLANE, radius: 5, height: 9.5 },
  { line: [8, 221, 12, 221], aside: 5, kind: FIG, radius: 8.5, height: 13 },
  { line: [-478, 166, -458, 166], aside: 12, kind: FIG, radius: 7, height: 14 }, // the figs at the gates of the Malecón
]
/** Those the map lacks: from, to, metres between them, kind, radius, height; the last ones burn at Christmas. */
const PLANTED: readonly (readonly [number, number, number, number, number, number, number, number, 0 | 1])[] = [
  [-41, -330, -41, -330, 1, FIG, 14.5, 24, 1], // the fig of Santo Domingo, of 1893
  [-154, 351, -154, 351, 1, FIG, 11, 17, 0], [-146, 370, -146, 370, 1, FIG, 13, 19, 0], [-133, 391, -133, 391, 1, FIG, 13, 19, 0], // the figs of Floridablanca
  [-127, 414, -127, 414, 1, FIG, 14, 20, 0], [-120, 436, -120, 436, 1, FIG, 13, 20, 0],
  [-111, 455, -111, 455, 1, FIG, 13, 19, 0], [-94, 459, -94, 459, 1, FIG, 11.5, 17, 0], [-103, 473, -103, 473, 1, FIG, 12.5, 18, 0], // one roof of forty metres, by the bandstand
  [-157, -633, -166.3, -692.5, 8.6, PLANE, 4.7, 15.5, 1], [-147, -633, -155.6, -692.5, 8.6, PLANE, 4.7, 15.5, 1], // the upper half of Alfonso X, broken by a street
  [-169, -709.5, -181, -786, 8.6, PLANE, 4.7, 15.5, 1], [-158, -709.5, -169, -786, 8.6, PLANE, 4.7, 15.5, 1],
  [-190, 117.4, -186, 117.6, 4, PALM, 2.7, 14, 1], [-133, 121.4, -121, 122.6, 5.5, PALM, 2.8, 14.5, 1],
  // Plaza Circular, tree by tree: figs north-east, south-east, south-west and west
  [-178.2, -913.6, -178.2, -913.6, 1, FIG, 11, 16, 0], [-167.2, -905.6, -167.2, -905.6, 1, FIG, 9, 14.5, 0],
  [-165.2, -841.6, -165.2, -841.6, 1, FIG, 8, 13, 0], [-155.2, -842.6, -155.2, -842.6, 1, FIG, 8.5, 14, 0],
  [-224.2, -849.6, -224.2, -849.6, 1, FIG, 9, 14.5, 0], [-213.2, -843.6, -213.2, -843.6, 1, FIG, 9, 14, 0], [-220.2, -832.6, -220.2, -832.6, 1, FIG, 7.5, 12, 0],
  [-226.2, -874.6, -226.2, -874.6, 1, FIG, 5.5, 9, 0], [-234.2, -873.6, -234.2, -873.6, 1, FIG, 5.5, 9, 0],
  // the pine of the north-west (there is no pine: the nearest kind), two lighter trees and the cypresses of the way in
  [-227.2, -909.6, -227.2, -909.6, 1, LAUREL, 5.5, 14, 0], [-150.2, -907.6, -150.2, -907.6, 1, LAUREL, 5, 7.5, 0], [-147.2, -845.6, -147.2, -845.6, 1, LAUREL, 4.5, 7, 0],
  [-190.2, -916.6, -190.2, -916.6, 1, CYPRESS, 1.6, 15, 0], [-208.2, -909.6, -212.2, -910.6, 4, CYPRESS, 1.2, 12, 0],
  // date palms: the clump of the east and its tall one, the pairs of the way in, the very tall one of the south
  [-162.2, -885.6, -156.2, -885.6, 6, PALM, 2.9, 12.5, 0], [-159.2, -881.6, -154.2, -880.6, 5, PALM, 2.9, 12, 0], [-158.2, -888.6, -158.2, -888.6, 1, PALM, 2.9, 13, 0], [-149.2, -883.6, -149.2, -883.6, 1, PALM, 3, 16, 0],
  [-188.2, -924.6, -185.7, -921.6, 3.9, PALM, 3, 13, 0], [-208.2, -924.6, -212.2, -920.6, 5.6, PALM, 3, 13, 0],
  [-198.2, -824.6, -198.2, -824.6, 1, PALM, 3, 19, 0], [-180.2, -826.6, -175.2, -827.6, 5, PALM, 3, 13, 0],
  [-156.2, -866.6, -147.2, -861.6, 10.3, PALM, 2.9, 11, 0], [-245.2, -861.6, -245.2, -861.6, 1, PALM, 2.8, 9, 0],
]

/** Numbers per tree: x z turn chance, radius height kind marks, lamp x y z strength. */
const FIELDS = 12
const GARLAND = 1, PAVED = 2

function survey(data: CityData): Float32Array {
  const { trees, crowns, lamps } = data
  const rows: number[] = []
  const nearLamps = new Places(lamps, 5)
  const route: number[] = [], spot: Spot = { x: 0, z: 0, dx: 0, dz: 0 }
  for (const path of readPaths(data.index)) {
    if (path.festive) for (let s = 0; s < path.length; s += 5) { along(path, s, spot); route.push(spot.x, spot.z) }
  }
  const festive = new Places(new Float32Array(route), 2)
  const add = (x: number, z: number, kind: number, radius: number, height: number, chance: number, paved: boolean, lit: boolean): void => {
    let garland = lit
    if (!lit && kind !== CYPRESS) festive.around(x, z, 0, 14, () => { garland = true })
    let best = Infinity
    const lamp = [0, 5, 0, 0]
    nearLamps.around(x, z, 0, radius + 15, (o) => {
      const tall = lamps[o + 4] === 0, arm = tall ? 1.6 : 0
      const lx = lamps[o]! + lamps[o + 2]! * arm - x, lz = lamps[o + 1]! + lamps[o + 3]! * arm - z, d = Math.hypot(lx, lz)
      if (d < best) { best = d; lamp.splice(0, 4, lx, tall ? 8.5 : lamps[o + 4] === 2 ? 5.9 : 3.42, lz, tall ? 1 : 0.8) }
    })
    rows.push(x, z, chance * 40, chance, radius, height, kind, (garland ? GARLAND : 0) + (paved ? PAVED : 0), ...lamp)
  }

  const giants: number[] = []
  for (const [x0, z0, x1, z1, gap, kind, radius, height, lit] of PLANTED) {
    const span = Math.hypot(x1 - x0, z1 - z0), n = Math.round(span / gap)
    for (let i = 0; i <= n; i += 1) {
      const t = n ? i / n : 0, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, chance = (i * 0.618 + Math.abs(x) * 0.137) % 1
      add(x, z, kind, radius * (0.92 + 0.16 * chance), height * (0.94 + 0.12 * ((chance * 7.13) % 1)), chance, kind !== FIG, lit === 1)
      giants.push(x, z, radius)
    }
  }
  // The map's own trees come first and stand in a pit; the rest were counted from the air.
  const mapped = data.index.mapped * 4
  for (let i = 0; i < trees.length; i += 4) {
    const x = trees[i]!, z = trees[i + 1]!, chance = trees[i + 3]! / 255, other = (chance * 7.13) % 1
    if (Math.hypot(x + 192.2, z + 874.6) < 66) continue // the island of the Plaza Circular is all in PLANTED
    const crown = crowns[i / 4]!
    let kind = trees[i + 2]!, radius = 0, height = 0, hidden = false
    if (kind !== PALM && kind !== CYPRESS && setByHand(x, z)) continue
    // Nothing grows under a great fig but palms.
    for (let g = 0; g < giants.length; g += 3) if (kind !== PALM && Math.hypot(x - giants[g]!, z - giants[g + 1]!) < Math.max(3, giants[g + 2]! * 0.7)) { hidden = true; break }
    if (hidden) continue
    if (kind !== PALM && kind !== CYPRESS) {
      for (const one of KNOWN) {
        const [x0, z0, x1, z1] = one.line, lx = x1 - x0, lz = z1 - z0, t = Math.min(1, Math.max(0, ((x - x0) * lx + (z - z0) * lz) / (lx * lx + lz * lz)))
        if (Math.hypot(x - x0 - lx * t, z - z0 - lz * t) > one.aside) continue
        kind = one.kind
        radius = one.radius * (0.86 + 0.28 * chance)
        height = one.height * (0.9 + 0.2 * other)
        break
      }
    }
    if (!radius && crown) {
      // As wide as the photograph has it, and as tall as its kind grows with that width.
      if (kind === ORANGE && crown > 1.8) kind = crown > 4.6 ? FIG : LAUREL
      radius = kind === PALM ? 2.4 + 0.25 * crown : kind === CYPRESS ? 0.6 + 0.35 * chance : crown * 1.06
      height = [3.2 + 0.5 * crown, 7 + 6.5 * other, 6 + 5 * other, 5.2 + 1.9 * crown, 4.6 + 1.35 * crown, 3.4 + 1.6 * crown][kind]! * (0.9 + 0.2 * other)
    } else if (!radius) {
      radius = [1.15 + 0.55 * chance, 2.6 + 0.7 * chance, 0.6 + 0.35 * chance, 3.1 + 1.5 * chance][kind]!
      height = [3.55 + 1.15 * other, 7 + 6.5 * other, 6 + 5 * other, 8.5 + 4 * other][kind]!
    }
    add(x, z, kind, radius, height, chance, i < mapped, false)
  }
  return new Float32Array(rows)
}

// --- The ones near enough to draw --------------------------------------------------------------

/** A crowd whose instances are twelve numbers instead of a matrix. */
class Grove {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>
  private readonly buffer: THREE.InstancedInterleavedBuffer
  private used = 0
  constructor(source: THREE.BufferGeometry, material: THREE.Material, private readonly capacity: number) {
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.index = source.index
    for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
    this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * FIELDS), FIELDS).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer
    ;['aPlace', 'aSize', 'aLamp'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)))
    geometry.instanceCount = 0
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
  }
  start(): void { this.used = 0 }
  add(rows: Float32Array, from: number): void {
    if (this.used >= this.capacity) return
    const to = this.buffer.array as Float32Array
    for (let i = 0, at = this.used * FIELDS; i < FIELDS; i += 1) to[at + i] = rows[from + i]!
    this.used += 1
  }
  finish(): void {
    this.mesh.geometry.instanceCount = this.used
    this.mesh.visible = this.used > 0
    this.buffer.clearUpdateRanges()
    this.buffer.addUpdateRange(0, this.used * FIELDS)
    this.buffer.needsUpdate = true
  }
}

export function buildTrees(data: CityData, materials: Materials, shared: Shared, small: boolean): { group: THREE.Group; update: (eye: THREE.Vector3, camera?: THREE.Camera) => void } {
  const group = new THREE.Group()
  shared.uLeaves.value = paintLeaves(small ? 256 : 512)
  const variant = (defines: Record<string, string>): THREE.ShaderMaterial => {
    const { uniforms, vertexShader, fragmentShader } = materials.leaf
    const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader, fragmentShader })
    material.uniforms = uniforms
    material.defines = { GROVE: '', ...defines }
    return material
  }
  const close = variant({ CLOSE: '' }), middle = variant({}), distant = variant({ DISTANT: '' })
  // The nearest leaves are cut by the samples of each pixel instead of all or nothing. The
  // canvas must stay opaque: its alpha adds up, and it is full already.
  Object.assign(close, { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor })
  const rows = survey(data), total = rows.length / FIELDS
  const growers = [orange, palm, cypress, plane, fig, laurel]
  const near = growers.map((grow) => new Grove(grow(true), close, 160))
  const mid = growers.map((grow) => new Grove(grow(false), middle, 420))
  const crowns = new Grove(farCrown(7, true), distant, total), boughs = new Grove(farBoughs(), distant, 900), specks = new Grove(farCrown(5, false), distant, total), motes = new Grove(farCrown(4, false, true), distant, total), stars = new Grove(farPalm(), distant, total)
  const all = [...near, ...mid, crowns, boughs, specks, motes, stars]
  for (const grove of all) group.add(grove.mesh)

  const reach = small ? 0.7 : 1
  const last = new THREE.Vector3(Infinity, 0, 0)
  const by = (a: readonly [number, number], b: readonly [number, number]): number => a[0] - b[0]
  const sight = new Sight()
  const update = (eye: THREE.Vector3, camera?: THREE.Camera): void => {
    if (eye.distanceToSquared(last) < 49 && !sight.turned(camera)) return
    last.copy(eye)
    sight.look(camera)
    for (const grove of all) grove.start()
    // From the street, houses hide most of what is far; from the air, nothing does.
    const high = eye.y > 45, most = high ? 1500 : 420 * reach, keen = high ? 40 : 26
    const front: [number, number][] = [], back: [number, number][] = []
    for (let o = 0; o < rows.length; o += FIELDS) {
      const dx = rows[o]! - eye.x, dz = rows[o + 1]! - eye.z, flat = dx * dx + dz * dz
      if (flat > most * most) continue
      const radius = rows[o + 4]!, height = rows[o + 5]!, kind = rows[o + 6]!
      const d = Math.sqrt(flat + Math.max(0, eye.y - height) ** 2)
      if (!sight.sees(rows[o]!, height / 2, rows[o + 1]!, Math.max(radius, height / 2), d)) continue
      // How far a tree keeps its leaves goes with its size.
      if (d < (29 + radius * 1.9) * reach) front.push([d, o])
      else if (d < (40 + (kind === PLANE ? 75 : keen) * Math.max(radius, height * 0.3)) * reach) back.push([d, o])
      else (kind === PALM ? stars : radius > 4 && d < 75 * radius ? boughs : d < 105 * radius ? crowns : d < 230 * radius ? specks : motes).add(rows, o)
    }
    // The nearest first: what they hide is not painted.
    for (const [, o] of front.sort(by)) near[rows[o + 6]!]!.add(rows, o)
    for (const [, o] of back.sort(by)) mid[rows[o + 6]!]!.add(rows, o)
    for (const grove of all) grove.finish()
  }
  return { group, update }
}

// --- Growing them ---------------------------------------------------------------------------------

/** What a triangle is, as `LEAF_FRAGMENT` reads it. */
const LEAF = 0, WOOD = 1, HEART = 2, FRUIT = 3, BULB = 4, SOIL = 5
/** Column and row in the painted sheet. */
type Cell = readonly [number, number]
const CELLS = { orange: [0, 0], orange2: [0, 1], plane: [1, 0], plane2: [1, 1], fig: [2, 0], cypress: [2, 1], frond: [3, 0], dates: [3, 1] } as const
const UP = new THREE.Vector3(0, 1, 0)

class Plant {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly cell: number[] = []
  private readonly part: number[] = []
  private readonly index: number[] = []
  readonly random: () => number
  /** `radius` and `height` are the metres of the tree as modelled. */
  constructor(seed: number, private readonly radius: number, private readonly height: number) { this.random = seeded(seed) }

  /** `open`: how little of the crown covers it. `sway`: how much the wind takes it. `across`: metres, for what faces the eye. */
  point(p: V3, n: V3, u: number, v: number, type: number, open: number, sway: number, across = 0): number {
    this.position.push(p[0] / this.radius, p[1] / this.height, p[2] / this.radius)
    const nx = n[0] * this.radius, ny = n[1] * this.height, nz = n[2] * this.radius, l = Math.hypot(nx, ny, nz) || 1
    this.normal.push(nx / l, ny / l, nz / l)
    this.cell.push(u, v)
    this.part.push(type, open, sway, across)
    return this.position.length / 3 - 1
  }
  face(...corners: number[]): void { this.index.push(...corners) }

  /** A stem along points, each with its radius; its bark is laid out in metres. */
  stem(points: readonly V3[], radii: readonly number[], sides: number, open = 0.8, flute = 0): void {
    const axis = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3()
    let run = 0
    points.forEach((p, i) => {
      const before = points[Math.max(0, i - 1)]!, after = points[Math.min(points.length - 1, i + 1)]!, r = radii[i]!
      axis.set(after[0] - before[0], after[1] - before[1], after[2] - before[2]).normalize()
      a.crossVectors(axis, Math.abs(axis.y) > 0.9 ? n.set(1, 0, 0) : UP).normalize()
      b.crossVectors(axis, a)
      if (i) run += Math.hypot(p[0] - before[0], p[1] - before[1], p[2] - before[2])
      for (let k = 0; k <= sides; k += 1) {
        const t = (k / sides) * Math.PI * 2, wide = r * (1 + flute * Math.cos(t * 3 + 1))
        n.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t))
        const at = this.point([p[0] + n.x * wide, p[1] + n.y * wide, p[2] + n.z * wide], [n.x, n.y, n.z], (k / sides) * Math.PI * 2 * Math.max(r, 0.05), run, WOOD, open, 0)
        if (i > 0 && k > 0) this.face(at - 1, at, at - sides - 2, at, at - sides - 1, at - sides - 2)
      }
    })
  }

  /** A closed, uneven ball: the dark heart that leaves stand before. */
  lump(centre: V3, size: V3, sides: number, rings: number, cell: Cell, open: (up: number) => number, rough = 0.12): void {
    const spots: number[][] = []
    for (let j = 0; j <= rings; j += 1) {
      const up = -Math.cos((Math.PI * j) / rings), wide = Math.sin((Math.PI * j) / rings), pole = j === 0 || j === rings
      const ring: number[] = []
      for (let k = 0; k < (pole ? 1 : sides); k += 1) {
        const t = ((k + (j % 2) * 0.5) / sides) * Math.PI * 2, r = 1 + (this.random() - 0.5) * 2 * rough
        const x = Math.cos(t) * wide, z = Math.sin(t) * wide
        ring.push(this.point([centre[0] + x * size[0] * r, centre[1] + up * size[1] * r, centre[2] + z * size[2] * r], [x / size[0], up / size[1], z / size[2]],
          (cell[0] + 0.5) / 4, (cell[1] + 0.5) / 2, HEART, open(up), 0.4))
      }
      spots.push(ring)
    }
    for (let j = 0; j < rings; j += 1) {
      const low = spots[j]!, high = spots[j + 1]!
      for (let k = 0; k < sides; k += 1) {
        const l0 = low[k % low.length]!, l1 = low[(k + 1) % low.length]!, h0 = high[k % high.length]!, h1 = high[(k + 1) % high.length]!
        if (low.length === 1) this.face(l0, h0, h1)
        else if (high.length === 1) this.face(l0, h0, l1)
        else if (j % 2) this.face(l0, h0, l1, l1, h0, h1)
        else this.face(l0, h0, h1, l0, h1, l1)
      }
    }
  }

  /** A card of leaves. `lean` turns it away from lying flat on the crown, 0 flat, 1 any way. */
  card(at: V3, out: V3, w: number, h: number, cell: Cell, open: number, lean: number, upright = false, half = 0): void {
    const n = new THREE.Vector3(...out).normalize(), q = new THREE.Quaternion()
    const jitter = (): number => (this.random() - 0.5) * 2 * lean
    n.set(n.x + jitter(), upright ? 0 : n.y + jitter(), n.z + jitter()).normalize()
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
    if (upright) q.setFromAxisAngle(UP, Math.atan2(n.x, n.z))
    else q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.random() * 6.283))
    const flip = this.random() < 0.5 ? -1 : 1
    const lit: V3 = [out[0] * 0.75 + n.x * 0.45, out[1] * 0.75 + n.y * 0.45, out[2] * 0.75 + n.z * 0.45]
    const [a, b, c, d] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([cx, cy]) => {
      const p = new THREE.Vector3((cx * w) / 2, (cy * h) / 2, 0).applyQuaternion(q)
      const u = half ? cell[0] + 0.25 + cx * 0.24 : cell[0] + 0.5 + cx * flip * 0.49
      return this.point([at[0] + p.x, at[1] + p.y, at[2] + p.z], lit, u / 4, (cell[1] + 0.5 - cy * 0.49) / 2, LEAF, open, 1)
    }) as [number, number, number, number]
    this.face(a, b, c, a, c, d)
  }

  /** What always faces the eye: an orange, a bulb. */
  sprite(at: V3, out: V3, type: number, across: number): void {
    const [a, b, c, d] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => this.point(at, out, u, v, type, 1, 1, across)) as [number, number, number, number]
    this.face(a, b, c, a, c, d)
  }

  /** The tree's square of earth, with its kerb of iron. */
  pit(half: number): void {
    const quad = (x0: number, z0: number, x1: number, z1: number, y: number, tone: number): void => {
      const [a, b, c, d] = ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const).map(([x, z]) => this.point([x, y, z], [0, 1, 0], tone, 0, SOIL, 0.8, 0)) as [number, number, number, number]
      this.face(a, c, b, a, d, c)
    }
    const k = 0.05
    quad(-half, -half, half, half, 0.012, 0)
    quad(-half - k, -half - k, half + k, -half, 0.03, 1)
    quad(-half - k, half, half + k, half + k, 0.03, 1)
    quad(-half - k, -half, -half, half, 0.03, 1)
    quad(half, -half, half + k, half, 0.03, 1)
  }

  /** Bulbs wound round a trunk. */
  wind(from: number, to: number, r: (y: number) => number, count: number, turns: number, across = 0.024): void {
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1), a = t * turns * Math.PI * 2, y = from + (to - from) * t, wide = r(y) + 0.02
      this.sprite([Math.cos(a) * wide, y, Math.sin(a) * wide], [Math.cos(a), 0, Math.sin(a)], BULB, across)
    }
  }

  done(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry()
    for (const [name, values, size] of [['position', this.position, 3], ['normal', this.normal, 3], ['aCell', this.cell, 2], ['aPart', this.part, 4]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size))
    geometry.setIndex(this.index)
    return geometry
  }
}

/** Even points on a ball. */
const onBall = (i: number, count: number): V3 => {
  const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996
  return [Math.cos(a) * r, y, Math.sin(a) * r]
}

/** The bitter orange of every street in the centre, with its fruit in December. */
const orange = (close: boolean): THREE.BufferGeometry => round(close, new Plant(7, 1.45, 4.3), {
  wide: 1.45, tall: 1.24, middle: 3.02, fork: 1.85, girth: 0.095, cards: 170, size: 0.6, cells: [CELLS.orange, CELLS.orange2], fruit: 62,
})
/** The dark evergreens of the Gran Vía, kept round by the shears. */
const laurel = (close: boolean): THREE.BufferGeometry => round(close, new Plant(8, 2.7, 8.2), {
  wide: 2.7, tall: 2.65, middle: 5.4, fork: 2.9, girth: 0.14, cards: 250, size: 0.92, cells: [CELLS.fig, CELLS.fig], fruit: 0,
})
interface Round { wide: number; tall: number; middle: number; fork: number; girth: number; cards: number; size: number; cells: readonly [Cell, Cell]; fruit: number }

/** A dense ball of leaves on a short trunk. */
function round(close: boolean, plant: Plant, { wide, tall, middle, fork, girth, cards, size, cells, fruit }: Round): THREE.BufferGeometry {
  const { random } = plant
  if (close) {
    plant.stem([[0, 0, 0], [0.02, 0.25, 0], [-0.03, fork * 0.6, 0.03], [0.02, fork, 0]], [girth * 1.6, girth * 1.1, girth * 0.93, girth], 7)
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.256 + 0.3, out = (0.38 + random() * 0.17) * wide, top = middle - tall * (0.32 - random() * 0.16)
      plant.stem([[0.02, fork * 0.95, 0], [Math.cos(a) * out * 0.45, fork + (top - fork) * 0.35, Math.sin(a) * out * 0.45], [Math.cos(a) * out, top, Math.sin(a) * out]], [girth * 0.65, girth * 0.53, girth * 0.34], 5, 0.5)
    }
    plant.pit(0.55)
  } else plant.stem([[0, 0, 0], [0, middle - tall * 0.5, 0]], [girth * 1.26, girth * 0.9], 4)
  plant.lump([0, middle, 0], [wide * 0.8, tall * 0.8, wide * 0.8], close ? 9 : 7, close ? 5 : 4, cells[0], (up) => 0.45 + 0.25 * up)
  const count = close ? cards : Math.round(cards * 0.155), across = close ? size : size * 2.1
  for (let i = 0; i < count; i += 1) {
    const out = onBall(i, count), lumpy = (close ? 0.86 : 0.8) + 0.17 * random()
    // Cut from below: the crown starts where a person can walk under it.
    const y = Math.max(-0.88, out[1])
    plant.card([out[0] * wide * lumpy, middle + y * tall * lumpy, out[2] * wide * lumpy], out, across * (0.8 + 0.45 * random()), across * (0.8 + 0.45 * random()), cells[random() < 0.5 ? 0 : 1], 0.72 + 0.28 * lumpy, 0.62)
  }
  const hung = close ? fruit : Math.round(fruit * 0.3)
  for (let i = 0; i < hung; i += 1) {
    const out = onBall(i, hung), y = out[1] * 0.76 - 0.12, r = 0.9 + 0.07 * random()
    plant.sprite([(out[0] + (random() - 0.5) * 0.12) * wide * r, middle + y * tall * r, (out[2] + (random() - 0.5) * 0.12) * wide * r], [out[0], y, out[2]], FRUIT, close ? 0.041 : 0.058)
  }
  if (close) plant.wind(0.3, fork * 0.97, () => girth, Math.round(fork * 19), fork * 4.4)
  const bulbs = Math.round((close ? 54 : 22) * (wide / 1.45) ** 0.8)
  for (let i = 0; i < bulbs; i += 1) {
    const out = onBall(i, bulbs)
    plant.sprite([out[0] * wide * 1.03, middle + Math.max(-0.88, out[1]) * tall * 1.03, out[2] * wide * 1.03], out, BULB, close ? 0.026 : 0.036)
  }
  return plant.done()
}

/** A plane with the pale bark that peels, its limbs forking to the twig and few leaves left. */
function plane(close: boolean): THREE.BufferGeometry {
  const plant = new Plant(21, 4.3, 14.2), { random } = plant
  const tips: { at: V3; dir: THREE.Vector3 }[] = [], forks: { at: V3; dir: THREE.Vector3 }[] = [], along: V3[] = []
  const limb = (from: V3, dir: THREE.Vector3, length: number, r: number, depth: number): void => {
    const bend = new THREE.Vector3(random() - 0.5, random() * 0.5, random() - 0.5).multiplyScalar(length * 0.22)
    const half: V3 = [from[0] + dir.x * length * 0.5 + bend.x, from[1] + dir.y * length * 0.5 + bend.y, from[2] + dir.z * length * 0.5 + bend.z]
    const end: V3 = [from[0] + dir.x * length, from[1] + dir.y * length, from[2] + dir.z * length]
    const thin = depth === 0 ? 0.35 : 0.72
    if (close) plant.stem([from, half, end], [r, r * 0.85, r * thin], 3 + Math.min(4, depth + 1), 0.6 + 0.1 * (3 - depth))
    else if (depth > 1) plant.stem([from, end], [r, r * 0.6], 3)
    if (depth > 1) along.push(half, end)
    if (depth === 0) { tips.push({ at: end, dir }); return }
    if (depth < 3) forks.push({ at: end, dir })
    const n = depth === 1 || random() < 0.35 ? 3 : 2, turn = random() * 6.283
    const side = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize()
    for (let k = 0; k < n; k += 1) {
      const axis = side.clone().applyAxisAngle(dir, turn + (k * 6.283) / n)
      const next = dir.clone().applyAxisAngle(axis, 0.38 + random() * 0.34)
      next.y += 0.1
      limb(end, next.normalize(), length * (0.62 + random() * 0.16), r * (n === 3 ? 0.56 : 0.66), depth - 1)
    }
  }
  if (close) {
    plant.stem([[0, 0, 0], [0.02, 0.4, 0], [0.05, 2.2, 0.04], [0, 4.3, 0]], [0.4, 0.29, 0.24, 0.25], 9, 0.9, 0.05)
    plant.pit(0.7)
  } else plant.stem([[0, 0, 0], [0, 4.3, 0]], [0.31, 0.24], 5)
  for (let i = 0; i < 4; i += 1) {
    const a = i * 1.571 + random() * 0.6, lean = 0.42 + random() * 0.26
    limb([0, 4.15, 0], new THREE.Vector3(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)), 3.3 + random() * 0.7, 0.155, 3)
  }
  const leafy = close ? [...tips, ...forks] : tips
  leafy.forEach(({ at, dir }, i) => {
    if (!close && i % 2) return
    const out: V3 = [at[0] / 4.3, (at[1] - 9.2) / 5, at[2] / 4.3], size = (close ? 1.35 : 2.5) * (0.8 + 0.5 * random())
    plant.card([at[0] + dir.x * size * 0.2, at[1] + dir.y * size * 0.2, at[2] + dir.z * size * 0.2], out, size, size, random() < 0.5 ? CELLS.plane : CELLS.plane2, 0.9, 0.9)
  })
  if (close) plant.wind(0.4, 4.1, (y) => 0.27 - y * 0.005, 78, 13)
  for (const [i, p] of along.entries()) if (close || i % 2) plant.sprite([p[0], p[1] - 0.1, p[2]], [0, -1, 0], BULB, close ? 0.028 : 0.04)
  tips.forEach(({ at }, i) => { if (close || i % 4 === 0) plant.sprite(at, [0, -1, 0], BULB, close ? 0.028 : 0.045) })
  return plant.done()
}

/** The Moreton Bay figs: a trunk of many stems, roots like walls and a roof of leaves twenty metres wide. */
function fig(close: boolean): THREE.BufferGeometry {
  const plant = new Plant(33, 10, 16), { random } = plant
  if (close) {
    plant.stem([[0, 0, 0], [0, 0.9, 0], [0, 3.6, 0]], [1.25, 0.95, 0.8], 14, 0.4, 0.16)
    for (let i = 0; i < 11; i += 1) {
      // Roots: tall where they leave the trunk, sunk a few metres away.
      const a = i * 0.571 + random() * 0.25, far = 2.6 + random() * 2.2, c = Math.cos(a), s = Math.sin(a), w = Math.cos(a + 0.35), v = Math.sin(a + 0.35)
      plant.stem([[c * 0.55, 1.7, s * 0.55], [c * 1.15, 0.62, s * 1.15], [c * 2, 0.2, s * 2], [w * far, -0.05, v * far]], [0.3, 0.3, 0.21, 0.06], 5, 0.5)
    }
  } else plant.stem([[0, 0, 0], [0, 1, 0], [0, 5, 0]], [1.7, 0.95, 0.9], 6, 0.4)
  for (let i = 0; i < (close ? 9 : 5); i += 1) {
    const a = i * (close ? 0.698 : 1.257) + random() * 0.3, far = 3.4 + random() * 2.8, c = Math.cos(a), s = Math.sin(a), top = 8 + random() * 2.4
    plant.stem([[c * 0.5, 1.6, s * 0.5], [c * 1.1, 4.1, s * 1.1], [c * far * 0.6, 6.2, s * far * 0.6], [c * far, top, s * far]], [0.42, 0.36, 0.25, 0.12], close ? 7 : 3, 0.45)
    if (close) plant.stem([[c * 1.1, 4.1, s * 1.1], [Math.cos(a + 0.4) * far * 0.8, 5.5, Math.sin(a + 0.4) * far * 0.8], [Math.cos(a + 0.5) * (far + 2.4), 7.2, Math.sin(a + 0.5) * (far + 2.4)]], [0.2, 0.15, 0.07], 5, 0.4)
  }
  // The roof is made of rounded heads, each with its own top and its own shade.
  const heads = close ? 30 : 20
  plant.lump([0, 9.6, 0], [7.2, 4.4, 7.2], 9, 4, CELLS.fig, () => 0.15)
  for (let i = 0; i < heads; i += 1) {
    const raw = onBall(i, heads), y = Math.max(-0.42, raw[1]), spread = raw[1] < -0.42 ? 0.9 : 1
    const big = (close ? 2.9 : 3.5) * (0.85 + 0.35 * random())
    const centre: V3 = [raw[0] * 7.3 * spread, 9.9 + y * 4.1, raw[2] * 7.3 * spread]
    plant.lump(centre, [big * 0.82, big * 0.7, big * 0.82], close ? 7 : 6, close ? 4 : 3, CELLS.fig, (up) => 0.42 + 0.34 * up, 0.1)
    const cards = close ? 30 : 9, size = close ? 1.9 : 2.7
    for (let k = 0; k < cards; k += 1) {
      const leaf = onBall(k, cards), away = leaf[0] * raw[0] + leaf[1] * y + leaf[2] * raw[2]
      if (away < -0.35) continue
      const out: V3 = [leaf[0] * 0.6 + raw[0] * 0.5, leaf[1] * 0.7 + y * 0.45, leaf[2] * 0.6 + raw[2] * 0.5]
      plant.card([centre[0] + leaf[0] * big, centre[1] + leaf[1] * big * 0.86, centre[2] + leaf[2] * big], out, size * (0.8 + 0.4 * random()), size * (0.8 + 0.4 * random()), CELLS.fig, 0.62 + 0.38 * Math.max(0, leaf[1]), 0.85)
    }
    for (let k = 0; k < (close ? 30 : 9); k += 1) {
      const a = random() * 6.283, up = random() * 1.6 - 0.6, r = Math.sqrt(Math.max(0, 1 - up * up))
      const at: V3 = [centre[0] + Math.cos(a) * r * big * 1.2, centre[1] + up * big * 1.05, centre[2] + Math.sin(a) * r * big * 1.2]
      // Only over the roof as a whole, never inside the next head.
      if (Math.hypot(at[0] / 9.6, (at[1] - 9.7) / 6.6, at[2] / 9.6) > 0.86) plant.sprite(at, [Math.cos(a), up, Math.sin(a)], BULB, close ? 0.055 : 0.075)
    }
  }
  if (close) plant.wind(0.9, 4.6, (y) => 1.5 - Math.abs(y - 2.4) * 0.12, 170, 10, 0.03)
  return plant.done()
}

/** Tight as a brush: a spindle of upright sprays. */
function cypress(close: boolean): THREE.BufferGeometry {
  const plant = new Plant(41, 0.82, 9.6), { random } = plant
  const girth = (t: number): number => 0.82 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * t ** 0.62)) ** 0.75
  plant.stem([[0, 0, 0], [0, 0.9, 0]], [0.16, 0.12], close ? 7 : 4)
  const sides = close ? 9 : 6, rings = close ? 9 : 5
  let below: number[] = []
  for (let j = 0; j <= rings; j += 1) {
    const t = j / rings, ring: number[] = []
    for (let k = 0; k < sides; k += 1) {
      const a = ((k + (j % 2) * 0.5) / sides) * 6.283, r = girth(t) * 0.84 * (0.9 + 0.2 * random())
      ring.push(plant.point([Math.cos(a) * r, 0.55 + t * 8.9, Math.sin(a) * r], [Math.cos(a), 0.18, Math.sin(a)], 2.5 / 4, 1.5 / 2, HEART, 0.6, 0.3))
    }
    if (j) for (let k = 0; k < sides; k += 1) plant.face(below[k]!, ring[k]!, below[(k + 1) % sides]!, below[(k + 1) % sides]!, ring[k]!, ring[(k + 1) % sides]!)
    below = ring
  }
  const count = close ? 100 : 18
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count, a = i * 2.39996, r = girth(t) * 0.86, size = (close ? 0.62 : 1.25) * (0.8 + 0.4 * random())
    plant.card([Math.cos(a) * r, 0.5 + t * 8.8, Math.sin(a) * r], [Math.cos(a), 0.22, Math.sin(a)], size, size * 1.9, CELLS.cypress, 0.85, 0.5, true)
  }
  return plant.done()
}

/** The date palm of the huerta: a trunk of cut leaf stalks, a ball of arching fronds, amber dates. */
function palm(close: boolean): THREE.BufferGeometry {
  // The crown is measured from the top of the trunk, in radii: a tall palm has no longer leaves.
  const wide = 3, trunk = new Plant(51, wide, 10), rings = close ? 16 : 1
  const points: V3[] = [], radii: number[] = []
  for (let i = 0; i <= rings; i += 1) {
    const t = i / rings
    points.push([Math.sin(t * 2.4) * 0.12, t * 10, 0])
    radii.push((0.235 - 0.05 * t + (i === 0 ? 0.1 : 0)) * (i % 2 ? 1.04 : 0.97))
  }
  trunk.stem(points, radii, close ? 12 : 5, 0.85)
  if (close) { trunk.wind(0.4, 9.6, (y) => 0.25 - y * 0.004, 150, 24); trunk.pit(0.6) } else trunk.wind(0.5, 9.5, () => 0.26, 26, 9, 0.034)

  const crown = new Plant(52, wide, wide), { random } = crown
  const top = Math.sin(2.4) * 0.12
  if (close) {
    // What is left of the leaves of other years, under the green ones.
    crown.stem([[top, -0.75, 0], [top, -0.4, 0], [top, 0.05, 0], [top, 0.35, 0]], [0.2, 0.33, 0.36, 0.12], 10, 0.6)
  }
  const fronds = close ? 54 : 24, joints = close ? 5 : 3
  for (let i = 0; i < fronds; i += 1) {
    const t = i / fronds, a = i * 2.39996 + random() * 0.2, length = 3.25 * (0.86 + 0.2 * random()) * (t < 0.12 ? 0.8 : 1)
    let slope = 1.42 - t ** 0.85 * 2.1, r = 0.1, y = 0.1
    const droop = (1 + 0.45 * random()) / joints, half = 0.5, c = Math.cos(a), s = Math.sin(a), old = t > 0.94
    const row: number[][] = []
    for (let j = 0; j <= joints; j += 1) {
      const v = j / joints, taper = Math.sin(Math.PI * Math.min(1, 0.2 + v * 0.78)) ** 0.6, fold = 0.3
      const n: V3 = [-Math.sin(slope) * c * 0.4 + c * 0.35, Math.cos(slope) * 0.55 + 0.25 - t * 0.35, -Math.sin(slope) * s * 0.4 + s * 0.35]
      const across = (side: number): number => {
        const w = side * half * taper, rise = Math.abs(w) * fold
        return crown.point([top + c * (r - Math.sin(slope) * rise) - s * w, y + Math.cos(slope) * rise, s * (r - Math.sin(slope) * rise) + c * w], n, (3.5 + side * 0.47) / 4, (0.985 - v * 0.97) / 2, LEAF, (old ? 0.3 : 0.75) + 0.25 * v, 0.6 + v)
      }
      row.push(close ? [across(-1), across(0), across(1)] : [across(-1), across(1)])
      if (j) for (let k = 1; k < row[j]!.length; k += 1) { const p = row[j - 1]!, q = row[j]!; crown.face(p[k - 1]!, p[k]!, q[k]!, p[k - 1]!, q[k]!, q[k - 1]!) }
      r += (Math.cos(slope) * length) / joints
      y += (Math.sin(slope) * length) / joints
      slope -= droop * (0.7 + 0.9 * v)
    }
  }
  for (let i = 0; i < (close ? 8 : 4); i += 1) {
    const a = i * (close ? 0.785 : 1.571) + 0.3, c = Math.cos(a), s = Math.sin(a)
    if (close) crown.stem([[top + c * 0.15, 0, s * 0.15], [top + c * 0.6, 0.12, s * 0.6], [top + c * 0.85, -0.25, s * 0.85]], [0.03, 0.028, 0.02], 3)
    for (const turn of close ? [0, 1.57] : [0]) crown.card([top + c * 0.9, -0.72, s * 0.9], [Math.cos(a + turn), 0, Math.sin(a + turn)], 0.55, 1.05, CELLS.dates, 0.8, 0, true, 1)
  }
  return weldPalm(trunk.done(), crown.done())
}

function weldPalm(trunk: THREE.BufferGeometry, crown: THREE.BufferGeometry): THREE.BufferGeometry {
  // The crown's own height starts at the trunk's: `LEAF_VERTEX` tells them by a sway above two.
  const part = crown.getAttribute('aPart')
  for (let i = 0; i < part.count; i += 1) part.setZ(i, part.getZ(i) + 2)
  const out = new THREE.BufferGeometry(), shift = trunk.getAttribute('position').count
  for (const name of Object.keys(trunk.attributes)) {
    const a = trunk.getAttribute(name).array as Float32Array, b = crown.getAttribute(name).array as Float32Array, all = new Float32Array(a.length + b.length)
    all.set(a)
    all.set(b, a.length)
    out.setAttribute(name, new THREE.BufferAttribute(all, trunk.getAttribute(name).itemSize))
  }
  out.setIndex([...Array.from(trunk.index!.array), ...Array.from(crown.index!.array, (i) => i + shift)])
  return out
}

/** Any round crown from far away: no holes, so that what it hides costs nothing. */
function farCrown(sides: number, stem: boolean, mote = false): THREE.BufferGeometry {
  // The crown fills y from nought to one; the shader sets it over the trunk of its kind.
  const plant = new Plant(61, 1, 1), { random } = plant
  const levels: readonly (readonly [number, number, number])[] = stem ? [[0.1, 0.62, 0.35], [0.42, 1, 0.7], [0.78, 0.74, 0.95]] : mote ? [[0.45, 1, 0.75]] : [[0.18, 0.86, 0.5], [0.66, 0.84, 0.9]]
  const foot = plant.point([0, 0, 0], [0, -1, 0], 0, 0, HEART, 0.12, 1), top = plant.point([0.06, 1, -0.05], [0, 1, 0], 0, 0, HEART, 1, 1)
  let below: number[] = []
  levels.forEach(([y, r, open], j) => {
    const ring = Array.from({ length: sides }, (_, k) => {
      const a = ((k + j * 0.5) / sides) * 6.283, wide = r * (0.86 + 0.26 * random())
      return plant.point([Math.cos(a) * wide, y + (random() - 0.5) * 0.09, Math.sin(a) * wide], [Math.cos(a) * 0.9, (y - 0.42) * 1.9, Math.sin(a) * 0.9], 0, 0, HEART, open, 1)
    })
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % sides]!
      if (j === 0) plant.face(foot, p, q)
      else plant.face(below[k]!, p, below[(k + 1) % sides]!, below[(k + 1) % sides]!, p, q)
      if (j === levels.length - 1) plant.face(p, top, q)
    })
    below = ring
  })
  if (stem) pole(plant)
  return plant.done()
}

/** The crown of a great tree from far away: seven heads, one over the rest. */
function farBoughs(): THREE.BufferGeometry {
  const plant = new Plant(62, 1, 1), { random } = plant, SIDES = 6
  for (let i = 0; i < 7; i += 1) {
    const a = i * 1.047 + random() * 0.3, away = i ? 0.55 : 0, r = i ? 0.43 + 0.1 * random() : 0.58, tall = i ? 0.42 : 0.44, foot = i ? 0.12 + 0.16 * random() : 0.5
    const x = Math.cos(a) * away, z = Math.sin(a) * away
    const rings = [[0.12, 0.8, 0.3], [0.62, 0.86, 0.75]].map(([y, wide, open], j) => Array.from({ length: SIDES }, (_, k) => {
      const t = ((k + j * 0.5) / SIDES) * 6.283, w = r * wide! * (0.9 + 0.2 * random()), out = Math.cos(t) * x + Math.sin(t) * z
      return plant.point([x + Math.cos(t) * w, foot + y! * tall, z + Math.sin(t) * w], [Math.cos(t) * 0.9, (y! - 0.35) * 1.6, Math.sin(t) * 0.9], 0, 0, HEART, open! * (out < 0 ? 0.6 : 1), 0.6)
    }))
    const top = plant.point([x, foot + tall, z], [x * 0.4, 1, z * 0.4], 0, 0, HEART, 1, 0.6), [low, high] = rings as [number[], number[]]
    for (let k = 0; k < SIDES; k += 1) {
      const n = (k + 1) % SIDES
      plant.face(low[k]!, high[k]!, low[n]!, low[n]!, high[k]!, high[n]!, high[k]!, top, high[n]!)
    }
  }
  pole(plant)
  return plant.done()
}

/** Three sides of trunk, from the ground into the crown. */
function pole(plant: Plant): void {
  const ring = [0, 1, 2].flatMap((k) => [0, 1].map((y) => plant.point([Math.cos(k * 2.094) * 0.07, y, Math.sin(k * 2.094) * 0.07], [Math.cos(k * 2.094), 0, Math.sin(k * 2.094)], 0, 0, WOOD, 0.5, 0)))
  for (let k = 0; k < 3; k += 1) { const n = ((k + 1) % 3) * 2; plant.face(ring[k * 2]!, ring[k * 2 + 1]!, ring[n]!, ring[n]!, ring[k * 2 + 1]!, ring[n + 1]!) }
}

/** A palm from far away: a star of bent blades on a pole. */
function farPalm(): THREE.BufferGeometry {
  const trunk = new Plant(71, 1, 1), crown = new Plant(72, 1, 1)
  trunk.stem([[0, 0, 0], [0, 1, 0]], [0.08, 0.062], 3)
  for (let i = 0; i < 13; i += 1) {
    const a = i * 2.39996, c = Math.cos(a), s = Math.sin(a), rise = 0.95 - (i / 13) * 1.35
    const blade = (r: number, y: number, side: number, open: number): number => crown.point([c * r - s * side, y, s * r + c * side], [c * 0.5, 0.75, s * 0.5], 0, 0, HEART, open, 0.8)
    const root = blade(0, 0, 0, 0.35), left = blade(0.55, rise * 0.5 + 0.12, -0.15, 0.8), right = blade(0.55, rise * 0.5 + 0.12, 0.15, 0.8), tip = blade(1.02, rise * 0.72 - 0.3, 0, 0.9)
    crown.face(root, left, right, left, tip, right)
  }
  return weldPalm(trunk.done(), crown.done())
}

// --- Painting their leaves ----------------------------------------------------------------------------

/**
 * Four columns by two rows: orange tree twice, plane twice, fig over cypress, palm frond over dates.
 * `furniture.ts` cuts its potted oranges out of the first column too.
 */
function paintLeaves(size: number): THREE.Texture {
  const canvas = document.createElement('canvas')
  canvas.width = size * 4
  canvas.height = size * 2
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  const random = seeded(99)
  const hsl = (h: number, s: number, l: number): string => `hsl(${h} ${s}% ${l}%)`
  /** A blade folded along its rib: one half takes the light, the other gives it up. */
  const leaf = (x: number, y: number, length: number, width: number, angle: number, h: number, s: number, l: number, rib = true): void => {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    for (const side of [-1, 1]) {
      g.fillStyle = hsl(h, s, side < 0 ? l * 1.22 : l * 0.8)
      g.beginPath()
      g.moveTo(0, 0)
      g.bezierCurveTo(length * 0.25, side * width * 1.1, length * 0.7, side * width * 0.95, length, 0)
      g.lineTo(0, 0)
      g.fill()
    }
    if (rib) {
      g.strokeStyle = hsl(h - 14, s, Math.min(80, l * 1.7))
      g.lineWidth = 0.7
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(length * 0.9, 0)
      g.stroke()
    }
    g.restore()
  }
  const twig = (x0: number, y0: number, x1: number, y1: number, width: number, colour: string): void => {
    g.strokeStyle = colour
    g.lineWidth = width
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x0, y0)
    g.quadraticCurveTo((x0 + x1) / 2 + (random() - 0.5) * 16, (y0 + y1) / 2 + (random() - 0.5) * 16, x1, y1)
    g.stroke()
  }
  /** The five points of a plane's leaf, curled by the winter. */
  const palmate = (x: number, y: number, r: number, angle: number, h: number, s: number, l: number): void => {
    for (let k = -2; k <= 2; k += 1) leaf(x, y, r * (1 - Math.abs(k) * 0.16), r * 0.26, angle + k * 0.62, h, s, l * (0.9 + 0.2 * random()), false)
  }
  /** A cluster: leaves from the back, dark, to the front, light. */
  const cluster = (n: number, length: number, width: number, reach: number, hue: () => readonly [number, number, number], astray = 2.8): void => {
    for (let i = 0; i < n; i += 1) {
      const a = random() * 6.283, front = i / n, r = Math.sqrt(random()) * reach * (1.02 - 0.3 * front), [h, s, l] = hue()
      leaf(Math.cos(a) * r, Math.sin(a) * r, length * (0.75 + random() * 0.45), width * (0.8 + random() * 0.4), a + (random() - 0.5) * astray, h, s, l * (0.55 + 0.6 * front))
    }
  }
  const paint: readonly (() => void)[] = [
    ...[0, 1].map(() => () => cluster(110, 40, 14, 88, () => [84 + random() * 28, 36, 23 + random() * 16])),
    ...[0, 1].map((n) => () => {
      const bark = 'hsl(36 16% 33%)'
      for (let i = 0; i < 9; i += 1) {
        const a = (i / 9) * 6.283 + random() * 0.5, r = 70 + random() * 45, x = Math.cos(a) * r, y = Math.sin(a) * r
        twig(0, 0, x, y, 3.2, bark)
        for (let k = 0; k < 4; k += 1) { const t = 0.35 + 0.18 * k, b = a + (k % 2 ? 0.7 : -0.7); twig(x * t, y * t, x * t + Math.cos(b) * 34, y * t + Math.sin(b) * 34, 1.7, bark) }
      }
      for (let i = 0; i < 30 + n * 10; i += 1) {
        const a = random() * 6.283, r = 18 + Math.sqrt(random()) * 88, dry = random()
        palmate(Math.cos(a) * r, Math.sin(a) * r, 17 + random() * 9, random() * 6.283, dry < 0.55 ? 30 + random() * 12 : 48 + random() * 32, 42, 26 + random() * 18)
      }
    }),
    // A fig's leaves are rust below, and some always show it.
    () => cluster(130, 40, 13, 92, () => (random() < 0.07 ? [30, 32, 25 + random() * 7] : [86 + random() * 28, 30, 20 + random() * 15]), 5),
    () => {
      for (let i = 0; i < 620; i += 1) {
        const front = i / 620, y = 120 - random() * 236, half = 84 * Math.sin(Math.PI * Math.min(1, Math.max(0.03, (124 - y) / 246))) ** 0.7, x = (random() - 0.5) * 2 * half
        leaf(x, y, 17 + random() * 12, 2.6, -Math.PI / 2 + x * 0.006 + (random() - 0.5) * 0.8, 112 + random() * 24, 26, (17 + random() * 15) * (0.6 + 0.6 * front), false)
      }
    },
    () => {
      for (let y = 122; y > -126; y -= 2.7) {
        const t = (122 - y) / 248, long = 122 * Math.sin(Math.PI * Math.min(0.97, 0.16 + t * 0.8)) ** 0.5
        for (const side of [-1, 1]) leaf(0, y, long * (0.88 + random() * 0.14), 2.9, side < 0 ? Math.PI + 0.42 + t * 0.4 : -0.42 - t * 0.4, 82 + random() * 24, 33, 22 + random() * 17, false)
      }
      twig(0, 127, 0, -118, 3.4, 'hsl(66 34% 42%)')
    },
    () => {
      // Half a cell: strings of dates hanging from one point.
      for (let i = 0; i < 44; i += 1) {
        const x = -64 + (random() - 0.5) * 92, end = 118 - Math.abs(x + 64) * 1.1 - random() * 40
        twig(-64, -122, x, end, 1.2, 'hsl(40 66% 46%)')
        for (let y = -40 + random() * 20; y < end; y += 9) {
          const t = (y + 122) / (end + 122)
          g.fillStyle = hsl(24 + random() * 14, 74, 30 + random() * 24)
          g.beginPath()
          g.ellipse(-64 + (x + 64) * t + (random() - 0.5) * 7, y, 3.6, 5.4, 0, 0, 7)
          g.fill()
        }
      }
    },
  ]
  const spots: readonly Cell[] = [CELLS.orange, CELLS.orange2, CELLS.plane, CELLS.plane2, CELLS.fig, CELLS.cypress, CELLS.frond, CELLS.dates]
  spots.forEach(([column, row], i) => {
    g.save()
    g.beginPath()
    g.rect(column * size, row * size, size, size)
    g.clip()
    g.translate((column + 0.5) * size, (row + 0.5) * size)
    g.scale(size / 256, size / 256)
    paint[i]!()
    g.restore()
  })
  const { data } = g.getImageData(0, 0, canvas.width, canvas.height)
  // The gaps take the leaves' own average colour: black ones would darken every leaf far away.
  for (const [column, row] of spots) {
    const sum = [0, 0, 0, 0]
    const each = (visit: (at: number) => void): void => {
      for (let y = row * size; y < (row + 1) * size; y += 1) for (let x = column * size; x < (column + 1) * size; x += 1) visit((y * size * 4 + x) * 4)
    }
    each((at) => { const a = data[at + 3]!; if (a > 127) { for (let c = 0; c < 3; c += 1) sum[c]! += data[at + c]!; sum[3]! += 1 } })
    each((at) => { if (data[at + 3]! < 12) for (let c = 0; c < 3; c += 1) data[at + c] = sum[c]! / sum[3]! })
  }
  const texture = new THREE.DataTexture(data, canvas.width, canvas.height)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}
