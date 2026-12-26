/**
 * The trees of the city: bitter oranges, date palms, cypresses, the planes of the avenues, their dark evergreens, the
 * jacarandas, the pines of the parks and the great figs. Where each one stands, of what kind it is, and how it is drawn
 * from where the eye is: whole, with fewer leaves, or as a picture of itself. `crownsGrow.ts` grows them.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { card, farMaterial, kindsOf } from './crownsFar'
import { CYPRESS, FIG, growing, type Grown, JACARANDA, KEPT, LAUREL, ORANGE, PALM, PINE, PLANE, pole } from './crownsGrow'
import { paintBoughs } from './crownsLeaves'
import { CROWN_FRAGMENT, CROWN_VERTEX, TURNS, WHOLE } from './crownsShader'
import { MAP_MIN, MAP_SIZE } from './format'
import type { Materials, Shared } from './materials'
import { setByHand } from './grounds'
import { buildLawn } from './lawn'
import { Places, Sight, SPARE } from './nearField'
import { along, readPaths, type Spot } from './paths'
import type { Made, Turns } from './turns'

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
  { line: [-80, -323, -80, -322], aside: 4, kind: FIG, radius: 7.8, height: 10.5 }, // Santo Domingo
  { line: [-66, -323, -64, -321], aside: 4, kind: PLANE, radius: 4.6, height: 11 },
  { line: [-64, -315, -42, -303], aside: 5, kind: PALM, radius: 3.4, height: 11 },
  { line: [-83, -298, -80, -294], aside: 5, kind: PLANE, radius: 5, height: 9.5 },
  { line: [8, 221, 12, 221], aside: 5, kind: FIG, radius: 8.5, height: 13 },
  { line: [-478, 166, -458, 166], aside: 12, kind: FIG, radius: 7, height: 14 }, // the figs at the gates of the Malecón
  { line: [73, -660, 72, -606], aside: 4, kind: PINE, radius: 4.2, height: 12.5 }, // before the Centrofama, and on its corner
  { line: [58, -607, 66, -604], aside: 4, kind: PINE, radius: 4.4, height: 13 },
]
/** Those the map lacks: from, to, metres between them, kind, radius, height; the last ones burn at Christmas. */
const PLANTED: readonly (readonly [number, number, number, number, number, number, number, number, 0 | 1])[] = [
  [-37.2, -329.6, -37.2, -329.6, 1, FIG, 11.2, 23.5, 1], // the fig of Santo Domingo, of 1893
  [-154, 351, -154, 351, 1, FIG, 11, 17, 0], [-146, 370, -146, 370, 1, FIG, 13, 19, 0], [-133, 391, -133, 391, 1, FIG, 13, 19, 0], // the figs of Floridablanca
  [-127, 414, -127, 414, 1, FIG, 14, 20, 0], [-120, 436, -120, 436, 1, FIG, 13, 20, 0],
  [-111, 455, -111, 455, 1, FIG, 13, 19, 0], [-94, 459, -94, 459, 1, FIG, 11.5, 17, 0], [-103, 473, -103, 473, 1, FIG, 12.5, 18, 0], // one roof of forty metres, by the bandstand
  [-157, -633, -166.3, -692.5, 8.6, PLANE, 4.7, 15.5, 1], [-147, -633, -155.6, -692.5, 8.6, PLANE, 4.7, 15.5, 1], // the upper half of Alfonso X, broken by a street
  [-169, -709.5, -181, -786, 8.6, PLANE, 4.7, 15.5, 1], [-158, -709.5, -169, -786, 8.6, PLANE, 4.7, 15.5, 1],
  [-190, 117.4, -186, 117.6, 4, PALM, 2.7, 14, 1], [-133, 121.4, -121, 122.6, 5.5, PALM, 2.8, 14.5, 1],
  [-110.4, 120.2, -107.5, 121.6, 2.9, CYPRESS, 1.25, 14, 0], // the two by the bishop's palace, clear of its wall
  // Plaza Circular, tree by tree: figs north-east, south-east, south-west and west
  [-178.2, -913.6, -178.2, -913.6, 1, FIG, 11, 16, 0], [-167.2, -905.6, -167.2, -905.6, 1, FIG, 9, 14.5, 0],
  [-165.2, -841.6, -165.2, -841.6, 1, FIG, 8, 13, 0], [-155.2, -842.6, -155.2, -842.6, 1, FIG, 8.5, 14, 0],
  [-224.2, -849.6, -224.2, -849.6, 1, FIG, 9, 14.5, 0], [-213.2, -843.6, -213.2, -843.6, 1, FIG, 9, 14, 0], [-220.2, -832.6, -220.2, -832.6, 1, FIG, 7.5, 12, 0],
  [-226.2, -874.6, -226.2, -874.6, 1, FIG, 5.5, 9, 0], [-234.2, -873.6, -234.2, -873.6, 1, FIG, 5.5, 9, 0],
  // the pine of the north-west, two lighter trees and the cypresses of the way in
  [-228.6, -915.2, -228.6, -915.2, 1, PINE, 5.5, 14, 0], [-150.2, -907.6, -150.2, -907.6, 1, LAUREL, 5, 7.5, 0], [-147.2, -845.6, -147.2, -845.6, 1, LAUREL, 4.5, 7, 0],
  [-190.2, -916.6, -190.2, -916.6, 1, CYPRESS, 1.6, 15, 0], [-209.6, -912.6, -209.6, -912.6, 1, CYPRESS, 1.7, 9, 0],
  // date palms: the clump of the east and its tall one, the pairs of the way in, the very tall one of the south
  [-162.2, -885.6, -156.2, -885.6, 6, PALM, 2.9, 12.5, 0], [-159.2, -881.6, -154.2, -880.6, 5, PALM, 2.9, 12, 0], [-158.2, -888.6, -158.2, -888.6, 1, PALM, 2.9, 13, 0], [-149.2, -883.6, -149.2, -883.6, 1, PALM, 3, 16, 0],
  [-188.2, -924.6, -185.7, -921.6, 3.9, PALM, 3, 13, 0], [-208.2, -924.6, -212.2, -920.6, 5.6, PALM, 3, 13, 0],
  [-198.2, -824.6, -198.2, -824.6, 1, PALM, 3, 19, 0], [-180.2, -826.6, -175.2, -827.6, 5, PALM, 3, 13, 0],
  [-154, -863.4, -146.2, -863.4, 7.8, PALM, 2.9, 11, 0], [-245.2, -861.6, -245.2, -861.6, 1, PALM, 2.8, 9, 0], [-205.6, -902.2, -205.6, -902.2, 1, PALM, 2.9, 13, 0],
  // and the clump on the corner of the south-western lawn
  [-217.4, -860.4, -220.2, -856.8, 4.5, PALM, 2.9, 9, 0], [-201.6, -845.6, -200.8, -841.4, 4.2, PALM, 2.9, 10, 0], [-196, -846.8, -195.4, -842.6, 4.2, PALM, 2.9, 11, 0],
  // the palms at the foot of Alfonso X
  [-132.8, -397.4, -130.2, -393.6, 2.3, PALM, 3.1, 15, 0], [-129.4, -396.2, -129.4, -396.2, 1, PALM, 3.1, 13.5, 0], [-132.6, -394.2, -132.6, -394.2, 1, PALM, 3.1, 13, 0],
  // the Plaza de Europa, at the foot of its ramps
  [138.4, -223.8, 152.5, -229, 3.8, LAUREL, 1.9, 5.6, 0], [148.5, -222.6, 156.5, -224, 4, LAUREL, 2.2, 6.2, 0], [166.5, -207.5, 166.5, -207.5, 1, LAUREL, 3, 7.5, 0],
  // the dark ones before the school of Jesús-María
  [-113.9, -526.4, -113.9, -526.4, 1, CYPRESS, 2.1, 11, 0], [-110.2, -503.9, -110.2, -503.9, 1, CYPRESS, 2.1, 11, 0], [-117.6, -536.9, -117.6, -536.9, 1, CYPRESS, 1.2, 9.5, 0],
]

