/** The three stops inside the city, as they stand: a platform between the tracks, its shelter, its machine, and those who wait. */
import * as THREE from 'three'
import type { ExtraHost } from './extra'
import { MAP_MIN, MAP_SIZE } from './format'
import { box, type Colour, handOver, type Paint, part, rod, seeded, weld } from './shape'
import { spill } from './spill'
import type { Line, TrackSpot } from './tramLine'
import { acrossStop, PLATFORM, type Stop } from './tramWay'

const LIME: Colour = [0.33, 0.48, 0.022], STEEL: Colour = [0.17, 0.175, 0.18], PALE: Colour = [0.33, 0.34, 0.34], DARK: Colour = [0.03, 0.032, 0.036]
const TEAL: Colour = [0.045, 0.16, 0.155], SLATE: Colour = [0.12, 0.135, 0.165], STONE: Colour = [0.36, 0.34, 0.31], AMBER: Paint = { colour: [1.0, 0.36, 0.02], burn: 0.9 }
const TUBE: Paint = { colour: [0.88, 1.0, 0.94], burn: 1.15 }, SCREEN: Paint = { colour: [0.30, 0.62, 0.85], burn: 0.45 }, SHEET: Paint = { colour: [0.72, 0.77, 0.75], burn: 0.17 }, PRINT: Paint = { colour: [0.16, 0.18, 0.20], burn: 0.03 }
/** Painted steel, not a lamp: darker than the trams' own green. */
const FRAME: Colour = [0.20, 0.31, 0.018]

/** Solids of one stop: x to its left, z along it as the outbound goes, from the top of the platform. */
class Yard {
  readonly parts: THREE.BufferGeometry[] = []
  box(paint: Colour | Paint, [x, y, z]: readonly [number, number, number], [w, h, d]: readonly [number, number, number], turn?: readonly [number, number, number]): void {
    this.parts.push(part(box(w, h, d), paint, { at: [x, y, z], ...(turn && { turn }) }))
  }
  post(paint: Colour | Paint, x: number, z: number, height: number, r = 0.06, sides = 8): void { this.parts.push(part(rod(r, r, height, sides), paint, { at: [x, height / 2, z] })) }
  bench(x: number, z: number, way = 0): void {
    const [w, d] = way ? [1.7, 0.46] : [0.46, 1.7]
    this.box(STONE, [x, 0.44, z], [w, 0.09, d])
    for (const e of [-0.6, 0.6]) this.box(STONE, [x + (way ? e : 0), 0.2, z + (way ? 0 : e)], [way ? 0.14 : 0.36, 0.42, way ? 0.36 : 0.14])
  }
  /** The ticket machine, facing `side`. */
  machine(x: number, z: number, side: 1 | -1): void {
    this.box(PALE, [x, 0.92, z], [0.5, 1.84, 0.86])
    this.box(LIME, [x, 1.74, z], [0.52, 0.2, 0.88])
    const face = x + side * 0.255
    this.box(SCREEN, [face, 1.36, z + 0.12], [0.012, 0.28, 0.4])
    this.box(DARK, [face, 1.38, z - 0.26], [0.014, 0.36, 0.18])
    this.box({ colour: [0.2, 0.9, 0.3], burn: 0.7 }, [face + side * 0.006, 1.46, z - 0.26], [0.012, 0.03, 0.1])
    this.box(DARK, [face, 0.72, z], [0.014, 0.2, 0.5])
  }
  /** A board of amber dots, hung from the roof: two lines on each face, too small to be read. */
  board(x: number, y: number, z: number): void {
    this.box(DARK, [x, y, z], [1.0, 0.3, 0.14])
    for (const face of [-0.075, 0.075]) for (const [row, words] of [[0.065, [0.12, 0.3, 0.16]], [-0.065, [0.22, 0.1, 0.24]]] as const) {
      let at = -0.42
      for (const long of words) { this.box(AMBER, [x + at + long / 2, y + row, z + face], [long, 0.055, 0.01]); at += long + 0.06 }
    }
  }
  /** What a passenger reads, behind glass: a heading, the line with its stops, and columns of print. Faces `side`. */
  sheet(x: number, y: number, z: number, high: number, wide: number, side: number): void {
    const lies = x + side * 0.006
    this.box(DARK, [x - side * 0.004, y, z], [0.008, high + 0.07, wide + 0.07])
    this.box(SHEET, [x, y, z], [0.012, high, wide])
    this.box({ colour: LIME, burn: 0.1 }, [lies, y + high * 0.44, z], [0.008, high * 0.12, wide])
    this.box({ colour: LIME, burn: 0.1 }, [lies, y + high * 0.22, z], [0.008, 0.014, wide * 0.84])
    for (let i = -3; i <= 3; i += 1) this.box(PRINT, [lies, y + high * 0.22, z + i * wide * 0.13], [0.012, 0.028, 0.028])
    for (let row = 0; row < 6; row += 1) for (const [column, long] of [[-0.24, 0.34 - 0.05 * (row % 3)], [0.22, 0.38 - 0.07 * ((row + 1) % 3)]] as const) this.box(PRINT, [lies, y + high * (0.08 - row * 0.085), z + wide * column], [0.008, high * 0.022, wide * long])
  }
  bin(x: number, z: number): void { this.parts.push(part(rod(0.2, 0.17, 0.8, 10), STEEL, { at: [x, 0.42, z] }), part(rod(0.205, 0.205, 0.06, 10), LIME, { at: [x, 0.78, z] })) }
  /** A square frame of lime tubes standing across the platform, or along it. */
  portal(x: number, z: number, wide: number, height: number, thick: number, along = false): void {
    for (const e of [-wide / 2, wide / 2]) this.box(FRAME, [x + (along ? 0 : e), height / 2, z + (along ? e : 0)], [thick, height, thick])
    this.box(FRAME, [x, height - thick / 2, z], [along ? thick : wide + thick, thick, along ? wide + thick : thick])
  }
  /** The rail beside a ramp. */
  railing(x: number, z0: number, z1: number, drop: number): void {
    const n = 4
    for (let i = 0; i <= n; i += 1) { const t = i / n; this.box(STEEL, [x, 0.5 - drop * t, z0 + (z1 - z0) * t], [0.045, 1.0, 0.045]) }
    const tilt = Math.atan2(drop, z1 - z0)
    for (const y of [1.0, 0.55]) this.box(STEEL, [x, y - drop / 2, (z0 + z1) / 2], [0.05, 0.045, Math.abs(z1 - z0)], [z1 > z0 ? tilt : tilt + Math.PI, 0, 0])
  }
}

