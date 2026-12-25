/**
 * Going round on the wheel: one gets into the cabin that has come down for it, sits, and sees Murcia from every height until one has had
 * enough. Whoever does not look anywhere is shown it: the cathedral on the way up, the roofs and the river from the top, the footbridge on
 * the way down. The city stays drawn round it, the same one. The numbers are in `wheelPlan.ts`; what there is to see, in `wheelCabin.ts`,
 * `wheelIron.ts` and `wheelShader.ts`; and the wheel that is seen from the city, with the hand that turns it, in `../wheel.ts`.
 */
import * as THREE from 'three'
import { writeShaders } from '../shaders'
import { byTurns } from '../turns'
import type { WheelHand } from '../wheel'
import { buildVeil } from './belfryAir'
import { Clay } from './belfryClay'
import type { OpenVenue, Venue } from './venue'
import { layCabin, layGlass } from './wheelCabin'
import { layIron, strew } from './wheelIron'
import { along, CABIN, EYES, type Exit, gazeAt, GOES, Hanging, leanAt, leaving, LOW, PACE, pinAt, rideAt, seated, smooth, TURN, type Vec3, wayIn, wayOut, WHEEL } from './wheelPlan'
import { GLASS_FRAGMENT, LED_FRAGMENT, LED_VERTEX, snowRound, WHEEL_FRAGMENT, WHEEL_VERTEX } from './wheelShader'

const { PI, sin, cos, abs, min, max, atan2, exp, hypot } = Math
/** Seconds to come in, and before the wheel starts once one is sitting. */
const COMES = 3.4
/** Seconds the fine one stays in its place once one has left it: from as far as one is by then nobody sees it change. */
const LINGERS = 2.6
/** How tall the view is, in degrees: more than over the city, as one sees from a small room. */
const VIEW = { wide: 60, tall: 74 } as const
/** The nearest thing drawn, in metres: the bench is closer than anything in the city ever is. */
const NEAR = 0.2
/** Cabins to each side of the rider's that are the fine ones. */
const ASIDE = 3
/** For whoever wants less motion the wheel does not turn: one is in a few places of the turn, a while in each. In cabins from the platform. */
const STOPS = [21, 31, 8, 14], STAY = 13

const wrap = (a: number): number => atan2(sin(a), cos(a))
/** Puts away at once the one that somebody has just left, if it is still there. */
let clearing: (() => void) | null = null

