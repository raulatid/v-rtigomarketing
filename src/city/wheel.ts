/**
 * The panoramic wheel of the Plano de San Francisco, between the old bridge and
 * the Malecón: 58 metres of white steel, 42 glass cabins and leds along every
 * spoke. It follows the line of the avenue, and is twice as tall as the real one.
 *
 * It answers to a press, and brings a cabin down for whoever comes (`venues/wheelRide.ts`): what is here is the wheel seen
 * from the city, and the hand by which the ride turns it and puts a finer one in its place. Its measures are in `venues/wheelPlan.ts`.
 */
import * as THREE from 'three'
import type { Door, Extra, ExtraHost } from './extra'
import { heightOf, MAP_MIN, MAP_SIZE, WALL_FIELDS } from './format'
import { box, part, rod, weld, type Colour, type Paint } from './shape'
import { spill } from './spill'
import { arc, type At, type Change, type Rgb, Trace, traceMaterial } from './trace'
import { bringing, DECK, DRAWN, gateFrom, LEGS, LIT, PACE, pinAt, PLATFORM, RIM, SIZE, SPOKE, STANDING, toCity, toWheel, TURN, Turning, WAVE, WHEEL } from './venues/wheelPlan'

const { hub: HUB, radius: RADIUS, cabins: CABINS } = WHEEL
const WHITE: Colour = [0.74, 0.77, 0.8], STEEL = { colour: [0.74, 0.77, 0.84] as Colour, burn: 0.05 }, DECKING: Colour = [0.36, 0.38, 0.42], GREY: Colour = [0.22, 0.24, 0.27], GLASS: Colour = [0.03, 0.045, 0.06], DARK: Colour = [0.05, 0.055, 0.07]
const COLD: Rgb = [0.6, 0.78, 1.1], SPOKES: Rgb = [0.3, 0.46, 0.8], VIOLET: Rgb = [0.3, 0.04, 1.0], WARM: Rgb = [1.35, 1.12, 0.8]
/** Pixels it takes up at least, from its axle, for a finger and for a pointer; how thick it is to either side of its middle, and how far its cabins hang out of its rim. */
const LEAST = { finger: 26, mouse: 13 } as const, THICK = 2.4, REACH = 2.4
/** Seconds from one time it calls to the next, and how long its light lasts: not when the belfry does. */
const CALLS = 8.5, GLOWS = 2.8
/** The ticket office: to one side of the platform, out of the way of whoever comes up from the river. */
const OFFICE = [-17, 3.4] as const
/** Seconds a cabin waits at the platform for somebody who does not come. */
const WAITS = 9
/**
 * With a hand over it its leds turn to gold and swell: being white and violet already, brighter alone was not seen. And for whoever is
 * on it the lines give way to the leds one by one (`venues/wheelIron.ts`) where one can tell them apart, and stay where one cannot.
 */
const GOLD: readonly (readonly [string, string])[] = [
  ['uniform float uTime;', 'uniform float uTime;\nuniform float uGold;\nuniform float uAboard;'],
  ['B = projectionMatrix * b;', 'B = projectionMatrix * b;\n  if (uAboard > 0.5 && max(A.w, B.w) < 14.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }'],
  ['exp(-P.w * uFogDensity * 0.8);', 'exp(-P.w * uFogDensity * 0.8) * mix(1.0, smoothstep(14.0, 42.0, P.w), uAboard);'],
  ['vColor = mix(aOne, aTwo, t)', 'vColor = mix(mix(aOne, aTwo, t), vec3(1.55, 0.92, 0.34), uGold)'],
  ['aChange.x * 0.25 *', 'aChange.x * (0.25 + 0.22 * uGold) *'],
]
/** Whether they are still written as they were. */
export const goldFound = (vertex: string): boolean => GOLD.every(([from]) => vertex.split(from).length === 2)

/** By this the ride has hold of it (`userData.hand`). */
export interface WheelHand {
  readonly turning: Turning
  /** Somebody is in it: it is the ride that turns it, and not the city. */
  aboard: boolean
  /** Told each time it moves. */
  moved: ((angle: number) => void) | null
  /** Puts every piece where its turn says. */
  turn(): void
  /** Leaves the place to a finer one, seen by `eye`: the iron, the leds and so many cabins to each side of one. `null`: all of it again. */
  yieldTo(cabins: { at: number; aside: number; eye: THREE.Camera } | null): void
}

