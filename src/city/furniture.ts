/** What stands on the pavements: terraces, bus shelters, benches, bicycles, traffic lights, bins, kiosks. */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { Facade } from './facades'
import { GROUND_FLOOR, MAP_MIN, MAP_SIZE, STOREY, WALL_FIELDS } from './format'
import type { Materials } from './materials'
import { Crowd, Places } from './nearField'
import { along, isRoad, type Path, readPaths, type Spot, Terrain } from './paths'
import { CYCLE, isAvenue, lampAt, phaseAt } from './signals'
import { PLACES } from './places'
import { raster } from './raster'
import { acrossOf } from './spill'
import { box, type Colour, lathe, own, type Paint, part, rod, seeded, weld } from './shape'

type V3 = readonly [number, number, number]

const STEEL: Colour = [0.24, 0.245, 0.255], DARK: Colour = [0.022, 0.024, 0.026], BLACK: Colour = [0.012, 0.012, 0.013], WHITE: Colour = [0.52, 0.52, 0.5]
const LINEN: Colour = [0.58, 0.55, 0.49], SNOW: Colour = [0.72, 0.76, 0.84], WOOD: Colour = [0.21, 0.1, 0.045], LIGHT_GREEN: Colour = [0.13, 0.155, 0.13]
/** Everything here that comes in colours takes them from this one list. */
const TONES: readonly Colour[] = [
  // 0 chairs: aluminium, white, black wicker, honey rattan, red, teal
  [0.3, 0.305, 0.32], [0.5, 0.5, 0.48], [0.035, 0.034, 0.036], [0.33, 0.17, 0.065], [0.34, 0.02, 0.02], [0.03, 0.2, 0.19],
  // 6 canvas: cream, white, burgundy, bottle green, sand
  [0.58, 0.5, 0.37], [0.64, 0.62, 0.57], [0.23, 0.02, 0.03], [0.025, 0.1, 0.05], [0.36, 0.26, 0.16],
  // 11 bodywork: black, white, grey, red, navy, cream
  [0.014, 0.014, 0.016], [0.58, 0.58, 0.57], [0.16, 0.165, 0.175], [0.36, 0.018, 0.015], [0.018, 0.035, 0.1], [0.5, 0.42, 0.28],
  // 17 containers: rest, packaging, paper, glass
  [0.055, 0.065, 0.06], [0.6, 0.36, 0.02], [0.02, 0.09, 0.32], [0.015, 0.17, 0.055],
  // 21 lights: red, amber, green
  [1, 0.045, 0.02], [1, 0.42, 0.03], [0.05, 1, 0.42],
]
const CHAIRS = 0, CANVAS = 6, BODY = 11, BINS = 17, LAMP = 21

/** Glare of what burns: colour and metres across. */
const GLARES: readonly (readonly [number, number, number, number, number])[] = [
  [1.5, 0.52, 0.16, 1.5, 0.12], [1.3, 0.85, 0.42, 0.26, 0.5], [0.55, 0.62, 0.75, 2.4, 0],
]
/** Metres apart the middles of two tables stand. */
const PITCH = 1.94
/** The squares where Murcia sits down: middle and reach. */
const SQUARES: readonly (readonly [number, number, number])[] = [[-405, -30, 34], [-383, -62, 34], [-108, 50, 62], [189, 152, 48], [-176, -285, 48], [-58, -318, 55]]
/**
 * The awnings and the parasols that the aerial photograph shows in them: middle,
 * heading, bays across and deep, canvas, and whether it is an awning on posts.
 */
const PITCHED: readonly (readonly [number, number, number, number, number, number, 0 | 1])[] = [
  // Las Flores
  [-415.6, -33.4, 0.41, 2, 2, CANVAS + 2, 1], [-408.6, -18.6, 0.56, 2, 2, CANVAS + 2, 1], [-394, -41.4, -0.36, 1, 3, CANVAS + 2, 1], [-401.6, -8.2, -0.22, 2, 2, CANVAS + 1, 0],
  // Santa Catalina
  [-386.2, -65.4, 0.02, 3, 2, CANVAS + 1, 0], [-386.6, -52.6, 0.03, 1, 2, CANVAS + 1, 1], [-379.4, -52.8, 0.03, 2, 2, CANVAS + 4, 1],
  // Belluga, along the orange trees
  [-95, 44.9, 0.19, 2, 2, CANVAS + 1, 0], [-87.6, 43.4, 0.19, 2, 2, CANVAS, 1], [-80, 42, 0.19, 2, 2, CANVAS + 4, 1], [-70.4, 40.6, 0.19, 3, 2, CANVAS + 1, 1], [-103, 46.6, 0.19, 1, 2, CANVAS, 1], [-119, 52, 0.4, 2, 1, CANVAS + 1, 0],
  // Romea
  [-183.4, -265.8, 1.571, 3, 1, CANVAS + 4, 1], [-173.2, -265.6, 1.571, 3, 1, CANVAS + 4, 1], [-219, -269, 0, 2, 1, CANVAS, 0],
  // San Juan
  [197.6, 158.2, -0.61, 2, 2, CANVAS + 4, 1], [199.4, 150.2, -0.61, 3, 2, CANVAS + 1, 0], [212, 143.4, 0.63, 2, 1, CANVAS, 1],
  // Santo Domingo
  [-64.6, -295.4, 0.39, 3, 1, CANVAS + 3, 1], [-50.8, -300.4, 0.35, 2, 1, CANVAS + 1, 1], [-78.3, -341.6, 0.04, 2, 1, CANVAS + 1, 0], [-91.6, -347.2, 0.28, 1, 2, CANVAS + 1, 0],
]
/** The Christmas tree of Belluga, the fountain of the flower stalls and the column of Santa Catalina, unknown to the mask. */
const TAKEN: readonly (readonly [number, number, number])[] = [[-112, 50, 5.4], [-405.5, -27.6, 4.6], [-371.5, -64, 4.5]]
const OLD_TOWN = { x: -170, z: -120, r: 480 } as const
/** From the map: the news stands, and where motorcycles have a yard of their own (from, to). */
const KIOSKS = [88.7, -82.2, 143.3, 84.5, 119.5, -410.7, 281.6, -481.7, -173.2, -960.5]
const YARDS: readonly (readonly [number, number, number, number])[] = [[443.6, -641, 444.3, -634.5], [442.2, -655, 442.8, -649.6], [-420.4, -633, -431, -620.2]]
/** Streets of shops, with their orange trees in pots. */
const POTTED = /Traper[ií]a|Plater[ií]a|Jaboner[ií]as|Alfonso X|San Nicol[aá]s|Barrionuevo|Sociedad|Correos|Santa Catalina|Madre de Dios|Apóstoles|Pol[oó] de Medina|Andr[eé]s Baquero/

export interface Furniture { group: THREE.Group; update: (eye: THREE.Vector3) => void }

/** Built while somebody is on the way there: `breathe` lets the flight have its frames between one piece and the next. */
export async function buildFurniture(data: CityData, materials: Materials, small: boolean, breathe: () => Promise<void>): Promise<Furniture> {
  const group = new THREE.Group()
  const variant = (defines: Record<string, string>, extra: THREE.ShaderMaterialParameters = {}): THREE.ShaderMaterial => {
    const { uniforms, vertexShader, fragmentShader } = materials.prop
    const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader, fragmentShader, ...extra })
    material.uniforms = uniforms
    material.defines = defines
    return material
  }
  /** What waiters wipe: hardly any snow on it, and a little shine. */
  const dry = variant({ SNOWY: '0.1', GLOSS: '0.3' })
  /** Lacquered metal: motorcycles and bicycles. */
  const enamel = variant({ SNOWY: '0.3', GLOSS: '0.7' })
  const glass = variant({ SNOWY: '0.0', GLOSS: '1.0' }, {
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 0.34,
  })

  /** What stands on two wheels hardly touches the ground: without the dark under it, it floats. */
  const under = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vAt; void main() { float r = dot(vAt, vAt); gl_FragColor = vec4(vec3(0.004, 0.005, 0.008), 0.72 * (1.0 - smoothstep(0.0, 1.0, r))); }',
  })

  const reach = small ? 0.65 : 1
  const kinds: Kind[] = []
  const kind = (geometry: THREE.BufferGeometry, material: THREE.Material, capacity: number, to: number, coloured = false, from = 0): Kind => {
    const one = new Kind(geometry, material, capacity, from * reach, to * reach, coloured)
    kinds.push(one)
    return one
  }
  const { prop } = materials
  const spread = await layOut(data, breathe)
  const set = spread.lists
  const CLOSE = 30
  await breathe()
  kind(bistroSet(), dry, 170, CLOSE, true).fill(set.bistro)
  kind(dinnerSet(), dry, 170, CLOSE, true).fill(set.dinner)
  kind(farSet(), dry, 420, 90, true, CLOSE).fill(set.bistro.concat(set.dinner))
  await breathe()
  kind(parasol(), dry, 150, 90, true).fill(set.parasol)
  kind(foldedParasol(), dry, 110, 90, true).fill(set.folded)
  kind(marquee(), dry, 50, 90, true).fill(set.marquee)
  kind(heater(), dry, 80, 70).fill(set.heater)
  await breathe()
  kind(shelter(), dry, 16, 85).fill(set.shelter)
  kind(shelterGlass(), glass, 16, 50).fill(set.shelter)
  kind(busPole(), prop, 16, 55).fill(set.pole)
  kind(signalMast(true), prop, 40, 90).fill(set.mast)
  kind(signalMast(false), prop, 40, 75).fill(set.post)
  await breathe()
  kind(crossingSign(), prop, 60, 55).fill(set.sign)
  kind(bollard(), prop, 220, 60).fill(set.bollard)
  kind(litterBin(), prop, 50, 70).fill(set.bin)
  kind(bench(), prop, 60, 80).fill(set.bench)
  await breathe()
  kind(cycleRack(), enamel, 40, 70, true).fill(set.bikes)
  kind(motorcycle(), enamel, 170, 75, true).fill(set.moto)
  kind(new THREE.PlaneGeometry(1.15, 2.5).rotateX(-Math.PI / 2).translate(0.06, 0.012, 0), under, 170, 60).fill(set.moto)
  kind(container(), prop, 30, 90, true).fill(set.container)
  await breathe()
  kind(newsStand(), dry, 6, 110).fill(set.kiosk)
  kind(planter(), prop, 60, 85).fill(set.pot)
  kind(orangeCrown(), materials.leaf, 60, 85).fill(set.pot)
  kind(airConditioner(), prop, 420, 62).fill(set.cooler)
  await breathe()
  for (const one of kinds) group.add(one.crowd.mesh)

  // --- What burns: the lights that change, and the glare round them ------------------------
  const lens = new Crowd(part(new THREE.CircleGeometry(0.1, 12), { colour: [1, 1, 1], burn: -2.6 }), prop, 260, true)
  const GLARE = 700
  const points = new Float32Array(GLARE * 9), buffer = new THREE.InterleavedBuffer(points, 9).setUsage(THREE.DynamicDrawUsage)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(buffer, 3, 0))
  geometry.setAttribute('aBulb', new THREE.InterleavedBufferAttribute(buffer, 4, 3))
  geometry.setAttribute('aBlink', new THREE.InterleavedBufferAttribute(buffer, 2, 7))
  const glare = new THREE.Points(geometry, materials.bulb)
  glare.frustumCulled = false
  glare.matrixAutoUpdate = false
  glare.renderOrder = 10
  group.add(lens.mesh, glare)
  const glows = new Places(new Float32Array(set.glow), FIELDS)
  const signals = [set.mast, set.post].map((list) => new Places(new Float32Array(list), FIELDS))
  let fixed = 0
  const shine = (x: number, y: number, z: number, r: number, g: number, b: number, size: number, blink: number, at: number): number => {
    if (at < GLARE) points.set([x, y, z, r, g, b, size, blink, x * 3 + z], at * 9)
    return at + 1
  }
  /** Every lamp of every signal around: which of its three colours burns now. */
  const light = (eye: THREE.Vector3, seconds: number): void => {
    let used = fixed
    lens.start()
    signals.forEach((places, single) => places.around(eye.x, eye.z, 0, 210 * reach, (o) => {
      const d = places.data, x = d[o]!, z = d[o + 1]!, yaw = d[o + 3]!, sin = Math.sin(yaw), cos = Math.cos(yaw)
      const clock = (seconds + d[o + 4]!) % CYCLE, state = lampAt(clock)
      const walk = clock > 31.5 && clock < CYCLE - 2
      const near = Math.hypot(x - eye.x, z - eye.z) < 90
      const put = ([lx, ly, lz]: V3, colour: number, turn: number, size: number): void => {
        const px = x + lx * cos + lz * sin, pz = z - lx * sin + lz * cos, face = yaw + turn, tone = TONES[LAMP + colour]!
        if (near) lens.add(px, ly, pz, face, size, size, size, tone)
        used = shine(px + Math.sin(face) * 0.09, ly, pz + Math.cos(face) * 0.09, tone[0] * 1.1, tone[1] * 1.1, tone[2] * 1.1, 1.5 * size, 0, used)
      }
      for (const [lx, ly, lz] of single ? POST_HEADS : MAST_HEADS) put([lx, ly + (1 - state) * -0.29, lz + 0.115], state, 0, 1)
      const side = single ? 1 : -1
      put([side * 0.215, walk ? 2.24 : 2.47, 0], walk ? 2 : 0, (side * Math.PI) / 2, 0.8)
    }))
    lens.finish()
    lens.mesh.visible = lens.mesh.count > 0
    glare.visible = used > 0
    geometry.setDrawRange(0, Math.min(GLARE, used))
    buffer.needsUpdate = true
  }

  let lastX = Infinity, lastZ = Infinity, shown = true, lit = -1
  const update = (eye: THREE.Vector3): void => {
    const low = eye.y < 45
    if (low !== shown) { shown = group.visible = low; lastX = Infinity }
    if (!low) return
    if (Math.hypot(eye.x - lastX, eye.z - lastZ) > 6) {
      lastX = eye.x
      lastZ = eye.z
      for (const one of kinds) one.deal(eye.x, eye.z)
      fixed = 0
      glows.around(eye.x, eye.z, 0, 90 * reach, (o) => {
        const d = glows.data, [r, g, b, size, blink] = GLARES[d[o + 4]!]!
        fixed = shine(d[o]!, d[o + 2]!, d[o + 1]!, r, g, b, size, blink, fixed)
      })
      fixed = Math.min(fixed, GLARE - 180)
      lit = -1
    }
    // Four times a second is as often as a traffic light needs asking.
    const seconds = performance.now() / 1000, beat = Math.floor(seconds * 4)
    if (beat === lit) return
    lit = beat
    light(eye, seconds)
  }
  return { group, update }
}

