/**
 * Down the Segura in a boat: one sits at her wheel, she is going already, and whoever wants to takes the wheel, or presses the water to
 * go there, or does nothing and is taken along the river from the weir to the canes and back. At both ends a line of floats lets nobody
 * past. The city stays drawn round it, the same one: it is only given the water, the banks and the light that are seen from so low.
 * The numbers of the river are in `boatPlan.ts`; what the hand does, in `helm.ts`; what there is to see, in `boatCraft.ts`,
 * `boatWater.ts`, `boatBanks.ts`, `boatMills.ts` and `boatVaults.ts`; and the sardine that one presses, in `boatDoor.ts`.
 */
import * as THREE from 'three'
import { WATER_LEVEL } from '../format'
import { MIRROR } from '../scenery'
import { send } from '../arrivals'
import { kinds, Press, writeShaders } from '../shaders'
import { byTurns } from '../turns'
import { buildVeil } from './belfryAir'
import { Clay } from './belfryClay'
import { growBanks } from './boatBanks'
import { BOAT_DIALS, BOAT_LIGHTS, COMPASS_AT, LANTERN, layBoat, LEVER_AT, PART, WHEEL_AT, WHEEL_LEAN, WHEEL_WIDE } from './boatCraft'
import { type BoatHand, LIES } from './boatDoor'
import { Channel, CRUISE, HULL, Hull, PASSES, smooth, STOPS, TOP, wrap } from './boatPlan'
import { faceMills } from './boatMills'
import { lineBridges } from './boatVaults'
import { boatWater, paintRipples, Tank } from './boatWater'
import { craftMaterial, craftUniforms } from './craftShader'
import { Helm } from './helm'
import type { OpenVenue, Venue } from './venue'

const { sin, cos, abs, min, max, atan2, exp, hypot } = Math
/** Seconds to sit down, and to go up from the seat. */
const COMES = 2.1, GOES = 1.7
/** Seconds the boat stays on the water once one has left her: from as far as one is by then nobody sees her go. */
const LINGERS = 2.6
/** How tall the view is, in degrees, and how far down one looks when one looks ahead: to have the wheel before one. */
const VIEW = { wide: 60, tall: 76 } as const, TILT = { wide: -0.125, tall: -0.06 } as const
/** The nearest thing drawn, in metres: the bench behind is closer than anything in the city ever is. */
const NEAR = 0.2
/** What a full rudder turns the wheel, in radians. */
const TURNS = 2.3
/** Pixels, at least, from the middle of the wheel at which a finger takes it. */
const TAKES = 44
/** Seconds in each place, for whoever asked for no motion. */
const STAY = 13

/** Puts away at once the one that somebody has just left, if it is still there. */
let clearing: (() => void) | null = null

