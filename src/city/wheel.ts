/**
 * The panoramic wheel of the Plano de San Francisco, between the old bridge and
 * the Malecón: 29 metres of white steel, thirty glass cabins and leds along
 * every spoke. It follows the line of the avenue.
 *
 * It answers to a press, and brings a cabin down for whoever comes (`venues/wheelRide.ts`): what is here is the wheel seen
 * from the city, and the hand by which the ride turns it and puts a finer one in its place. Its measures are in `venues/wheelPlan.ts`.
 */
import * as THREE from 'three'
import type { Door, Extra, ExtraHost } from './extra'
import { heightOf, MAP_MIN, MAP_SIZE, WALL_FIELDS } from './format'
import { box, part, rod, weld, type Colour } from './shape'
import { spill } from './spill'
import { arc, type At, type Change, type Rgb, Trace, traceMaterial } from './trace'
import { bringing, CABIN, gateFrom, PACE, pinAt, STANDING, toCity, toWheel, TURN, Turning, WHEEL } from './venues/wheelPlan'

const { hub: HUB, radius: RADIUS, cabins: CABINS } = WHEEL
const WHITE: Colour = [0.74, 0.77, 0.8], GREY: Colour = [0.22, 0.24, 0.27], GLASS: Colour = [0.03, 0.045, 0.06]
const COLD: Rgb = [0.6, 0.78, 1.1], VIOLET: Rgb = [0.16, 0.05, 1.0], WARM: Rgb = [1.35, 1.12, 0.8]
/** Pixels it takes up at least, from its axle, for a finger and for a pointer; and how thick it is to either side of its middle. */
const LEAST = { finger: 26, mouse: 13 } as const, THICK = 1.7
/** Seconds from one time it calls to the next, and how long its light lasts: not when the belfry does. */
const CALLS = 8.5, GLOWS = 2.8
/** Seconds a cabin waits at the platform for somebody who does not come. */
const WAITS = 9
/** With a hand over it its leds turn to gold and swell: being white and violet already, brighter alone was not seen. */
const GOLD: readonly (readonly [string, string])[] = [
  ['uniform float uTime;', 'uniform float uTime;\nuniform float uGold;'],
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
  /** Leaves the place to a finer one: the iron, the leds and so many cabins to each side of one. `null`: all of it again. */
  yieldTo(cabins: { at: number; aside: number } | null): void
}

export function buildWheel({ data, materials, shared, festive, still }: ExtraHost): Extra {
  const object = new THREE.Group()
  if (!festive) return { object }
  object.name = 'wheel'
  object.position.set(WHEEL.x, 0, WHEEL.z)
  object.rotation.y = WHEEL.along
  // Nobody rides a scooter through it.
  for (let u = -8; u <= 8; u += 0.5) for (let d = -4.6; d <= 4.6; d += 0.5) {
    const [x, , z] = toCity([u, 0, d])
    data.mask[Math.floor(z - MAP_MIN.z) * MAP_SIZE + Math.floor(x - MAP_MIN.x)] = 1
  }
  spill(data.light, [WHEEL.x, WHEEL.z], 30, [0.5, 0.56, 0.8])

  const single = (geometry: THREE.BufferGeometry): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(geometry, materials.prop, 1)
    mesh.setMatrixAt(0, new THREE.Matrix4())
    return mesh
  }
  const leds = traceMaterial(shared), gold = (leds.uniforms.uGold = { value: 0 })
  for (const [from, to] of GOLD) leds.vertexShader = leds.vertexShader.replace(from, to)
  const lit = (trace: Trace): THREE.Group => {
    const group = trace.build(leds)
    for (const child of group.children) child.userData.mirrored = true
    return group
  }
  const hub = new THREE.Group(), iron = [single(rim()), single(legs()), single(platform())], lights = [lit(spokes(still)), lit(fixed())]
  hub.position.y = HUB
  hub.add(iron[0]!, lights[0]!)
  object.add(single(base()), iron[1]!, iron[2]!, lights[1]!, hub)

  const cabins = new THREE.InstancedMesh(cabin(), materials.prop, CABINS)
  cabins.frustumCulled = false
  object.add(cabins)
  const matrix = new THREE.Matrix4(), turning = new Turning()
  let given: { at: number; aside: number } | null = null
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
      // The river goes on showing them: it has a layer of its own.
      for (const group of lights) for (const one of group.children) one.layers[to ? 'disable' : 'enable'](0)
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
      if (Math.hypot(u + du * t, y + dy * t) > Math.max(RADIUS + 1.6, least)) return false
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
      if (far > 14 && (!roofs[at] || (high - HUB) / far > (roofs[at + 1]! - HUB) / roofs[at]!)) { roofs[at] = far; roofs[at + 1] = high }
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
function strut(a: At, b: At, r: number, colour: Colour, sides = 4): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), long = way.length()
  const turn = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()))
  const middle = from.addScaledVector(way, 0.5)
  return part(new THREE.CylinderGeometry(r, r, long, sides, 1, true), colour, { at: [middle.x, middle.y, middle.z], turn: [turn.x, turn.y, turn.z] })
}

