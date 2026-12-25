/**
 * Over Murcia in the helicopter of the hospital: one gets in by its door while the rotor begins to turn, and if nobody touches anything
 * it goes up by itself, up the river, round the tower of the cathedral, by the great tree of the Plaza Circular and the Torres Fuertes,
 * and comes down again on its platform. Whoever wants to takes the stick, or presses a place of the city to go there; and if they leave
 * it, it goes back to its round. The city under it is the same one, whole. The numbers of the flight are in `flightPlan.ts`; what the
 * hand does, in `helm.ts`; what there is to see, in `heliCraft.ts` and `heliGlass.ts`; and what one presses, in `heliDoor.ts`.
 */
import * as THREE from 'three'
import { MAP_MIN, MAP_SIZE } from '../format'
import { writeShaders } from '../shaders'
import { byTurns } from '../turns'
import { buildVeil } from './belfryAir'
import { Clay, type Vec3 } from './belfryClay'
import { smooth, wrap } from './boatPlan'
import { craftMaterial, craftUniforms } from './craftShader'
import { CRUISE, Flight, Roofs, STOPS, TOP } from './flightPlan'
import { DESK_LAMP, DOME_LAMP, GRIP, HELI, layHelicopter, LEVER_TOP, STICK_FOOT } from './heliCraft'
import type { HeliHand } from './heliDoor'
import { glassMaterial, HELI_DIALS, HELI_LIGHTS, rotorDisc, snowOutside } from './heliGlass'
import { CRAFT } from './heliPad'
import { FAN, HUB } from './heliShape'
import { Helm, type Hold } from './helm'
import type { OpenVenue, Venue } from './venue'

const { sin, cos, abs, min, max, atan2, exp, hypot, PI } = Math
/** Seconds to get in, and to be out and away from it. */
const COMES = 2.7, GOES = 1.8
/** Once one has left it, it goes on flying until nobody would see it go: out of the picture, or that many metres off; or that many seconds, whatever happens. */
const LINGERS = { from: 2, far: 900, most: 45 } as const
/** How tall the view is, in degrees; how far down one looks when one looks ahead; and on an upright screen, how far to the left, to have both its levers before one. */
const VIEW = { wide: 62, tall: 78 } as const, TILT = { wide: -0.150, tall: -0.125 } as const, ASIDE = 0.10
/** Seconds without a hand on it before it goes back to its round, and those it goes round a place that was pressed. */
const ALONE = 12, ROUNDS = 38
/** Pixels, at least, from the middle of a lever at which a finger takes it. */
const TAKES = 40
/** Seconds in each place, for whoever asked for no motion. */
const STAY = 13
/** How strong the light under it falls on the nearest roof. */
const SEARCH = 0.30
/** How fast the blades seem to go, in radians a second: slower than they do, for the eye to follow them. */
const SPIN = 15

/** Puts away at once the one that somebody has just left, if it is still there. */
let clearing: (() => void) | null = null