/** x, z, y, yaw, tone. */
const FIELDS = 5
/** One sort of thing: its shape, every place it stands, and the ones near enough to draw. */
class Kind {
  readonly crowd: Crowd
  private places = new Places(new Float32Array(0), FIELDS)
  constructor(geometry: THREE.BufferGeometry, material: THREE.Material, capacity: number, private readonly from: number, private readonly to: number, private readonly coloured: boolean) {
    this.crowd = new Crowd(geometry, material, capacity, coloured)
  }
  fill(list: readonly number[]): void { this.places = new Places(new Float32Array(list), FIELDS) }
  deal(x: number, z: number): void {
    const { crowd, places: { data: d } } = this
    crowd.start()
    this.places.around(x, z, this.from, this.to, (o) => {
      crowd.add(d[o]!, d[o + 2]!, d[o + 1]!, d[o + 3]!, 1, 1, 1, this.coloured ? TONES[d[o + 4]!] : undefined)
    })
    crowd.finish()
    crowd.mesh.visible = crowd.mesh.count > 0
  }
}

// --- Where things go ----------------------------------------------------------------------------

const LISTS = [
  'bistro', 'dinner', 'parasol', 'folded', 'marquee', 'heater', 'shelter', 'pole', 'mast', 'post', 'sign', 'bollard', 'bin', 'bench', 'bikes', 'moto', 'container', 'kiosk', 'pot', 'cooler', 'glow',
] as const
type Lists = Record<(typeof LISTS)[number], number[]>

/** With the strips kept clear along it, as squares of the distance: up to `lane`, and from `from` to `to`. */
interface Stretch { x0: number; z0: number; dx: number; dz: number; length: number; path: Path; lane: number; from: number; to: number }
interface Beside { stretch: Stretch; d: number; x: number; z: number; side: 1 | -1 }

/** The room there is: what is already standing, and where people walk. */
class Site {
  readonly paths: Path[]
  readonly terrain: Terrain
  private readonly soft = new Uint8Array(MAP_SIZE * MAP_SIZE)
  private readonly claims: (number[] | undefined)[] = new Array(CELLS * CELLS).fill(undefined)
  private readonly stretches: (Stretch[] | undefined)[] = new Array(CELLS * CELLS).fill(undefined)

  constructor(data: CityData) {
    this.paths = readPaths(data.index)
    this.terrain = new Terrain(data.mask)
    // Lawns and cycle lanes are not for tables.
    for (const { ground } of data.tiles) {
      if (!ground) continue
      const { index, info, position } = ground
      for (let i = 0; i < index.length; i += 3) {
        const a = index[i]!, k = info[a * 4]!
        if (k === 3 || k === 4) raster(this.soft, MAP_SIZE, position, a * 3, index[i + 1]! * 3, index[i + 2]! * 3, 1)
      }
    }
    for (const path of this.paths) {
      const p = path.points, margin = path.width / 2 + 3, half = path.width / 2
      const [lane, from, to] = isRoad(path) ? [(half + 0.12) ** 2, (half + 0.95) ** 2, (half + 2.35) ** 2] : [(path.width > 3 ? 1.85 : 0.95) ** 2, 0, 0]
      for (let i = 0; i + 3 < p.length; i += 2) {
        const x0 = p[i]!, z0 = p[i + 1]!, x1 = p[i + 2]!, z1 = p[i + 3]!, length = Math.hypot(x1 - x0, z1 - z0)
        if (length < 0.05) continue
        const stretch = { x0, z0, dx: (x1 - x0) / length, dz: (z1 - z0) / length, length, path, lane, from, to }
        const left = cellOf(Math.min(x0, x1) - margin), right = cellOf(Math.max(x0, x1) + margin), last = cellOf(Math.max(z0, z1) + margin)
        for (let j = cellOf(Math.min(z0, z1) - margin); j <= last; j += 1) for (let k = left; k <= right; k += 1) {
          const key = keyOf(k, j), list = this.stretches[key]
          if (list) list.push(stretch)
          else this.stretches[key] = [stretch]
        }
      }
    }
    for (let i = 0; i < data.trees.length; i += 4) this.claim(data.trees[i]!, data.trees[i + 1]!, data.trees[i + 2] === 3 ? 0.45 : 0.3)
    for (let i = 0; i < data.lamps.length; i += 5) this.claim(data.lamps[i]!, data.lamps[i + 1]!, 0.25)
    for (const [x, z, r] of TAKEN) this.claim(x, z, r)
    // Whoever arrives somewhere has room to stand and to set off.
    for (const { x, z, look } of PLACES) {
      const far = Math.hypot(look[0] - x, look[1] - z)
      for (let d = 0; d < Math.min(9, far); d += 1.5) this.claim(x + ((look[0] - x) * d) / far, z + ((look[1] - z) * d) / far, d < 2 ? 2.4 : 1.3)
    }
  }

  claim(x: number, z: number, r: number): void {
    for (let j = cellOf(z - r); j <= cellOf(z + r); j += 1) for (let i = cellOf(x - r); i <= cellOf(x + r); i += 1) {
      const key = keyOf(i, j), list = this.claims[key]
      if (list) list.push(x, z, r)
      else this.claims[key] = [x, z, r]
    }
  }
  vacant(x: number, z: number, r: number): boolean {
    for (let j = cellOf(z - r); j <= cellOf(z + r); j += 1) for (let i = cellOf(x - r); i <= cellOf(x + r); i += 1) {
      const list = this.claims[keyOf(i, j)]
      if (list) for (let o = 0; o < list.length; o += 3) if ((list[o]! - x) ** 2 + (list[o + 1]! - z) ** 2 < (list[o + 2]! + r) ** 2) return false
    }
    return true
  }
  /** Off every roadway, and off the strip of each street where people walk (`life.ts`). */
  aside(x: number, z: number): boolean {
    const near = this.stretches[keyOf(cellOf(x), cellOf(z))]
    if (near) for (const s of near) {
      const t = Math.max(0, Math.min(s.length, (x - s.x0) * s.dx + (z - s.z0) * s.dz)), d = (x - s.x0 - s.dx * t) ** 2 + (z - s.z0 - s.dz * t) ** 2
      if (d < s.lane || (d > s.from && d < s.to)) return false
    }
    return true
  }
  /** Whether a footprint `w` wide and `d` deep fits; then it can be `take`n. */
  fits(x: number, z: number, yaw: number, w: number, d: number, tidy = true): boolean {
    if (this.terrain.blocked(x, z) || !this.vacant(x, z, 0.1)) return false
    const sin = Math.sin(yaw), cos = Math.cos(yaw), nu = Math.max(1, Math.ceil(w / 0.7)), nv = Math.max(1, Math.ceil(d / 0.7))
    for (let i = 0; i <= nu; i += 1) for (let j = 0; j <= nv; j += 1) {
      const u = (i / nu - 0.5) * w, v = (j / nv - 0.5) * d, px = x + u * cos + v * sin, pz = z - u * sin + v * cos
      if (this.terrain.blocked(px, pz) || (tidy && this.soft[Math.floor(pz - MAP_MIN.z) * MAP_SIZE + Math.floor(px - MAP_MIN.x)] !== 0) || (tidy && !this.aside(px, pz))) return false
    }
    return this.circles(x, z, yaw, w, d, (cx, cz, r) => this.vacant(cx, cz, r))
  }
  take(x: number, z: number, yaw: number, w: number, d: number): void {
    this.circles(x, z, yaw, w, d, (cx, cz, r) => { this.claim(cx, cz, r); return true })
  }
  private circles(x: number, z: number, yaw: number, w: number, d: number, visit: (x: number, z: number, r: number) => boolean): boolean {
    const long = Math.max(w, d), r = Math.min(w, d) / 2, n = Math.max(1, Math.ceil(long / (r * 2) - 0.2))
    const ax = w >= d ? Math.cos(yaw) : Math.sin(yaw), az = w >= d ? -Math.sin(yaw) : Math.cos(yaw)
    for (let i = 0; i < n; i += 1) {
      const at = n === 1 ? 0 : (i / (n - 1) - 0.5) * (long - r * 2)
      if (!visit(x + ax * at, z + az * at, r)) return false
    }
    return true
  }
  nearest(x: number, z: number, most: number, wanted: (path: Path) => boolean): Beside | null {
    let best: Stretch | null = null, least = most * most, bx = 0, bz = 0
    for (let j = cellOf(z - most); j <= cellOf(z + most); j += 1) for (let i = cellOf(x - most); i <= cellOf(x + most); i += 1) {
      const list = this.stretches[keyOf(i, j)]
      if (list) for (const s of list) {
        const t = Math.max(0, Math.min(s.length, (x - s.x0) * s.dx + (z - s.z0) * s.dz)), px = s.x0 + s.dx * t, pz = s.z0 + s.dz * t, d = (x - px) ** 2 + (z - pz) ** 2
        if (d >= least || !wanted(s.path)) continue
        best = s
        least = d
        bx = px
        bz = pz
      }
    }
    return best && { stretch: best, d: Math.sqrt(least), x: bx, z: bz, side: (x - bx) * -best.dz + (z - bz) * best.dx >= 0 ? 1 : -1 }
  }
  /** Whether nothing but free ground lies between two points. */
  open(x0: number, z0: number, x1: number, z1: number, crossRoads: boolean): boolean {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.7)
    for (let i = 0; i <= n; i += 1) {
      const k = this.terrain.kind(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)
      if (k === 1 || k === 2 || (k === 3 && !crossRoads)) return false
    }
    return true
  }
}
/** Cells of 16 m over the whole map; what lies off it is counted in the last ones. */
const CELLS = 256
const cellOf = (v: number): number => Math.max(0, Math.min(CELLS - 1, Math.floor(v / 16) + CELLS / 2))
const keyOf = (i: number, j: number): number => j * CELLS + i
function push<T>(map: Map<number, T[]>, key: number, value: T): void {
  const list = map.get(key)
  if (list) list.push(value)
  else map.set(key, [value])
}

