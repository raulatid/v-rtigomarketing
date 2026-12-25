/**
 * The services, on the stage of the Teatro de Romea. The gates and the doors
 * of the façade open, the camera goes through the lobby and down the aisle
 * while the house goes dark, and the curtain rises on the first of them. From
 * the middle of the house the hand looks round the hall, the arrows change the
 * act and a press on it makes it play again. The words are the page's.
 */
import * as THREE from 'three'
import type { Service } from '../../content/types'
import { MAP_MIN, MAP_SIZE } from '../format'
import { Mason } from '../landmarks/mason'
import { raise } from '../landmarks/raise'
import { kinds, Press, programsOf, type Writer, writeShaders } from '../shaders'
import { siteType } from './board'
import { DOORS, doorLeaf, FACADE, FLOOD, gateLeaf, onArch, PORCH, STEPS, through } from './theatreDoors'
import { type Act, cue } from './theatreCue'
import { ARCH, buildHall, OPENING, PELMET } from './theatreHall'
import { buildLobby, WAY_IN } from './theatreLobby'
import { paintPictures, paintRelief } from './theatreRelief'
import { FLOOR, HOUSE_FRAGMENT, HOUSE_VERTEX } from './theatreShader'
import { buildStage, MARK, PLANS, type Stage } from './theatreStage'
import { GATES, type OpenVenue, type Venue } from './venue'

/** Seconds: from the gate to the seat, and all the way out. */
const IN = 3.25, OUT = 1.15
/** The plane where the street stops being drawn: just inside the doors. */
const SILL = DOORS - 0.5
/** Where one slows down in the lobby, before curtains that stay shut, while the house behind them is not ready. */
const LINGER = -4.6
/** Seconds that slowing down takes, and the curtains to part afterwards. */
const EASE = 0.45, PART = 0.5
/** How far down and up the hand may look. Round, all the way. */
const DOWN = 0.62, UP = 1.2
/** Whoever looks round does it from the middle of the stalls, with more in sight than from the seat before the stage. */
const MIDDLE = { y: 2.9, z: -21.4, wide: 62, tall: 74 }
/** Let go nearer than this to the stage, the head goes back to it; farther round, it stays where it was left. */
const CLOSE = 0.24
/** The light left in the house while the show is on. */
const DUSK = 0.15

/** How far back one may sit: against the wall on a desk; on a phone, whose seat is as high as the first balcony, before its rail. */
const LAST = { wide: -11.5, tall: -12.8 }

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

/** One leaf that turns on its hinge. The city's stone has no matrix of its own, so its corners are moved. */
function leaf(material: THREE.Material, hinge: number, d: number, way: 1 | -1, carve: (m: Mason) => void) {
  const mason = new Mason()
  mason.flood = FLOOD
  const { x, z, ux, uz } = FACADE
  mason.at([x, z], [x + ux * 10, z + uz * 10])
  carve(mason)
  const stone = mason.carve(), geometry = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(stone.position.slice(), 3), face = new THREE.BufferAttribute(stone.face.slice(), 4)
  position.setUsage(THREE.DynamicDrawUsage)
  face.setUsage(THREE.DynamicDrawUsage)
  geometry.setAttribute('position', position).setAttribute('aFace', face).setAttribute('aPaint', new THREE.BufferAttribute(stone.paint, 4, true)).setAttribute('aWash', new THREE.BufferAttribute(stone.wash, 4, true)).setIndex(new THREE.BufferAttribute(stone.index, 1))
  const mesh = new THREE.Mesh(geometry, material), hx = x + ux * hinge - uz * d, hz = z + uz * hinge + ux * d
  mesh.matrixAutoUpdate = mesh.frustumCulled = false
  let last = 0
  return {
    mesh,
    /** Radians, inwards. */
    turn(angle: number): void {
      if (angle === last) return
      last = angle
      const c = Math.cos(angle * way), s = Math.sin(angle * way), { position: p, face: f } = stone, to = position.array, at = face.array
      for (let i = 0, k = 0; i < p.length; i += 3, k += 4) {
        const dx = p[i]! - hx, dz = p[i + 2]! - hz, nx = f[k]!, nz = f[k + 2]!
        to[i] = hx + dx * c + dz * s
        to[i + 2] = hz - dx * s + dz * c
        at[k] = Math.round(nx * c + nz * s)
        at[k + 2] = Math.round(nz * c - nx * s)
      }
      position.needsUpdate = face.needsUpdate = true
    },
  }
}