export function buildWheel({ data, materials, shared, festive, still }: ExtraHost): Extra {
  const object = new THREE.Group()
  if (!festive) return { object }
  object.name = 'wheel'
  object.position.set(WHEEL.x, 0, WHEEL.z)
  object.rotation.y = WHEEL.along
  // Nobody rides a scooter through it.
  for (let u = OFFICE[0] - 2; u <= DECK.wide + 1; u += 0.5) for (let d = -9; d <= 9; d += 0.5) {
    if (u < -DECK.wide - 1 && Math.abs(d - OFFICE[1]) > 2) continue
    const [x, , z] = toCity([u, 0, d])
    data.mask[Math.floor(z - MAP_MIN.z) * MAP_SIZE + Math.floor(x - MAP_MIN.x)] = 1
  }
  spill(data.light, [WHEEL.x, WHEEL.z], 56, [0.62, 0.7, 1])

  const single = (geometry: THREE.BufferGeometry): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(geometry, materials.prop, 1)
    mesh.setMatrixAt(0, new THREE.Matrix4())
    return mesh
  }
  const leds = traceMaterial(shared), gold = (leds.uniforms.uGold = { value: 0 }), aboard = (leds.uniforms.uAboard = { value: 0 })
  for (const [from, to] of GOLD) leds.vertexShader = leds.vertexShader.replace(from, to)
  let given: { at: number; aside: number; eye: THREE.Camera } | null = null
  const lit = (trace: Trace): THREE.Group => {
    const group = trace.build(leds)
    for (const child of group.children) {
      child.userData.mirrored = true
      // The river, that sees them from another place, goes on showing all of them.
      child.onBeforeRender = (_renderer, _scene, from) => { aboard.value = from === given?.eye ? 1 : 0; leds.uniformsNeedUpdate = true }
    }
    return group
  }
  const hub = new THREE.Group(), iron = [single(rim()), single(legs()), single(platform())], lights = [lit(spokes(still)), lit(fixed())]
  hub.position.y = HUB
  hub.add(iron[0]!, lights[0]!)
  object.add(single(base()), iron[1]!, iron[2]!, lights[1]!, hub)

  const cabins = new THREE.InstancedMesh(cabin(), materials.prop, CABINS)
  // Wherever it has turned to, they are all in this ball.
  cabins.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, HUB, 0), RADIUS + 2 * REACH)
  object.add(cabins)
  const matrix = new THREE.Matrix4(), turning = new Turning()
  const hand: WheelHand = {
    turning, aboard: false, moved: null,
    turn() {
      const { angle } = turning
      hub.rotation.z = angle
      for (let i = 0; i < CABINS; i += 1) {
        const [u, y] = pinAt(angle + i * TURN), away = given ? Math.abs(((i - given.at + CABINS * 1.5) % CABINS) - CABINS / 2) : CABINS
        cabins.setMatrixAt(i, given && away <= given.aside ? matrix.makeScale(0, 0, 0) : matrix.makeTranslation(u, y, 0))
      }
      cabins.instanceMatrix.needsUpdate = true
      hand.moved?.(angle)
    },
    yieldTo(to) {
      given = to
      for (const one of iron) one.visible = !to
      hand.turn()
    },
  }
  object.userData.hand = hand
  // One of them at the platform and another at the very top, for whoever does not see it turn.
  turning.angle = TURN / 2
  hand.turn()

  const roofs = roofsRound(data.wallList), eye = new THREE.Vector3(), to = new THREE.Vector3()
  let over = false, since = CALLS / 2, waited = 0
  const door: Door = {
    id: 'wheel',
    under(right, up, camera, tall, finger) {
      eye.copy(camera.position)
      to.set(right, up, 0.5).unproject(camera).sub(eye).normalize()
      const [u, y, w] = toWheel([eye.x, eye.y - HUB, eye.z]), [du, dy, dw] = toWheel([to.x + WHEEL.x, to.y, to.z + WHEEL.z]), least = ((finger ? LEAST.finger : LEAST.mouse) * 2 * Math.tan((camera.fov * Math.PI) / 360) * Math.hypot(u, y, w)) / tall
      // Between its two faces, how near the line comes to its axle.
      const thick = Math.max(THICK, least), a = dw ? (-thick - w) / dw : -Infinity, b = dw ? (thick - w) / dw : Infinity, from = Math.max(0, Math.min(a, b)), till = Math.max(a, b)
      if (till <= from || (!dw && Math.abs(w) > thick)) return false
      const t = Math.max(from, Math.min(till, -(u * du + y * dy) / (du * du + dy * dy || 1)))
      if (Math.hypot(u + du * t, y + dy * t) > Math.max(RADIUS + REACH, least)) return false
      return !hidden(roofs, eye, HUB + Math.max(-RADIUS, Math.min(RADIUS, y + dy * t)))
    },
    point(on) {
      if (on !== over && !hand.aboard && !turning.halted) turning.goal = () => (on ? PACE * 2.4 : PACE)
      over = on
    },
    gate({ x, y, z }) {
      const gate = gateFrom([x, y, z])
      over = false
      if (!still) { turning.call(bringing(Math.hypot(x - gate.at[0], y - STANDING, z - gate.at[2]))); waited = 0 }
      return gate
    },
  }
  return {
    object, door,
    update(_seconds, elapsed, eye) {
      // From the other end of the city nobody can tell.
      const far = Math.hypot(eye.x - WHEEL.x, eye.z - WHEEL.z)
      cabins.visible = far < 900 || !!given
      if (!over && (since += elapsed) > CALLS) since = 0
      const call = since < GLOWS ? 0.5 * Math.sin((since / GLOWS) * Math.PI) ** 2 : 0
      gold.value += ((over ? 1 : hand.aboard || given ? 0 : call) - gold.value) * Math.min(1, elapsed * 6)
      if (still || hand.aboard || (far > 900 && !turning.halted)) return
      // Nobody came.
      if (turning.waiting && !given && (waited += elapsed) > WAITS) turning.go(() => PACE)
      turning.step(elapsed)
      hand.turn()
    },
  }
}