async function layOut(data: CityData, breathe: () => Promise<void>): Promise<{ lists: Lists }> {
  let since = performance.now()
  /** Over a tenth of a second of arithmetic: it stops for a frame whenever it has had its share of one. */
  const rest = async (): Promise<void> => { if (performance.now() - since > 6) { await breathe(); since = performance.now() } }
  const lists = Object.fromEntries(LISTS.map((name) => [name, []])) as unknown as Lists
  const site = new Site(data), { terrain, paths } = site, { things } = data.index
  await rest()
  const random = seeded(3004)
  const spot: Spot = { x: 0, z: 0, dx: 1, dz: 0 }
  const put = (name: keyof Lists, x: number, z: number, yaw: number, tone = 0, y = 0): void => { lists[name].push(x, z, y, yaw, tone) }
  const pairs = (name: string, visit: (x: number, z: number) => void): void => {
    const list = things[name] ?? []
    for (let i = 0; i < list.length; i += 2) visit(list[i]!, list[i + 1]!)
  }
  const pools: number[] = []
  /** First of some spots, given along the street and away from it, where a thing fits. */
  const settle = (at: Beside, yaw: number, w: number, d: number, spots: readonly (readonly [number, number])[]): { x: number; z: number } | null => {
    const { stretch: { dx, dz }, side } = at
    for (const [ahead, off] of spots) {
      const x = at.x + dx * ahead - dz * side * off, z = at.z + dz * ahead + dx * side * off
      if (site.fits(x, z, yaw, w, d)) return { x, z }
    }
    return null
  }

  // --- Bus stops: a shelter where the pavement has room for it behind those who walk by -------
  pairs('stop', (x, z) => {
    const at = site.nearest(x, z, 16, (p) => isRoad(p) && p.kind <= 9)
    if (!at) return
    const { stretch: { dx, dz, path } } = at
    // On the line itself: whichever side its buses go by.
    if (at.d < 0.6) at.side = path.way === -1 ? -1 : 1
    const yaw = Math.atan2(dz * at.side, -dx * at.side), back = path.width / 2 + 2.4 + 0.85
    const place = isAvenue(path) || path.width > 6.8 ? settle(at, yaw, 4.5, 1.5, [0, 3, -3, 6, -6, 10, -10].flatMap((s) => [[s, back], [s, back + 1.2]] as const)) : null
    if (place) {
      site.take(place.x, place.z, yaw, 4.7, 1.7)
      put('shelter', place.x, place.z, yaw)
      put('glow', place.x + Math.cos(yaw) * 2.1 + Math.sin(yaw) * 0.1, place.z - Math.sin(yaw) * 2.1 + Math.cos(yaw) * 0.1, 0, 2, 1.25)
      pools.push(place.x + Math.sin(yaw) * 0.8, place.z + Math.cos(yaw) * 0.8, 5.5, 0.42, 0.47, 0.52)
      return
    }
    const pole = settle(at, yaw, 0.3, 0.3, [0, 2, -2, 5, -5].map((s) => [s, path.width / 2 + 0.45] as const))
    if (!pole) return
    site.take(pole.x, pole.z, yaw, 0.6, 0.6)
    // Read by whoever walks along the pavement and by the driver who comes.
    put('pole', pole.x, pole.z, Math.atan2(-dx * at.side, -dz * at.side))
  })

  // --- Crossings: lights on the avenues, the blue sign everywhere else ---------------------------
  const c = data.crossings
  for (let i = 0; i < c.length; i += 5) {
    if (i % 100 === 0) await rest()
    const x = c[i]!, z = c[i + 1]!, at = site.nearest(x, z, 3, isRoad)
    if (!at || at.d > 1.5) continue
    const { path } = at.stretch, half = path.width / 2
    if (path.kind > 9 || path.width < 3.8) continue
    const phase = phaseAt(x, z)
    const ways: readonly (1 | -1)[] = path.way === 0 ? [1, -1] : [path.way]
    for (const way of ways) {
      const hx = c[i + 2]! * way, hz = c[i + 3]! * way, yaw = Math.atan2(-hx, -hz)
      const kerb = (side: 1 | -1, back: number): { x: number; z: number } | null => {
        for (const off of [0.4, 0.62, 0.85]) {
          const px = x - hx * back - hz * side * (half + off), pz = z - hz * back + hx * side * (half + off)
          if (!terrain.blocked(px, pz) && site.vacant(px, pz, 0.12) && at.stretch.path.width > 0) return { x: px, z: pz }
        }
        return null
      }
      const right = kerb(1, 2.35)
      if (isAvenue(path)) {
        if (right) { put('mast', right.x, right.z, yaw, phase); site.claim(right.x, right.z, 0.35) }
        const left = path.way === 0 ? null : kerb(-1, 2.35)
        if (left) { put('post', left.x, left.z, yaw, phase); site.claim(left.x, left.z, 0.35) }
      } else if (right) { put('sign', right.x, right.z, yaw); site.claim(right.x, right.z, 0.3) }
    }
  }

  // --- News stands, where the map has them -------------------------------------------------------
  for (let i = 0; i < KIOSKS.length; i += 2) {
    const at = site.nearest(KIOSKS[i]!, KIOSKS[i + 1]!, 30, () => true)
    if (!at) continue
    const { stretch: { dx, dz } } = at, yaw = Math.atan2(dz * at.side, -dx * at.side), away = Math.max(at.d, (isRoad(at.stretch.path) ? at.stretch.path.width / 2 + 2.4 : 1.9) + 1.3)
    const place = settle(at, yaw, 3.1, 2.1, [0, 2, -2, 4, -4, 7, -7].flatMap((s) => [0, 0.8, 1.6, 3, -1].map((o) => [s, away + o] as const)))
    if (!place) continue
    site.take(place.x, place.z, yaw, 3.6, 2.8)
    put('kiosk', place.x, place.z, yaw)
    pools.push(place.x + Math.sin(yaw) * 1.8, place.z + Math.cos(yaw) * 1.8, 5, 0.6, 0.5, 0.36)
  }

  await rest()
  terraces(data, site, random, put, pools)
  await rest()

  // --- Bicycles, benches, containers and bins, where the map has them -----------------------------
  const NUDGES = [0, 1.2, -1.2, 2.5, -2.5, 4, -4]
  const settled = (x: number, z: number, w: number, d: number, facing: 1 | -1): { x: number; z: number; yaw: number; dx: number; dz: number } | null => {
    const at = site.nearest(x, z, 40, () => true)
    if (!at) return null
    const { stretch: { dx, dz, path }, side } = at, yaw = Math.atan2(dz * side * facing, -dx * side * facing)
    const least = (isRoad(path) ? path.width / 2 + 2.4 : 1.9) + d / 2
    const offs = at.d > least ? [at.d, at.d + 0.6, at.d - 0.6, least] : [least, least + 0.7]
    // On a kerb with room for no more than itself, over the kerb.
    if (isRoad(path) && d < 0.85) offs.push(path.width / 2 + 0.14 + d / 2)
    const place = settle(at, yaw, w, d, NUDGES.flatMap((s) => offs.map((o) => [s, o] as const)))
    return place && { ...place, yaw, dx, dz }
  }
  pairs('bikes', (x, z) => {
    const place = settled(x, z, 2.5, 1.9, 1)
    if (!place) return
    site.take(place.x, place.z, place.yaw, 2.6, 1.9)
    put('bikes', place.x, place.z, place.yaw, BODY + Math.floor(random() * 6))
    for (const step of [2.6, -2.6]) {
      const px = place.x + place.dx * step, pz = place.z + place.dz * step
      if (random() < 0.6 && site.fits(px, pz, place.yaw, 2.4, 1.9)) { site.take(px, pz, place.yaw, 2.6, 1.9); put('bikes', px, pz, place.yaw, BODY + Math.floor(random() * 6)) }
    }
  })
  pairs('recycling', (x, z) => {
    for (const n of [4, 3, 2]) {
      const place = settled(x, z, n * 2, 1.25, 1)
      if (!place) continue
      site.take(place.x, place.z, place.yaw, n * 2, 1.3)
      for (let k = 0; k < n; k += 1) { const s = (k - (n - 1) / 2) * 1.98; put('container', place.x + place.dx * s, place.z + place.dz * s, place.yaw, BINS + ((k + 4 - n) % 4)) }
      return
    }
  })
  const sit = (x: number, z: number): void => {
    const place = settled(x, z, 1.9, 0.75, 1)
    if (place) { site.take(place.x, place.z, place.yaw, 1.9, 0.8); put('bench', place.x, place.z, place.yaw) }
  }
  await rest()
  pairs('bench', sit)
  // Under the trees of the squares and walks, now and then, another.
  for (let i = 0; i < data.trees.length; i += 4) {
    if (i % 800 === 0) await rest()
    if (data.trees[i + 2] === 2 || random() > 0.13) continue
    const x = data.trees[i]!, z = data.trees[i + 1]!, at = site.nearest(x, z, 7, () => true)
    if (at && !isRoad(at.stretch.path) && at.stretch.path.width > 3) sit(x + at.stretch.dx * 1.6, z + at.stretch.dz * 1.6)
  }
  const drop = (x: number, z: number, yaw: number): boolean => {
    if (!site.fits(x, z, 0, 0.45, 0.45)) return false
    site.take(x, z, 0, 0.6, 0.6)
    put('bin', x, z, yaw)
    return true
  }
  pairs('bin', (x, z) => { const place = settled(x, z, 0.5, 0.5, 1); if (place) drop(place.x, place.z, place.yaw) })

  // --- Along each street: bollards at its mouths, pots, bins and motorcycles -----------------------
  for (const path of paths) {
    await rest()
    const n = path.points.length, closed = Math.hypot(path.points[0]! - path.points[n - 2]!, path.points[1]! - path.points[n - 1]!) < 1
    if (!isRoad(path) && path.width > 3 && !closed) {
      for (const end of [0, 1] as const) {
        const ex = path.points[end * (n - 2)]!, ez = path.points[end * (n - 2) + 1]!
        const road = site.nearest(ex, ez, 9, isRoad)
        if (!road || road.d > road.stretch.path.width / 2 + 1.5 || path.length < 14) continue
        const s = road.stretch.path.width / 2 + 1.1 - road.d
        along(path, end ? path.length - s : s, spot)
        const nx = -spot.dz, nz = spot.dx, right = terrain.reach(spot.x, spot.z, nx, nz, 7), left = terrain.reach(spot.x, spot.z, -nx, -nz, 7)
        if (right > 6.5 && left > 6.5) continue
        for (const [side, room] of [[1, right], [-1, left]] as const) {
          for (let d = 1.35; d < room - 0.3; d += 1.5) {
            const x = spot.x + nx * d * side, z = spot.z + nz * d * side, near = site.nearest(x, z, 8, isRoad)
            if (terrain.kind(x, z) !== 0 || !site.vacant(x, z, 0.12) || (near && near.d < near.stretch.path.width / 2 + 0.3)) continue
            site.claim(x, z, 0.3)
            put('bollard', x, z, 0)
          }
        }
      }
    }
    // A lane through a square is told from it by two rows of posts.
    if (isRoad(path) && path.kind >= 8 && path.kind <= 9 && Math.hypot(path.points[0]! - OLD_TOWN.x, path.points[1]! - OLD_TOWN.z) < OLD_TOWN.r) {
      for (let s = 2; s < path.length - 2; s += 1.9) {
        along(path, s, spot)
        for (const side of [1, -1]) {
          const nx = -spot.dz * side, nz = spot.dx * side, off = path.width / 2 + 0.32, x = spot.x + nx * off, z = spot.z + nz * off
          if (terrain.kind(x, z) !== 0 || terrain.kind(spot.x + nx * 7, spot.z + nz * 7) === 1 || !site.vacant(x, z, 0.12) || terrain.reach(spot.x, spot.z, nx, nz, 13) < 13 || !site.aside(x, z) || site.nearest(x + nx * 4, z + nz * 4, 14, (p) => !isRoad(p) && p.width > 3) === null) continue
          site.claim(x, z, 0.3)
          put('bollard', x, z, 0)
        }
      }
    }
    if (path.width > 3 && path.kind > 8 && POTTED.test(path.name) && path.length > 18) {
      let side = 1
      for (let s = 5; s < path.length - 4; s += 6.5) {
        along(path, s, spot)
        side = -side
        const nx = -spot.dz * side, nz = spot.dx * side, room = terrain.reach(spot.x, spot.z, nx, nz, 9)
        const d = Math.min(room - 1, 5.5), x = spot.x + nx * d, z = spot.z + nz * d
        if (room > 8.9 || !site.fits(x, z, Math.atan2(nx, nz), 0.8, 0.8)) continue
        site.take(x, z, 0, 0.95, 0.95)
        put('pot', x, z, Math.atan2(nx, nz) + Math.floor(random() * 4) * 1.5708)
      }
    }
    const avenue = isRoad(path) && isAvenue(path)
    if (avenue || (!isRoad(path) && path.width > 3 && path.name && path.length > 25 && !closed)) {
      let side = random() < 0.5 ? 1 : -1
      for (let s = 9; s < path.length - 6; s += avenue ? 34 : 42) {
        side = -side
        for (const more of [0, 2, -2, 4]) {
          along(path, s + more, spot)
          const nx = -spot.dz * side, nz = spot.dx * side
          const d = avenue ? path.width / 2 + 0.42 : terrain.reach(spot.x, spot.z, nx, nz, 7) - 0.75
          if (drop(spot.x + nx * d, spot.z + nz * d, Math.atan2(-nx, -nz))) break
        }
      }
    }
    if (isRoad(path) && path.kind >= 3 && path.kind <= 9 && path.length > 18) motorcycles(path)
  }
  for (const [x0, z0, x1, z1] of YARDS) {
    const length = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / length, dz = (z1 - z0) / length
    for (let s = 0.4; s < length; s += 0.86) if (random() < 0.86) ride(x0 + dx * s, z0 + dz * s, Math.atan2(dz, -dx))
  }

  function ride(x: number, z: number, yaw: number): void {
    put('moto', x, z, yaw + (random() - 0.5) * 0.12, BODY + Math.floor(random() ** 1.4 * 6), terrain.kind(x, z) === 3 ? -0.13 : 0)
  }
  /** Leaning in a row behind the walkers, or one after another along the kerb. */
  function motorcycles(path: Path): void {
    const row = path.kind <= 5 ? 0.62 : 0.4
    for (let s = 10 + random() * 14; s < path.length - 10; s += 17 + random() * 22) {
      const side = random() < 0.5 ? 1 : -1, many = 3 + Math.floor(random() * 5)
      along(path, s, spot)
      const { x, z, dx, dz } = spot, nx = -dz * side, nz = dx * side
      // Nobody leaves one on a bridge.
      if ([4, 6, 8, 10, 12].some((d) => terrain.kind(x + nx * d, z + nz * d) === 2)) continue
      if (random() < row) {
        const off = path.width / 2 + 2.45 + 0.95, slant = Math.atan2(-nx, -nz) + 0.35
        for (let k = 0; k < many; k += 1) {
          const px = x + dx * k * 0.95 + nx * off, pz = z + dz * k * 0.95 + nz * off
          if (terrain.kind(px + nx * 1.6, pz + nz * 1.6) !== 0 || !site.fits(px, pz, slant, 0.8, 1.9)) continue
          site.take(px, pz, slant, 0.8, 1.7)
          ride(px, pz, slant)
        }
      } else {
        const off = path.width / 2 + 0.52, yaw = Math.atan2(dx, dz) + (random() < 0.5 ? Math.PI : 0)
        for (let k = 0; k < Math.min(3, many); k += 1) {
          const px = x + dx * k * 2.1 + nx * off, pz = z + dz * k * 2.1 + nz * off
          if (!site.fits(px, pz, yaw, 0.7, 1.75)) continue
          site.take(px, pz, yaw, 0.8, 1.9)
          ride(px, pz, yaw)
        }
      }
    }
  }

  await rest()
  coolers(data, random, put)
  await rest()
  warm(data.light, pools)
  return { lists }
}