/** Juan Carlos I: one long roof of glass between ribs, over a green kiosk. */
function juanCarlos(yard: Yard, half: number): void {
  const wide = half * 2 + 0.1, long = 15
  for (const x of [-half * 0.62, half * 0.62]) yard.box(STEEL, [x, 2.9, 0], [0.1, 0.16, long])
  for (let i = 0; i <= 14; i += 1) yard.box(STEEL, [0, 3.02, -long / 2 + (i * long) / 14], [wide, 0.07, 0.06])
  yard.box({ colour: [0.42, 0.56, 0.5], burn: 0.16 }, [0, 3.07, 0], [wide, 0.025, long])
  yard.box(TUBE, [0, 2.93, -4.6], [0.09, 0.03, 4.4])
  yard.box(TUBE, [0, 2.93, 4.6], [0.09, 0.03, 4.4])
  for (const z of [-5.6, 5.6]) yard.parts.push(part(rod(0.09, 0.11, 2.95, 10), PALE, { at: [0, 1.47, z], turn: [z > 0 ? 0.07 : -0.07, 0, 0] }))
  const deep = Math.min(0.9, half * 0.75)
  yard.box(SLATE, [0, 1.22, 0], [deep, 2.44, 2.9])
  yard.box({ colour: LIME, burn: 0.35 }, [0, 2.36, 0], [deep + 0.06, 0.36, 2.96])
  for (const side of [-1, 1] as const) {
    const face = side * (deep / 2 + 0.006)
    yard.box(TEAL, [face, 1.08, 0.98 * side], [0.012, 2.1, 0.9])
    yard.sheet(face, 1.42, 0.02, 0.86, 0.78, side)
    yard.box(PALE, [face, 1.0, -0.98 * side], [0.02, 1.86, 0.86])
    yard.box(SCREEN, [face + side * 0.012, 1.42, -0.98 * side], [0.012, 0.26, 0.4])
    yard.box(DARK, [face + side * 0.012, 0.8, -0.98 * side], [0.012, 0.18, 0.5])
  }
  yard.box(STONE, [0, 0.85, 2.0], [deep * 0.8, 1.7, 0.9])
  yard.bench(0, -4.1)
  yard.bench(0, 4.3)
  yard.board(0, 2.62, -2.7)
  yard.board(0, 2.62, 2.75)
  yard.bin(0, 6.9)
}

