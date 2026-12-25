/**
 * The helicopter of the Reina Sofía seen from the city, standing on its platform, and the hospital under it: pressed, the one or the
 * other, one goes up into its cabin. Under the hand its lamps come on and the rotor begins to turn; and since a telephone has no hand
 * that hovers, now and then it does so by itself. From the platform on it is `heliRide.ts`.
 */
import * as THREE from 'three'
import type { Door, Extra, ExtraHost } from '../extra'
import { type At, Trace, traceMaterial } from '../trace'
import { boom, cowl, FAN, HUB, NOSE, PANES, skin, TAIL } from './heliShape'
import { CRAFT, HOSPITAL, meets, PAD, PARKED } from './heliPad'
import { callingGlow, plainMaterial, Sheets } from './plainCraft'
import { Skyline } from './skyline'

/** Pixels it takes up at least, from its middle, for a finger and for a pointer. */
const LEAST = { finger: 28, mouse: 16 } as const
/** Seconds from one call to the next, and how long it lasts: when neither the belfry, nor the wheel, nor the boat does. */
const CALLS = 11, TURNS = 3.6
type Paint = readonly [number, number, number, number]
const WHITE: Paint = [0.70, 0.71, 0.70, 0.7], RED: Paint = [0.56, 0.022, 0.020, 0], YELLOW: Paint = [0.80, 0.50, 0.03, 0], GLASS: Paint = [0.012, 0.014, 0.018, -1], IRON: Paint = [0.30, 0.31, 0.33, 0.4], BLACK: Paint = [0.05, 0.052, 0.056, 0.15]

/** Its body as it is seen from the air: the same shape as the fine one, in far fewer pieces. */
function standing(): THREE.BufferGeometry {
  const sheets = new Sheets(), { PI, sin, cos } = Math
  for (const s of [-1, 1]) {
    for (const [t0, t1, paint, n] of [[0, 0.235, WHITE, 3], [0.235, 0.405, RED, 2], [0.405, 0.425, YELLOW, 1], [0.425, 1, WHITE, 8]] as const) sheets.net(n, 18, paint, (u, v) => skin(TAIL + (NOSE + 0.3 - TAIL) * v, t0 + (t1 - t0) * u, s))
    for (const [u0, u1, t0, t1] of PANES) {
      const inset = 0.03
      sheets.net(4, 5, GLASS, (u, v) => skin(u0 + inset + (u1 - u0 - inset * 2) * v, t0 + 0.012 + (t1 - t0 - 0.024) * u, s, 0.012))
    }
    const y = -CRAFT.stands + 0.045
    sheets.bar([-1.35, y, s], [1.65, y, s], 0.05, IRON)
    for (const x of [-0.75, 0.85]) sheets.bar([x, -0.92, s * 0.3], [x, y, s], 0.042, IRON)
    sheets.net(1, 1, WHITE, (u, v) => [-5.0 + u * 0.48, 0.49, s * (0.18 + 1.02 * v)])
    sheets.net(1, 1, RED, (u, v) => [-5.05 - 0.10 * v + u * (0.50 - 0.18 * v), 0.24 + 0.56 * v, s * 1.21])
    sheets.bar([-1.45, 0.98, s * 0.27], [-2.10, 1.03, s * 0.36], 0.115, BLACK, 6)
  }
  for (const [a, b, paint, more] of [[0, 1, WHITE, 0], [0.30, 0.42, RED, 0.006]] as const) sheets.net(8, 6, paint, (u, v) => { const { x, y, r } = boom(a + (b - a) * v), t = u * PI * 2; return [x, y + sin(t) * (r + more), cos(t) * (r + more)] })
  // The housing of its engines, the ring of its fan and the fin.
  sheets.net(10, 12, WHITE, (u, v) => cowl(v, u * PI))
  for (const s of [-1, 1]) sheets.net(3, 2, BLACK, (u, v) => { const b = 0.62 + u * 0.60; return cowl(0.265 + v * 0.12, s > 0 ? PI - b : b, 0.012) })
  sheets.net(6, 18, RED, (u, v) => { const a = v * PI * 2, b = u * PI * 2, r = FAN.r + 0.13 + cos(b) * 0.13; return [FAN.x + cos(a) * r, FAN.y + sin(a) * r, sin(b) * 0.115] })
  sheets.net(6, 2, WHITE, (u, v) => { const a = u * PI * 2, chord = 0.50 - 0.16 * v; return [FAN.x - 0.18 - 0.52 * v + cos(a) * chord, FAN.y + FAN.r + 0.10 + v, sin(a) * 0.055] })
  for (let k = 0; k < 5; k += 1) { const a = (k / 5) * PI, c = cos(a) * FAN.r, n = sin(a) * FAN.r; sheets.net(1, 1, BLACK, (u, v) => [FAN.x + c * (v * 2 - 1) - n * 0.09 * (u - 0.5), FAN.y + n * (v * 2 - 1) + c * 0.09 * (u - 0.5), 0.03 * (u - 0.5)]) }
  sheets.bar([HUB.x, 1.18, 0], [HUB.x, 1.62, 0], 0.075, IRON)
  return sheets.build()
}
function blades(): THREE.BufferGeometry {
  const sheets = new Sheets()
  for (let k = 0; k < HUB.blades; k += 1) {
    const a = (k / HUB.blades) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a)
    const blade = (r0: number, r1: number, paint: Paint, wide: number, over: number): void => sheets.net(1, 4, paint, (u, v) => { const r = r0 + (r1 - r0) * v, w = (u - 0.5) * wide; return [c * r - n * w, 0.03 + over - 0.0038 * r * r, n * r + c * w] })
    blade(0.12, 0.6, IRON, 0.12, 0)
    blade(0.55, CRAFT.rotor, BLACK, 0.29, 0)
    blade(CRAFT.rotor - 0.40, CRAFT.rotor - 0.14, YELLOW, 0.29, 0.006)
  }
  return sheets.build()
}