type Put = (name: keyof Lists, x: number, z: number, yaw: number, tone?: number, y?: number) => void

/**
 * Tables before each bar of the map, laid out in the axes of its own front:
 * two metres left free along the wall, and nothing where people walk by.
 */
function terraces(data: CityData, site: Site, random: () => number, put: Put, pools: number[]): void {
  const bars = data.index.things.terrace ?? [], w = data.wallList
  const wanted = new Map<number, number[]>()
  for (let i = 0; i < bars.length; i += 2) {
    for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const) push(wanted, keyOf(cellOf(bars[i]!) + a, cellOf(bars[i + 1]!) + b), i)
  }
  /** Front, distance to it. */
  const fronts = new Map<number, { x: number; z: number; nx: number; nz: number; d: number }[]>()
  for (let i = 0; i < w.length; i += WALL_FIELDS) {
    if (w[i + 6] !== 0 || w[i + 8] !== 0) continue
    const x0 = w[i]!, z0 = w[i + 1]!, x1 = w[i + 2]!, z1 = w[i + 3]!, near = wanted.get(keyOf(cellOf((x0 + x1) / 2), cellOf((z0 + z1) / 2)))
    if (!near) continue
    const span = Math.hypot(x1 - x0, z1 - z0)
    if (span < 1.6) continue
    const tx = (x1 - x0) / span, tz = (z1 - z0) / span
    for (const b of near) {
      const t = Math.max(0.5, Math.min(span - 0.5, (bars[b]! - x0) * tx + (bars[b + 1]! - z0) * tz)), x = x0 + tx * t, z = z0 + tz * t
      push(fronts, b, { x, z, nx: tz, nz: -tx, d: Math.hypot(bars[b]! - x, bars[b + 1]! - z) })
    }
  }
  /** Canvas already open: middle, and how near another may come. */
  const roofs: [number, number, number][] = []
  for (const one of PITCHED) pitch(one)
  for (let b = 0; b < bars.length; b += 2) {
    const front = (fronts.get(b) ?? []).sort((p, q) => p.d - q.d).slice(0, 12).find(({ x, z, nx, nz, d }) => {
      if (d > 16 || site.terrain.kind(x + nx * 1.2, z + nz * 1.2) === 1) return false
      const street = site.nearest(x + nx * 1.4, z + nz * 1.4, 15, () => true)
      return street !== null && site.open(x + nx * 1.4, z + nz * 1.4, street.x + nx * 0.6, street.z + nz * 0.6, true)
    })
    if (front) serve(front, SQUARES.some(([x, z, r]) => Math.hypot(front.x - x, front.z - z) < r))
  }

  /** A pair of beers, or a table laid; and the chairs of that house. */
  function house(dinner: boolean): (x: number, z: number, yaw: number) => void {
    const chair = CHAIRS + (dinner ? [2, 2, 3, 1][Math.floor(random() * 4)]! : [0, 0, 1, 3, 4, 5][Math.floor(random() * 6)]!)
    return (x, z, yaw) => {
      site.claim(x, z, 0.92)
      put(dinner ? 'dinner' : 'bistro', x, z, yaw + Math.floor(random() * 4) * 1.5708 + (random() - 0.5) * 0.16, chair)
    }
  }
  /** Open where no other canvas is in its way. */
  function shade(x: number, z: number, yaw: number, canvas: number, open: boolean): void {
    const free = roofs.every(([rx, rz, r]) => Math.hypot(rx - x, rz - z) > r)
    if (open && free) roofs.push([x, z, 3.2])
    put(open && free ? 'parasol' : 'folded', x, z, yaw, canvas)
  }
  function stove(x: number, z: number, yaw: number): void {
    put('heater', x, z, yaw)
    put('glow', x, z, 0, 0, 1.98)
    pools.push(x, z, 5, 0.3, 0.125, 0.038)
  }

  function pitch([x, z, yaw, across, deep, canvas, awning]: (typeof PITCHED)[number]): void {
    const cos = Math.cos(yaw), sin = Math.sin(yaw), lay = house(random() < 0.6)
    const at = (u: number, v: number): [number, number] => [x + u * cos + v * sin, z - u * sin + v * cos]
    for (let i = 0; i < across; i += 1) for (let j = 0; j < deep; j += 1) {
      const u = (i - (across - 1) / 2) * PITCH * 2, v = (j - (deep - 1) / 2) * PITCH * 2, [cx, cz] = at(u, v)
      const sets = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => at(u + (a! * PITCH) / 2, v + (b! * PITCH) / 2)).filter(([px, pz]) => site.fits(px, pz, yaw, 1.7, 1.7))
      if (sets.length < 2 || site.terrain.kind(cx, cz) !== 0) continue
      for (const [px, pz] of sets) lay(px, pz, yaw)
      if (awning) {
        roofs.push([cx, cz, 3.7])
        put('marquee', cx, cz, yaw, canvas)
        for (let k = 0; k < 14; k += 1) { const [gx, gz] = at(u + ((k % 5) - 2) * 0.78, v + (Math.floor(k / 5) - 1) * 1.2 + (k % 2) * 0.3); put('glow', gx, gz, 0, 1, 2.62 + (k % 3) * 0.05) }
        pools.push(cx, cz, 5, 0.15, 0.1, 0.05)
      } else shade(cx, cz, yaw, canvas, true)
      if ((i + j) % 2 === 0) stove(...at(u + PITCH * 0.97, v), yaw)
    }
  }

  function serve({ x, z, nx, nz }: { x: number; z: number; nx: number; nz: number }, square: boolean): void {
    const tx = -nz, tz = nx, yaw = Math.atan2(nx, nz), most = square ? 16 : 9, wide = square ? 3 : 2, deep = square ? 4 : 1
    const at = (u: number, d: number): [number, number] => [x + tx * u + nx * d, z + tz * u + nz * d]
    interface Block { u: number; d: number; sets: [number, number][] }
    let best: Block[] = [], score = 0
    for (const [start, rows] of [[2.2, 2], [3.2, 2], [2.2, 1], [1.2, 2], [1.2, 1], [0.45, 1]] as const) {
      const blocks: Block[] = []
      let count = 0
      for (let r = 0; r < deep && count < most; r += 1) for (let k = 0; k <= wide * 2 && count < most; k += 1) {
        const u = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * PITCH * 2, d = start + (r * 2 + 1) * PITCH * (rows / 2) + r * (2 - rows) * PITCH * 0.5
        const sets: [number, number][] = []
        for (const row of rows === 2 ? [-0.5, 0.5] : [0]) for (const column of [-0.5, 0.5]) {
          const su = u + column * PITCH, sd = d + row * PITCH, [px, pz] = at(su, sd), [fx, fz] = at(su, 1.1)
          if (count + sets.length < most && site.fits(px, pz, yaw, 1.7, 1.7) && site.open(fx, fz, px, pz, false)) sets.push([su, sd])
        }
        if (sets.length > (rows === 2 && r > 0 ? 1 : 0)) { blocks.push({ u, d, sets }); count += sets.length }
      }
      const worth = count * (start > 2 ? 1.25 : start > 1 ? 1 : 0.8)
      if (worth > score) { best = blocks; score = worth }
      // Nothing further down the list can be worth more.
      if (count >= most && start > 2) break
    }
    if (!best.length) return
    const lay = house(random() < (square ? 0.55 : 0.35)), canvas = CANVAS + [0, 1, 0, 2, 3, 4][Math.floor(random() * 6)]!, up = random() < 0.75 ? 0.8 : 0.15
    best.forEach(({ u, sets }, i) => {
      for (const [su, sd] of sets) lay(...at(su, sd), yaw)
      const mu = sets.reduce((n, s) => n + s[0], 0) / sets.length, md = sets.reduce((n, s) => n + s[1], 0) / sets.length
      const [mx, mz] = sets.length > 1 ? at(mu, md) : at(mu + 0.95, md)
      if (sets.length > 1 || site.terrain.fits(mx, mz, 0.4)) shade(mx, mz, yaw, canvas, random() < up)
      // A stove for every other pair of tables, at the edge of them.
      if (i % 2 === 0) stove(...at(u + PITCH * 0.98, md), yaw)
    })
  }
}