/** Numbers per tree: x z turn chance, radius height kind marks, lamp x y z strength. */
const FIELDS = 12
const GARLAND = 1, PAVED = 2
/** What `data.mask` says of the river and the ponds. */
const WATER = 2

function* survey(data: CityData): Turns<Float32Array> {
  const { trees, crowns, lamps, mask } = data
  const rows: number[] = []
  const nearLamps = new Places(lamps, 5)
  const route: number[] = [], spot: Spot = { x: 0, z: 0, dx: 0, dz: 0 }
  for (const path of readPaths(data.index)) {
    if (path.festive) for (let s = 0; s < path.length; s += 5) { along(path, s, spot); route.push(spot.x, spot.z) }
  }
  yield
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
    yield
  }
  /** What a crown this wide is, where nobody has written it down. A street is planted with one kind, so it goes by stretches of it. */
  const habit = (x: number, z: number, crown: number, wild: boolean, chance: number): number => {
    const stretch = Math.abs(Math.sin(Math.floor(x / 90) * 12.9898 + Math.floor(z / 90) * 78.233) * 43758.5453) % 1
    if (crown > 4.6) return wild && (stretch < 0.3 || chance < 0.14) ? PINE : FIG
    if (crown <= 1.8) return ORANGE
    if (wild && chance < 0.3) return PINE
    return stretch < 0.42 && crown > 2.3 ? JACARANDA : LAUREL
  }
  // The map's own trees come first and stand in a pit; the rest were counted from the air.
  const mapped = data.index.mapped * 4
  for (let i = 0; i < trees.length; i += 4) {
    if (i % 64 === 0) yield
    const x = trees[i]!, z = trees[i + 1]!, chance = trees[i + 3]! / 255, other = (chance * 7.13) % 1
    if (Math.hypot(x + 192.2, z + 874.6) < 66) continue // the island of the Plaza Circular is all in PLANTED
    if (mask[Math.floor(z - MAP_MIN.z) * MAP_SIZE + Math.floor(x - MAP_MIN.x)] === WATER) continue // counted before the river had its true banks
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
      if (kind === ORANGE) kind = habit(x, z, crown, i >= mapped, chance)
      radius = kind === PALM ? 2.4 + 0.25 * crown : kind === CYPRESS ? 0.6 + 0.35 * chance : crown * 1.06
      height = [3.2 + 0.5 * crown, 7 + 6.5 * other, 6 + 5 * other, 5.2 + 1.9 * crown, 4.6 + 1.35 * crown, 3.4 + 1.6 * crown, 4.2 + 1.3 * crown, 6 + 1.5 * crown][kind]! * (0.9 + 0.2 * other)
    } else if (!radius) {
      radius = [1.15 + 0.55 * chance, 2.6 + 0.7 * chance, 0.6 + 0.35 * chance, 3.1 + 1.5 * chance][kind]!
      height = [3.55 + 1.15 * other, 7 + 6.5 * other, 6 + 5 * other, 8.5 + 4 * other][kind]!
    }
    add(x, z, kind, radius, height, chance, i < mapped, false)
  }
  return new Float32Array(rows)
}