export const openWheel: OpenVenue<never> = async (host) => {
  clearing?.()
  const { scene, camera, renderer, shared, still, small, rest: frame } = host
  const wheel = scene.getObjectByName('wheel'), hand = wheel?.userData.hand as WheelHand | undefined
  if (!wheel || !hand) throw new Error('[city] there is no wheel')
  const group = new THREE.Group()
  group.name = 'wheel-ride'
  group.position.set(WHEEL.x, WHEEL.hub, WHEEL.z)
  group.rotation.y = WHEEL.along
  group.updateMatrixWorld(true)
  group.visible = false
  const own = {
    uAngle: { value: 0 }, uLively: { value: still ? 0 : 1 }, uMine: { value: 0 }, uHang: { value: new THREE.Vector4() }, uWithin: { value: 0 }, uPanes: { value: 1 }, uHot: { value: 0.16 },
    uCity: { value: group.matrixWorld }, uEye: { value: new THREE.Vector3() },
  }
  const uniforms = { ...shared, ...own }, uCabin = { value: new THREE.Vector4(WHEEL.x, WHEEL.hub, WHEEL.z, 0) }

  // --- What it is made of, a little at a time: the flight is still on -------------------------------------------------
  const solid = new Clay(), panes = new Clay(), iron = new Clay()
  await byTurns(layCabin(solid, !small), frame)
  layGlass(panes)
  await frame()
  await byTurns(layIron(iron, !small), frame)
  await frame()
  const fine: Record<string, string> = small ? {} : { FINE: '' }, dress_ = (fragmentShader: string, extra: THREE.ShaderMaterialParameters, defines: Record<string, string> = {}): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms, vertexShader: WHEEL_VERTEX, fragmentShader, side: THREE.DoubleSide, defines: { ...fine, ...defines }, ...extra })
  /** The far ones first, for the glass of the near ones to go over theirs. */
  const slots = [...Array.from({ length: ASIDE }, (_, i) => [ASIDE - i, i - ASIDE]).flat(), 0]
  const crowd = (geometry: THREE.BufferGeometry): THREE.InstancedBufferGeometry => {
    const all = new THREE.InstancedBufferGeometry()
    for (const [name, attribute] of Object.entries(geometry.attributes)) all.setAttribute(name, attribute)
    all.setIndex(geometry.index)
    // Measured already: once the card has it, there is nothing left here to measure.
    all.boundingSphere = geometry.boundingSphere
    all.boundingBox = geometry.boundingBox
    all.setAttribute('aSlot', new THREE.InstancedBufferAttribute(new Float32Array(slots.flatMap((k) => [k, k ? 1 : 0.42, (k * 0.37 + 9) % 1])), 3))
    all.instanceCount = slots.length
    return all
  }
  const cabins = new THREE.Mesh(crowd(await byTurns(solid.build(), frame)), dress_(WHEEL_FRAGMENT, {}, { HUNG: '' }))
  await frame()
  const frameOf = new THREE.Mesh(await byTurns(iron.build(), frame), dress_(WHEEL_FRAGMENT, {}))
  await frame()
  const glass = new THREE.Mesh(crowd(await byTurns(panes.build(), frame)), dress_(GLASS_FRAGMENT, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, { HUNG: '' }))
  const leds = new THREE.Points(strew(!small), new THREE.ShaderMaterial({ uniforms, vertexShader: LED_VERTEX, fragmentShader: LED_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }))
  await frame()
  const veil = buildVeil(), pieces = [cabins, frameOf, leds, glass, veil]
  // Nearest first: what the cabin hides of the city is not worked out twice. But after the far mountains, that wipe what is before them
  // (the seals of `sierra.ts` and `monteagudo.ts`, at -19). The glass after everything that shines, the snow too.
  cabins.renderOrder = -17
  frameOf.renderOrder = -16
  leds.renderOrder = 11
  glass.renderOrder = 30
  cabins.onBeforeRender = (_renderer, _scene, from) => {
    if (from !== camera) return
    group.worldToLocal(own.uEye.value.copy(camera.position))
  }
  for (const one of pieces) { one.frustumCulled = false; one.matrixAutoUpdate = false; group.add(one) }

  // --- What the city gives up meanwhile ----------------------------------------------------------------------------------
  const falling = scene.children.filter((one): one is THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> => (one as THREE.Points).isPoints && !!((one as THREE.Points).material as THREE.ShaderMaterial).uniforms?.uDrift)
  const weather = falling.map((one) => { const plain = (one.userData.plain ??= one.material) as THREE.ShaderMaterial; return { one, plain, round: snowRound(plain, uCabin) } })
  const trial = new THREE.Group()
  for (const { one, round } of weather) trial.add(new THREE.Points(one.geometry, round))
  for (const one of [group, trial]) await writeShaders({ renderer, camera, rest: frame, together: host.together }, one, scene)
  await host.warm(group)
  await host.warm(trial)
  scene.add(group)

  // --- Whoever is in it -----------------------------------------------------------------------------------------------------
  const { turning } = hand, hanging = new Hanging(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3()
  /** `at`: from the pin of the cabin. */
  const me = { at: [0, EYES, 0] as Vec3, yaw: PI, pitch: 0 }, want = { yaw: 0, pitch: 0 }, fling = { yaw: 0, pitch: 0 }
  let mine = 0, phase: 'wait' | 'in' | 'here' | 'back' | 'out' = 'wait', clock = 0, now = 0, left = false, dark = 0, begun = false, side = 1, yaw0 = PI, upright = camera.aspect < 1
  let taken = false, dragged = false, wide = camera.fov, close = camera.near, exit: Exit | null = null, from: Vec3 = me.at, open = 0, seat = 0, stop = 0, stayed = 0, told = false, lap = 0
  const say = (text: string): void => host.onSay?.(text)
  /** The turn of the rider's cabin. */
  const turn = (): number => turning.angle + mine * TURN

  /** Puts the fine one on, or the city back as it was. */
  const dress = (on: boolean): void => {
    group.visible = on
    mine = turning.coming
    hand.yieldTo(on ? { at: mine, aside: ASIDE, eye: camera } : null)
    for (const { one, plain, round } of weather) one.material = on ? round : plain
  }
  hand.moved = null
  const follow = (angle: number): void => {
    own.uAngle.value = angle
    own.uMine.value = angle + mine * TURN
    uCabin.value.w = own.uMine.value
  }

  const walk = (elapsed: number): void => {
    clock = phase === 'back' ? max(0, clock - elapsed * 1.5) : min(COMES, clock + elapsed)
    const t = clock / COMES, gaze = gazeAt(LOW, upright, true), points = wayIn(side, upright, gaze.yaw), [u, y, w] = along(points, 1 - (1 - t) ** 1.35), pin = pinAt(LOW)
    me.at = [u - pin[0], y - pin[1], w - pin[2]]
    me.yaw = yaw0 + wrap(PI - yaw0) * smooth(t / 0.5) + wrap(gaze.yaw - PI) * smooth((t - 0.48) / 0.52)
    me.pitch = -0.02 - 0.13 * sin(PI * smooth(t / 0.9)) + (gaze.pitch + 0.02) * smooth((t - 0.5) / 0.5)
    seat = smooth((t - 0.6) / 0.4)
    open = min(1, open + elapsed * 1.7)
    if (phase === 'back') { if (t <= 0) finish() } else if (t >= 1) sit()
  }
  const sit = (): void => {
    phase = 'here'
    seat = 1
    Object.assign(want, { yaw: me.yaw, pitch: me.pitch })
    if (!still) turning.go(rideAt)
    say('Dentro de una cabina de la noria, junto al río. Sube despacio hasta los cincuenta y seis metros y vuelve a bajar, sin parar. Las flechas miran alrededor y Escape sale a la ciudad.')
  }
  const look = (elapsed: number): void => {
    open = max(0, open - elapsed * 1.25)
    if (still) visit(elapsed)
    const here = turn(), gaze = gazeAt(here, upright, lap < 1)
    if (!still && lap < 1 && sin(here) > 0) lap = 1
    if (!taken) { want.yaw += wrap(gaze.yaw - want.yaw) * (1 - exp(-elapsed * 1.6)); want.pitch += (gaze.pitch - want.pitch) * (1 - exp(-elapsed * 1.6)) }
    else if (!dragged) {
      want.yaw += fling.yaw * elapsed
      want.pitch += fling.pitch * elapsed
      const rub = exp(-elapsed * 4.5)
      fling.yaw *= rub
      fling.pitch *= rub
    }
    want.pitch = max(-1.05, min(1.1, want.pitch))
    const near = still ? 1 : 1 - exp(-elapsed * 16)
    me.yaw += wrap(want.yaw - me.yaw) * near
    me.pitch += (want.pitch - me.pitch) * near
    // The head goes round the seat after the eyes, later than they do.
    const at = seated(me.yaw, upright, leanAt(here)), slow = still ? 1 : 1 - exp(-elapsed * 5)
    me.at = me.at.map((c, i) => c + (at[i]! - c) * slow) as unknown as Vec3
    if (!told && !still && sin(turn()) > 0.985) { told = true; say('Arriba del todo. Delante, la torre de la catedral; abajo, los tejados nevados, el Malecón y el río.') }
  }
  /** Without motion: here, and after a while, in the dark, there. */
  const visit = (elapsed: number): void => {
    stayed += elapsed
    dark = max(0, 1 - abs(stayed - STAY) / 0.45, 1 - (stayed + (stop || told ? 0 : 9)) / 0.45)
    if (stayed < STAY) return
    stayed = -0.45
    stand((stop + 1) % STOPS.length)
  }
  const stand = (which: number): void => {
    stop = which
    turning.angle = LOW + STOPS[stop]! * TURN - mine * TURN
    hand.turn()
    taken = false
    told = true
    const { yaw, pitch } = gazeAt(turn(), upright)
    Object.assign(want, { yaw, pitch })
    Object.assign(me, { yaw, pitch, at: seated(yaw, upright, leanAt(turn())) })
    say(['Arriba del todo: la torre de la catedral y los tejados nevados.', 'Bajando, con el Malecón y su paseo iluminado.', 'Subiendo otra vez, sobre los árboles del plano.', 'Más arriba, con la catedral delante y el río a un lado.'][stop]!)
  }
  /** Through a window, and away from the wheel, turning to see it as one goes. */
  const goOut = (elapsed: number): void => {
    clock += elapsed
    if (still) { dark = min(1, clock * 5); if (clock > 0.3) { me.at = leaving(from, exit!, 1, pinAt(turn()), upright); turnedAway(1); finish() } return }
    const t = min(1, clock / GOES)
    me.at = leaving(from, exit!, t, pinAt(turn()), upright)
    seat = 1 - smooth(t / 0.4)
    // It opens for one to go out, and it is there again behind one.
    own.uPanes.value = 1 - smooth(t / 0.09) + smooth((t - 0.5) / 0.2)
    turnedAway(t)
    if (t >= 1) finish()
  }
  let yawOut = 0, pitchOut = 0
  /** First where one goes, and then back at the wheel, whole. */
  const turnedAway = (t: number): void => {
    const { out } = exit!, forth = yawOut + wrap(atan2(out[0], out[1]) - yawOut) * smooth(t / 0.3), pin = pinAt(turn()), u = pin[0] + me.at[0], w = me.at[2], back = smooth((t - 0.4) / 0.6)
    me.yaw = forth + wrap(atan2(-u, -w) - forth) * back
    me.pitch = pitchOut * (1 - smooth(t / 0.3)) + atan2(WHEEL.hub - pin[1] - me.at[1], hypot(u, w)) * 0.8 * back
  }
  const finish = (): void => {
    left = true
    dark = 0
    seat = 0
    see()
    camera.fov = wide
    camera.near = close
    camera.up.set(0, 1, 0)
    camera.updateProjectionMatrix()
    veil.visible = false
    own.uWithin.value = 0
    own.uPanes.value = 1
    hand.aboard = false
    turning.go(() => PACE)
  }

  /** The eye where one is, hung with the cabin as much as one is in it. */
  const see = (): void => {
    const { lean, roll } = hanging, breath = still ? 0 : seat * 0.004 * sin(now * 1.3), pin = pinAt(turn())
    const hung = ([x, y, z]: Vec3, k: number): [number, number, number] => {
      const a = lean * k, b = roll * k, p = x * cos(a) - y * sin(a), q = x * sin(a) + y * cos(a)
      return [p, q * cos(b) + z * sin(b), z * cos(b) - q * sin(b)]
    }
    const [x, y, z] = hung([me.at[0], me.at[1] + breath, me.at[2]], seat), yaw = me.yaw + (still ? 0 : 0.0016 * sin(now * 0.57)), pitch = me.pitch + (still ? 0 : 0.0014 * sin(now * 0.81 + 1))
    const [a, b, c] = hung([sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)], seat), top = hung([0, 1, 0], seat)
    eye.set(pin[0] + x, pin[1] + y - WHEEL.hub, z)
    aim.set(eye.x + a, eye.y + b, eye.z + c)
    camera.position.copy(group.localToWorld(eye))
    camera.up.copy(up.set(...top).transformDirection(group.matrixWorld))
    camera.lookAt(group.localToWorld(aim))
    const inside = phase === 'in' || phase === 'back' ? smooth(clock / COMES / 0.7) : phase === 'out' ? 1 - smooth((clock / GOES - 0.4) / 0.6) : phase === 'wait' ? 0 : 1, fov = wide + ((camera.aspect < 1 ? VIEW.tall : VIEW.wide) - wide) * (still ? 1 : inside)
    // The city sets its own when the window changes.
    if (abs(camera.fov - fov) > 0.01 || camera.near !== NEAR) { camera.fov = fov; camera.near = NEAR; camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
    own.uWithin.value = abs(me.at[0]) < CABIN.half && abs(me.at[2]) < CABIN.deep ? 1 : 0
    own.uHang.value.set(lean, roll, smooth(open), 0)
    veil.material.uniforms.uDark!.value = min(1, dark)
    veil.visible = dark > 0.002
  }

  const venue: Venue = {
    indoors: null,
    get boarding() { return phase !== 'here' },
    // The cabin is on its way down already (`../wheel.ts`): this is only the finer one in its place.
    approach() { dress(true); hand.moved = follow; hand.turn() },
    step(elapsed) {
      if (!begun) {
        begun = true
        dress(true)
        hand.moved = follow
        hand.aboard = true
        wide = camera.fov
        close = camera.near
        const p = group.worldToLocal(eye.copy(camera.position)), pin = pinAt(LOW)
        side = p.x < 0 ? -1 : 1
        me.at = [p.x - pin[0], p.y + WHEEL.hub - pin[1], p.z]
        yaw0 = atan2(side * 0.2 - p.x, -p.z)
        me.yaw = yaw0
        me.pitch = -0.02
        if (!still && !turning.halted) { turning.call(1.6); mine = turning.coming; hand.yieldTo({ at: mine, aside: ASIDE, eye: camera }) }
        hand.turn()
        if (still) { phase = 'here'; seat = 1; stand(0) }
      }
      now += elapsed
      if (camera.aspect < 1 !== upright) upright = !upright
      if (!still) {
        turning.step(elapsed)
        hanging.step(elapsed, turn(), turning.pace, now, 0.5 + 0.5 * sin(now * 0.43) * sin(now * 0.17 + 1))
      }
      hand.turn()
      if (phase === 'wait' && (still || turning.waiting)) phase = 'in'
      if (phase === 'in' || phase === 'back') walk(elapsed)
      else if (phase === 'here') look(elapsed)
      else if (phase === 'out') goOut(elapsed)
      if (!left) see()
    },
    // There is one thing after another only for whoever is not moved.
    go(index) { if (still && phase === 'here') { stayed = -0.45; stand((((stop + (index < 0 ? -1 : 1)) % STOPS.length) + STOPS.length) % STOPS.length) } },
    turn(right, down) {
      if (phase !== 'here') return
      taken = dragged = true
      const tall = (camera.fov * PI) / 180, yaw = right * tall * 1.15, pitch = down * tall * 1.05
      want.yaw += yaw
      want.pitch += pitch
      fling.yaw = still ? 0 : fling.yaw * 0.6 + yaw * 0.4 * 60 * 0.35
      fling.pitch = still ? 0 : fling.pitch * 0.6 + pitch * 0.4 * 60 * 0.35
    },
    release() { dragged = false },
    // Nothing in it is for pressing: it is for looking.
    press() {},
    over: () => false,
    key(key) {
      const way = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, readonly [number, number]>)[key]
      if (!way || phase !== 'here') return false
      taken = true
      fling.yaw = fling.pitch = 0
      want.yaw += way[0] * 0.3
      want.pitch += way[1] * 0.2
      return true
    },
    leave() {
      if (phase === 'out' || phase === 'back') return
      if (phase === 'wait') { finish(); return }
      // Not sitting yet: back the way one came.
      if (phase === 'in' && clock < COMES * 0.8) { phase = 'back'; return }
      turning.go(() => PACE)
      from = [...me.at]
      yawOut = me.yaw
      pitchOut = me.pitch
      exit = wayOut(turn(), me.yaw, from, upright)
      phase = 'out'
      clock = 0
    },
    get left() { return left },
    dispose() {
      // And it goes on standing there while one flies away from it.
      if (left && !still) { const timer = setTimeout(gone, LINGERS * 1000); clearing = () => { clearTimeout(timer); gone() } }
      else gone()
    },
  }
  const gone = (): void => {
    clearing = null
    hand.moved = null
    hand.aboard = false
    // Somebody turned back on the way.
    if (!begun && !still) turning.go(() => PACE)
    dress(false)
    scene.remove(group)
    for (const { round } of weather) round.dispose()
    for (const { geometry, material } of pieces as THREE.Mesh[]) { geometry.dispose(); (material as THREE.Material).dispose() }
  }
  return venue
}