/** Machines hung under the windows of the blocks built from the sixties on. */
function coolers(data: CityData, random: () => number, put: Put): void {
  const w = data.wallList
  for (let i = 0; i < w.length; i += WALL_FIELDS) {
    const style = w[i + 9]!, L = w[i + 5]!, base = w[i + 6]!, floors = w[i + 7]!
    if (w[i + 8] !== 0 || (style !== 1 && style !== 2) || L < 5 || floors < 3) continue
    const front = new Facade(data.facades, w[i + 11]!)
    const x0 = w[i]!, z0 = w[i + 1]!, x1 = w[i + 2]!, z1 = w[i + 3]!, span = Math.hypot(x1 - x0, z1 - z0)
    if (span < 2) continue
    const n = Math.max(1, Math.floor(L / front.spacing + 0.5)), bay = L / n, nx = (z1 - z0) / span, nz = -(x1 - x0) / span
    for (let k = 0; k < n; k += 1) {
      const t = ((k + 0.5) * bay - w[i + 4]!) / span
      if (t * span < 0.7 || t * span > span - 0.7 || random() > (style === 1 ? 0.3 : 0.12)) continue
      for (let floor = Math.max(1, base); floor < floors; floor += 1) {
        if (front.opening(floor, floors, k, n) !== 0 || random() > 0.34) continue
        const slip = (random() - 0.5) * 0.4, x = x0 + (x1 - x0) * t + (nz * slip), z = z0 + (z1 - z0) * t - nx * slip
        put('cooler', x + nx * 0.02, z + nz * 0.02, Math.atan2(nx, nz), 0, GROUND_FLOOR + (floor - 1) * STOREY + 0.36)
      }
    }
  }
}

/** Adds the light of stoves and shelters to the streets' own, which no shader pays for. */
function warm(light: Uint8Array, pools: readonly number[]): void {
  const across = acrossOf(light), metre = across / MAP_SIZE
  for (let i = 0; i < pools.length; i += 6) {
    const px = (pools[i]! - MAP_MIN.x) * metre, py = (pools[i + 1]! - MAP_MIN.z) * metre, pr = pools[i + 2]! * metre
    for (let y = Math.max(0, Math.floor(py - pr)); y <= Math.min(across - 1, py + pr); y += 1) for (let x = Math.max(0, Math.floor(px - pr)); x <= Math.min(across - 1, px + pr); x += 1) {
      const d = Math.hypot(x + 0.5 - px, y + 0.5 - py) / pr
      if (d >= 1) continue
      const fall = (1 - d * d) ** 2 / (1 + 3 * d * d), o = (y * across + x) * 4
      for (let c = 0; c < 3; c += 1) {
        // The way `paintLight` keeps it, undone and done again.
        const kept = Math.min(0.97, (light[o + c]! / 255) ** 2 / 1.25), value = kept / (1 - kept) + pools[i + 3 + c]! * fall
        light[o + c] = Math.min(255, 255 * Math.sqrt(Math.min(1, (value / (1 + value)) * 1.25)) + 0.5)
      }
    }
  }
}

// --- The things, one by one: each faces +z and stands on y = 0 -------------------------------------

/** A thin bar between two points, open at its ends. */
function bar(a: V3, b: V3, r: number, sides = 4): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), length = way.length()
  const geometry = new THREE.CylinderGeometry(r, r, length, sides, 1, true)
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()))
  return geometry.translate(from.x + way.x / 2, from.y + way.y / 2, from.z + way.z / 2)
}
/** Loose triangles, three corners each. */
function sheet(corners: readonly V3[]): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3))
  geometry.computeVertexNormals()
  return geometry
}
/** Snow lying on a flat roof, short of its edges by a little more here than there. */
function lying(w: number, d: number, y: number, z = 0): THREE.BufferGeometry {
  const edge = Array.from({ length: 18 }, (_, i): V3 => {
    const a = (i / 18) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (0.47 + 0.035 * Math.sin(i * 2.7) - 0.02 * Math.cos(i * 4.1)) / Math.max(Math.abs(c), Math.abs(s))
    return [c * k * w, y, z + s * k * d]
  })
  return sheet(edge.flatMap((p, i): V3[] => { const q = edge[(i + 1) % edge.length]!, foot = (e: V3): V3 => [e[0] * 1.02, y - 0.045, z + (e[2] - z) * 1.03]; return [[0, y + 0.015, z], q, p, ...quad(p, q, foot(q), foot(p))] }))
}
const quad = (a: V3, b: V3, c: V3, d: V3): V3[] => [a, b, c, a, c, d]
/** An outline seen from the side, z and y, given a width. */
function profile(outline: readonly (readonly [number, number])[], width: number, bevel: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)))
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 3 })
  return geometry.translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2)
}
/** What is already welded, once more somewhere else. */
const again = (geometry: THREE.BufferGeometry, x: number, z: number, yaw = 0, y = 0): THREE.BufferGeometry =>
  geometry.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z))
const burning = (colour: Colour, burn: number): Paint => ({ colour, burn })

/** The bent-tube chair of every bar, or the wicker one of the restaurants. */
function chair(wicker: boolean): THREE.BufferGeometry {
  const frame = own(wicker ? 0.8 : 1)
  const sides = [-1, 1].flatMap((s) => [
    part(bar([s * 0.2, 0, 0.2], [s * 0.21, 0.66, 0.17], 0.013, 3), frame), part(bar([s * 0.21, 0, -0.24], [s * 0.2, 0.86, -0.25], 0.013, 3), frame),
    part(box(0.04, 0.018, 0.42), frame, { at: [s * 0.21, 0.665, -0.03] }),
  ])
  const back = wicker
    ? [part(box(0.4, 0.42, 0.025), own(0.9), { at: [0, 0.66, -0.24], turn: [-0.08, 0, 0] }), part(box(0.42, 0.03, 0.04), own(1.25), { at: [0, 0.875, -0.255] })]
    : [0.58, 0.7, 0.83].map((y) => part(box(0.4, 0.055, 0.012), own(1.05), { at: [0, y, -0.235 - (y - 0.58) * 0.06] }))
  return weld([...sides, ...back, part(box(0.42, wicker ? 0.05 : 0.02, 0.42), own(wicker ? 1 : 0.92), { at: [0, 0.45, -0.02] })])
}
/** Four of them round a table, each left as somebody left it. */
const around = (one: THREE.BufferGeometry): THREE.BufferGeometry[] => ([[0.05, 0.64, 0.12], [1.62, 0.7, -0.2], [3.1, 0.62, 0.06], [4.75, 0.66, 0.16]] as const)
  .map(([a, r, twist]) => again(one, Math.sin(a) * r, Math.cos(a) * r, a + Math.PI + twist))
/** A small beer, its foam, a cup, the napkins and a candle in its glass. */
function served(y: number): THREE.BufferGeometry[] {
  const cup = (x: number, z: number, r: number, h: number, colour: Colour | Paint, sides = 6): THREE.BufferGeometry => part(rod(r, r * 0.85, h, sides), colour, { at: [x, y + h / 2, z] })
  return [
    cup(0.17, 0.12, 0.032, 0.1, [0.46, 0.23, 0.03]), cup(0.17, 0.12, 0.033, 0.018, LINEN), part(rod(0.033, 0.033, 0.025, 6), LINEN, { at: [0.17, y + 0.112, 0.12] }),
    cup(-0.16, 0.17, 0.033, 0.11, [0.2, 0.22, 0.24]), cup(-0.2, -0.12, 0.062, 0.012, WHITE, 8), cup(-0.2, -0.12, 0.036, 0.06, WHITE),
    part(box(0.12, 0.09, 0.075), STEEL, { at: [0.04, y + 0.045, -0.16] }), part(box(0.1, 0.03, 0.06), WHITE, { at: [0.04, y + 0.1, -0.16] }),
    cup(0.01, 0.01, 0.034, 0.075, burning([1, 0.42, 0.1], 1.1)),
  ]
}
function bistroSet(): THREE.BufferGeometry {
  return weld([
    ...around(chair(false)), ...served(0.75),
    part(rod(0.36, 0.36, 0.024, 16), STEEL, { at: [0, 0.738, 0] }), part(rod(0.03, 0.03, 0.72, 6), STEEL, { at: [0, 0.37, 0] }),
    ...[0.785, 2.356].map((a) => part(box(0.52, 0.03, 0.05), STEEL, { at: [0, 0.02, 0], turn: [0, a, 0] })),
  ])
}
function dinnerSet(): THREE.BufferGeometry {
  // A linen cloth to the floor's half, and another laid across it.
  const cloth = new THREE.CylinderGeometry(0.61, 0.66, 0.3, 4, 1, true).rotateY(Math.PI / 4)
  return weld([
    ...around(chair(true)), ...served(0.765),
    part(cloth, LINEN, { at: [0, 0.61, 0] }), part(box(0.863, 0.012, 0.863), LINEN, { at: [0, 0.756, 0] }),
    part(rod(0.04, 0.04, 0.5, 5), DARK, { at: [0, 0.28, 0] }), part(rod(0.05, 0.26, 0.05, 8), DARK, { at: [0, 0.03, 0] }),
    ...[0.26, -0.26].map((x) => part(new THREE.CircleGeometry(0.11, 10), WHITE, { at: [x, 0.768, 0.02], turn: [-Math.PI / 2, 0, 0] })),
  ])
}
/** From thirty metres on: the same patch of colour for a sixth of the triangles. */
function farSet(): THREE.BufferGeometry {
  const one = weld([
    part(box(0.42, 0.03, 0.42), own(), { at: [0, 0.45, -0.02] }), part(box(0.42, 0.36, 0.02), own(0.9), { at: [0, 0.68, -0.25] }),
    part(sheet([...quad([-0.21, 0, 0.2], [-0.21, 0, -0.24], [-0.21, 0.66, -0.24], [-0.21, 0.66, 0.2]), ...quad([0.21, 0, 0.2], [0.21, 0, -0.24], [0.21, 0.66, -0.24], [0.21, 0.66, 0.2])]), own(0.3)),
  ])
  return weld([...around(one), part(rod(0.42, 0.42, 0.03, 8), [0.5, 0.49, 0.46], { at: [0, 0.74, 0] }), part(rod(0.03, 0.03, 0.72, 3), DARK, { at: [0, 0.36, 0] }), part(rod(0.034, 0.034, 0.08, 4), burning([1, 0.42, 0.1], 1.4), { at: [0, 0.8, 0] })])
}