/** What turns: two rims tied together, and the spokes that hold each from the axle. */
function rim(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const z of [-1, 1]) {
    parts.push(part(new THREE.TorusGeometry(RADIUS, 0.11, 4, 60), WHITE, { at: [0, 0, z] }), part(new THREE.TorusGeometry(RADIUS - 1.5, 0.06, 3, 60), WHITE, { at: [0, 0, z] }))
    for (let i = 0; i < CABINS; i += 1) {
      const a = (i + 0.5) * TURN, x = Math.cos(a), y = Math.sin(a)
      parts.push(strut([x * 0.9, y * 0.9, z * 1.7], [x * RADIUS, y * RADIUS, z], 0.045, WHITE, 3))
    }
  }
  for (let i = 0; i < CABINS; i += 1) {
    const x = Math.cos(i * TURN) * RADIUS, y = Math.sin(i * TURN) * RADIUS
    parts.push(strut([x, y, -1], [x, y, 1], 0.07, WHITE, 3))
  }
  parts.push(part(rod(0.95, 0.95, 3.6, 12), WHITE, { turn: [Math.PI / 2, 0, 0] }))
  return weld(parts)
}

/** What does not: two legs a side and their ties. */
function legs(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const z of [-1, 1]) {
    for (const x of [-6.4, 6.4]) parts.push(strut([x * 0.03, HUB, z * 2.05], [x, 0.9, z * 3.9], 0.3, WHITE, 6))
    parts.push(strut([0, HUB, z * 2.05], [0, 0.9, z * 4.4], 0.2, WHITE, 5), strut([-3.5, 7.9, z * 3], [3.5, 7.9, z * 3], 0.13, WHITE))
  }
  return weld(parts)
}
/** The platform with its rail. */
function platform(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const z of [-1, 1]) {
    parts.push(part(box(16, 0.07, 0.07), WHITE, { at: [0, 1.95, z * 4.5] }), part(box(16, 0.05, 0.05), WHITE, { at: [0, 1.45, z * 4.5] }))
    for (let x = -8; x <= 8; x += 2) parts.push(part(box(0.07, 1, 0.07), WHITE, { at: [x, 1.45, z * 4.5] }))
  }
  parts.push(part(box(16.2, 0.9, 9.2), GREY, { at: [0, 0.45, 0] }), part(box(16.4, 0.12, 9.4), WHITE, { at: [0, 0.93, 0] }))
  return weld(parts)
}
/** The ticket office, and the screen on the hub. */
function base(): THREE.BufferGeometry {
  return weld([
    ...[-1, 1].flatMap((z) => [part(box(2.5, 1.7, 0.2), GREY, { at: [0, HUB, z * 2.4] }), part(box(2.2, 1.4, 0.06), { colour: [0.25, 0.42, 0.6], burn: 0.55 }, { at: [0, HUB, z * 2.52] })]),
    part(box(2.6, 2.4, 2), WHITE, { at: [9.8, 1.2, 2.6] }), part(box(1.7, 0.9, 0.1), { colour: [1, 0.78, 0.5], burn: 0.7 }, { at: [9.8, 1.5, 3.62] }), part(box(3, 0.14, 2.6), WHITE, { at: [9.8, 2.45, 2.8] }),
  ])
}

/** Hung by its roof from the rim. The light inside is what is seen of it at night. */
function cabin(): THREE.BufferGeometry {
  const glow: Colour = [0.72, 0.82, 1], { half, deep, roof, lintel, sill, foot } = CABIN, wide = half * 2, thick = deep * 2
  const slab = (w: number, d: number, y0: number, y1: number, paint: Colour | { colour: Colour; burn: number }): THREE.BufferGeometry => part(box(w, y1 - y0, d), paint, { at: [0, (y0 + y1) / 2, 0] })
  return weld([
    slab(wide - 0.06, thick - 0.06, sill, lintel, GLASS), slab(wide, thick, foot, sill, WHITE), slab(wide + 0.02, thick + 0.02, -0.36, lintel + 0.02, WHITE), slab(wide - 0.4, thick - 0.4, roof - 0.04, -0.36, WHITE),
    slab(wide - 0.3, thick - 0.02, -1.3, -0.62, { colour: [1, 0.74, 0.46], burn: 0.3 }),
    slab(wide + 0.07, thick + 0.07, -0.48, -0.42, { colour: glow, burn: 1.1 }), slab(wide + 0.05, thick + 0.05, -1.67, -1.61, { colour: glow, burn: 0.8 }),
  ])
}

/** The leds: along both rims, and spokes on which a pattern of three arms opens from the axle outwards. */
function spokes(still: boolean): Trace {
  const trace = new Trace(4096), n = 7
  for (const z of [-1.12, 1.12]) {
    trace.path(arc([0, 0, z], [1, 0], RADIUS, 0, Math.PI * 2, 60), COLD, 0.42)
    for (let i = 0; i < CABINS; i += 1) {
      const a = (i + 0.5) * TURN
      const at = (k: number): At => { const t = k / n, r = 1.3 + (RADIUS - 1.5) * t; return [Math.cos(a) * r, Math.sin(a) * r, z * (1.55 - 0.5 * t)] }
      for (let k = 0; k < n; k += 1) {
        const change: Change = { to: VIOLET, pace: still ? 0 : 1.6, phase: -k * 0.62 + i * TURN * 3, edge: 0.14 }
        trace.line(at(k), at(k + 1), COLD, 0.3, change)
      }
      trace.dot([Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, z], WARM, 0.9)
    }
  }
  return trace
}
/** Those that stay where they are: the legs, and the glare of the hub. */
function fixed(): Trace {
  const trace = new Trace(4096)
  for (const z of [-1, 1]) {
    for (const x of [-6.4, 6.4]) trace.line([x * 0.03, HUB, z * 2.4], [x, 1.2, z * 4.25], [0.5, 0.64, 0.95], 0.34)
    trace.dot([0, HUB, z * 2.7], [0.34, 0.42, 0.6], 5)
    trace.line([-8, 1.02, z * 4.75], [8, 1.02, z * 4.75], WARM, 0.35)
  }
  return trace
}