/** Plaza Circular: a thin grey roof held by a lime frame, over a wall of dark glass. */
function plazaCircular(yard: Yard, half: number): void {
  const wide = Math.min(2.9, half * 2 - 0.2)
  yard.box(STEEL, [0, 2.86, 0], [wide, 0.12, 13])
  yard.box(DARK, [0, 2.95, 0], [wide - 0.3, 0.06, 12.7])
  for (const x of [-wide * 0.3, wide * 0.3]) yard.box(TUBE, [x, 2.79, 0], [0.07, 0.025, 11.6])
  for (const z of [-4.4, 4.4]) yard.portal(0, z, wide - 0.5, 3.3, 0.14)
  for (const z of [-2.7, 1.1]) {
    yard.box({ colour: [0.02, 0.055, 0.075], burn: 0.05 }, [0, 1.3, z], [0.09, 2.2, 2.4])
    for (const side of [-1, 1]) yard.sheet(side * 0.054, 1.5, z, 1.0, 0.72, side)
    for (const e of [-1.22, 1.22]) yard.post(STEEL, 0, z + e, 2.8, 0.045)
  }
  yard.machine(-0.1, 3.3, 1)
  yard.bench(-0.55, -2.7)
  yard.bench(0.55, -2.7)
  yard.bench(0.55, 1.1)
  yard.bench(-0.55, 1.1)
  yard.board(0, 2.55, -6.0)
  yard.board(0, 2.55, 6.0)
  yard.box(PALE, [0, 1.35, 9.4], [0.26, 2.7, 0.62])
  yard.box({ colour: LIME, burn: 0.3 }, [0, 2.56, 9.4], [0.27, 0.26, 0.63])
  for (const side of [-1, 1]) yard.sheet(side * 0.136, 1.62, 9.4, 0.72, 0.46, side)
  yard.bin(0, -7.4)
  yard.bin(0, 7.5)
}

/** Marina Española: a platform to each track, joined in the middle, under two tall lime frames. */
function marina(yard: Yard, half: number): void {
  for (const side of [-1, 1] as const) {
    const x = side * (half - 1.75)
    yard.box(STEEL, [x, 2.8, 0], [2.2, 0.12, 10])
    yard.box(TUBE, [x, 2.73, 0], [0.08, 0.025, 9.2])
    for (const z of [-4.3, 0, 4.3]) yard.post(STEEL, x - side * 0.8, z, 2.78, 0.06)
    yard.box(FRAME, [x - side * 0.8, 1.2, 2.1], [0.12, 2.2, 2.6])
    for (const face of [-1, 1]) yard.sheet(x - side * 0.8 + face * 0.066, 1.5, 2.1, 0.95, 0.7, face)
    yard.machine(x - side * 0.7, -2.2, side)
    yard.bench(x - side * 0.35, 1.7)
    yard.board(x, 2.5, -5.4)
    yard.bin(x - side * 0.6, -6.2)
    yard.box(PALE, [x, 1.35, 8.6 * side], [0.24, 2.7, 0.56])
    yard.box({ colour: LIME, burn: 0.3 }, [x, 2.56, 8.6 * side], [0.25, 0.26, 0.57])
  }
  for (const z of [-7.2, 7.2]) yard.portal(0, z, half * 1.15, 4.7, 0.3)
  for (const z of [-3, 3]) yard.bench(0, z, 1)
}

const BUILD = { 'juan-carlos': juanCarlos, circular: plazaCircular, marina } as const
type People = typeof import('./people')
interface Waiting { x: number; z: number; yaw: number; gaze: number; phone: boolean }