/** For each stretch of the horizon seen from its axle, the roof that stands highest over it: how far, and how high. */
function roofsRound(walls: Float32Array): Float32Array {
  const roofs = new Float32Array(144)
  for (let i = 0; i < walls.length; i += WALL_FIELDS) {
    const high = heightOf(walls[i + 7]!)
    if (Math.abs(walls[i]! - WHEEL.x) > 400 || Math.abs(walls[i + 1]! - WHEEL.z) > 400) continue
    const along = walls[i + 2]! - walls[i]!, out = walls[i + 3]! - walls[i + 1]!, n = Math.ceil(Math.hypot(along, out) / 2) + 1
    for (let k = 0; k <= n; k += 1) {
      const x = walls[i]! + (along * k) / n - WHEEL.x, z = walls[i + 1]! + (out * k) / n - WHEEL.z, far = Math.hypot(x, z), at = sector(x, z)
      if (far > 18 && (!roofs[at] || (high - HUB) / far > (roofs[at + 1]! - HUB) / roofs[at]!)) { roofs[at] = far; roofs[at + 1] = high }
    }
  }
  return roofs
}
const sector = (x: number, z: number): number => (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 72) % 72) * 2
/** Whether there is a building between the eye and what is so high on the wheel: what cannot be seen is not pressed. */
function hidden(roofs: Float32Array, { x, y, z }: THREE.Vector3, high: number): boolean {
  const dx = x - WHEEL.x, dz = z - WHEEL.z, away = Math.hypot(dx, dz), at = sector(dx, dz), far = roofs[at]!
  return far > 0 && away > far && high + ((y - high) * far) / away < roofs[at + 1]! - 1
}

/** A bar from one point to another. */
function strut(a: At, b: At, r: number, paint: Colour | Paint, sides = 4): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), long = way.length()
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()))
  const middle = from.addScaledVector(way, 0.5)
  return part(new THREE.CylinderGeometry(r, r, long, sides, 1, true), paint, { at: [middle.x, middle.y, middle.z], turn: [turn.x, turn.y, turn.z] })
}

