/**
 * The panoramic wheel of the Plano de San Francisco, between the old bridge and
 * the Malecón: 29 metres of white steel, thirty glass cabins and leds along
 * every spoke. It follows the line of the avenue.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { MAP_MIN, MAP_SIZE } from './format'
import { box, part, rod, weld, type Colour } from './shape'
import { spill } from './spill'
import { arc, type At, type Change, type Rgb, Trace, traceMaterial } from './trace'

/** Its axle over the ground, and which way the avenue runs there. */
const AT = { x: -376, z: 159.5, along: -0.2 }, HUB = 15.7, RADIUS = 12.5, CABINS = 30, TURN = (Math.PI * 2) / CABINS
/** Radians a second: a whole turn in two minutes. */
const PACE = 0.052
const WHITE: Colour = [0.74, 0.77, 0.8], GREY: Colour = [0.22, 0.24, 0.27], GLASS: Colour = [0.03, 0.045, 0.06]
const COLD: Rgb = [0.6, 0.78, 1.1], VIOLET: Rgb = [0.16, 0.05, 1.0], WARM: Rgb = [1.35, 1.12, 0.8]

export function buildWheel({ data, materials, shared, festive, still }: ExtraHost): Extra {
  const object = new THREE.Group()
  if (!festive) return { object }
  object.position.set(AT.x, 0, AT.z)
  object.rotation.y = AT.along
  // Nobody rides a scooter through it.
  const c = Math.cos(AT.along), s = Math.sin(AT.along)
  for (let u = -8; u <= 8; u += 0.5) for (let d = -4.6; d <= 4.6; d += 0.5) {
    data.mask[Math.floor(AT.z - u * s + d * c - MAP_MIN.z) * MAP_SIZE + Math.floor(AT.x + u * c + d * s - MAP_MIN.x)] = 1
  }
  spill(data.light, [AT.x, AT.z], 30, [0.5, 0.56, 0.8])

  const single = (geometry: THREE.BufferGeometry): THREE.InstancedMesh => {
    const mesh = new THREE.InstancedMesh(geometry, materials.prop, 1)
    mesh.setMatrixAt(0, new THREE.Matrix4())
    return mesh
  }
  const leds = traceMaterial(shared)
  const lit = (trace: Trace): THREE.Group => {
    const group = trace.build(leds)
    for (const child of group.children) child.userData.mirrored = true
    return group
  }
  const hub = new THREE.Group()
  hub.position.y = HUB
  hub.add(single(rim()), lit(spokes(still)))
  object.add(single(stand()), lit(fixed()), hub)

  const cabins = new THREE.InstancedMesh(cabin(), materials.prop, CABINS)
  cabins.frustumCulled = false
  object.add(cabins)
  const matrix = new THREE.Matrix4()
  let angle = 0
  const turn = (): void => {
    hub.rotation.z = angle
    for (let i = 0; i < CABINS; i += 1) cabins.setMatrixAt(i, matrix.makeTranslation(Math.cos(angle + i * TURN) * RADIUS, HUB + Math.sin(angle + i * TURN) * RADIUS, 0))
    cabins.instanceMatrix.needsUpdate = true
  }
  turn()
  return {
    object,
    update(_seconds, elapsed, eye) {
      // From the other end of the city nobody can tell.
      const far = Math.hypot(eye.x - AT.x, eye.z - AT.z)
      cabins.visible = far < 900
      if (still || far > 900) return
      angle = (angle + elapsed * PACE) % (Math.PI * 2)
      turn()
    },
  }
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

/** What does not: two legs a side, their ties, the platform with its rail and the ticket office. */
function stand(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  for (const z of [-1, 1]) {
    for (const x of [-6.4, 6.4]) parts.push(strut([x * 0.03, HUB, z * 2.05], [x, 0.9, z * 3.9], 0.3, WHITE, 6))
    parts.push(strut([0, HUB, z * 2.05], [0, 0.9, z * 4.4], 0.2, WHITE, 5), strut([-3.5, 7.9, z * 3], [3.5, 7.9, z * 3], 0.13, WHITE))
    // The screen on the hub.
    parts.push(part(box(2.5, 1.7, 0.2), GREY, { at: [0, HUB, z * 2.4] }), part(box(2.2, 1.4, 0.06), { colour: [0.25, 0.42, 0.6], burn: 0.55 }, { at: [0, HUB, z * 2.52] }))
    parts.push(part(box(16, 0.07, 0.07), WHITE, { at: [0, 1.95, z * 4.5] }), part(box(16, 0.05, 0.05), WHITE, { at: [0, 1.45, z * 4.5] }))
    for (let x = -8; x <= 8; x += 2) parts.push(part(box(0.07, 1, 0.07), WHITE, { at: [x, 1.45, z * 4.5] }))
  }
  parts.push(
    part(box(16.2, 0.9, 9.2), GREY, { at: [0, 0.45, 0] }), part(box(16.4, 0.12, 9.4), WHITE, { at: [0, 0.93, 0] }),
    part(box(2.6, 2.4, 2), WHITE, { at: [9.8, 1.2, 2.6] }), part(box(1.7, 0.9, 0.1), { colour: [1, 0.78, 0.5], burn: 0.7 }, { at: [9.8, 1.5, 3.62] }), part(box(3, 0.14, 2.6), WHITE, { at: [9.8, 2.45, 2.8] }),
  )
  return weld(parts)
}

/** Hung by its roof from the rim. The light inside is what is seen of it at night. */
function cabin(): THREE.BufferGeometry {
  const glow: Colour = [0.72, 0.82, 1]
  return weld([
    part(box(1.45, 1.05, 1.35), GLASS, { at: [0, -0.95, 0] }), part(box(1.55, 0.5, 1.45), WHITE, { at: [0, -1.68, 0] }), part(box(1.6, 0.22, 1.5), WHITE, { at: [0, -0.34, 0] }),
    part(box(1.3, 0.55, 1.42), { colour: [1, 0.74, 0.46], burn: 0.3 }, { at: [0, -0.95, 0] }),
    part(box(1.64, 0.07, 1.54), { colour: glow, burn: 1.1 }, { at: [0, -0.47, 0] }), part(box(1.62, 0.07, 1.52), { colour: glow, burn: 0.8 }, { at: [0, -1.42, 0] }),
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