export const openTheatre: OpenVenue<Service> = async (host) => {
  const { items, scene, camera, renderer, materials, shared, still, small } = host, count = items.length, upright = (): boolean => camera.aspect < 1.1
  const typing = siteType()
  // Asked for now, waited for by the stage.
  typing.catch(() => {})
  let gone = false
  /** Until the next picture. Whoever has left takes with them what was still being made. */
  const frame = async (): Promise<void> => { await host.rest(); if (gone) throw new Error('nobody waits for it any more') }
  // Nobody crosses in front of whoever goes in: for those on foot, the way to the doors is wall for as long as the visit lasts.
  const { mask } = host.data, taken: [number, number][] = []
  for (let d = 0; d < GATES.services.at[2] - FACADE.z + 1; d += 0.5) for (let u = -2; u <= 2; u += 0.5) {
    const at = Math.floor(FACADE.z + d - MAP_MIN.z) * MAP_SIZE + Math.floor(FACADE.x + u - MAP_MIN.x), was = mask[at]!
    if (was !== 1) { taken.push([at, was]); mask[at] = 1 }
  }
  let since = performance.now()
  /** Lets a frame go by when this one has had enough. */
  const breathe = async (): Promise<void> => { if (performance.now() - since > 9) { await frame(); since = performance.now() } }

  // --- What it is made of, a little at a time: the flight is still on ----------------------------------------
  const sheet = small ? 512 : 1024, sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy()), relief = paintRelief(sheet, sharp)
  await breathe()
  const pictures = paintPictures(sheet, sharp)
  await breathe()
  const uniforms = {
    uEye: { value: new THREE.Vector3() }, uHouse: { value: 1 }, uStage: { value: new THREE.Vector3() }, uTime: { value: 0 },
    uRelief: { value: relief as THREE.Texture }, uPainting: { value: pictures as THREE.Texture }, uNoise: shared.uNoise as { value: THREE.Texture },
  }
  const stuff = new THREE.ShaderMaterial({ uniforms, vertexShader: HOUSE_VERTEX, fragmentShader: HOUSE_FRAGMENT, side: THREE.DoubleSide })
  const acts = items.map((item): Act => ('set' in item ? item as Act : { ...item, set: 'plain', headline: item.title, claim: null, lead: item.body, proof: null, wins: [] }))
  const writer: Writer = { renderer, camera, rest: frame, together: host.together }
  /** The same shaders again, for the target where the boards see the stage. */
  const forBoards = (whose: Stage): Promise<unknown> => {
    // What they never show needs no shader for them.
    const away: THREE.Object3D[] = [], from = new Map<THREE.Object3D, THREE.Object3D>()
    whose.group.traverse((one) => { if (one.userData.alone && one.parent && !one.parent.userData.alone) { away.push(one); from.set(one, one.parent) } })
    for (const one of away) one.removeFromParent()
    const all = kinds(whose.group)
    for (const one of away) from.get(one)!.add(one)
    return writeShaders(writer, all, whose.group, whose.mirror)
  }
  let tall = upright(), stage: Stage | null = null
  const inside = new THREE.Scene()
  inside.background = new THREE.Color(0x020101)

  // The lobby is seen from the street through the doors, and walked through: the same thing in both places.
  const lobby = buildLobby(), street = new THREE.Group(), rooms = [new THREE.Group(), new THREE.Group()] as const, drapes: THREE.Mesh[] = []
  street.matrixAutoUpdate = false
  street.matrix.set(FACADE.ux, 0, -FACADE.uz, FACADE.x, 0, 1, 0, 0, FACADE.uz, 0, FACADE.ux, FACADE.z, 0, 0, 0, 1)
  for (const room of rooms) {
    const walls = new THREE.Mesh(lobby.solid, stuff)
    walls.matrixAutoUpdate = false
    room.add(walls)
    lobby.curtains.forEach((geometry, i) => { const drape = new THREE.Mesh(geometry, stuff); drape.position.set(i ? WAY_IN.side : -WAY_IN.side, 0, WAY_IN.z); drapes.push(drape); room.add(drape) })
  }
  street.add(rooms[0])
  inside.add(rooms[1])
  await breathe()

  // The landmark stays as it is, with its doors shut. What is seen through the arch in the middle is drawn here first,
  // and a sheet that nobody sees fills the arch afterwards: nothing of the landmark gets past it.
  const closed = scene.getObjectByName('romea'), mason = new Mason(), city = new THREE.Group()
  mason.flood = FLOOD
  mason.at([FACADE.x, FACADE.z], [FACADE.x + FACADE.ux * 10, FACADE.z + FACADE.uz * 10])
  through(mason, 0)
  const vault = raise(mason.carve(), materials.lace), seal = new THREE.BufferGeometry(), rim: number[] = [-PORCH.w / 2, PORCH.step, PORCH.out, PORCH.w / 2, PORCH.step, PORCH.out]
  // The river asks for every box when the window grows, and by then the card has the only copy.
  vault.geometry.computeBoundingBox()
  for (let i = STEPS; i >= 0; i -= 1) { const [u, y] = onArch(i); rim.push(u, y, PORCH.out) }
  seal.setAttribute('position', new THREE.Float32BufferAttribute(rim, 3)).setIndex(Array.from({ length: STEPS + 1 }, (_, i) => [0, i + 1, i + 2]).flat())
  const stop = new THREE.Mesh(seal, new THREE.MeshBasicMaterial({ colorWrite: false }))
  stop.matrixAutoUpdate = false
  await breathe()
  const half = PORCH.w / 2
  const gates = ([-1, 1] as const).map((s) => leaf(materials.lace, s * half, PORCH.gate, s === 1 ? 1 : -1, (m) => gateLeaf(m, s * half, s === 1 ? -1 : 1, PORCH.gate)))
  const doors = ([-1, 1] as const).map((s) => leaf(materials.lace, s * PORCH.door, DOORS + 0.05, s === 1 ? 1 : -1, (m) => doorLeaf(m, s * PORCH.door, s === 1 ? -1 : 1, DOORS + 0.05)))
  street.add(stop)
  city.add(vault, street, ...gates.map(({ mesh }) => mesh), ...doors.map(({ mesh }) => mesh))

  // Only the solids: a group with an order of its own would go before everything, and Monteagudo has to be first.
  city.traverse((one) => { if ((one as THREE.Mesh).isMesh) one.renderOrder = -2 })
  stop.renderOrder = -1

  const dark = { value: 0 }
  const veil = new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uDark; void main() { gl_FragColor = vec4(0.004, 0.002, 0.002, uDark); }',
    uniforms: { uDark: dark }, transparent: true, depthTest: false, depthWrite: false,
  }), pane = new THREE.PlaneGeometry(2, 2)
  const veils = [city, inside].map((where) => { const mesh = new THREE.Mesh(pane, veil); mesh.frustumCulled = false; mesh.renderOrder = 99; mesh.visible = false; where.add(mesh); return mesh })

  /**
   * One triangle of each solid under the pavement, in the frame of whatever is being drawn: the card takes the whole of it, and
   * makes ready to draw it. Without this the first steps inside stumble. One shader in each picture, for the card finishes it now,
   * the first time it is drawn; of what it knows already, four.
   */
  let indoors = false
  const known = new Set<string>(), met = new Set<unknown>()
  const press = Press.for(renderer), taste = async (what: THREE.Object3D): Promise<void> => {
    const tastes: THREE.Mesh[] = []
    what.traverse((one) => {
      const mesh = one as THREE.Mesh, key = `${mesh.geometry?.id} ${(mesh.material as THREE.Material)?.id}`
      if (!mesh.material || mesh.geometry === pane || known.has(key)) return
      known.add(key)
      tastes.push(mesh)
    })
    while (tastes.length) {
      await host.covered()
      await press.send(async () => {
        await press.clear(frame)
        const end = tastes.findIndex((mesh, i) => i > 3 || (i > 0 && programsOf(renderer, mesh).some((one) => !met.has(one)))), where = indoors ? inside : scene
        const few = tastes.splice(0, end < 1 ? tastes.length : end).map((mesh) => {
          for (const one of programsOf(renderer, mesh)) met.add(one)
          const bit = mesh.clone(false), { start, count: many } = mesh.geometry.drawRange
          bit.userData = { start, many }
          bit.geometry.setDrawRange(0, 3)
          bit.matrixAutoUpdate = bit.frustumCulled = false
          bit.matrix.makeTranslation(FACADE.x, -60, FACADE.z)
          bit.visible = true
          where.add(bit)
          return bit
        })
        try { await frame() } finally {
          for (const bit of few) { where.remove(bit); bit.geometry.setDrawRange(bit.userData.start as number, bit.userData.many as number); if (bit instanceof THREE.InstancedMesh) bit.dispose() }
        }
      })
    }
  }

  // The way in goes first, with nothing of the house: a second's work, and whoever comes flying finds the doors at the end of it.
  await writeShaders(writer, city, scene)
  for (const texture of [relief, pictures]) { renderer.initTexture(texture); await frame() }

  // --- The house, behind the curtains of the lobby: it goes on being made while somebody is already at the doors -------------
  let hall: Awaited<ReturnType<typeof buildHall>> | null = null, index = 0, atDoors = (): void => {}
  const doorsDone = new Promise<void>((done) => { atDoors = done })
  const mount = async (): Promise<Stage> => buildStage({ items: acts, type: await typing, renderer, uniforms, small, still, plan: upright() ? PLANS.tall : PLANS.wide, city: { scene, materials } })
  const raiseHouse = async (): Promise<void> => {
    hall = await buildHall(stuff, small, breathe)
    tall = upright()
    // In a scene of its own until all of it is ready: the lobby is being drawn meanwhile.
    const made = await mount(), aside = new THREE.Scene(), at = index
    try {
      await breathe()
      await made.prepare(at, breathe)
      const trial = made.trial()
      made.group.add(trial)
      aside.add(hall.group, made.group)
      // Every shader, every texture and every corner on the card before anybody sees them.
      await writeShaders(writer, aside, aside)
      await forBoards(made)
      for (const texture of made.prints) { renderer.initTexture(texture); await frame() }
      await doorsDone
      await taste(aside)
      made.group.remove(trial)
      await host.covered()
      await press.send(async () => { await press.clear(frame); await made.rehearse(camera, aside, frame) })
    } catch (error) { made.dispose(); throw error }
    inside.add(hall.group, made.group)
    if (at !== index) made.show(index)
    stage = made
  }
  // It is written while whoever comes is still in the air, and listened to further down.
  const house = raiseHouse()
  house.catch(() => {})
  await taste(city)
  atDoors()
  city.visible = false
  scene.add(city)

  // --- The light that comes out of the doors ---------------------------------------------------------------------
  let shine = 0
  const before = scene.onBeforeRender, beam = shared.uBeam.value, beamTo = shared.uBeamTo.value
  scene.onBeforeRender = (...all): void => {
    before.apply(scene, all)
    if (shine <= 0 || indoors) return
    beam.set(FACADE.x + FACADE.uz * 0.8, 2.5, FACADE.z - FACADE.ux * 0.8, shine)
    beamTo.set(-FACADE.uz, -0.42, FACADE.ux).normalize()
  }

  // --- The way in ----------------------------------------------------------------------------------------------------
  // In the theatre's own metres: the city's are asked for only while the city is what is seen.
  const own = new THREE.Matrix4().copy(street.matrix).invert()
  const toStreet = street.matrix, turnOut = new THREE.Quaternion().setFromRotationMatrix(toStreet)
  const gate = new THREE.Vector3(...GATES.services.at).applyMatrix4(own), first = new THREE.Vector3(...GATES.services.look).applyMatrix4(own).sub(gate)
  const from = { yaw: Math.atan2(-first.x, -first.z), pitch: Math.atan2(first.y, Math.hypot(first.x, first.z)) }
  /**
   * Two seats. The curtain goes up before one far enough back for the whole of the arch, its vault and the boxes; then
   * one is brought to another, near enough to read by. `near` goes from the first to the second.
   */
  const seat = (): { z: number; y: number; fov: number; pitch: number } => {
    const { aspect } = camera, near = still ? 1 : smooth(IN - 0.55, IN + 1.35, clock)
    const back = { fov: tall ? 62 : 52, high: tall ? 10.9 / aspect : Math.max(16, 10.9 / aspect), y: tall ? 3 : 3.2, at: tall ? 5.3 : 5.55 }
    // The front one is high up, over the stalls: from there the boards are seen, and what is in them.
    const front = tall ? { fov: 50, high: Math.max(13.7, 6.85 / aspect), y: 7, at: 4.37 } : { fov: 34, high: Math.max(8, 12.8 / aspect), y: 5.6, at: 4.7 }
    const mix = (key: 'fov' | 'high' | 'y' | 'at'): number => lerp(back[key], front[key], near), high = mix('high'), wanted = mix('fov'), y = mix('y')
    // Whoever would need to sit beyond the last row sees wider.
    const away = Math.min((tall ? LAST.tall : LAST.wide) - ARCH, high / (2 * Math.tan((wanted * Math.PI) / 360))), z = ARCH + away, fov = (Math.atan(high / 2 / away) * 360) / Math.PI
    return { z, y, fov, pitch: Math.atan2(mix('at') - y, z - ARCH) }
  }
  const eye = gate.clone(), aim = new THREE.Euler(0, 0, 0, 'YXZ'), start = new THREE.Vector3(), startAim = { yaw: 0, pitch: 0, fov: 0 }
  let clock = still ? IN - 0.4 : 0, now = 0, left = false, leaving = -1, fov = camera.fov, fromStreet = false
  let firstFov = 0

  // --- The hand ----------------------------------------------------------------------------------------------------------
  const look = { yaw: 0, pitch: 0, wantYaw: 0, wantPitch: 0, held: false }, pointer = { x: 0, y: 0, at: -9 }, drift = { x: 0, y: 0 }
  const stroke = { across: 0, down: 0, from: 0, round: false }
  let glow = 0
  const ray = new THREE.Vector3()
  /** Where a line of sight crosses the scene, in the stage's own metres; null if something else is in its way. */
  const onStage = (right: number, up: number): { x: number; y: number } | null => {
    if (!indoors || clock < IN - 0.5) return null
    ray.set(right, up, 0.5).unproject(camera).sub(camera.position)
    if (ray.z > -0.05) return null
    const arch = (ARCH - camera.position.z) / ray.z, ax = camera.position.x + ray.x * arch, ay = camera.position.y + ray.y * arch
    if (Math.abs(ax) > OPENING || ay < FLOOR || ay > PELMET) return null
    const t = (MARK - camera.position.z) / ray.z
    return { x: camera.position.x + ray.x * t, y: camera.position.y + ray.y * t - FLOOR }
  }

  /** The leaves, the curtains and the light through them, for a share of open. From the street the curtains stay shut: behind them there is only the city. */
  const open = (gated: number, doored: number, drawn: number): void => {
    for (const one of gates) one.turn(gated * 1.5)
    for (const one of doors) one.turn(doored * 1.52)
    drapes.forEach((drape) => { drape.scale.x = 1 - 0.72 * drawn })
    shine = doored * 6
  }

  /** How much of the way from the gate to the seat, for so many seconds: slow off the mark while the gates give way, then through, and a long stop down the aisle. */
  const share = (t: number): number => { const u = Math.min(1, t / IN), a = u ** 2.3, b = (1 - u) ** 2.1; return a / (a + b) }
  /** How fast time goes on the way in, how far the curtains let one through, and the second at which one would come up to them. */
  let pace = 1, parted = 0, reach = 0
  const upToThem = (): number => { const { z } = seat(); let t = 0; while (t < IN && lerp(gate.z, z, share(t)) > LINGER) t += 0.01; return t }
  const walk = (): void => {
    const rest = seat(), t = clock
    if (still) {
      // From the gate straight to the seat, once there is one.
      if (!stage) { eye.copy(gate); aim.set(from.pitch, from.yaw, 0); fov = firstFov; return }
      open(1, 1, 1)
      eye.set(0, rest.y, rest.z)
      aim.set(rest.pitch, 0, 0)
      fov = rest.fov
      indoors = clock > IN - 0.2
      dark.value = clock < IN - 0.2 ? smooth(IN - 0.4, IN - 0.2, clock) : 1 - smooth(IN - 0.2, IN, clock)
      uniforms.uHouse.value = DUSK
      stage.lights = 1
      stage.curtain.value = 1
      return
    }
    const z = lerp(gate.z, rest.z, share(t)), into = smooth(gate.z, DOORS, z), hallward = smooth(WAY_IN.z + 1, rest.z, z)
    eye.set(lerp(gate.x, 0, into), lerp(lerp(gate.y, 1.72, into), rest.y, hallward), z)
    // Level through the doors, up to the great lamp on coming out under the balconies, and down to the stage.
    const wonder = smooth(-6, -11.5, z) * (1 - smooth(2.25, IN, t)) * 0.2
    aim.set(lerp(lerp(from.pitch, 0.05, smooth(gate.z, 1, z)), rest.pitch, smooth(-4, rest.z, z)) + wonder, lerp(from.yaw, 0, into), 0)
    fov = lerp(firstFov, rest.fov, smooth(DOORS, rest.z, z))
    open(smooth(0.05, 1.05, t), smooth(0.38, 1.3, t), smooth(SILL, WAY_IN.z + 2.6, z) * smooth(0, 1, parted))
    indoors = z < SILL
    uniforms.uHouse.value = lerp(1, DUSK, smooth(2.05, 3, t))
    if (!stage) return
    stage.lights = smooth(2, 2.9, t)
    stage.curtain.value = smooth(2.2, 3.35, t) ** 0.8
    stage.sway.value = smooth(2.05, 2.3, t) * (1 - smooth(2.6, 3.5, t)) * 0.5
  }

  const sit = (stage: Stage, elapsed: number): void => {
    const rest = seat(), k = Math.min(1, elapsed * 5)
    stage.lights += (1 - stage.lights) * k
    stage.curtain.value += (1 - stage.curtain.value) * Math.min(1, elapsed * 8)
    if (stage.curtain.value > 0.999) stage.curtain.value = 1
    stage.sway.value *= 1 - k
    // The hand turns the head, all the way round if it likes, and there it stays.
    const whole = Math.PI * 2 * Math.round(look.yaw / (Math.PI * 2))
    look.yaw -= whole
    look.wantYaw -= whole
    if (!look.held && Math.hypot(look.wantYaw, look.wantPitch) < CLOSE) { look.wantYaw *= Math.exp(-elapsed * 3.4); look.wantPitch *= Math.exp(-elapsed * 3.4) }
    const quick = Math.min(1, elapsed * (still ? 60 : 14))
    look.yaw += (look.wantYaw - look.yaw) * quick
    look.pitch += (look.wantPitch - look.pitch) * quick
    const seen = pointer.at > now - 3 && !look.held && !still, dx = seen ? pointer.x * 0.42 : 0, dy = seen ? pointer.y * 0.16 : 0
    drift.x += (dx - drift.x) * Math.min(1, elapsed * 2.6)
    drift.y += (dy - drift.y) * Math.min(1, elapsed * 2.6)
    const turned = Math.hypot(look.yaw, look.pitch), round = smooth(0.12, 0.95, turned)
    eye.set(drift.x, lerp(rest.y, MIDDLE.y, round) + drift.y, lerp(rest.z, MIDDLE.z, round))
    aim.set(rest.pitch * (1 - round) + look.pitch - drift.y * 0.05, look.yaw + drift.x * 0.055, 0)
    fov += (lerp(rest.fov, tall ? MIDDLE.tall : MIDDLE.wide, round) - fov) * (round > 0 ? quick : k)
    // Looking round, there is more light to look with.
    glow = Math.max(0, glow - elapsed * 0.45)
    const away = Math.max(smooth(0.3, 1.1, turned), smooth(0, 0.6, glow)), house = lerp(DUSK, 0.95, away)
    uniforms.uHouse.value += (house - uniforms.uHouse.value) * Math.min(1, elapsed * 4)
    dark.value = Math.max(0, dark.value - elapsed * 5)
    cue({ on: clock > IN + 0.35, aside: turned > 0.16 })
  }

  const goOut = (elapsed: number): void => {
    leaving += elapsed
    const t = leaving
    stage?.point(null)
    if (fromStreet || !stage) {
      // Still on its way in: back the way it came.
      const s = smooth(0, 0.7, t)
      eye.lerpVectors(start, gate, s)
      aim.set(lerp(startAim.pitch, from.pitch, s), lerp(startAim.yaw, from.yaw, s), 0)
      fov = lerp(startAim.fov, firstFov, s)
      indoors = eye.z < SILL
      open(1 - smooth(0.1, 0.7, t), 1 - smooth(0, 0.6, t), 0)
      left = t >= 0.7
      return
    }
    const FALL = still ? 0 : 0.46, SHUT = FALL + 0.12, BACK_ = SHUT + 0.06
    if (t < SHUT) {
      stage.curtain.value = Math.min(stage.curtain.value, 1 - smooth(-0.1, FALL + 0.02, t))
      stage.sway.value = 1 - smooth(FALL, SHUT + 0.4, t)
      stage.lights = Math.min(stage.lights, 1 - 0.8 * smooth(0, FALL + 0.02, t))
      uniforms.uHouse.value = Math.max(uniforms.uHouse.value, smooth(0, FALL + 0.02, t) * 0.9)
      aim.set(lerp(startAim.pitch, seat().pitch, smooth(0, FALL + 0.02, t)), lerp(startAim.yaw, 0, smooth(0, FALL + 0.02, t)), 0)
      eye.copy(start)
      dark.value = smooth(FALL - 0.04, SHUT, t)
      return
    }
    // The street again, a step from the doors and walking away from them as they close.
    indoors = false
    uniforms.uHouse.value = 1
    const s = still ? 1 : smooth(SHUT - 0.25, OUT, t)
    eye.set(gate.x * s, lerp(2.0, gate.y, s), lerp(4.2, gate.z, s))
    aim.set(lerp(0.07, from.pitch, s), from.yaw * s, 0)
    fov = firstFov
    open(1 - smooth(BACK_, OUT, t) * 0.85, 1 - smooth(SHUT, OUT - 0.1, t), 0)
    dark.value = 1 - smooth(SHUT, BACK_ + 0.16, t)
    left = t >= OUT - (still ? 0.4 : 0)
  }

  /** A telephone turned round shares its stage out the other way: it is mounted again behind the scenes and takes the place of this one. */
  let turning = false
  const turnRound = async (before: Stage): Promise<void> => {
    turning = true
    const next = await mount(), at = index, was = upright()
    try {
      await next.prepare(at, breathe)
      const samples = next.trial()
      next.group.add(samples)
      await writeShaders(writer, next.group, inside)
      await forBoards(next)
      next.group.remove(samples)
      next.lights = before.lights
      next.curtain.value = before.curtain.value
      inside.remove(before.group)
      inside.add(next.group)
      before.dispose()
      stage = next
      tall = was
      if (at !== index) next.show(index)
    } catch (error) {
      next.dispose()
      if (!gone) console.error('[city] the stage did not turn round', error)
    } finally { turning = false }
  }

  const step = (elapsed: number, seconds: number): void => {
    now = seconds
    // It may have been ready for a while: only now is there somebody at the door.
    if (!city.visible) { city.visible = true; firstFov = fov = camera.fov; parted = stage ? 1 : 0; reach = upToThem() }
    if (stage && upright() !== tall && !turning && leaving < 0) void turnRound(stage)
    if (stage) { pace = Math.min(1, pace + elapsed / EASE); parted = Math.min(1, parted + elapsed / PART) }
    else pace = still ? 0 : Math.max(0, Math.min(1, (reach - clock) / EASE))
    if (leaving >= 0) goOut(elapsed)
    else if (clock < IN || !stage) { clock = Math.min(IN, clock + elapsed * pace); walk() }
    else { clock += elapsed; sit(stage, elapsed) }
    uniforms.uEye.value.copy(eye)
    uniforms.uTime.value = seconds
    camera.position.copy(eye)
    camera.quaternion.setFromEuler(aim)
    if (!indoors) { camera.position.applyMatrix4(toStreet); camera.quaternion.premultiply(turnOut) }
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
    if (indoors) {
      // Behind the back there is no stage, and before the eyes no lobby.
      rooms[1].visible = eye.z > -13 || Math.abs(aim.y) > 1.2
      if (stage) {
        if (leaving < 0) stage.point(pointer.at > now - 3 && !look.held ? onStage(pointer.x, pointer.y) : null)
        stage.step(elapsed, seconds)
        stage.group.visible = Math.abs(aim.y) < 1.75
        if (stage.group.visible) stage.reflect(camera, inside)
      }
    }
    for (const mesh of veils) mesh.visible = dark.value > 0.002
    // Under the arch there is nothing else to see, and the sheet is behind. Gone before its panes can cross the eye:
    // from there the arch is already wider than any screen.
    if (closed) closed.visible = eye.z > PORCH.out + 0.7
  }

  const whole = house.catch((error: unknown) => {
    if (gone) return
    console.error('[city] the house is not ready', error)
    venue.leave()
  })
  const venue: Venue = {
    whole,
    get indoors() { return indoors ? inside : null },
    get left() { return left },
    step,
    go(wanted) {
      const to = ((wanted % count) + count) % count
      if (leaving >= 0) return
      look.wantYaw = look.wantPitch = 0
      if (to === index) { stage?.poke(); return }
      index = to
      cue({ win: 0 })
      stage?.show(to)
      host.onShow(to)
    },
    turn(right, down) {
      if (leaving >= 0) return
      if (!stroke.from) Object.assign(stroke, { across: 0, down: 0, from: performance.now(), round: Math.hypot(look.yaw, look.pitch) > CLOSE })
      stroke.across += right
      stroke.down += down
      // On the way in the head stays where the way leads, but a stroke across counts already.
      if (clock < IN) return
      look.held = true
      // Against its stops the head gives a little less each time.
      const push = (at: number, by: number, low: number, high: number): number => { const room = by > 0 ? (high - at) / high : (at - low) / -low; return at + by * Math.min(1, Math.max(0, room) * 2.2) }
      look.wantYaw += right * 2.5
      look.wantPitch = push(look.wantPitch, down * 1.7, -DOWN, UP)
    },
    release() {
      look.held = false
      // On a telephone a quick stroke across is the way to the next act: the head hardly turns.
      const { across, down, from } = stroke
      stroke.from = 0
      if (small && !stroke.round && from && performance.now() - from < 650 && Math.abs(across) > 0.055 && Math.abs(across) > Math.abs(down) * 1.6) venue.go(index - Math.sign(across))
    },
    press(right, up) {
      if (leaving >= 0) return
      const at = onStage(right, up)
      if (!at) { if (indoors) glow = 1.8; return }
      stage?.point(at)
      stage?.poke()
      host.onChoose(index)
    },
    over(right, up) {
      Object.assign(pointer, { x: right, y: up, at: now })
      return leaving < 0 && onStage(right, up) !== null
    },
    leave() {
      if (leaving >= 0) return
      leaving = 0
      cue({ on: false })
      fromStreet = !indoors
      start.copy(eye)
      Object.assign(startAim, { yaw: aim.y, pitch: aim.x, fov })
    },
    dispose() {
      gone = true
      cue({ on: false, win: 0, aside: false })
      for (const [at, was] of taken) mask[at] = was
      scene.onBeforeRender = before
      scene.remove(city)
      if (closed) closed.visible = true
      // What was still being made has to let go of it first.
      void whole.then(() => {
        stage?.dispose()
        hall?.dispose()
        for (const one of [vault.geometry, seal, stop.material, ...[...gates, ...doors].map(({ mesh }) => mesh.geometry), lobby.solid, ...lobby.curtains, pane, veil, stuff, relief, pictures]) one.dispose()
      })
    },
  }
  return venue
}