const RIM: readonly (readonly [number, number])[] = [[-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0]]
/** Three metres of canvas on a pole, with the snow that has not slid off it yet. */
function parasol(): THREE.BufferGeometry {
  const half = 1.62, low = 2.28, high = 2.98, apex: V3 = [0, high, 0], held = [0.62, 0.4, 0.74, 0.5, 0.58, 0.8, 0.46, 0.66]
  const rim = RIM.map(([x, z], i): V3 => [x * half, low + (i % 2) * 0.05, z * half]), cloth: V3[] = [], hem: V3[] = [], snow: V3[] = []
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % 8]!, on = (p: V3, f: number): V3 => [p[0] * f, high + (p[1] - high) * f + 0.028, p[2] * f]
    cloth.push(apex, a, b)
    hem.push(...quad(a, [a[0] * 1.01, a[1] - 0.2, a[2] * 1.01], [b[0] * 1.01, b[1] - 0.2, b[2] * 1.01], b))
    snow.push([0, high + 0.04, 0], on(a, held[i]!), on(b, held[(i + 1) % 8]!))
  })
  return weld([
    part(sheet(cloth), own()), part(sheet(hem), own(0.86)), part(sheet(snow), SNOW),
    part(rod(0.026, 0.026, 2.9, 7), WHITE, { at: [0, 1.5, 0] }), part(rod(0.03, 0.06, 0.12, 6), WHITE, { at: [0, 3.02, 0] }),
    ...rim.map((p, i) => part(bar([0, 2.42, 0], [p[0] * (i % 2 ? 0.55 : 0.5), high + (p[1] - high) * (i % 2 ? 0.55 : 0.5) - 0.01, p[2] * (i % 2 ? 0.55 : 0.5)], 0.009, 3), WHITE)),
    part(box(0.56, 0.07, 0.56), [0.2, 0.195, 0.185], { at: [0, 0.035, 0] }), part(rod(0.045, 0.045, 0.34, 6), STEEL, { at: [0, 0.2, 0] }),
  ])
}
function foldedParasol(): THREE.BufferGeometry {
  return weld([
    part(lathe([[0.03, 1.02], [0.12, 1.06], [0.135, 1.3], [0.085, 1.72], [0.115, 1.9], [0.085, 2.5], [0.035, 2.74]], 9), own()),
    part(rod(0.093, 0.093, 0.05, 9), own(0.5), { at: [0, 1.72, 0] }), part(lathe([[0.075, 2.58], [0.05, 2.74], [0, 2.8]], 7), SNOW),
    part(rod(0.026, 0.026, 1.1, 7), WHITE, { at: [0, 0.55, 0] }), part(box(0.56, 0.07, 0.56), [0.2, 0.195, 0.185], { at: [0, 0.035, 0] }), part(rod(0.045, 0.045, 0.34, 6), STEEL, { at: [0, 0.2, 0] }),
  ])
}
/** The striped awnings on posts of the Plaza de las Flores: one bay, that goes next to another. */
function marquee(): THREE.BufferGeometry {
  const half = PITCH, eaves = 2.55, ridge = 3.3, n = 13, wide = (half * 2) / n
  const tinted: V3[] = [], plain: V3[] = [], snow: V3[] = []
  for (let i = 0; i < n; i += 1) {
    const list = i % 2 ? plain : tinted, a = -half + i * wide, b = a + wide
    for (const s of [1, -1]) {
      const tip = s * (half + 0.32)
      list.push(...quad([a, eaves, tip], [b, eaves, tip], [b, ridge, 0], [a, ridge, 0]), ...quad([a, eaves - 0.3, tip * 1.004], [b, eaves - 0.3, tip * 1.004], [b, eaves, tip], [a, eaves, tip]))
      list.push(...quad([s * half * 1.003, eaves - 0.3, a], [s * half * 1.003, eaves - 0.3, b], [s * half, eaves + (1 - Math.abs(b) / half) * 0.72, b], [s * half, eaves + (1 - Math.abs(a) / half) * 0.72, a]))
      const [f, g] = [0.24 + 0.3 * Math.abs(Math.sin(i * 1.7 + s)), 0.24 + 0.3 * Math.abs(Math.sin((i + 1) * 1.7 + s))], on = (x: number, t: number): V3 => [x, ridge + (eaves - ridge) * t + 0.03, tip * t]
      snow.push(...quad(on(a, 0), on(b, 0), on(b, g), on(a, f)))
    }
  }
  return weld([
    part(sheet(tinted), own()), part(sheet(plain), LINEN), part(sheet(snow), SNOW),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => part(box(0.09, eaves, 0.09), DARK, { at: [x! * (half - 0.05), eaves / 2, z! * (half - 0.05)] })),
    ...[1, -1].map((z) => part(box(half * 2, 0.09, 0.06), DARK, { at: [0, eaves - 0.04, z * (half - 0.05)] })), part(box(half * 2, 0.07, 0.07), DARK, { at: [0, ridge - 0.07, 0] }),
  ])
}
/** Gas under a tin hat: two metres of warmth. */
function heater(): THREE.BufferGeometry {
  return weld([
    part(lathe([[0.26, 0], [0.26, 0.06], [0.2, 0.1], [0.2, 0.66], [0.1, 0.72], [0.03, 0.76]], 10), STEEL), part(rod(0.03, 0.03, 1.1, 6), STEEL, { at: [0, 1.25, 0] }),
    part(rod(0.115, 0.1, 0.17, 10), burning([1, 0.16, 0.02], 0.62), { at: [0, 2.03, 0] }), part(rod(0.1, 0.09, 0.14, 10), burning([1, 0.34, 0.07], 1.0), { at: [0, 1.875, 0] }), ...[0, 1, 2, 3, 4, 5].map((k) => part(box(0.008, 0.32, 0.008), DARK, { at: [Math.cos(k * 1.047) * 0.125, 1.96, Math.sin(k * 1.047) * 0.125] })), part(rod(0.1, 0.13, 0.05, 10), DARK, { at: [0, 1.79, 0] }),
    part(lathe([[0.42, 2.16], [0.4, 2.2], [0.08, 2.29], [0, 2.3]], 12), STEEL), part(lathe([[0.3, 2.245], [0.08, 2.32], [0, 2.33]], 8), SNOW), part(rod(0.02, 0.02, 0.1, 4), STEEL, { at: [0, 2.13, 0] }),
  ])
}

const RED: Colour = [0.4, 0.018, 0.015]
function shelter(): THREE.BufferGeometry {
  const lit = burning([0.86, 0.93, 1], 0.42)
  // The poster is a landscape of plain shapes: a sky, a moon, two hills and a street.
  const poster = [1, -1].flatMap((s) => {
    const x = 2.1 + s * 0.076, on = (w: number, h: number, z: number, y: number, colour: Colour, burn: number, out: number): THREE.BufferGeometry => part(box(0.004, h, w), burning(colour, burn), { at: [x + s * out, y, z] })
    return [
      on(1.08, 1.6, 0.08, 1.28, [0.86, 0.93, 1], 0.42, 0), on(0.98, 1.0, 0.08, 1.53, [0.05, 0.16, 0.42], 0.55, 0.004), on(0.98, 0.42, 0.08, 0.83, [0.75, 0.16, 0.05], 0.5, 0.004),
      part(new THREE.CircleGeometry(0.17, 14), burning([1, 0.8, 0.42], 0.75), { at: [x + s * 0.009, 1.72, 0.3], turn: [0, (s * Math.PI) / 2, 0] }),
      part(new THREE.CircleGeometry(0.46, 14, 0, Math.PI), burning([0.02, 0.07, 0.16], 0.5), { at: [x + s * 0.01, 1.04, -0.02], turn: [0, (s * Math.PI) / 2, 0] }),
    ]
  })
  return weld([
    ...[-2.1, -0.7, 0.7].map((x) => part(box(0.07, 2.4, 0.07), RED, { at: [x, 1.2, -0.62] })), part(box(0.07, 2.4, 0.07), RED, { at: [-2.1, 1.2, 0.5] }),
    part(box(4.6, 0.09, 1.75), [0.1, 0.105, 0.11], { at: [0, 2.46, 0.02] }), part(box(4.64, 0.2, 0.04), RED, { at: [0, 2.45, 0.9] }), part(lying(4.5, 1.7, 2.55, 0.02), SNOW),
    ...[-2.31, 2.31].map((x) => part(box(0.04, 0.2, 1.78), RED, { at: [x, 2.45, 0.02] })),
    part(box(3.9, 0.03, 0.1), burning([0.9, 0.95, 1], 0.9), { at: [0, 2.4, 0.1] }), part(box(4.2, 0.05, 0.05), DARK, { at: [0, 0.32, -0.62] }), part(box(4.2, 0.05, 0.05), DARK, { at: [0, 2.1, -0.62] }),
    ...[-0.08, 0.08, 0.22].map((z) => part(box(2.3, 0.035, 0.115), WOOD, { at: [-0.55, 0.47, -0.42 + z] })), ...[-1.45, 0.35].map((x) => part(box(0.05, 0.46, 0.34), DARK, { at: [x, 0.23, -0.34] })),
    part(box(0.14, 1.9, 1.24), DARK, { at: [2.1, 1.26, 0.08] }), part(box(0.1, 0.32, 1.0), DARK, { at: [2.1, 0.16, 0.08] }), ...poster,
    // Lines and times, on the glass.
    part(box(0.62, 0.86, 0.02), lit, { at: [1.36, 1.5, -0.585] }), ...[0.2, 0.06, -0.08, -0.22].map((y, i) => part(box(0.48, 0.028, 0.004), burning([[0.7, 0.05, 0.04], [0.04, 0.2, 0.6], [0.05, 0.4, 0.15], [0.7, 0.4, 0.03]][i] as unknown as Colour, 0.4), { at: [1.36, 1.5 + y, -0.572] })),
  ])
}
function shelterGlass(): THREE.BufferGeometry {
  const pane: Colour = [0.1, 0.13, 0.145]
  return weld([
    ...[-1.4, 0, 1.4].map((x) => part(new THREE.PlaneGeometry(1.3, 1.74), pane, { at: [x, 1.21, -0.62] })), part(new THREE.PlaneGeometry(1.04, 1.74), pane, { at: [-2.1, 1.21, -0.06], turn: [0, Math.PI / 2, 0] }),
  ])
}
function busPole(): THREE.BufferGeometry {
  const blue: Colour = [0.015, 0.09, 0.34]
  return weld([
    part(rod(0.032, 0.032, 2.75, 7), [0.28, 0.29, 0.3], { at: [0, 1.37, 0] }), part(box(0.46, 0.6, 0.035), RED, { at: [0, 2.42, 0] }),
    ...[1, -1].flatMap((s) => [
      part(box(0.36, 0.3, 0.004), WHITE, { at: [0, 2.47, s * 0.02] }), part(box(0.26, 0.17, 0.004), blue, { at: [0, 2.49, s * 0.024] }), part(box(0.22, 0.075, 0.004), WHITE, { at: [0, 2.515, s * 0.028] }),
      ...[-0.08, 0.08].map((x) => part(new THREE.CircleGeometry(0.03, 8), BLACK, { at: [x, 2.4, s * 0.029], turn: [0, s > 0 ? 0 : Math.PI, 0] })),
    ]),
    part(box(0.34, 0.5, 0.05), [0.3, 0.31, 0.32], { at: [0, 1.45, 0.05] }), part(box(0.28, 0.43, 0.004), WHITE, { at: [0, 1.45, 0.078] }), part(box(0.24, 0.05, 0.004), RED, { at: [0, 1.61, 0.081] }),
  ])
}

