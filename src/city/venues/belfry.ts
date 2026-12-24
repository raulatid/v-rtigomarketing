/**
 * Being in the belfry: a pair of eyes a metre and sixty-five over its floor, that walk from bell to bell, look round and have a hand to
 * ring with. The city stays drawn round it, the same one, through its twelve openings. What there is to see is made in `belfryRoom.ts`,
 * `belfryCast.ts`, `belfryHung.ts` and `belfryAir.ts`; how it moves and sounds, in `belfrySwing.ts` and `belfryVoice.ts`.
 */
import * as THREE from 'three'
import { writeShaders } from '../shaders'
import { byTurns } from '../turns'
import { type AirUniforms, buildFlakes, buildHalos, buildPigeons, buildVeil, BURSTS } from './belfryAir'
import { AXIS, type Front, FRONTS, HUNG, indoors, outdoors, ROOM } from './belfryBells'
import { armOf, castBells, yokeOf } from './belfryCast'
import { Clay } from './belfryClay'
import { hangLanterns, LAMPS, layRopes, restOf } from './belfryHung'
import { paintMarks } from './belfryMarks'
import { buildRoom } from './belfryRoom'
import { BELFRY_VERTEX, BRONZE_FRAGMENT, CLAY_FRAGMENT, LANTERNS, ROPES, THINGS } from './belfryShader'
import { hollowStone, snowOutside } from './belfryShell'
import { type Pull, strengthOf, Swing } from './belfrySwing'
import { createVoice } from './belfryVoice'
import type { OpenVenue, Venue } from './venue'

const { PI, sin, cos, abs, min, max, hypot, atan2, exp } = Math
/** Eyes over the floor; metres a second on foot; seconds to come in and to go out. */
const EYES = 1.65, PACE = 2.5, COMES = 2.9, GOES = 2.6
/** Seconds it stays in its place once one has left it. */
const LINGERS = 2.6
/** How warm the bells are from outside, going in and coming out alike: without it the bronze left behind was green, and it had been gold. */
const ABROAD = 0.5
/** Where the way in begins and the way out ends, from the axis. */
export const DOORSTEP = 13
/** How tall the view is, in degrees: more than over the city, as one sees from a room. */
const VIEW = { wide: 60, tall: 74 } as const
/** Metres a second of the clapper for one press, and of one more in the same swing. */
const PRESS = 2.1
/** Pixels a finger or a pointer may miss a bell by. */
const MISS = { finger: 24, mouse: 10 } as const

const smooth = (t: number): number => { const k = max(0, min(1, t)); return k * k * (3 - 2 * k) }
const wrap = (a: number): number => atan2(sin(a), cos(a))

interface Stand { x: number; z: number; yaw: number; pitch: number }
/** Where one stands to ring a bell, and how one looks at it. Never closer than 0.4 to the stair at one's back: the camera cuts what is at 0.3, and the corners of the picture get there first. */
export function standAt(k: number, upright: boolean): Stand {
  const { bell, pivot, mouth, shoulder } = HUNG[k]!, { out, right } = FRONTS[bell.front], w0 = pivot[0] * out[0] + pivot[2] * out[1], u0 = pivot[0] * right[0] + pivot[2] * right[1]
  const [u, w, y] = bell.level === 'great' ? [upright ? -0.12 : -0.5, upright ? 1.72 : 1.78, pivot[1] - mouth + bell.tall * (upright ? 0.5 : 0.36)]
    : bell.level === 'low' ? [bell.side * 2.5, 2.05, pivot[1] - (mouth + shoulder) * 0.5] : [bell.side * 2.35, -0.35, pivot[1] - (mouth + shoulder) * 0.5 - (upright ? 0.4 : 1)]
  const du = u0 - u, dw = w0 - w, x = right[0] * u + out[0] * w, z = right[1] * u + out[1] * w
  return { x, z, yaw: atan2(right[0] * du + out[0] * dw, right[1] * du + out[1] * dw), pitch: atan2(y - ROOM.floor - EYES, hypot(du, dw)) }
}
const told = (k: number): string => { const { name, year, wide } = HUNG[k]!.bell; return `campana ${name}, de ${year}, ${wide.toFixed(2).replace('.', ',')} metros de boca` }

/** Puts away at once the one that somebody has just left, if it is still there. */
let clearing: (() => void) | null = null