export const openHelicopter: OpenVenue<never> = async (host) => {
  clearing?.()
  const { scene, camera, renderer, materials, shared, data, still, rest: frame } = host
  const hand = scene.getObjectByName('heli-door')?.userData.hand as HeliHand | undefined, festive = shared.uSnow.value > 0
  const { uMoon, uMoonSun } = materials.sky.uniforms as unknown as { uMoon: { value: THREE.Vector3 }; uMoonSun: { value: THREE.Vector4 } }

  // --- What it is made of, a little at a time: the flight to it is still on ---------------------------------------------------
  const own = { ...craftUniforms(uMoon.value, uMoonSun.value.w, still), uEyeIn: { value: new THREE.Vector3() }, uHere: { value: new THREE.Vector4() }, uAwake: { value: 0 } }
  const solid = new Clay(), panes = new Clay()
  await byTurns(layHelicopter(solid, panes, festive), frame)
  const body = new THREE.Mesh(await byTurns(solid.build(), frame), craftMaterial(shared, own, { lights: HELI_LIGHTS, dials: HELI_DIALS, apart: true }))
  await frame()
  const pane = { uEyeIn: own.uEyeIn, uAwake: own.uAwake, uLively: own.uLively, uThrough: { value: new THREE.Vector4(1, 0, 0, 0) }, uWind: { value: 0 } }
  const glass = new THREE.Mesh(await byTurns(panes.build(), frame), glassMaterial(shared, pane)), uSpin = { value: new THREE.Vector2() }, disc = rotorDisc(shared, uSpin, CRAFT.rotor, HUB.blades)
  await frame()
  const machine = new THREE.Group(), veil = buildVeil(), group = Object.assign(new THREE.Group(), { name: 'heli-ride' })
  // Nearest first: what the cabin hides of the city is not worked out twice; but after the far mountains, that wipe what is before them.
  body.renderOrder = -17
  disc.renderOrder = 28
  glass.renderOrder = 30
  disc.position.set(HUB.x, HUB.y, 0)
  for (const one of [body, glass, disc]) { one.frustumCulled = false; machine.add(one) }
  machine.matrixAutoUpdate = false
  group.visible = false
  group.add(machine, veil)

  // --- The snow, that does not come in ------------------------------------------------------------------------------------------
  const inside = { value: new THREE.Matrix4() }, trial = new THREE.Group()
  const falling = scene.children.filter((one): one is THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> => (one as THREE.Points).isPoints && !!((one as THREE.Points).material as THREE.ShaderMaterial).uniforms?.uDrift)
  const weather = falling.map((one) => { const plain = (one.userData.plain ??= one.material) as THREE.ShaderMaterial; return { one, plain, outside: snowOutside(plain, inside) } })
  for (const { one, outside } of weather) trial.add(new THREE.Points(one.geometry, outside))
  for (const one of [group, trial]) await writeShaders({ renderer, camera, rest: frame, together: host.together }, one, scene)
  await host.warm(group)
  await host.warm(trial)
  const roofs = new Roofs(data.wallList)
  await frame()
  scene.add(group)

  // --- Whoever is in it ------------------------------------------------------------------------------------------------------------
  const helm = new Helm({ cruise: CRUISE, astern: -0.12, alone: ALONE, climbs: true }, still), flight = new Flight(roofs)
  // Until somebody touches it, it flies by itself.
  helm.idle = Infinity
  // For whoever tries it from outside.
  group.userData.ride = { flight, helm }
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), up = new THREE.Vector3(), turned = new THREE.Quaternion(), look = new THREE.Matrix4(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(1e-4, 1e-4, 1e-4)
  const from = { eye: new THREE.Vector3(), turn: new THREE.Quaternion() }, spin = new THREE.Quaternion(), euler = new THREE.Euler(0, 0, 0, 'YZX'), part = new THREE.Matrix4()
  /** Where the head is turned to by itself, while the city is being shown, and how much. */
  const gaze = { yaw: 0, pitch: 0, much: 0 }
  let phase: 'in' | 'here' | 'out' = 'in', clock = 0, now = 0, left = false, dark = 0, wide = camera.fov, begun = false, turns = 0.4, over: Hold | null = null, stop = 0, stayed = 0, told = -1, edge = false, going = 0, down = true
  const call = { wheel: 0, lever: 0 }, say = (text: string): void => host.onSay?.(text)

  const dress = (on: boolean): void => {
    group.visible = on
    hand?.yieldTo(on)
    for (const { one: snow, plain, outside } of weather) snow.material = on ? outside : plain
  }
  /** Its place in the air, and that of all that moves in it. */
  const pose = (elapsed: number): void => {
    const t = still ? 0 : now, { rotor, stick, lever, heading } = flight, shake = still ? 0 : rotor * (flight.down ? 0.6 : 1)
    // It never hangs quite still, and it trembles a little with its engines.
    euler.set(flight.roll + shake * (0.0060 * sin(t * 0.9) + 0.0005 * sin(t * 41)), -heading, flight.pitch + shake * (0.0045 * sin(t * 0.7 + 2) + 0.0004 * sin(t * 47 + 1)))
    machine.matrix.compose(v.set(flight.x, flight.y + shake * (0.05 * sin(t * 0.8 + 1) * (flight.down ? 0 : 1) + 0.0012 * sin(t * 44)), flight.z), spin.setFromEuler(euler), one)
    machine.updateMatrixWorld(true)
    inside.value.copy(machine.matrix).invert()
    turns = (turns + elapsed * SPIN * rotor ** 1.6) % (PI * 2)
    const { value: parts } = own.uParts, fast = smooth((rotor - 0.35) / 0.2)
    parts[HELI.stick]!.makeTranslation(...STICK_FOOT).multiply(part.makeRotationZ(-stick.y * 0.12)).multiply(part.makeRotationX(stick.x * 0.15))
    parts[HELI.lever]!.makeTranslation(LEVER_TOP[0], LEVER_TOP[1] + lever * 0.035, LEVER_TOP[2]).multiply(part.makeRotationZ(lever * 0.16))
    // Too fast to be seen, its place is taken by what they leave in the air.
    parts[HELI.rotor]!.makeTranslation(HUB.x, HUB.y, 0).multiply(part.makeRotationY(-turns)).scale(fast > 0.5 ? none : one)
    parts[HELI.fan]!.makeTranslation(FAN.x, FAN.y, 0).multiply(part.makeRotationZ(turns * 2.7))
    uSpin.value.set(turns, fast)
    disc.visible = fast > 0.5
    own.uGauge.value.set(flight.roll, flight.pitch, heading, max(0, flight.speed) * 3.6)
    own.uGauge2.value.set(flight.y - CRAFT.stands, flight.vy, rotor, lever)
    own.uHere.value.set(flight.x, flight.z, cos(heading), sin(heading))
    own.uLamp.value[0]!.set(...DESK_LAMP, 0.012 * own.uAwake.value)
    own.uLampTint.value[0]!.set(1, 0.74, 0.46)
    // The lamp of the roof goes down once one is flying, not to be seen on the glass.
    own.uLamp.value[1]!.set(...DOME_LAMP, 0.13 * own.uAwake.value * (phase === 'here' ? 1 - 0.55 * smooth(clock / 3) : 1))
    own.uLampTint.value[1]!.set(1, 0.70, 0.42)
    pane.uWind.value = min(1, 0.3 * rotor + (0.8 * max(0, flight.speed)) / TOP)
    // The lamp that looks for people, ahead of it and down: as strong as it takes to be on the roofs what it is on a pavement.
    const c = cos(heading), s = sin(heading), far = max(6, (flight.y - roofs.over(flight.x + c * 20, flight.z + s * 20, 24)) / 0.82)
    shared.uBeam.value.set(...v.set(1.83, -1.04, 0.22).applyMatrix4(machine.matrix).toArray(), still || left ? 0 : SEARCH * rotor * (1 + 0.035 * far * far))
    shared.uBeamTo.value.set(c * 0.57, -0.82, s * 0.57)
  }
  /** Where the eyes are, and where they look. */
  const seat = (): void => {
    const upright = camera.aspect < 1, yaw = helm.yaw + gaze.yaw * gaze.much + (upright ? ASIDE * (1 - gaze.much) : 0), tilt = max(-1.15, min(1.2, helm.pitch + (upright ? TILT.tall : TILT.wide) * (1 - gaze.much) + gaze.pitch * gaze.much)), out = min(1.6, abs(wrap(yaw)))
    // The head leans towards the window it looks through.
    eye.set(CRAFT.eyes[0] + 0.05 * out, CRAFT.eyes[1], CRAFT.eyes[2] - 0.07 * sin(yaw)).applyMatrix4(machine.matrix)
    aim.set(cos(yaw) * cos(tilt), sin(tilt), -sin(yaw) * cos(tilt)).transformDirection(machine.matrix).add(eye)
    up.set(0, 1, 0).transformDirection(machine.matrix).lerp(v.set(0, 1, 0), 0.35).normalize()
    turned.setFromRotationMatrix(look.lookAt(eye, aim, up))
  }
  /** Shown round, the head goes after what there is to see; as soon as somebody looks for themselves it is theirs, from where it was. */
  const watch = (elapsed: number): void => {
    const shows = !still && phase === 'here' && helm.alone && !flight.goal && flight.s !== null && helm.gazing > 5, seen = shows ? flight.tour.seen(flight.tour.at(flight.s!).turn) : null
    if (shows) helm.settle(elapsed)
    if (seen) {
      const [x, y, z] = seen.at, dx = x - flight.x, dz = z - flight.z, k = gaze.much < 0.02 ? 1 : 1 - exp(-elapsed * 2.2)
      gaze.yaw += (max(-1.75, min(1.75, wrap(flight.heading - atan2(dz, dx)))) - gaze.yaw) * k
      gaze.pitch += (max(-0.75, min(0.35, atan2(y - flight.y, hypot(dx, dz)) - 0.05)) - gaze.pitch) * k
    }
    gaze.much += ((seen ? seen.much * 0.92 : 0) - gaze.much) * (1 - exp(-elapsed * 1.1))
    if (gaze.much < 0.002) gaze.much = 0
  }
  const lens = (within: number): void => {
    const fov = wide + ((camera.aspect < 1 ? VIEW.tall : VIEW.wide) - wide) * within
    // The city sets its own when the window changes.
    if (abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
  }
  const finish = (): void => {
    left = true
    dark = 0
    veil.visible = false
    camera.fov = wide
    camera.updateProjectionMatrix()
  }
  /** Without motion: here, and after a while, in the dark, there. */
  const stand = (which: number): void => {
    stop = (which + STOPS.length) % STOPS.length
    const { x, z, y, see, say: words } = STOPS[stop]!
    // Lying down, what there is to see goes to the right of the panel, that would hide its foot; upright, it is over it already.
    const beside = camera.aspect < 1 ? 0 : Math.atan(0.42 * camera.aspect * Math.tan((VIEW.wide * PI) / 360))
    flight.hang(x, z, y, atan2(see[2] - z, see[0] - x) - beside)
    helm.face(0, 0)
    stayed = 0
    say(words)
  }
  /** What one is flying over, for whoever does not see it. */
  const tell = (elapsed: number): void => {
    if (flight.edge !== edge) { edge = flight.edge; if (edge) say('Hasta aquí llega la ciudad: el helicóptero da la vuelta solo.') }
    if (flight.down !== down) { down = flight.down; if (down) say('Posado en el helipuerto del Hospital Reina Sofía.') }
    if (flight.goal && (going += elapsed) > ROUNDS) flight.goal = null
    const turn = helm.alone && flight.s !== null ? Math.floor(flight.tour.at(flight.s).turn) - 1 : -1
    if (turn === told) return
    told = turn
    const words = flight.tour.turns[turn]?.say
    if (words) say(words)
  }

  /** Pixels of the picture, as the hand has them. */
  const pixels = (right: number, high: number): [number, number] => { const { clientWidth: w, clientHeight: h } = renderer.domElement; return [((right + 1) / 2) * w, ((1 - high) / 2) * h] }
  /** Which of its two levers is under that point: the nearer, if it is within reach of either. */
  const onLever = (right: number, high: number): Hold | null => {
    if (still || phase !== 'here') return null
    const [x, y] = pixels(right, high), { clientHeight: h } = renderer.domElement
    let found: Hold | null = null, least = 1
    for (const [which, at, tall] of [['wheel', GRIP, 0.085], ['lever', LEVER_TOP, 0.070]] as const satisfies readonly (readonly [Hold, Vec3, number])[]) {
      v.set(...at).applyMatrix4(machine.matrix)
      const away = v.distanceTo(camera.position)
      v.project(camera)
      if (v.z >= 1) continue
      const [cx, cy] = pixels(v.x, v.y), reach = max(TAKES, (tall / away / Math.tan((camera.fov * PI) / 360)) * (h / 2)), off = hypot(x - cx, y - cy) / reach
      if (off < least) { least = off; found = which }
    }
    return found
  }
  /** What of the city is under that point of the picture, if it is not too far to tell; nothing where the cabin is. */
  const onCity = (right: number, high: number): { x: number; z: number } | null => {
    v.set(right, high, 0.5).unproject(camera).sub(camera.position).normalize()
    if (v.y > -0.02) return null
    const { x, y, z } = v, far = (8 - camera.position.y) / y, there = { x: camera.position.x + x * far, z: camera.position.z + z * far }
    // The desk and the floor are down there too: what is below them is not the city.
    v.transformDirection(inside.value)
    const low = atan2(-v.y, hypot(v.x, v.z)), aside = atan2(v.z, v.x)
    if (low > 0.86 || (low > 0.36 && aside > -1.15 && aside < 0.20)) return null
    return far < 2400 && there.x > MAP_MIN.x + 200 && there.x < MAP_MIN.x + MAP_SIZE - 200 && there.z > MAP_MIN.z + 200 && there.z < MAP_MIN.z + MAP_SIZE - 200 ? there : null
  }

  /** The way in, from the platform through the window of the door; in the machine's own metres. */
  const DOOR: readonly [Vec3, Vec3] = [[1.5, 0.72, 3.2], [0.72, 0.46, 1.35]], AWAY: readonly [Vec3, Vec3, Vec3] = [[0.75, 0.45, 1.6], [-1.6, 1.3, 6.4], [-7.6, 3.6, 8.6]]
  const bezier = (out: THREE.Vector3, a: Vec3, b: Vec3, c: Vec3, d: Vec3, t: number): THREE.Vector3 => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return out.set(...([0, 1, 2].map((i) => a[i]! * k[0]! + b[i]! * k[1]! + c[i]! * k[2]! + d[i]! * k[3]!) as [number, number, number])) }
  let gateAt: Vec3 = [5, 0.9, 8.6]

  const venue: Venue = {
    indoors: null,
    get boarding() { return phase !== 'here' },
    approach() { dress(true); pose(0) },
    step(elapsed) {
      now += elapsed
      if (!begun) {
        begun = true
        dress(true)
        pose(0)
        wide = camera.fov
        from.eye.copy(camera.position)
        from.turn.copy(camera.quaternion)
        gateAt = v.copy(camera.position).applyMatrix4(inside.value).toArray()
        if (still) { phase = 'here'; own.uAwake.value = 1; pane.uThrough.value.x = 0; stand(0) }
      }
      clock += elapsed
      if (still) {
        stayed += elapsed
        if (phase === 'here') { dark = max(0, 1 - stayed / 0.45, 1 - abs(stayed - STAY) / 0.45); if (stayed > STAY) stand(stop + 1) }
      } else {
        helm.step(elapsed)
        // The rotor is already turning while one gets in, and it does not go up before one is seated.
        flight.step(elapsed, phase === 'in' ? { aside: 0, pace: 0, lift: 0, alone: false } : { aside: helm.aside, pace: helm.pace, lift: helm.lift, alone: helm.alone || phase === 'out' })
        own.uAwake.value = min(1, own.uAwake.value + elapsed / (phase === 'in' ? COMES * 0.8 : 0.5))
        if (phase === 'here') tell(elapsed)
      }
      watch(elapsed)
      pose(still ? 0 : elapsed)
      seat()
      let within = 1
      if (phase === 'in') {
        const t = min(1, clock / COMES), k = 1 - (1 - smooth(t)) ** 1.25
        within = smooth(t * 1.2 - 0.2)
        bezier(camera.position, gateAt, DOOR[0], DOOR[1], v.copy(eye).applyMatrix4(inside.value).toArray(), k).applyMatrix4(machine.matrix)
        // First at the seat one is getting into, and to the front as one sits down.
        aim.set(0.55, 0.05, -0.1).applyMatrix4(machine.matrix)
        from.turn.slerp(spin.setFromRotationMatrix(look.lookAt(camera.position, aim, up.set(0, 1, 0))), 1 - exp(-elapsed * 5))
        camera.quaternion.slerpQuaternions(from.turn, turned, smooth((t - 0.42) / 0.55))
        pane.uThrough.value.x = 1 - smooth((t - 0.86) / 0.14)
        if (t >= 1) { phase = 'here'; clock = 0; say('En la cabina del helicóptero del Hospital Reina Sofía. Despega solo y da un paseo sobre Murcia; las flechas lo llevan, la barra espaciadora lo sube, y arrastrando se mira alrededor. Escape sale a la ciudad.') }
      } else if (phase === 'here') {
        pane.uThrough.value.x = 0
        camera.position.copy(eye)
        camera.quaternion.copy(turned)
      } else if (still) { dark = min(1, clock * 5); if (clock > 0.3) { finish(); return } }
      else {
        // Out by the same door, and it goes away from one.
        const t = min(1, clock / GOES), k = t * t * (2 - t)
        within = 1 - smooth(t)
        pane.uThrough.value.x = smooth(t * 8)
        bezier(camera.position, v.copy(eye).applyMatrix4(inside.value).toArray(), AWAY[0], AWAY[1], AWAY[2], k).applyMatrix4(machine.matrix)
        aim.set(5 - 4 * k, 0.2, -1.5 * k).applyMatrix4(machine.matrix)
        camera.quaternion.slerpQuaternions(from.turn, turned.setFromRotationMatrix(look.lookAt(camera.position, aim, up.set(0, 1, 0))), smooth(t * 1.6))
        if (t >= 1) { finish(); return }
      }
      lens(within)
      camera.updateMatrixWorld()
      own.uEyeIn.value.copy(camera.position).applyMatrix4(inside.value)
      // Until somebody has flown it, now and then its stick asks for a hand, and its lever after it; and whenever there is one over them.
      const asks = (after: number): number => (phase === 'here' && !helm.driven && !still ? 0.8 * max(0, sin((min(clock, 60) % 13) * 1.7 - after)) ** 2 * ((clock % 13) * 1.7 - after < 2 * PI && (clock % 13) * 1.7 > after ? 1 : 0) : 0)
      const near = 1 - exp(-elapsed * 6)
      call.wheel += ((helm.held === 'wheel' ? 0.45 : over === 'wheel' ? 0.95 : asks(1.6)) - call.wheel) * near
      call.lever += ((helm.held === 'lever' ? 0.45 : over === 'lever' ? 0.95 : asks(4.7)) - call.lever) * near
      own.uCall.value.set(call.wheel, call.lever)
      veil.material.uniforms.uDark!.value = min(1, dark)
      veil.visible = dark > 0.002
    },
    go(index) { if (still && phase === 'here') stand(stop + (index < 0 ? -1 : 1)) },
    turn(right, down_) {
      if (phase !== 'here') return
      if (gaze.much) { helm.put(helm.yaw + gaze.yaw * gaze.much, helm.pitch + (gaze.pitch - (camera.aspect < 1 ? TILT.tall : TILT.wide)) * gaze.much); gaze.much = 0 }
      const tall = (camera.fov * PI) / 180
      helm.look(right * tall * 1.15, down_ * tall * 1.05)
    },
    release(view) { helm.release(view) },
    press(right, high) {
      if (still || phase !== 'here' || onLever(right, high)) return
      const there = onCity(right, high)
      if (!there) return
      flight.goal = there
      going = 0
      if (helm.pace < 0.25) helm.pace = CRUISE
    },
    over(right, high) { over = onLever(right, high); return over !== null || (!still && phase === 'here' && !!onCity(right, high)) },
    grab(right, high) { const which = onLever(right, high); if (!which) return false; helm.take(which, ...pixels(right, high)); return true },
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
      if (!left || still) { gone(); return }
      // It goes on with its round there while one goes away from it: nobody steps it any more but its own picture.
      const since = performance.now(), sight = new THREE.Frustum(), ball = new THREE.Sphere(new THREE.Vector3(), 9), timer = setTimeout(() => clearing?.(), LINGERS.most * 1000)
      let last = since
      clearing = () => { clearTimeout(timer); gone() }
      flight.goal = null
      body.onBeforeRender = (_renderer, _scene, by) => {
        if (by !== camera) return
        const time = performance.now(), elapsed = min(0.05, (time - last) / 1000)
        last = time
        now += elapsed
        flight.step(elapsed, { aside: 0, pace: CRUISE, lift: 0, alone: true })
        pose(elapsed)
        own.uEyeIn.value.copy(camera.position).applyMatrix4(inside.value)
        ball.center.set(flight.x, flight.y, flight.z)
        const seen = sight.setFromProjectionMatrix(look.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)).intersectsSphere(ball)
        // Not in the middle of a picture.
        if (time - since > LINGERS.from * 1000 && (!seen || ball.center.distanceTo(camera.position) > LINGERS.far)) { body.onBeforeRender = () => {}; setTimeout(() => clearing?.(), 0) }
      }
    },
  }
  const gone = (): void => {
    clearing = null
    body.onBeforeRender = () => {}
    dress(false)
    scene.remove(group)
    for (const { outside } of weather) outside.dispose()
    for (const { geometry, material } of [body, glass, disc, veil] as THREE.Mesh[]) { geometry.dispose(); (material as THREE.Material).dispose() }
  }
  return venue
}