/** What turns: two rims a side with their stays, what ties them, and the spokes that hold each from the axle. */
function rim(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], { aside, inner } = RIM, on = (a: number, r: number, w: number): At => [Math.cos(a) * r, Math.sin(a) * r, w]
  for (const z of [-1, 1]) {
    parts.push(part(new THREE.TorusGeometry(RADIUS, 0.24, 5, 84), STEEL, { at: [0, 0, z * aside] }), part(new THREE.TorusGeometry(inner, 0.17, 4, 84), STEEL, { at: [0, 0, z * aside] }))
    for (let i = 0; i < CABINS; i += 1) {
      const a = (i + 0.5) * TURN
      parts.push(strut(on(a, SPOKE.from, z * SPOKE.wide), on(a, RADIUS, z * aside), 0.1, GREY))
      for (const k of [i, i + 1]) parts.push(strut(on(a, inner, z * aside), on(k * TURN, RADIUS, z * aside), 0.05, STEEL, 3))
    }
    parts.push(part(rod(2.1, 2.1, 0.3, 24), STEEL, { at: [0, 0, z * SPOKE.wide], turn: [Math.PI / 2, 0, 0] }))
  }
  for (let i = 0; i < CABINS; i += 1) for (const [a, r] of [[i * TURN, RADIUS], [(i + 0.5) * TURN, inner]] as const) parts.push(strut(on(a, r, -aside), on(a, r, aside), 0.1, STEEL, 3))
  parts.push(part(rod(1.2, 1.2, 5.6, 16), STEEL, { turn: [Math.PI / 2, 0, 0] }), part(rod(0.5, 0.5, 9, 8), STEEL, { turn: [Math.PI / 2, 0, 0] }))
  return weld(parts)
}

/** What does not: the legs, tied and crossed, what the axle turns in, and the blocks they stand on. */
function legs(): THREE.BufferGeometry {
  const parts = LEGS.map(({ from, to, thick }) => strut(from, to, thick, STEEL, thick > 0.5 ? 10 : 5))
  for (const z of [-1, 1]) parts.push(part(rod(1.3, 1.3, 1.1, 18), STEEL, { at: [0, HUB, z * 3.5], turn: [Math.PI / 2, 0, 0] }))
  for (const { to: [u, y, w], thick } of LEGS) if (thick > 0.5) parts.push(part(box(2.7, y, 2.7), GREY, { at: [u, y / 2, w] }))
  return weld(parts)
}
/** The platform with its rail, and the steps up to it from the river. */
function platform(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], { wide, long, way } = DECK
  for (const z of [-1, 1]) for (const [a, b] of z > 0 ? [[-wide, -way], [way, wide]] as const : [[-wide, wide]] as const) {
    for (const [y, thin] of [[1, 0.08], [0.5, 0.05]] as const) parts.push(part(box(b - a, thin, thin), WHITE, { at: [(a + b) / 2, PLATFORM + y, z * (long - 0.2)] }))
    for (let x = a; x <= b + 0.01; x += (b - a) / Math.round((b - a) / 2)) parts.push(part(box(0.08, 1, 0.08), WHITE, { at: [x, PLATFORM + 0.5, z * (long - 0.2)] }))
  }
  parts.push(part(box(wide * 2, PLATFORM - 0.12, long * 2), GREY, { at: [0, (PLATFORM - 0.12) / 2, 0] }), part(box(wide * 2 + 0.2, 0.12, long * 2 + 0.2), DECKING, { at: [0, PLATFORM - 0.06, 0] }))
  for (let k = 1; k < 9; k += 1) { const y = PLATFORM - k * 0.18; parts.push(part(box(way * 2, y, 0.3), GREY, { at: [0, y / 2, long + k * 0.3 - 0.15] })) }
  return weld(parts)
}
/** The ticket office, and the round of lights on the hub. */
function base(): THREE.BufferGeometry {
  const [u, w] = OFFICE
  return weld([
    ...[-1, 1].map((z) => part(rod(2.9, 2.9, 0.3, 28), DARK, { at: [0, HUB, z * 4.6], turn: [Math.PI / 2, 0, 0] })),
    part(box(2.8, 2.6, 2.4), WHITE, { at: [u, 1.3, w] }), part(box(1.9, 1, 0.1), { colour: [1, 0.78, 0.5], burn: 0.7 }, { at: [u, 1.6, w + 1.22] }), part(box(3.2, 0.16, 3), WHITE, { at: [u, 2.65, w + 0.2] }),
  ])
}