/** Metres from the middle of a tree this wide and tall to the last of its leaves. Its limbs go farther than what it measures, in some by as much again. */
export function reach({ box: [wide, , high], card, crowned, radius, height }: Grown, across: number, tall: number): number {
  return Math.hypot((wide / radius) * 1.15 * across, crowned ? tall / 2 + (high / radius) * across : Math.max(0.5, high / height - 0.5) * tall) + 0.45 * card * Math.max(across, crowned ? 0 : (tall / height) * radius)
}

// --- The ones near enough to draw --------------------------------------------------------------

/** Leaves go after the ground: each time one goes back to them, the card has to finish with all that is behind. */
const LEAVES = 1.5
/** Of the distance at which a tree gives way to its picture, from where it may be fading (`vSheet` in `crownsShader.ts`), and a hair to spare. */
const FADES = 0.94 * 0.995
/** Of the distance at which a tree takes the place of its picture, where the picture begins to be missed: from the air there is always one tree a little nearer than that. */
const STRETCHED = 0.75

/** A crowd whose instances are twelve numbers instead of a matrix. */
class Grove {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry>
  readonly solid: THREE.Mesh<THREE.InstancedBufferGeometry> | null = null
  private readonly buffer: THREE.InstancedInterleavedBuffer
  private used = 0
  private fading = 0
  /** `solid`: the same trees again with another material, for what has no holes: a geometry of its own, or the first corners of the other. */
  constructor(source: THREE.BufferGeometry, material: THREE.Material, private readonly capacity: number, solid?: { material: THREE.Material; part: THREE.BufferGeometry | number }) {
    const geometry = new THREE.InstancedBufferGeometry()
    geometry.index = source.index
    for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute)
    this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(capacity * FIELDS), FIELDS).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedInterleavedBuffer
    ;['aPlace', 'aSize', 'aLamp'].forEach((name, i) => geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4)))
    geometry.instanceCount = 0
    this.mesh = new THREE.Mesh(geometry, material)
    this.mesh.frustumCulled = false
    this.mesh.matrixAutoUpdate = false
    this.mesh.renderOrder = LEAVES
    if (!solid) return
    const whole = new THREE.InstancedBufferGeometry(), { part } = solid
    whole.index = typeof part === 'number' ? source.index : part.index
    for (const [name, attribute] of Object.entries(geometry.attributes)) whole.setAttribute(name, attribute)
    if (typeof part === 'number') {
      whole.setDrawRange(0, part)
      geometry.setDrawRange(part, Infinity)
      // The bark and the hearts, that the solid one leaves out of those that are fading. Drawn here for all of them, the card worked them out twice.
      const wide = source.index!.array instanceof Uint32Array
      this.mesh.onAfterRender = (renderer) => {
        if (!this.fading) return
        const gl = renderer.getContext() as WebGL2RenderingContext
        gl.drawElementsInstanced(gl.TRIANGLES, part, wide ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, this.fading)
        renderer.info.update(part, gl.TRIANGLES, this.fading)
      }
    }
    this.solid = new THREE.Mesh(whole, solid.material)
    this.solid.frustumCulled = this.solid.matrixAutoUpdate = false
  }
  start(): void { this.used = this.fading = 0 }
  /** `fading`: it may be, before they are dealt out again. Those go in before any other. */
  add(rows: Float32Array, from: number, fading = false): void {
    if (this.used >= this.capacity) return
    if (fading) this.fading += 1
    const to = this.buffer.array as Float32Array
    for (let i = 0, at = this.used * FIELDS; i < FIELDS; i += 1) to[at + i] = rows[from + i]!
    this.used += 1
  }
  /** `holed`: how many of the first have anything with holes in it. The others are all in the solid one. */
  finish(holed = this.used): void {
    for (const mesh of this.solid ? [this.mesh, this.solid] : [this.mesh]) {
      mesh.geometry.instanceCount = mesh === this.mesh ? holed : this.used
      mesh.visible = mesh.geometry.instanceCount > 0
    }
    this.buffer.clearUpdateRanges()
    this.buffer.addUpdateRange(0, this.used * FIELDS)
    this.buffer.needsUpdate = true
  }
}