/** How the ride finds it, and has it out of the way. */
export interface HeliHand { yieldTo(on: boolean): void }

export function buildHeliDoor({ data, shared, still }: Pick<ExtraHost, 'data' | 'shared' | 'still'>): Extra & { door: Door } {
  const object = new THREE.Group(), own = { uCalls: { value: 0 }, uLively: { value: still ? 0 : 1 } }, machine = new THREE.Group()
  object.name = 'heli-door'
  machine.position.set(PAD.x, PAD.y + CRAFT.stands, PAD.z)
  machine.rotation.y = -PARKED
  const painted = plainMaterial(shared, own, [0.30, 0.30, 0.27, 0.35]), rotor = new THREE.Mesh(blades(), painted)
  rotor.position.set(HUB.x, HUB.y, 0)
  rotor.rotation.y = 0.5
  // Red to the left, green to the right, white behind, and the red one over the fin that comes and goes.
  const trace = new Trace(8192), at = (x: number, y: number, z: number): At => [x, y, z]
  trace.dot(at(-4.92, 0.84, -1.23), [1.5, 0.08, 0.05], 0.30)
  trace.dot(at(-4.92, 0.84, 1.23), [0.08, 1.3, 0.35], 0.30)
  trace.dot(at(FAN.x - 0.72, FAN.y + FAN.r + 1.16, 0), [0.10, 0.004, 0.002], 0.75, still ? undefined : { to: [2.6, 0.10, 0.06], pace: 4.4, edge: 0.10 })
  trace.dot(at(1.83, -1.04, 0.22), [0.9, 0.9, 0.8], 0.34)
  machine.add(new THREE.Mesh(standing(), painted), rotor, ...trace.build(traceMaterial(shared)).children)
  const glow = callingGlow(own.uCalls, 8, [1, 0.72, 0.42], [0.004, 0.15])
  glow.position.set(PAD.x, PAD.y + 1.6, PAD.z)
  object.add(machine, glow)
  object.userData.hand = { yieldTo(on) { machine.visible = !on } } satisfies HeliHand

  // The machine is over most roofs; of its hospital, what is low is seen only from where no house is before it.
  const over = new Skyline(data.wallList, PAD.x, PAD.y + 1, PAD.z, 34), front = new Skyline(data.wallList, HOSPITAL.x, 15, HOSPITAL.z, 84)
  let pointed = false, since = 6, spin = 0
  const eye = new THREE.Vector3(), way = new THREE.Vector3(), to = new THREE.Vector3()
  const door: Door = {
    id: 'helicopter',
    under(right, up, camera, tall, finger) {
      eye.copy(camera.position)
      way.set(right, up, 0.5).unproject(camera).sub(eye).normalize()
      to.set(PAD.x, PAD.y + 1.6, PAD.z).sub(eye)
      const far = to.dot(way), off = Math.sqrt(Math.max(0, to.lengthSq() - far * far)), least = ((finger ? LEAST.finger : LEAST.mouse) * 2 * Math.tan((camera.fov * Math.PI) / 360) * far) / tall
      if (far > 0 && off < Math.max(5, least)) return !over.hides(eye)
      const high = meets(eye, way)
      return high >= 0 && !(high > 24 ? over : front).hides(eye)
    },
    point(on) { pointed = on },
    gate() {
      pointed = false
      // Before the door of whoever flies it, a little ahead of it, on the platform's own height.
      const c = Math.cos(PARKED), s = Math.sin(PARKED), out = (ahead: number, aside: number): [number, number] => [PAD.x + c * ahead - s * aside, PAD.z + s * ahead + c * aside], [x, z] = out(5.0, 8.6), [lx, lz] = out(0.35, 0)
      return { at: [x, PAD.y + 2.5, z], look: [lx, PAD.y + 1.75, lz], from: [-46, 34, -52], spot: { x: PAD.x, z: PAD.z, radius: 20, height: PAD.y }, light: [1, 0.72, 0.42], sign: [1, 0.72, 0.42], within: 2.6 }
    },
  }
  return {
    object, door,
    update(_seconds, elapsed, { x, y, z }) {
      const here = machine.visible
      glow.visible = here
      if (!pointed && (since += elapsed) > CALLS) since = 0
      const call = here && since < TURNS ? 0.75 * Math.sin((since / TURNS) * Math.PI) ** 2 : 0
      own.uCalls.value += ((pointed ? 1 : call) - own.uCalls.value) * Math.min(1, elapsed * 3)
      if (!still) { spin = Math.min(5, own.uCalls.value * 5); rotor.rotation.y -= spin * elapsed }
      object.visible = Math.hypot(x - PAD.x, y - PAD.y, z - PAD.z) < 2600
    },
  }
}