/** Hung by its roof from the rim. The light inside is what is seen of it at night. */
function cabin(): THREE.BufferGeometry {
  const glow: Colour = [0.72, 0.82, 1], { half, deep, roof, lintel, sill, foot } = DRAWN, wide = half * 2, thick = deep * 2
  const slab = (w: number, d: number, y0: number, y1: number, paint: Colour | { colour: Colour; burn: number }): THREE.BufferGeometry => part(box(w, y1 - y0, d), paint, { at: [0, (y0 + y1) / 2, 0] })
  return weld([
    slab(wide - 0.06, thick - 0.06, sill, lintel, GLASS), slab(wide, thick, foot, sill, WHITE), slab(wide + 0.02, thick + 0.02, -0.36, lintel + 0.02, WHITE), slab(wide - 0.4, thick - 0.4, roof - 0.04, -0.36, WHITE),
    ...[[wide - 0.3, thick - 0.02], [wide - 0.02, thick - 0.4]].map(([w, d]) => slab(w!, d!, -1.3, -0.62, { colour: [1, 0.74, 0.46], burn: 0.3 })),
    slab(wide + 0.07, thick + 0.07, -0.48, -0.42, { colour: glow, burn: 1.1 }), slab(wide + 0.05, thick + 0.05, -1.67, -1.61, { colour: glow, burn: 0.8 }),
  ]).scale(SIZE, SIZE, SIZE)
}

/** The leds: along both rims, and spokes on which a pattern of three arms opens from the axle outwards. */
function spokes(still: boolean): Trace {
  const trace = new Trace(4096), n = 9, { from, to } = LIT
  for (const s of [-1, 1]) {
    const z = s * (RIM.aside + 0.2)
    trace.path(arc([0, 0, z], [1, 0], RADIUS, 0, Math.PI * 2, 84), COLD, 1.15)
    trace.path(arc([0, 0, z], [1, 0], RIM.inner, 0, Math.PI * 2, 84), [0.3, 0.34, 0.9], 0.75)
    for (let i = 0; i < CABINS; i += 1) {
      const a = (i + 0.5) * TURN
      const at = (k: number): At => { const t = k / n, r = from + (to - from) * t; return [Math.cos(a) * r, Math.sin(a) * r, s * (SPOKE.wide + (RIM.aside - SPOKE.wide) * t + 0.12)] }
      for (let k = 0; k < n; k += 1) {
        const change: Change = { to: VIOLET, pace: still ? 0 : 1.6, phase: (-(k + 0.5) / n) * WAVE + i * TURN * 3, edge: 0.14 }
        trace.line(at(k), at(k + 1), SPOKES, 0.72, change)
      }
      trace.dot([Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, z], WARM, 1.9)
    }
  }
  return trace
}
/** Those that stay where they are: the legs, and the glare of the hub. */
function fixed(): Trace {
  const trace = new Trace(4096)
  for (const { from, to, thick } of LEGS) {
    if (thick < 0.15) continue
    const out = Math.sign(to[2]) * (thick + 0.05)
    trace.line([from[0], from[1], from[2] + out], [to[0], to[1], to[2] + out], [0.5, 0.64, 0.95], thick > 0.5 ? 0.95 : 0.6)
  }
  for (const z of [-1, 1]) {
    trace.dot([0, HUB, z * 5], [0.2, 0.26, 0.4], 11)
    // A star on the round of the hub, with a ring about it and another inside.
    for (const [radius, colour, across] of [[2.7, COLD, 0.42], [1.05, WARM, 0.3]] as const) trace.path(arc([0, HUB, z * 4.8], [1, 0], radius, 0, Math.PI * 2, 28), colour, across)
    for (let i = 0; i < 14; i += 1) { const a = (i / 14) * Math.PI * 2, at = (r: number): At => [Math.cos(a) * r, HUB + Math.sin(a) * r, z * 4.8]; trace.line(at(1.05), at(i % 2 ? 1.8 : 2.55), i % 2 ? VIOLET : COLD, 0.34) }
    trace.line([-DECK.wide, PLATFORM + 0.03, z * (DECK.long + 0.25)], [DECK.wide, PLATFORM + 0.03, z * (DECK.long + 0.25)], WARM, 0.6)
  }
  return trace
}