/** Middle of the housings that look at the traffic: over the lanes, and by the kerb. */
const MAST_HEADS: readonly V3[] = [[-3.7, 5.35, 0.12], [-0.02, 2.95, 0.2]], POST_HEADS: readonly V3[] = [[0.02, 2.95, 0.2]]
/** Column with its arm over the lanes, or the lower one across the way; both say something to those on foot. */
function signalMast(arm: boolean): THREE.BufferGeometry {
  const heads = (arm ? MAST_HEADS : POST_HEADS).flatMap(([x, y, z]) => [
    part(box(0.27, 0.9, 0.17), LIGHT_GREEN, { at: [x, y, z] }), part(box(0.07, 0.07, 0.2), DARK, { at: [x, y - 0.2, z - 0.15] }),
    ...[0.29, 0, -0.29].flatMap((dy) => [
      part(new THREE.CircleGeometry(0.105, 10), [0.012, 0.014, 0.014], { at: [x, y + dy, z + 0.088] }),
      part(new THREE.CylinderGeometry(0.125, 0.125, 0.17, 8, 1, true, Math.PI * 0.4, Math.PI * 1.2), LIGHT_GREEN, { at: [x, y + dy + 0.005, z + 0.165], turn: [Math.PI / 2, 0, 0] }),
    ]),
  ])
  const s = arm ? -1 : 1, iron: Colour = [0.045, 0.06, 0.05]
  return weld([
    ...heads, part(box(0.16, 0.5, 0.24), LIGHT_GREEN, { at: [s * 0.13, 2.355, 0] }),
    ...[2.47, 2.24].map((y) => part(new THREE.CircleGeometry(0.085, 10), [0.012, 0.014, 0.014], { at: [s * 0.212, y, 0], turn: [0, (s * Math.PI) / 2, 0] })),
    part(rod(0.15, 0.17, 0.22, 8), iron, { at: [0, 0.11, 0] }), part(box(0.15, 0.24, 0.1), [0.55, 0.36, 0.03], { at: [s * 0.1, 1.1, 0] }),
    ...(arm
      ? [part(rod(0.055, 0.085, 4.9, 8), iron, { at: [0, 2.45, 0] }), ...([[[0, 4.85, 0], [-0.28, 5.35, 0]], [[-0.28, 5.35, 0], [-1.1, 5.72, 0]], [[-1.1, 5.72, 0], [-3.72, 5.95, 0]]] as [V3, V3][]).map(([a, b]) => part(bar(a, b, 0.05, 6), iron))]
      : [part(rod(0.05, 0.06, 3.5, 8), iron, { at: [0, 1.75, 0] })]),
  ])
}
function crossingSign(): THREE.BufferGeometry {
  const y = 2.45, z = 0.03, walker = (w: number, h: number, x: number, dy: number, turn = 0): THREE.BufferGeometry => part(box(w, h, 0.003), BLACK, { at: [x, y + dy, z + 0.02], turn: [0, 0, turn] })
  return weld([
    part(rod(0.03, 0.03, 2.75, 7), [0.3, 0.31, 0.32], { at: [0, 1.37, 0] }), part(box(0.6, 0.6, 0.025), [0.32, 0.33, 0.34], { at: [0, y, z] }),
    part(box(0.57, 0.57, 0.004), [0.012, 0.1, 0.42], { at: [0, y, z + 0.0145] }), part(sheet([[-0.25, y - 0.2, z + 0.018], [0.25, y - 0.2, z + 0.018], [0, y + 0.235, z + 0.018]]), WHITE),
    part(new THREE.CircleGeometry(0.024, 8), BLACK, { at: [0.01, y + 0.09, z + 0.02] }), walker(0.034, 0.11, 0, 0.01, 0.1), walker(0.024, 0.11, 0.035, -0.09, 0.45), walker(0.024, 0.11, -0.035, -0.09, -0.4), walker(0.018, 0.09, 0.04, 0.015, 0.8),
    ...[-0.13, -0.045, 0.045, 0.13].map((x) => walker(0.045, 0.02, x, -0.165)),
  ])
}
function bollard(): THREE.BufferGeometry {
  return weld([
    part(lathe([[0.075, 0], [0.075, 0.05], [0.05, 0.08], [0.047, 0.78], [0.06, 0.8], [0.06, 0.86], [0.035, 0.92], [0, 0.94]], 8), [0.04, 0.042, 0.045]), part(rod(0.05, 0.05, 0.05, 8), [0.4, 0.4, 0.4], { at: [0, 0.7, 0] }),
  ])
}
/** The black drum of the Gran Vía. */
function litterBin(): THREE.BufferGeometry {
  return weld([
    part(lathe([[0.2, 0], [0.24, 0.03], [0.25, 0.8], [0.27, 0.82], [0.27, 0.88], [0.17, 0.88], [0.15, 0.7], [0, 0.7]], 12), [0.02, 0.022, 0.023]), part(rod(0.255, 0.255, 0.03, 12), [0.2, 0.2, 0.2], { at: [0, 0.62, 0] }),
  ])
}
/** Slats painted oxblood on iron legs, as in the squares of the centre. */
function bench(): THREE.BufferGeometry {
  const slat: Colour = [0.2, 0.035, 0.022]
  return weld([
    ...[0, 1, 2, 3].map((i) => part(box(1.8, 0.03, 0.09), slat, { at: [0, 0.44, 0.2 - i * 0.115] })), ...[0, 1, 2, 3].map((i) => part(box(1.8, 0.085, 0.026), slat, { at: [0, 0.54 + i * 0.105, -0.24 - i * 0.028], turn: [-0.26, 0, 0] })),
    ...[-0.84, 0.84].flatMap((x) => [
      part(bar([x, 0, 0.24], [x, 0.66, 0.2], 0.022), slat), part(bar([x, 0, -0.27], [x, 0.44, -0.2], 0.022), slat), part(bar([x, 0.42, -0.2], [x, 0.92, -0.345], 0.022), slat),
      part(box(0.05, 0.03, 0.5), slat, { at: [x, 0.67, -0.03] }), part(box(0.035, 0.04, 0.42), DARK, { at: [x, 0.41, 0] }),
    ]),
  ])
}
function bicycle(paint: Colour | Paint, basket: boolean): THREE.BufferGeometry {
  const wheel = (z: number): THREE.BufferGeometry[] => [
    part(new THREE.TorusGeometry(0.325, 0.02, 4, 16), BLACK, { at: [0, 0.345, z], turn: [0, Math.PI / 2, 0] }),
    ...[0, 1.05, 2.1].map((a) => part(box(0.004, 0.63, 0.006), STEEL, { at: [0, 0.345, z], turn: [a, 0, 0] })),
  ]
  const tubes: [V3, V3][] = [[[0, 0.3, -0.06], [0, 0.82, -0.2]], [[0, 0.3, -0.06], [0, 0.78, 0.36]], [[0, 0.76, -0.18], [0, 0.84, 0.34]], [[0, 0.3, -0.06], [0, 0.345, -0.52]], [[0, 0.76, -0.18], [0, 0.345, -0.52]], [[0, 0.92, 0.32], [0, 0.345, 0.52]]]
  return weld([
    ...wheel(-0.52), ...wheel(0.52), ...tubes.map(([a, b]) => part(bar(a, b, 0.017, 4), paint)),
    part(box(0.13, 0.05, 0.25), BLACK, { at: [0, 0.9, -0.22] }), part(bar([-0.27, 1.0, 0.24], [0.27, 1.0, 0.24], 0.014), DARK), part(bar([0, 0.9, 0.32], [0, 1.0, 0.26], 0.014), STEEL),
    part(rod(0.09, 0.09, 0.014, 9), DARK, { at: [0.035, 0.3, -0.06], turn: [0, 0, Math.PI / 2] }), ...[-1, 1].map((s) => part(box(0.1, 0.02, 0.07), DARK, { at: [s * 0.1, 0.3 + s * 0.15, -0.06] })),
    ...(basket ? [part(box(0.32, 0.22, 0.26), [0.09, 0.09, 0.095], { at: [0, 0.98, 0.5] })] : []),
  ])
}
/** Three hoops and two bicycles chained to them. */
function cycleRack(): THREE.BufferGeometry {
  return weld([
    ...[-0.8, 0, 0.8].flatMap((x) => ([[[x, 0, -0.36], [x, 0.7, -0.36]], [[x, 0.7, -0.36], [x, 0.8, -0.24]], [[x, 0.8, -0.24], [x, 0.8, 0.24]], [[x, 0.8, 0.24], [x, 0.7, 0.36]], [[x, 0.7, 0.36], [x, 0, 0.36]]] as [V3, V3][]).map(([a, b]) => part(bar(a, b, 0.024, 5), STEEL))),
    again(bicycle(own(), true), -0.68, 0.05, 0.05), again(bicycle([0.05, 0.12, 0.16], false), 0.13, -0.08, Math.PI - 0.06),
  ])
}
/** The scooter half the city goes to work on, leaning on its stand. */
function motorcycle(): THREE.BufferGeometry {
  const wheel = (z: number): THREE.BufferGeometry[] => [
    part(new THREE.TorusGeometry(0.19, 0.062, 5, 14), BLACK, { at: [0, 0.25, z], turn: [0, Math.PI / 2, 0] }), part(rod(0.14, 0.14, 0.05, 8), STEEL, { at: [0, 0.25, z], turn: [0, 0, Math.PI / 2] }),
  ]
  const machine = weld([
    ...wheel(-0.6), ...wheel(0.66),
    part(profile([[-0.86, 0.6], [-0.9, 0.78], [-0.2, 0.74], [-0.02, 0.62], [0.06, 0.36], [0.4, 0.33], [0.42, 0.25], [-0.3, 0.24], [-0.42, 0.46]], 0.36, 0.05), own()),
    part(profile([[0.36, 0.32], [0.46, 0.28], [0.56, 0.62], [0.43, 0.98], [0.33, 1.0], [0.42, 0.62]], 0.4, 0.06), own()), part(profile([[0.46, 0.56], [0.62, 0.62], [0.66, 0.74], [0.5, 0.92], [0.42, 0.9]], 0.24, 0.05), own(0.92)),
    part(box(0.17, 0.09, 0.02), [0.5, 0.52, 0.54], { at: [0, 0.76, 0.672], turn: [-0.42, 0, 0] }), part(box(0.2, 0.1, 0.03), BLACK, { at: [0, 0.45, 0.555], turn: [0.2, 0, 0] }),
    ...[-1, 1].map((s) => part(box(0.05, 0.05, 0.03), [0.5, 0.2, 0.02], { at: [s * 0.16, 0.74, 0.575] })),
    part(profile([[-0.8, 0.79], [-0.12, 0.75], [-0.06, 0.8], [-0.34, 0.85], [-0.5, 0.9], [-0.82, 0.88]], 0.29, 0.03), BLACK),
    part(profile([[0.46, 0.44], [0.62, 0.52], [0.82, 0.48], [0.9, 0.36], [0.82, 0.4], [0.62, 0.46]], 0.15, 0.015), own(0.9)),
    ...[-0.075, 0.075].map((x) => part(bar([x, 0.27, 0.66], [x, 0.7, 0.48], 0.022), STEEL)),
    part(bar([-0.33, 1.03, 0.26], [0.33, 1.03, 0.26], 0.02, 5), BLACK), part(box(0.24, 0.13, 0.1), own(), { at: [0, 1.0, 0.36], turn: [-0.35, 0, 0] }),
    part(sheet(quad([-0.17, 1.0, 0.41], [0.17, 1.0, 0.41], [0.12, 1.24, 0.29], [-0.12, 1.24, 0.29])), [0.09, 0.1, 0.11]),
    ...[-1, 1].flatMap((s) => [part(bar([s * 0.24, 1.04, 0.28], [s * 0.3, 1.2, 0.24], 0.008, 3), BLACK), part(box(0.12, 0.075, 0.02), BLACK, { at: [s * 0.32, 1.22, 0.23] })]),
    part(box(0.24, 0.07, 0.04), [0.3, 0.012, 0.01], { at: [0, 0.71, -0.915] }), part(box(0.2, 0.16, 0.012), WHITE, { at: [0, 0.5, -0.9], turn: [0.25, 0, 0] }),
    part(rod(0.05, 0.05, 0.5, 7), DARK, { at: [-0.2, 0.32, -0.62], turn: [1.45, 0, 0] }), part(box(0.38, 0.3, 0.36), own(0.85), { at: [0, 1.07, -0.86] }), part(box(0.39, 0.025, 0.37), BLACK, { at: [0, 1.05, -0.86] }),
  ])
  const matrix = new THREE.Matrix4().makeRotationZ(0.13)
  return weld([machine.applyMatrix4(matrix), part(bar([0.05, 0.27, 0], [0.27, 0, 0.03], 0.014), DARK)])
}
function container(): THREE.BufferGeometry {
  return weld([
    part(profile([[-0.5, 0.14], [-0.56, 1.2], [-0.4, 1.42], [0.4, 1.42], [0.6, 1.12], [0.5, 0.14]], 1.8, 0.05), own()),
    part(box(1.84, 0.06, 1.16), own(0.55), { at: [0, 1.17, 0.02] }), part(box(1.2, 0.24, 0.03), BLACK, { at: [0, 1.29, 0.51], turn: [-0.6, 0, 0] }), part(box(0.5, 0.36, 0.012), WHITE, { at: [0, 0.72, 0.565], turn: [0.09, 0, 0] }),
    part(box(1.6, 0.14, 0.9), DARK, { at: [0, 0.07, 0] }), ...[-0.94, 0.94].map((x) => part(box(0.07, 0.12, 0.3), DARK, { at: [x, 0.98, 0] })), part(box(1.5, 0.05, 0.05), own(0.5), { at: [0, 0.32, 0.56] }),
  ])
}
/** Green iron, its shutters open: the evening's papers and a lamp over them. */
function newsStand(): THREE.BufferGeometry {
  const green: Colour = [0.016, 0.055, 0.035], covers: Colour[] = [[0.42, 0.05, 0.04], [0.05, 0.12, 0.3], [0.5, 0.42, 0.24], [0.5, 0.5, 0.48], [0.08, 0.2, 0.13], [0.34, 0.16, 0.12], [0.06, 0.065, 0.08]]
  /** A cover: its colour, the band of its masthead and somebody's picture. */
  const rack = (x: number, y: number, z: number, turn: number, k: number): THREE.BufferGeometry => {
    const at = { at: [x, y, z], turn: [-0.12, turn, 0] } as const, w = 0.1 + (k % 3) * 0.006
    return weld([
      part(sheet(quad([-w, -0.14, 0], [w, -0.14, 0], [w, 0.14, 0], [-w, 0.14, 0])), burning(covers[k % 7]!, 0.09), at),
      part(sheet(quad([-w * 0.85, 0.075, 0.004], [w * 0.85, 0.075, 0.004], [w * 0.85, 0.12, 0.004], [-w * 0.85, 0.12, 0.004])), burning(covers[(k + 3) % 7]!, 0.12), at),
      part(sheet(quad([-w * 0.6, -0.12, 0.004], [w * (0.1 + (k % 4) * 0.2), -0.12, 0.004], [w * 0.5, 0.04, 0.004], [-w * 0.4, 0.05, 0.004])), burning(covers[(k * 2 + 5) % 7]!, 0.08), at),
    ])
  }
  return weld([
    part(box(3, 0.95, 1.9), green, { at: [0, 0.475, 0] }), part(box(3, 0.4, 1.9), green, { at: [0, 2.35, 0] }), part(box(2.9, 1.3, 0.06), green, { at: [0, 1.5, -0.9] }),
    ...[-1.45, 1.45].flatMap((x) => [part(box(0.1, 1.3, 1.9), green, { at: [x, 1.5, 0] })]), part(box(3.5, 0.08, 2.7), [0.025, 0.08, 0.05], { at: [0, 2.58, 0.14] }), part(box(3.1, 0.14, 2.2), green, { at: [0, 2.68, 0] }), part(lying(3.0, 2.1, 2.795), SNOW),
    part(box(2.8, 1.25, 0.03), burning([0.9, 0.66, 0.38], 0.2), { at: [0, 1.52, -0.82] }), part(box(2.6, 0.04, 0.14), burning([1, 0.82, 0.55], 1.2), { at: [0, 2.13, 0.6] }), part(box(2.9, 0.05, 0.5), [0.2, 0.12, 0.06], { at: [0, 0.97, 0.9] }),
    ...Array.from({ length: 20 }, (_, k) => rack(-1.17 + (k % 10) * 0.26, 1.32 + Math.floor(k / 10) * 0.42, -0.72, 0, k * 3 + Math.floor(k / 10))),
    ...Array.from({ length: 9 }, (_, k) => rack(-1.1 + k * 0.275, 1.13, 0.86, 0, k * 5 + 1)), ...Array.from({ length: 20 }, (_, k) => rack(-1.17 + (k % 10) * 0.26, 0.74 - Math.floor(k / 10) * 0.36, 0.975, 0, k * 4 + 2)),
    ...[-1, 1].flatMap((s) => Array.from({ length: 8 }, (_, k) => rack(s * 1.52, 1.75 - Math.floor(k / 4) * 0.4, -0.45 + (k % 4) * 0.3, (s * Math.PI) / 2, k + 3))),
  ])
}
/** Corten and earth, and the trunk of a clipped orange tree. */
function planter(): THREE.BufferGeometry {
  const tub = new THREE.CylinderGeometry(0.6, 0.5, 0.72, 4, 1, true).rotateY(Math.PI / 4)
  return weld([
    part(tub, [0.075, 0.072, 0.07], { at: [0, 0.38, 0] }), ...[[0, 0.41, 0.88, 0.07], [0, -0.41, 0.88, 0.07], [0.41, 0, 0.07, 0.75], [-0.41, 0, 0.07, 0.75]].map(([x, z, w, d]) => part(box(w!, 0.06, d!), [0.09, 0.087, 0.084], { at: [x!, 0.75, z!] })),
    part(box(0.78, 0.02, 0.78), [0.05, 0.035, 0.025], { at: [0, 0.69, 0] }), part(rod(0.03, 0.04, 0.95, 6), [0.1, 0.075, 0.055], { at: [0, 1.15, 0] }),
    ...[0, 2.1, 4.2].map((a) => part(bar([0, 1.5, 0], [Math.cos(a) * 0.28, 1.85, Math.sin(a) * 0.28], 0.016), [0.1, 0.075, 0.055])),
  ])
}
/** Cards of the leaves `street.ts` paints, set round a ball: the first column is the orange tree. */
function orangeCrown(): THREE.BufferGeometry {
  const random = seeded(61), position: number[] = [], out: number[] = [], cell: number[] = [], card: number[] = []
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), COUNT = 30
  for (let i = 0; i < COUNT; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / COUNT, r = Math.sqrt(1 - y * y), a = i * 2.39996, size = 0.52 + random() * 0.2, tone = random(), row = random() < 0.5 ? 0 : 0.5
    q.setFromEuler(new THREE.Euler((random() - 0.5) * 1.6, random() * 6.28, (random() - 0.5) * 1.6))
    for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]] as const) {
      p.set((cx * size) / 2, (cy * size) / 2, 0).applyQuaternion(q)
      position.push(Math.cos(a) * r * 0.42 + p.x, 1.95 + y * 0.4 + p.y, Math.sin(a) * r * 0.42 + p.z)
      out.push(Math.cos(a) * r, y, Math.sin(a) * r)
      cell.push((0.5 + cx * 0.49) / 4, row + 0.25 + cy * 0.245)
      card.push(tone, 0)
    }
  }
  const geometry = new THREE.BufferGeometry()
  for (const [name, values, size] of [['position', position, 3], ['aOut', out, 3], ['aCell', cell, 2], ['aCard', card, 2]] as const) geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size))
  return geometry
}
function airConditioner(): THREE.BufferGeometry {
  const shell: Colour = [0.46, 0.455, 0.43]
  return weld([
    part(box(0.8, 0.54, 0.29), shell, { at: [0, 0.27, 0.23] }), part(new THREE.CircleGeometry(0.215, 14), BLACK, { at: [-0.13, 0.27, 0.377] }), part(new THREE.RingGeometry(0.205, 0.235, 14), [0.3, 0.3, 0.29], { at: [-0.13, 0.27, 0.379] }),
    ...[0, 1.05, 2.1].map((a) => part(box(0.42, 0.014, 0.004), [0.16, 0.16, 0.16], { at: [-0.13, 0.27, 0.382], turn: [0, 0, a] })), part(box(0.16, 0.44, 0.006), [0.36, 0.355, 0.34], { at: [0.29, 0.27, 0.376] }),
    ...[-0.28, 0.28].map((x) => part(box(0.03, 0.04, 0.4), [0.25, 0.25, 0.25], { at: [x, -0.02, 0.2] })), part(bar([0.42, 0.12, 0.2], [0.5, 0.75, 0.02], 0.018), [0.5, 0.5, 0.47]),
  ])
}