export function buildStops(host: ExtraHost, out: Line, back: Line, stops: readonly Stop[]) {
  const { data, materials } = host, group = new THREE.Group(), random = seeded(77), at: TrackSpot = { x: 0, z: 0, dx: 0, dz: 1, y: 0 }
  const places = stops.map((stop) => {
    const middle = (stop.from + stop.to) / 2, { left, right } = acrossStop(out, back, middle), { dx, dz } = out.at(middle, at)
    const x = (left[0] + right[0]) / 2, z = (left[2] + right[2]) / 2, half = Math.hypot(left[0] - right[0], left[2] - right[2]) / 2, yaw = Math.atan2(dx, dz)
    const yard = new Yard(), flat = (stop.to - stop.from) / 2 - 4.5
    BUILD[stop.name](yard, half)
    if (stop.name !== 'marina') for (const end of [-1, 1]) for (const side of [-1, 1]) yard.railing(side * (half - 0.38), end * (flat + 0.3), end * (flat + 4.2), 0.26)
    const solids = weld(yard.parts)
    solids.computeBoundingSphere()
    const mesh = new THREE.InstancedMesh(handOver(solids), materials.prop, 1)
    mesh.setMatrixAt(0, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, PLATFORM, z))
    mesh.computeBoundingSphere()
    mesh.matrixAutoUpdate = false
    mesh.visible = false
    group.add(mesh)
    /** From the stop's own axes to the city's. */
    const place = (u: number, along: number): [number, number] => [x + dz * u + dx * along, z - dx * u + dz * along]
    // Lit from under its roof; nobody rides over it.
    for (const along of [-5, 0, 5]) spill(data.light, place(0, along), 8, [0.34, 0.39, 0.35])
    for (let along = -flat; along <= flat; along += 0.5) for (let u = 0.3 - half; u <= half - 0.3; u += 0.5) {
      const [px, pz] = place(u, along), i = Math.floor(px - MAP_MIN.x), j = Math.floor(pz - MAP_MIN.z)
      data.mask[j * MAP_SIZE + i] = 1
    }
    const waiting = Array.from({ length: host.small ? 6 : 11 }, (_, i): Waiting => {
      const side = random() < 0.5 ? -1 : 1, along = (i - 5) * 1.9 + (random() - 0.5) * 1.5, u = side * (half - 0.62 - random() * Math.min(0.5, half * 0.2))
      const [px, pz] = place(u, along)
      // Towards the track they wait for, more or less.
      return { x: px, z: pz, yaw: Math.atan2(dz * side, -dx * side) + (random() - 0.5) * 1.3, gaze: (random() - 0.5) * 0.9, phone: random() < 0.4 }
    })
    return { x, z, mesh, waiting }
  })

  // --- Those who wait: fetched with everybody else on foot, the first time somebody comes near ----
  let crowd: { people: People; troupe: InstanceType<People['Troupe']>; cast: ReturnType<People['dress']>[]; pose: Float32Array } | null = null, asked = false
  const fetchPeople = async (): Promise<void> => {
    const [people, { PEOPLE_FRAGMENT, PEOPLE_VERTEX, WEARS }] = await Promise.all([import('./people'), import('./peopleShader')])
    const cast = places.flatMap(({ waiting }) => waiting.map(({ phone }) => {
      const look = people.dress(people.KINDS[Math.floor(random() * 5)]!, random)
      if (phone) look.wears += 2 ** WEARS.phone
      return look
    }))
    const material = new THREE.ShaderMaterial({ uniforms: { ...materials.prop.uniforms }, vertexShader: PEOPLE_VERTEX, fragmentShader: PEOPLE_FRAGMENT, side: THREE.DoubleSide })
    crowd = { people, cast, troupe: new people.Troupe(cast, material), pose: new Float32Array(people.POSE) }
    group.add(crowd.troupe.group)
  }

  let shown = false
  const near = (eye: THREE.Vector3, seconds: number): void => {
    let close = -1
    for (const [i, { x, z, mesh }] of places.entries()) {
      const away = Math.hypot(x - eye.x, z - eye.z, eye.y)
      mesh.visible = away < 620
      if (away < 120) close = i
    }
    if (close >= 0 && !asked) { asked = true; void fetchPeople().catch(() => { asked = false }) }
    if (!crowd || (close < 0 && !shown)) return
    const { people, troupe, cast, pose } = crowd
    troupe.start()
    shown = close >= 0
    if (shown) {
      const { waiting } = places[close]!, first = places.slice(0, close).reduce((sum, one) => sum + one.waiting.length, 0)
      for (const [i, one] of waiting.entries()) {
        const look = cast[first + i]!
        people.stand(pose, look, one.phone ? 'phone' : 'pockets', host.still ? 4 : seconds, one.gaze, 0)
        troupe.add(look, pose, one.x, PLATFORM, one.z, one.yaw, Math.hypot(one.x - eye.x, one.z - eye.z, eye.y - 1))
      }
    }
    troupe.finish()
  }
  return { group, near }
}