export const openBoat: OpenVenue<never> = async (host) => {
  clearing?.()
  const { scene, camera, renderer, materials, shared, data, still, small, rest: frame } = host
  const hand = scene.getObjectByName('boat-door')?.userData.hand as BoatHand | undefined, lines = scene.getObjectByName('river-lights')
  const festive = shared.uSnow.value > 0, ring = data.index.river[0]!, lamps = (lines?.userData.lamps ?? []) as Parameters<typeof growBanks>[0]['lamps']
  const { uMoon, uMoonSun } = materials.sky.uniforms as unknown as { uMoon: { value: THREE.Vector3 }; uMoonSun: { value: THREE.Vector4 } }

  // --- What there is to see, a little at a time: the flight is still on -----------------------------------------------------
  const own = { ...craftUniforms(uMoon.value, uMoonSun.value.w, still), uEyeIn: { value: new THREE.Vector3() }, uGarland: { value: festive ? 1 : 0 } }
  const clay = new Clay()
  await byTurns(layBoat(clay, festive), frame)
  const boat = new THREE.Mesh(await byTurns(clay.build(), frame), craftMaterial(shared, own, { lights: BOAT_LIGHTS, dials: BOAT_DIALS, afloat: true }))
  boat.matrixAutoUpdate = boat.frustumCulled = false
  boat.renderOrder = -17
  boat.layers.enable(MIRROR)
  await frame()
  const banks = await byTurns(growBanks({ ring, lamps, shared, still, festive, full: !small }), frame)
  await frame()
  const vaults = await byTurns(lineBridges(shared, still), frame)
  vaults.add(faceMills(shared, still))
  const ripples = await byTurns(paintRipples(), frame), tank = new Tank(renderer)
  const wet = { uRipples: { value: ripples }, uTank: { value: tank.map }, uTankAt: { value: tank.at }, uBoat: { value: new THREE.Vector4() }, uFlow: { value: still ? 0 : 1 }, uMoonShare: { value: uMoonSun.value.w } }
  let begun = false
  const water = boatWater(shared, materials, wet), veil = buildVeil(), group = Object.assign(new THREE.Group(), { name: 'boat-ride' })
  group.visible = false
  group.add(boat, banks.group, vaults, veil)

  // On the way down to her nobody asks for them but this, a picture late.
  boat.onBeforeRender = (_renderer, _scene, by) => { if (!begun && by === camera) banks.update(camera) }

  // --- What the city gives up meanwhile ------------------------------------------------------------------------------------------
  const sheets: THREE.Mesh[] = [], hidden: THREE.Object3D[] = []
  scene.traverse((one) => { if ((one as THREE.Mesh).material === materials.water) sheets.push(one as THREE.Mesh) })
  /** Whoever was quick is on the water before the last of the city has come: it is asked for until it is there. */
  const GIVES = ['river-lines', 'river-mast', 'river-thicket'], seek = (): void => { for (const name of GIVES.filter((it) => !hidden.some((one) => one.name === it))) { const one = scene.getObjectByName(name); if (one) { hidden.push(one); one.visible = !group.visible } } }
  let sought = 0
  const trial = new THREE.Group(), page = new THREE.WebGLRenderTarget(4, 4)
  if (sheets[0]) trial.add(new THREE.Mesh(sheets[0].geometry, water))
  const write = { renderer, camera, rest: frame, together: host.together }
  for (const one of [group, trial]) await writeShaders(write, one, scene)
  // The same again for its image in the water, which is another shader.
  for (const one of [boat, banks.group, vaults, ...(tank.piece ? [tank.piece] : [])]) await writeShaders(write, one, one, page)
  await host.warm(group)
  await host.warm(trial)
  // What the river and its tank draw for themselves is new to the card too: one in each picture, and while nobody is writing.
  const press = Press.for(renderer)
  for (const mesh of [boat, banks.group, vaults].flatMap((one) => kinds(one))) {
    await host.covered()
    await press.send(async () => {
      await press.clear(frame)
      renderer.setRenderTarget(page)
      try { send(renderer, camera, mesh) } finally { renderer.setRenderTarget(null) }
      await frame()
    })
  }
  await host.covered()
  await press.send(async () => {
    await press.clear(frame)
    tank.step(1 / 60, 0, 0, 0, 0, 0)
    tank.begin()
  })
  page.dispose()
  scene.add(group)

  // --- Whoever is in it --------------------------------------------------------------------------------------------------------------
  const helm = new Helm({ cruise: CRUISE, astern: -0.3, alone: 0, climbs: false }, still), hull = new Hull(new Channel(ring))
  hull.heading = LIES
  // For whoever tries her from outside.
  group.userData.ride = { hull, helm }
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(), turned = new THREE.Quaternion(), look = new THREE.Matrix4(), gone_ = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
  const from = { eye: new THREE.Vector3(), turn: new THREE.Quaternion() }, spin = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YZX'), part = new THREE.Matrix4(), other = new THREE.Matrix4()
  let phase: 'in' | 'here' | 'out' = 'in', clock = 0, now = 0, left = false, dark = 0, wide = camera.fov, close = camera.near, call = 0, over = false, stop = 0, stayed = 0, told = -1, ended = 0
  const say = (text: string): void => host.onSay?.(text)

  const dress = (on: boolean): void => {
    group.visible = on
    seek()
    hand?.yieldTo(on)
    for (const one of sheets) one.material = on ? water : materials.water
    for (const one of hidden) one.visible = !on
  }
  /** Her place on the water, and that of all that turns in her. */
  const pose = (): void => {
    const t = still ? 0 : now, quick = min(1, abs(hull.speed) / 6)
    euler.set(hull.roll + 0.012 * sin(t * 1.07) + 0.007 * sin(t * 1.93 + 1), -hull.heading, hull.pitch + 0.006 * sin(t * 1.41 + 2) + 0.004 * quick * sin(t * 5.3))
    boat.matrix.compose(gone_.set(hull.x, WATER_LEVEL + 0.016 * sin(t * 0.83 + 1) + 0.009 * quick * sin(t * 4.1), hull.z), spin.setFromEuler(euler), one)
    boat.matrixWorld.copy(boat.matrix)
    const { value: parts } = own.uParts, s = sin(WHEEL_LEAN), c = cos(WHEEL_LEAN)
    parts[PART.wheel]!.set(0, s, -c, WHEEL_AT[0], 0, c, s, WHEEL_AT[1], 1, 0, 0, WHEEL_AT[2], 0, 0, 0, 1).multiply(part.makeRotationZ(-hull.rudder * TURNS))
    parts[PART.lever]!.makeTranslation(...LEVER_AT).multiply(part.makeRotationZ(0.42 - helm.pace * 0.95))
    parts[PART.card]!.makeTranslation(...COMPASS_AT).multiply(part.makeRotationY(hull.heading + Math.PI)).multiply(other.makeTranslation(-COMPASS_AT[0], -COMPASS_AT[1], -COMPASS_AT[2]))
    own.uGauge.value.set(abs(hull.speed) / (TOP * 1.12), hull.s / hull.channel.length, 0, 0)
    const flick = still ? 1 : 0.96 + 0.04 * sin(t * 9 + 3 * sin(t * 3.7))
    own.uLamp.value[0]!.set(...LANTERN, 0.075 * flick)
    own.uLampTint.value[0]!.set(1, 0.62, 0.28)
    own.uLamp.value[1]!.set(COMPASS_AT[0] - 0.02, COMPASS_AT[1] + 0.16, 0, 0.0075)
    own.uLampTint.value[1]!.set(1, 0.70, 0.40)
    // The lantern shows the water ahead, and whatever comes near.
    shared.uBeam.value.set(...gone_.set(...LANTERN).applyMatrix4(boat.matrix).toArray(), 1.9 * flick)
    shared.uBeamTo.value.set(cos(hull.heading), -0.055, sin(hull.heading)).normalize()
    wet.uBoat.value.set(hull.x, hull.z, cos(hull.heading), sin(hull.heading))
  }
  /** Where one's eyes are on the bench, and where they look. */
  const seat = (): void => {
    const way = hull.heading - helm.yaw, tilt = helm.pitch + (camera.aspect < 1 ? TILT.tall : TILT.wide), out = abs(wrap(helm.yaw))
    // The head goes a little round the seat after the eyes.
    eye.set(HULL.seat + 0.10 * (cos(helm.yaw) - 1), HULL.eyes + 0.02 * out, -0.13 * sin(helm.yaw)).applyMatrix4(boat.matrix)
    aim.set(cos(way) * cos(tilt), sin(tilt), sin(way) * cos(tilt)).add(eye)
    up.set(0, 1, 0).transformDirection(boat.matrix).lerp(gone_.set(0, 1, 0), 0.45).normalize()
    turned.setFromRotationMatrix(look.lookAt(eye, aim, up))
  }
  const lens = (inside: number): void => {
    const fov = wide + ((camera.aspect < 1 ? VIEW.tall : VIEW.wide) - wide) * inside
    // The city sets its own when the window changes.
    if (abs(camera.fov - fov) > 0.01 || camera.near !== NEAR) { camera.fov = fov; camera.near = NEAR; camera.updateProjectionMatrix() }
  }
  const finish = (): void => {
    left = true
    dark = 0
    veil.visible = false
    camera.fov = wide
    camera.near = close
    camera.updateProjectionMatrix()
  }
  /** Without motion: here, and after a while, in the dark, there. */
  const stand = (which: number): void => {
    stop = (which + STOPS.length) % STOPS.length
    const { at, bound, yaw, say: words } = STOPS[stop]!, { s, d } = hull.channel.find(...at)
    hull.moor(s, d, bound)
    helm.face(yaw, 0)
    stayed = 0
    say(words)
  }
  /** What one is passing, for whoever does not see it. */
  const tell = (): void => {
    const next = PASSES.findIndex(([x]) => abs(hull.x - x) < 9)
    if (next >= 0 && next !== told) { told = next; say(PASSES[next]![1]) }
    const near = hull.left < 9 ? hull.bound : 0
    if (near !== ended && near) say(near < 0 ? 'Una línea de boyas cierra el paso: detrás está el azud, donde el agua cae. Desde aquí la barca solo puede dar la vuelta.' : 'Una línea de boyas cierra el paso: detrás solo hay cañas. Desde aquí la barca solo puede dar la vuelta.')
    ended = near
  }

  const toScreen = (): [number, number, number] => {
    const { clientWidth: w, clientHeight: h } = renderer.domElement
    gone_.set(...WHEEL_AT).applyMatrix4(boat.matrix)
    const far = gone_.distanceTo(camera.position)
    gone_.project(camera)
    return [((gone_.x + 1) / 2) * w, ((1 - gone_.y) / 2) * h, gone_.z < 1 ? (WHEEL_WIDE / far / Math.tan((camera.fov * Math.PI) / 360)) * (h / 2) : -1]
  }
  /** Pixels of the picture, as the hand has them. */
  const pixels = (right: number, high: number): [number, number] => { const { clientWidth: w, clientHeight: h } = renderer.domElement; return [((right + 1) / 2) * w, ((1 - high) / 2) * h] }
  const onWheel = (right: number, high: number): boolean => {
    if (still || phase !== 'here') return false
    const [x, y] = pixels(right, high), [cx, cy, r] = toScreen()
    return r > 0 && hypot(x - cx, y - cy) < max(TAKES, r * 1.12)
  }
  /** Where the water is under that point of the picture, if it is not too far to tell. */
  const onWater = (right: number, high: number): { s: number; d: number; x: number; z: number } | null => {
    gone_.set(right, high, 0.5).unproject(camera).sub(camera.position).normalize()
    if (gone_.y > -0.004) return null
    const far = (WATER_LEVEL - camera.position.y) / gone_.y, x = camera.position.x + gone_.x * far, z = camera.position.z + gone_.z * far, { s, d, here } = hull.channel.find(x, z)
    return far > 2.6 && far < 330 && d > -here.north - 1 && d < here.south + 1 ? { s, d, x, z } : null
  }

  const venue: Venue = {
    indoors: null,
    get boarding() { return phase !== 'here' },
    approach() { dress(true); pose(); banks.update(camera) },
    step(elapsed) {
      now += elapsed
      if (hidden.length < GIVES.length && (sought += elapsed) > 0.7) { sought = 0; seek() }
      if (!begun) {
        begun = true
        dress(true)
        wide = camera.fov
        close = camera.near
        from.eye.copy(camera.position)
        from.turn.copy(camera.quaternion)
        if (still) { phase = 'here'; stand(0) }
      }
      if (still) {
        stayed += elapsed
        if (phase === 'here') { dark = max(0, 1 - stayed / 0.45, 1 - abs(stayed - STAY) / 0.45); if (stayed > STAY) stand(stop + 1) }
      } else {
        helm.step(elapsed)
        // She casts off while one sits down.
        hull.step(elapsed, { aside: helm.aside, pace: phase === 'here' ? helm.pace : phase === 'in' ? 0.12 : helm.pace * 0.5, steered: helm.steered })
        tank.step(elapsed, hull.x, hull.z, hull.heading, hull.speed, hull.turn)
        wet.uTank.value = tank.map
        if (phase === 'here') tell()
      }
      pose()
      seat()
      clock += elapsed
      let inside = 1
      if (phase === 'in') {
        const t = min(1, clock / COMES), k = smooth(t)
        inside = k
        // Over her stern and down, looking where she looks from half the way.
        camera.position.lerpVectors(from.eye, eye, k).y += 0.35 * sin(Math.PI * k)
        camera.quaternion.slerpQuaternions(from.turn, turned, smooth(t * 1.15 - 0.1))
        if (t >= 1) { phase = 'here'; clock = 0; say('En una barca por el Segura, junto a la sardina. Va sola río arriba; las flechas la llevan, y arrastrando se mira alrededor. Escape sale a la ciudad.') }
      } else if (phase === 'here') {
        camera.position.copy(eye)
        camera.quaternion.copy(turned)
      } else if (still) { dark = min(1, clock * 5); if (clock > 0.3) { finish(); return } }
      else {
        // Up from the seat, with her under one.
        const t = min(1, clock / GOES), k = t * t * (1.6 - 0.6 * t)
        inside = 1 - smooth(t)
        aim.set(hull.x + cos(hull.heading) * (1 + 7 * (1 - k)), WATER_LEVEL + 0.4 + 1.2 * (1 - k), hull.z + sin(hull.heading) * (1 + 7 * (1 - k)))
        camera.position.copy(eye).add(gone_.set(-cos(hull.heading) * 9 * k, 11 * k, -sin(hull.heading) * 9 * k))
        camera.quaternion.slerpQuaternions(from.turn, turned.setFromRotationMatrix(look.lookAt(camera.position, aim, up.set(0, 1, 0))), smooth(t * 1.5))
        if (t >= 1) { finish(); return }
      }
      lens(inside)
      camera.updateMatrixWorld()
      banks.update(camera)
      own.uEyeIn.value.copy(camera.position).applyMatrix4(other.copy(boat.matrix).invert())
      // Until somebody has driven, the wheel asks for it now and then; and whenever a hand is over it.
      const asks = phase === 'here' && !helm.driven && !still ? 0.75 * max(0, sin(min(clock, 40) * 1.5 - 0.6)) ** 2 * (clock < 9 || clock % 14 < 4.2 ? 1 : 0) : 0
      call += ((helm.held ? 0.5 : over ? 0.95 : asks) - call) * (1 - exp(-elapsed * 6))
      own.uCall.value.set(call, 0)
      veil.material.uniforms.uDark!.value = min(1, dark)
      veil.visible = dark > 0.002
    },
    go(index) { if (still && phase === 'here') stand(stop + (index < 0 ? -1 : 1)) },
    turn(right, down) {
      if (phase !== 'here') return
      const tall = (camera.fov * Math.PI) / 180
      helm.look(right * tall * 1.15, down * tall * 1.05)
    },
    release(view) { helm.release(view) },
    press(right, high) {
      if (still || phase !== 'here' || onWheel(right, high)) return
      const there = onWater(right, high)
      if (!there) return
      hull.lane = there.d
      if (helm.pace < 0.2) helm.pace = CRUISE
      // Behind one: round, by the side it is on.
      hull.round = (there.s - hull.s) * hull.bound < -5 ? (wrap(atan2(there.z - hull.z, there.x - hull.x) - hull.heading) > 0 ? 1 : -1) : 0
    },
    over(right, high) { over = onWheel(right, high); return over || (!still && phase === 'here' && !!onWater(right, high)) },
    grab(right, high) { if (!onWheel(right, high)) return false; helm.take('wheel', ...pixels(right, high)); return true },
    pull(right, high) { helm.pull(...pixels(right, high)) },
    key: (key) => !still && phase === 'here' && helm.press(key),
    loose(key) { if (key === null) helm.drop(); else helm.loose(key) },
    leave() {
      if (phase === 'out') return
      helm.drop()
      from.turn.copy(camera.quaternion)
      phase = 'out'
      clock = 0
    },
    get left() { return left },
    dispose() {
      // And she goes on floating there while one flies away from her.
      if (left && !still) { const timer = setTimeout(gone, LINGERS * 1000); clearing = () => { clearTimeout(timer); gone() } }
      else gone()
    },
  }
  const gone = (): void => {
    clearing = null
    dress(false)
    scene.remove(group)
    banks.dispose()
    tank.dispose()
    ripples.dispose()
    vaults.traverse((one) => { const { geometry, material } = one as THREE.Mesh; geometry?.dispose(); (material as THREE.Material | undefined)?.dispose() })
    water.dispose()
    for (const { geometry, material } of [boat, veil] as THREE.Mesh[]) { geometry.dispose(); (material as THREE.Material).dispose() }
  }
  return venue
}