export const openBelfry: OpenVenue<never> = async (host) => {
  clearing?.()
  const { scene, camera, renderer, shared, still, small } = host, frame = host.rest, fine = small ? 1 : 2
  const group = new THREE.Group()
  group.name = 'belfry'
  group.position.set(AXIS.x, 0, AXIS.z)
  group.rotation.y = AXIS.turn
  group.updateMatrixWorld(true)
  group.visible = false
  const many = (n: number): THREE.Vector4[] => Array.from({ length: n }, () => new THREE.Vector4()), points = (n: number): THREE.Vector3[] => Array.from({ length: n }, () => new THREE.Vector3())
  const marks = await byTurns(paintMarks(small), frame)
  await frame()
  const own = {
    uEye: { value: new THREE.Vector3() },
    uLamp: { value: many(LANTERNS) }, uLampTurn: { value: LAMPS.map(({ turn }) => new THREE.Vector2(-turn - PI / 4, 0)) },
    uPivot: { value: many(THINGS) }, uSwing: { value: many(THINGS) }, uCast: { value: many(ROPES) },
    uFrom: { value: points(ROPES) }, uBend: { value: points(ROPES) }, uTo: { value: points(ROPES) },
    uMarks: { value: marks },
    uBurst: { value: many(BURSTS).map((one) => one.setW(-100)) }, uBurstSize: { value: many(BURSTS) }, uFlock: { value: new THREE.Vector2(-1, 1) }, uNow: { value: 0 },
  }
  const uniforms = { ...shared, ...own } satisfies AirUniforms & Record<string, THREE.IUniform>
  HUNG.forEach(({ bell, pivot, hinge }, k) => {
    own.uPivot.value[k]!.set(...pivot, bell.swings ? bell.front : -bell.front - 1)
    own.uSwing.value[k]!.set(0, 0, hinge, ABROAD)
    // The great ones each bear their own legend; the rest share one. What they wear differs from one to the next.
    own.uCast.value[k]!.set(bell.wide / 2, bell.tall, bell.level === 'great' && !bell.swings ? [0, 3, 2, 1][k]! : 3, k)
  })
  LAMPS.forEach(({ at }, i) => own.uPivot.value[ROPES + i]!.set(at[0], at[1], at[2], i))

  // --- What it is made of, a little at a time: the flight is still on -------------------------------------------------
  const clay = new Clay(), metal = new Clay()
  await byTurns(buildRoom(clay, fine), frame)
  await frame()
  await byTurns(castBells(clay, metal, fine), frame)
  await frame()
  hangLanterns(clay, ROPES, fine)
  await frame()
  layRopes(clay, fine)
  await frame()
  const made = (fragmentShader: string): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms, vertexShader: BELFRY_VERTEX, fragmentShader, side: THREE.DoubleSide, defines: small ? {} : { FINE: '' } })
  const room = new THREE.Mesh(await byTurns(clay.build(), frame), made(CLAY_FRAGMENT))
  await frame()
  const bronze = new THREE.Mesh(await byTurns(metal.build(), frame), made(BRONZE_FRAGMENT))
  await frame()
  const flakes = buildFlakes(uniforms, small), pigeons = buildPigeons(uniforms, small), halos = buildHalos(uniforms), veil = buildVeil()
  // Nearest first: what the room hides of the city is not worked out twice. But after the far mountains, that wipe what is
  // before them (the seals of `sierra.ts` and `monteagudo.ts`, at -19).
  room.renderOrder = -17
  bronze.renderOrder = -18
  for (const one of [room, bronze, flakes, pigeons, halos]) one.frustumCulled = false
  // Seen from the air too, on the way in and out.
  bronze.onBeforeRender = (_renderer, _scene, from) => { if (from === camera) { const { x, y, z } = camera.position, [a, b] = indoors(x, z); own.uEye.value.set(a, y, b) } }
  for (const one of [room, bronze, pigeons, flakes, halos, veil]) { one.matrixAutoUpdate = false; group.add(one) }

  // --- What the city gives up meanwhile ----------------------------------------------------------------------------------
  const tower = scene.getObjectByName('catedral') as THREE.Mesh | undefined, daylight = tower?.material, hollow = tower ? hollowStone(shared, !small) : null
  const falling = scene.children.filter((one): one is THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial> => (one as THREE.Points).isPoints && !!((one as THREE.Points).material as THREE.ShaderMaterial).uniforms?.uDrift)
  // What it wears by itself: the wheel changes it too, and one may go from there to here.
  const weather = falling.map((one) => { const before = (one.userData.plain ??= one.material) as THREE.ShaderMaterial; return { one, before, inside: snowOutside(before) } })

  // Every shader and every piece on the card before anybody sees them.
  const trial = new THREE.Group(), sheet = new THREE.PlaneGeometry(1, 1)
  if (tower && hollow) {
    const twin = new THREE.Mesh(sheet, hollow), rails = new THREE.Mesh(sheet, hollow.userData.railings as THREE.Material)
    // Always the one that stands there: its detail may come while this waits, and the plain one goes with it.
    Object.defineProperty(twin, 'geometry', { get: () => tower.geometry })
    Object.defineProperty(rails, 'geometry', { get: () => (tower.children[0] as THREE.Mesh | undefined)?.geometry ?? tower.geometry })
    trial.add(twin, rails)
  }
  for (const { one, inside } of weather) trial.add(new THREE.Points(one.geometry, inside))
  for (const one of [group, trial]) await writeShaders({ renderer, camera, rest: frame, together: host.together }, one, scene)
  await host.warm(group)
  await host.warm(trial)
  renderer.initTexture(marks)
  sheet.dispose()
  scene.add(group)

  // --- Whoever is in it -----------------------------------------------------------------------------------------------------
  const swings = HUNG.map(({ bell, clapper, hinge, reach }) => new Swing({ swings: bell.swings, clapper, hinge, reach, wide: bell.wide })), voice = createVoice(HUNG.map(({ bell }) => bell))
  // By which front one comes is known at the gate, not before: this is made while the flight is on.
  const me = { x: 0, z: DOORSTEP, y: ROOM.floor + EYES, yaw: PI, pitch: 0 }, want = { yaw: 0, pitch: 0 }, fling = { yaw: 0, pitch: 0 }, gate = { high: me.y }
  let front: Front = 0, wide = camera.fov
  let upright = camera.aspect < 1, at: number = 0, now = 0, clock = 0, phase: 'in' | 'here' | 'walk' | 'out' = 'in', left = false, dark = 0
  let from: Stand = { ...me }, to: Stand = standAt(at, upright), length = COMES, turning = 0, pointed = -1, greeted = -1, steps = 0, shake = 0, shook = 0, facing = -1
  let held: { k: number; to: number; angle: number; at: number } | null = null, dragged = false
  const ends = HUNG.map((_, k) => ({ at: new THREE.Vector3(...restOf(k)), speed: new THREE.Vector3(), rest: new THREE.Vector3(...restOf(k)) })), hand = new THREE.Vector3()
  const swaying = LAMPS.map(({ long }, i) => ({ angle: 0.02 * (i - 1.5), speed: 0, long })), eye = own.uEye.value, ray = { from: new THREE.Vector3(), to: new THREE.Vector3() }
  const say = (text: string): void => host.onSay?.(text)
  const place = new THREE.Vector3(), aim = new THREE.Vector3()

  /** What is under a point of the picture: a bell, by itself or by its rope; the nearest that nothing hides. */
  const under = (right: number, up: number): number => {
    sightTo(right, up)
    const { from: o, to: d } = ray, slack = ((innerWidth < 760 ? MISS.finger : MISS.mouse) * 2 * Math.tan((camera.fov * PI) / 360)) / innerHeight
    // The stair hides what is behind it.
    const A = d.x * d.x + d.z * d.z, B = o.x * d.x + o.z * d.z, D = B * B - A * (o.x * o.x + o.z * o.z - ROOM.column ** 2), wall = D > 0 && B < 0 ? (-B - Math.sqrt(D)) / A : Infinity
    let found = -1, nearestSoFar = Infinity
    const try_ = (k: number, a: THREE.Vector3, b: THREE.Vector3, r: number, favour = 1): void => {
      const t = near(o, d, a, b), far = gap(o, d, a, b, t)
      if (t > 0.2 && t < wall && far < r + slack * t && t * favour < nearestSoFar) { nearestSoFar = t * favour; found = k }
    }
    HUNG.forEach((hung, k) => {
      const { pivot, mouth, bell } = hung, { tall } = yokeOf(hung)
      try_(k, place.set(pivot[0], pivot[1] + tall * 0.7, pivot[2]), aim.set(pivot[0], pivot[1] - mouth, pivot[2]), bell.wide * 0.42)
      // Of the ropes, that of the bell one is at.
      if (k === at) for (const [a, b] of [[own.uFrom.value[k]!, own.uBend.value[k]!], [own.uBend.value[k]!, own.uTo.value[k]!]] as const) try_(k, a, b, 0.05, 0.6)
    })
    return found
  }
  /** Whether there is something there to take hold of: the clapper of the bell one is at, and its rope. The bronze is not: on a phone it fills the picture, and one could not look round. */
  const handle = (right: number, up: number): boolean => {
    sightTo(right, up)
    const { pivot, hinge, bell } = HUNG[at]!, slack = ((innerWidth < 760 ? MISS.finger : MISS.mouse) * 2 * Math.tan((camera.fov * PI) / 360)) / innerHeight, tied = own.uFrom.value[at]!, bend = own.uBend.value[at]!
    const along = (p: THREE.Vector3, q: THREE.Vector3, r: number): boolean => { const t = near(ray.from, ray.to, p, q); return t > 0.2 && gap(ray.from, ray.to, p, q, t) < r + slack * t }
    return along(tied, bend, 0.05) || along(bend, own.uTo.value[at]!, 0.05) || (!bell.swings && along(place.set(pivot[0], pivot[1] - hinge, pivot[2]).lerp(tied, 0.55), tied, bell.wide * 0.06))
  }
  /** The line from the eye through a point of the picture, in the room's metres. */
  const sightTo = (right: number, up: number): void => {
    ray.from.copy(eye)
    aim.set(right, up, 0.5).unproject(camera).sub(camera.position).normalize()
    const [x, z] = indoors(aim.x + AXIS.x, aim.z + AXIS.z)
    ray.to.set(x, aim.y, z)
  }
  /** How far along its front the pointer is, at the depth of a bell. */
  const alongAt = (k: number, right: number, up: number): number => {
    sightTo(right, up)
    const { bell, pivot } = HUNG[k]!, { out, right: side } = FRONTS[bell.front], w = pivot[0] * out[0] + pivot[2] * out[1], toward = ray.to.x * out[0] + ray.to.z * out[1]
    const t = toward > 0.05 ? (w - ray.from.x * out[0] - ray.from.z * out[1]) / toward : 3
    return (ray.from.x + ray.to.x * t) * side[0] + (ray.from.z + ray.to.z * t) * side[1]
  }

  const go = (k: number): void => {
    if (k === at && phase !== 'walk') return
    at = k
    from = { ...me }
    to = standAt(k, upright)
    phase = 'walk'
    clock = 0
    turning = wrap(to.yaw - me.yaw)
    length = still ? 0.5 : max(0.75, hypot(to.x - from.x, to.z - from.z) / PACE, abs(turning) / 2.1)
    facing = k
    say(`Ante la ${told(k)}.`)
    void byTurns(voice.ready(k), frame)
  }
  const ring = (k: number): void => { voice.wake(k); swings[k]!.ring(PRESS * (HUNG[k]!.bell.level === 'great' ? 1 : 0.92)) }

  /** What a blow does, besides sounding. */
  let burst = 0, scared = -100
  const struck = (k: number, speed: number, side: number): void => {
    const { bell, pivot, mouth } = HUNG[k]!, strength = strengthOf(speed), dx = pivot[0] - me.x, dz = pivot[2] - me.z, far = hypot(dx, dz, pivot[1] - eye.y) || 1
    voice.ring(k, strength, (-dx * cos(me.yaw) + dz * sin(me.yaw)) / far, 1 / (1 + max(0, far - 2.5) * 0.09))
    const heavy = strength * min(1, bell.wide / 1.6) * (k === at ? 1 : 0.4)
    if (!still) shake = min(1, shake + heavy)
    if (k === at) navigator.vibrate?.(Math.round(8 + 34 * heavy))
    swaying.forEach((lamp, i) => { lamp.speed += 0.05 * heavy * (i % 2 ? side : -side) })
    // The snow of its yoke and its shoulders: less each time, until the wind brings more.
    if (heavy > 0.12) {
      const { half } = yokeOf(HUNG[k]!), along = abs(FRONTS[bell.front].right[0]) > 0.5
      own.uBurst.value[burst]!.set(pivot[0], pivot[1] - mouth * 0.05, pivot[2], now)
      own.uBurstSize.value[burst]!.set(along ? half : bell.wide * 0.22, bell.tall * 0.55, along ? bell.wide * 0.22 : half, min(1, heavy * 1.1))
      burst = (burst + 1) % BURSTS
    }
    const { value: flock } = own.uFlock
    if (heavy > 0.3 && now - scared > flock.y + 5) { scared = now + 0.05; flock.y = 15 + 7 * Math.random() }
  }

  const walk = (elapsed: number): void => {
    clock += elapsed
    if (phase === 'in') {
      const t = min(1, clock / length), a = smooth(t / 0.62), side = FRONTS[front], turned = smooth((t - 0.34) / 0.66), w = DOORSTEP + (2.35 - DOORSTEP) * a
      const [wx, wz] = [side.out[0] * w, side.out[1] * w], last = smooth((t - 0.5) / 0.5)
      me.x = wx + (to.x - wx) * last
      me.z = wz + (to.z - wz) * last
      me.y = gate.high + (ROOM.floor + EYES - gate.high) * smooth(t / 0.34)
      me.yaw = FRONT_YAW[front] - PI + wrap(to.yaw - FRONT_YAW[front] + PI + 0.02) * turned
      me.pitch = to.pitch * smooth((t - 0.45) / 0.55)
      if (t >= 1) arrive()
      return
    }
    const t = min(1, clock / length), ease = smooth(t)
    if (still) {
      // Neither steps nor turns: there, and here.
      dark = min(1, 1 - abs(t * 2 - 1)) * 1.6
      if (t > 0.5) Object.assign(me, to)
    } else {
      // Round the stair, not through it.
      const a0 = atan2(from.x, from.z), a = a0 + wrap(atan2(to.x, to.z) - a0) * ease, r0 = hypot(from.x, from.z), r1 = hypot(to.x, to.z), round = min(1, abs(wrap(atan2(to.x, to.z) - a0)) / 0.8)
      const r = max(r0 + (r1 - r0) * ease, (ROOM.column + 0.62) * round * sin(PI * ease) + min(r0, r1) * (1 - sin(PI * ease)))
      me.x = sin(a) * r
      me.z = cos(a) * r
      steps += elapsed * min(1, hypot(to.x - from.x, to.z - from.z)) * sin(PI * t)
      me.yaw = from.yaw + turning * ease
      me.pitch = from.pitch + (to.pitch - from.pitch) * ease
    }
    if (t >= 1) arrive()
  }
  const arrive = (): void => {
    if (phase === 'in') say(`En el campanario de la catedral, ante la ${told(at)}. La barra espaciadora la hace sonar, las flechas miran alrededor, Intro acerca a la que se tenga delante y Escape sale.`)
    phase = 'here'
    dark = 0
    want.yaw = me.yaw
    want.pitch = me.pitch
    fling.yaw = fling.pitch = 0
    greeted = now
    facing = at
  }
  const look = (elapsed: number): void => {
    if (!dragged) {
      want.yaw += fling.yaw * elapsed
      want.pitch += fling.pitch * elapsed
      const rub = exp(-elapsed * 4.5)
      fling.yaw *= rub
      fling.pitch *= rub
    }
    want.pitch = max(-1.05, min(1.3, want.pitch))
    const near_ = still ? 1 : 1 - exp(-elapsed * 16)
    me.yaw += wrap(want.yaw - me.yaw) * near_
    me.pitch += (want.pitch - me.pitch) * near_
    // Told once it stays in front.
    if (abs(fling.yaw) + abs(wrap(want.yaw - me.yaw)) < 0.03) {
      const k = under(0, 0)
      if (k >= 0 && k !== facing) { facing = k; if (k !== at) say(`Delante, la ${told(k)}. Intro acerca a ella.`) }
    }
  }
  /** Out through the nearest great opening and over the square, turning to see the tower as it goes. */
  const goOut = (elapsed: number): void => {
    clock += elapsed
    if (still) {
      dark = min(1, clock * 5)
      if (clock > 0.3) { dark = 0; finish() }
      return
    }
    const t = min(1, clock / length), side = FRONTS[at as Front], through = smooth(t / 0.24), away = smooth((t - 0.16) / 0.84), w = 2.4 + (DOORSTEP - 2.4) * away * (0.35 + 0.65 * away), [x, z] = [side.out[0] * w, side.out[1] * w]
    me.x = from.x + (x - from.x) * through
    me.z = from.z + (z - from.z) * through
    me.y = ROOM.floor + EYES + (gate.high - ROOM.floor - EYES) * smooth((t - 0.6) / 0.4)
    const outward = from.yaw + wrap(FRONT_YAW[at as Front] - from.yaw) * smooth(t / 0.3)
    me.yaw = outward + PI * smooth((t - 0.44) / 0.56)
    me.pitch = from.pitch * (1 - smooth(t / 0.3))
    if (t >= 1) finish()
  }
  const finish = (): void => {
    left = true
    const { out } = FRONTS[(at < 4 ? at : front) as Front], [x, z] = outdoors(out[0] * DOORSTEP, out[1] * DOORSTEP)
    camera.position.set(x, gate.high, z)
    camera.lookAt(AXIS.x, gate.high, AXIS.z)
    camera.fov = wide
    camera.updateProjectionMatrix()
  }

  /** Puts the room on, or the city back as it was. */
  const dress = (on: boolean): void => {
    group.visible = on
    if (tower && hollow) tower.material = on ? hollow : daylight!
    for (const { one, before, inside } of weather) one.material = on ? inside : before
    // The lights that are seen from the city go by this themselves: they may join it with somebody up here already.
    scene.userData.climbed = on
  }

  const hang = (elapsed: number): void => {
    const gust = 0.5 + 0.5 * sin(now * 0.43) * sin(now * 0.17 + 1)
    voice.blow(gust)
    HUNG.forEach((hung, k) => {
      const { bell, pivot, hinge } = hung, swing = swings[k]!, uniform = own.uSwing.value[k]!, pull: Pull | null = held?.k === k ? (bell.swings ? { to: held.to, grip: 8, most: 5.2 } : { to: held.to, grip: 95, most: 34 }) : null
      if (pull || !swing.resting) for (const { speed, side } of swing.step(elapsed, pull)) struck(k, speed, side)
      uniform.x = swing.bell + swing.shiver
      uniform.y = swing.clapper + (bell.swings || pull ? 0 : 0.004 * gust * sin(now * 1.9 + k))
      // The one under the hand warms, and the one in front does for a moment on arriving. No lantern reaches the high ones: while one rings them, they keep some of it.
      const hot = pointed === k || held?.k === k ? 1 : k === at && greeted >= 0 && now - greeted < 2.4 && phase === 'here' ? 0.75 * sin(((now - greeted) / 2.4) * PI) : 0, lit = max(hot, phase === 'in' || phase === 'out' ? ABROAD : k === at && bell.level === 'high' ? 0.3 : 0)
      uniform.w += (lit - uniform.w) * min(1, elapsed * 7)
      rope(k, hung, swing, elapsed, gust, pivot, hinge)
    })
    swaying.forEach((lamp, i) => {
      lamp.speed += (-(9.81 / lamp.long) * sin(lamp.angle) - 0.09 * lamp.speed + 0.012 * sin(now * (0.9 + 0.13 * i) + i * 2) * gust) * elapsed
      lamp.angle += lamp.speed * elapsed
      own.uSwing.value[ROPES + i]!.x = lamp.angle
      const { at: [x, y, z], burns } = LAMPS[i]!, { out } = FRONTS[i]!, breath = still ? 1 : 1 + 0.035 * sin(now * 9.1 + i * 3) * sin(now * 5.3 + i) + 0.03 * sin(now * 2.3 + i * 1.7)
      own.uLamp.value[i]!.set(x - out[0] * sin(lamp.angle) * lamp.long, y - cos(lamp.angle) * lamp.long, z - out[1] * sin(lamp.angle) * lamp.long, 3.5 * burns * breath)
    })
  }
  const rope = (k: number, hung: (typeof HUNG)[number], swing: Swing, elapsed: number, gust: number, pivot: readonly [number, number, number], hinge: number): void => {
    const { bell, clapper } = hung, { out, right } = FRONTS[bell.front], tied = own.uFrom.value[k]!, bend = own.uBend.value[k]!, end = ends[k]!, set = (u: number, y: number, back: number): void => { tied.set(pivot[0] + right[0] * u - out[0] * back, pivot[1] + y, pivot[2] + right[1] * u - out[1] * back) }
    if (bell.swings) { const { x, z } = armOf(hung); set(x, 0.02 * cos(swing.bell) + z * sin(swing.bell), z * cos(swing.bell) - 0.02 * sin(swing.bell)) }
    else set(sin(swing.clapper) * clapper * 1.13, -hinge - cos(swing.clapper) * clapper * 1.13, 0)
    const loose = bell.swings, taken = held?.k === k
    place.copy(end.rest)
    if (loose) place.y += tied.y - pivot[1]
    if (taken) place.lerp(hand, loose ? 0.75 : 0.5)
    // The end of a rope goes after what it hangs from, late and past it.
    aim.copy(place).sub(end.at).multiplyScalar(taken ? 160 : 26).addScaledVector(end.speed, taken ? -22 : -1.7)
    if (loose && !still) { aim.x += 0.35 * gust * sin(now * 1.1 + k * 2.1); aim.z += 0.35 * gust * cos(now * 0.9 + k * 1.3) }
    end.speed.addScaledVector(aim, elapsed)
    end.at.addScaledVector(end.speed, elapsed)
    own.uTo.value[k]!.copy(end.at)
    bend.copy(tied).lerp(end.at, 0.5)
    if (loose) bend.addScaledVector(place.copy(end.at).sub(end.rest).setY(0), 0.35)
    else { const nominal = bell.level === 'great' ? 1.55 : 0.98, far = tied.distanceTo(end.at); bend.y -= taken ? 0.03 : Math.sqrt(max(0.0004, nominal * nominal - far * far)) * 0.42 }
  }

  const see = (elapsed: number): void => {
    shook += elapsed * 118
    shake *= exp(-elapsed * 7.5)
    const breathing = still ? 0 : 1, y = me.y + breathing * (0.006 * sin(now * 1.35) + 0.022 * abs(sin(steps * 5.2)) * (phase === 'walk' ? 1 : 0)), yaw = me.yaw + breathing * 0.0022 * sin(now * 0.61) + shake * 0.0022 * sin(shook), pitch = me.pitch + breathing * 0.0018 * sin(now * 0.83 + 1) + shake * 0.0038 * sin(shook * 1.31 + 1)
    eye.set(me.x, y, me.z)
    const [x, z] = outdoors(me.x, me.z), [ax, az] = outdoors(me.x + sin(yaw) * cos(pitch), me.z + cos(yaw) * cos(pitch))
    camera.position.set(x, y, z)
    camera.lookAt(ax, y + sin(pitch), az)
    const full = camera.aspect < 1 ? VIEW.tall : VIEW.wide, inside = phase === 'in' ? smooth(clock / length / 0.6) : phase === 'out' ? 1 - smooth((clock / length - 0.4) / 0.6) : 1, fov = wide + (full - wide) * (still ? 1 : inside)
    // The city sets its own when the window changes.
    if (abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
    camera.updateMatrixWorld()
    veil.material.uniforms.uDark!.value = min(1, dark)
    veil.visible = dark > 0.002
  }

  let begun = false
  const venue: Venue = {
    indoors: null,
    // As soon as there is somebody on the way, and not at the gate: from as far as one still is, nobody sees the tower change.
    approach() { dress(true) },
    step(elapsed) {
      if (!begun) {
        begun = true
        const { x, y, z } = camera.position, [gx, gz] = indoors(x, z)
        at = front = nearest(gx, gz)
        Object.assign(me, { x: gx, z: gz, y, yaw: FRONT_YAW[front] + PI })
        gate.high = y
        wide = camera.fov
        to = standAt(at, upright)
        dress(true)
        void byTurns(voice.ready(at), frame)
        if (still) { clock = length; Object.assign(me, to, { y: ROOM.floor + EYES }) }
      }
      now += elapsed
      own.uNow.value = now
      own.uFlock.value.x = now - scared
      if (camera.aspect < 1 !== upright) { upright = !upright; to = standAt(at, upright); if (phase === 'here') { me.x = to.x; me.z = to.z } }
      if (phase === 'out') goOut(elapsed)
      else if (phase === 'here') look(elapsed)
      else walk(elapsed)
      if (left) return
      if (phase !== 'in' && phase !== 'out') me.y += (ROOM.floor + EYES - me.y) * min(1, elapsed * 8)
      hang(elapsed)
      see(elapsed)
    },
    // Nothing comes after a bell: one walks to whichever one likes.
    go() {},
    turn(right, down) {
      if (phase === 'out' || phase === 'in') return
      if (phase === 'walk') { phase = 'here'; dark = 0; want.yaw = me.yaw; want.pitch = me.pitch }
      dragged = true
      const tall = (camera.fov * PI) / 180, yaw = right * tall * 1.15, pitch = down * tall * 1.05
      want.yaw += yaw
      want.pitch += pitch
      fling.yaw = fling.yaw * 0.6 + yaw * 0.4 * 60 * 0.35
      fling.pitch = fling.pitch * 0.6 + pitch * 0.4 * 60 * 0.35
      if (still) fling.yaw = fling.pitch = 0
    },
    release() { dragged = false; held = null },
    press(right, up) {
      const k = under(right, up)
      if (k < 0) return
      if (k !== at) go(k)
      else if (phase === 'here') ring(k)
    },
    over(right, up) { return (pointed = phase === 'in' ? -1 : under(right, up)) >= 0 },
    grab(right, up) {
      if (phase !== 'here' || !handle(right, up)) return false
      const swing = swings[at]!, swinging = HUNG[at]!.bell.swings
      held = { k: at, at: swinging ? up : alongAt(at, right, up), angle: swinging ? swing.bell : swing.clapper, to: swinging ? swing.bell : swing.clapper }
      reachTo(right, up)
      voice.wake(at)
      return true
    },
    pull(right, up) {
      if (!held) return
      const { bell, clapper } = HUNG[held.k]!
      // Down with the rope: the arm comes down, and the mouth goes out over the square.
      if (bell.swings) held.to = held.angle + (up - held.at) * 1.5
      else held.to = max(-1.2, min(1.2, held.angle + (alongAt(held.k, right, up) - held.at) / clapper))
      reachTo(right, up)
    },
    key(key) {
      if (phase === 'in' || phase === 'out') return false
      const way = ({ ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] } as Record<string, readonly [number, number]>)[key]
      if (way) {
        if (phase === 'walk') { phase = 'here'; dark = 0; want.yaw = me.yaw; want.pitch = me.pitch }
        want.yaw += way[0] * 0.3
        want.pitch += way[1] * 0.2
        return true
      }
      if (key !== ' ' && key !== 'Enter') return false
      const k = under(0, 0)
      if (key === 'Enter' && k >= 0 && k !== at) go(k)
      else if (phase === 'here') ring(at)
      return true
    },
    leave() {
      if (phase === 'out') return
      held = null
      pointed = -1
      from = { ...me }
      // By the opening one has in front.
      at = nearest(sin(me.yaw) + me.x * 0.15, cos(me.yaw) + me.z * 0.15)
      phase = 'out'
      clock = 0
      length = GOES
    },
    get left() { return left },
    dispose() {
      voice.dispose()
      // And it goes on standing there while one flies away from it, for the same reason.
      if (left && !still) { const timer = setTimeout(gone, LINGERS * 1000); clearing = () => { clearTimeout(timer); gone() } }
      else gone()
    },
  }
  const gone = (): void => {
    clearing = null
    dress(false)
    scene.remove(group)
    marks.dispose()
    hollow?.dispose()
    for (const { inside } of weather) inside.dispose()
    for (const { geometry, material } of [room, bronze, flakes, pigeons, halos, veil] as THREE.Mesh[]) { geometry.dispose(); (material as THREE.Material).dispose() }
  }
  /** Where the hand is, for the end of the rope: under the pointer, as deep as the rope hangs. */
  const reachTo = (right: number, up: number): void => { sightTo(right, up); const { rest } = ends[at]!; hand.copy(ray.from).addScaledVector(ray.to, ray.from.distanceTo(rest)) }
  hang(0)
  return venue
}

/** Which way each front looks. */
const FRONT_YAW = [0, PI / 2, PI, -PI / 2] as const
const nearest = (x: number, z: number): Front => (abs(z) >= abs(x) ? (z >= 0 ? 0 : 2) : x >= 0 ? 1 : 3)

const a = new THREE.Vector3(), b = new THREE.Vector3()
/** How far along a line its nearest point to a stretch of another is. */
function near(o: THREE.Vector3, d: THREE.Vector3, p: THREE.Vector3, q: THREE.Vector3): number {
  a.copy(q).sub(p)
  b.copy(o).sub(p)
  const e = a.dot(a), f = a.dot(d), c = d.dot(b), g = a.dot(b), D = e - f * f, s = max(0, min(1, D > 1e-6 ? (g - f * c) / D : 0))
  return s * f - c
}
function gap(o: THREE.Vector3, d: THREE.Vector3, p: THREE.Vector3, q: THREE.Vector3, t: number): number {
  a.copy(q).sub(p)
  b.copy(d).multiplyScalar(t).add(o).sub(p)
  const s = max(0, min(1, a.dot(b) / (a.dot(a) || 1)))
  return b.addScaledVector(a, -s).length()
}