/** One tree of each kind, the leaves of all of them and what they are drawn with: it needs nothing of the city, and is done while that comes down. */
export function* plant(materials: Materials, shared: Shared, small: boolean) {
  const painted = yield* paintBoughs(small ? 256 : 512, small ? 192 : 384), grown = yield* growing()
  shared.uLeaves.value = painted.flat
  const zoom = { value: 1700 }, alone = { value: 1 }
  const uniforms = { ...materials.leaf.uniforms, ...kindsOf(grown), uBoughs: { value: painted.boughs }, uZoom: zoom, uMid: { value: 0 }, uAlone: alone }
  // Leaves are cut by the samples of each pixel instead of all or nothing. The canvas must stay
  // opaque: its alpha adds up, and it is full already.
  const cut: THREE.ShaderMaterialParameters = { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }
  return { painted, grown, zoom, alone, uniforms, cut, far: farMaterial(grown, uniforms, small, cut) }
}
export type Planted = Made<typeof plant>

/**
 * `trunks`: what a palm stands on, under its picture. `nearby`: the ones with leaves, and the grass; nobody sees them from the air,
 * and until somebody comes down (`wanted`) and they are there (`join`), the pictures stand for them however near.
 */
export function* buildTrees(data: CityData, materials: Materials, shared: Shared, small: boolean, { painted, grown, zoom, alone, uniforms, cut, far }: Planted): Turns<{ group: THREE.Group; trunks: THREE.Group; nearby: THREE.Group; readonly wanted: boolean; join: () => void; update: (eye: THREE.Vector3, camera?: THREE.Camera) => void }> {
  const group = new THREE.Group(), trunks = new THREE.Group(), nearby = new THREE.Group()
  /** `mid`: those with fewer leaves. It is not a shader of its own: two kinds were five, and each stops the picture the first time. */
  const variant = (defines: Record<string, string>, mid = 0): THREE.ShaderMaterial => {
    const material = new THREE.ShaderMaterial({ ...('SOLID' in defines ? {} : cut), side: THREE.DoubleSide, vertexShader: CROWN_VERTEX, fragmentShader: CROWN_FRAGMENT, defines })
    material.uniforms = mid ? { ...uniforms, uMid: { value: mid } } : uniforms
    return material
  }
  const close = variant({}), middle = variant({}, 1), closeSolid = variant({ SOLID: '' }), middleSolid = variant({ SOLID: '' }, 1), { rim, middle: core } = card()
  close.addEventListener('dispose', () => painted.boughs.dispose())
  const rows = yield* survey(data), total = rows.length / FIELDS
  yield
  const near = grown.map(({ near: whole, solid }) => new Grove(whole, close, 160, { material: closeSolid, part: solid[0] })), mid = grown.map(({ mid: some, solid }) => new Grove(some, middle, 420, { material: middleSolid, part: solid[1] }))
  const lights = grown.map(({ bulbs }) => bulbs && new Grove(bulbs, close, 160))
  const pictures = new Grove(rim, far.material, total, { material: far.solid, part: core }), poles = new Grove(pole(), variant({ POLE: '' }, 1), total)
  // The camera has them taken before it first draws one.
  pictures.mesh.onBeforeRender = pictures.solid!.onBeforeRender = (renderer) => far.develop(renderer)
  materials.sparing.begin(pictures.solid!, far.solid, far.material)
  const leafy = [...near, ...mid, ...lights.filter((one) => one !== null)], all = [...leafy, poles, pictures]
  for (const grove of all) (grove === pictures ? group : grove === poles ? trunks : nearby).add(grove.mesh, ...(grove.solid ? [grove.solid] : []))
  yield
  const lawn = buildLawn(data, uniforms)
  nearby.add(lawn.group)

  /** Metres the eye may go before those with leaves are dealt out again: few, or a telephone was sent as many from beside the picture as from in it. */
  const ROOM = 3
  const last = new THREE.Vector3(Infinity, 0, 0), sight = new Sight(5, ROOM)
  const by = (a: readonly [number, number], b: readonly [number, number]): number => a[0] - b[0]
  /**
   * The pictures of all the others have more room, or turning the city sorted thousands of them in every other picture. The card leaves out by itself
   * those out of sight (`FAR_VERTEX`). `wide`: how many metres of it; `about`: those that may have leaves before they are dealt out again.
   */
  const dealt = new THREE.Vector3(Infinity, 0, 0), ZOOM = 1.1, about: number[] = [], rimmed = new Uint32Array(total), whole = new Uint32Array(total), around = new Sight(6)
  let wide = 0, dealtAt = 1, dealtFrom = 0, wanted = false
  /** From the street, houses hide most of what is far; from the air, nothing does. */
  const reaches = (eye: THREE.Vector3): number => (eye.y > 45 ? 1500 : small ? 300 : 420)
  const deal = (eye: THREE.Vector3, scale: number, camera?: THREE.Camera): void => {
    dealt.copy(eye)
    dealtAt = scale
    around.metres = wide = 7 + Math.min(20, Math.max(0, eye.y) * 0.15)
    around.look(camera)
    // Not `wide`: the last of them would stand nearer, and from over the river two were missed.
    const most = (dealtFrom = reaches(eye)) + 7 + Math.min(60, Math.max(0, eye.y) * 0.45)
    let edges = 0, cores = 0
    about.length = 0
    pictures.start()
    poles.start()
    for (let o = 0, i = 0; o < rows.length; o += FIELDS, i += 1) {
      const dx = rows[o]! - eye.x, dz = rows[o + 1]! - eye.z, flat = dx * dx + dz * dz
      if (flat > most * most) continue
      const height = rows[o + 5]!, kind = rows[o + 6]!, tall = Math.max(height, 2 * rows[o + 4]!), d = Math.sqrt(flat + (eye.y - height * 0.6) ** 2)
      // Both measures as in `crownsShader.ts`: there the one fades as the other comes in.
      const turns = (scale * tall) / TURNS
      if (!around.sees(rows[o]!, height / 2, rows[o + 1]!, tall / 2, d)) continue
      if (d < turns * ZOOM + ROOM + wide) about.push(o)
      if (!alone.value && d < (turns * 0.86) / ZOOM - wide) continue
      if (kind === PALM) poles.add(rows, o)
      // Far enough, a picture is all middle: the card is not given a rim to work out and throw away, which was three in four of the triangles.
      const key = Math.round(d * 8) * 65536 + i
      if (grown[kind]!.core[0] === 0 || (d - wide) * TURNS < WHOLE * 1.03 * ZOOM * scale * tall) rimmed[edges++] = key
      else whole[cores++] = key
    }
    // The nearest first: what they hide is not painted.
    for (const one of rimmed.subarray(0, edges).sort()) pictures.add(rows, (one % 65536) * FIELDS)
    for (const one of whole.subarray(0, cores).sort()) pictures.add(rows, (one % 65536) * FIELDS)
    pictures.finish(edges)
    poles.finish()
  }
  const update = (eye: THREE.Vector3, camera?: THREE.Camera): void => {
    const scale = camera ? (shared.uHeight.value * camera.projectionMatrix.elements[5]!) / 2 : 1700
    lawn.update(eye, camera)
    const again = eye.distanceToSquared(dealt) > wide * wide || Math.max(scale / dealtAt, dealtAt / scale) > ZOOM * 0.98 || reaches(eye) !== dealtFrom || around.turned(camera)
    if (again) deal(eye, scale, camera)
    else if (eye.distanceToSquared(last) < ROOM * ROOM && !sight.turned(camera) && Math.abs(scale / zoom.value - 1) < 0.02) return
    last.copy(eye)
    zoom.value = scale
    sight.look(camera)
    for (const grove of leafy) grove.start()
    const front: [number, number][] = [], back: [number, number][] = []
    for (const o of about) {
      const radius = rows[o + 4]!, height = rows[o + 5]!, kind = rows[o + 6]!, d = Math.hypot(rows[o]! - eye.x, rows[o + 1]! - eye.z, eye.y - height * 0.6)
      if (d > (scale * Math.max(height, 2 * radius)) / TURNS + ROOM || !sight.sees(rows[o]!, height / 2, rows[o + 1]!, reach(grown[kind]!, radius, height) - SPARE, d)) continue
      wanted ||= d * TURNS < scale * Math.max(height, 2 * radius) * STRETCHED
      if (grown[kind]!.card * radius * scale > 46 * Math.sqrt(KEPT) * (d - ROOM)) front.push([d, o])
      else back.push([d, o])
    }
    for (const [list, groves] of [[front.sort(by), near], [back.sort(by), mid]] as const) for (const late of [true, false]) for (const [d, o] of list) {
      if (d + ROOM > ((scale * Math.max(rows[o + 5]!, 2 * rows[o + 4]!)) / TURNS) * FADES !== late) continue
      const kind = rows[o + 6]!
      groves[kind]!.add(rows, o, late)
      if (rows[o + 7]! % 2) lights[kind]?.add(rows, o)
    }
    for (const grove of leafy) grove.finish()
  }
  /** Those with leaves are in the city: no picture stands for one of them any more. */
  const join = (): void => {
    if (!alone.value) return
    alone.value = 0
    dealt.x = Infinity
  }
  return { group, trunks, nearby, get wanted() { return wanted }, join, update }
}
