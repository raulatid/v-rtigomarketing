/**
 * The iron of the wheel for whoever goes round among it: tubes that are round, spokes with their channel of leds, stays, sleeves
 * with their bolts, and legs with their flanges and a ladder. And its lights one by one: from a street away they are lines
 * (`../trace.ts`), and at arm's length each is a small dome that shines. Everything from the hub; `x` along the avenue, `y` up.
 */
import * as THREE from 'three'
import type { Turns } from '../turns'
import type { Clay, Vec3 } from './belfryClay'
import { collar, OF } from './wheelCabin'
import { LEGS, PLATFORM, RIM, SPOKE, TURN, WHEEL } from './wheelPlan'

const { cos, sin, PI } = Math
/** Goes round with it, or stands where it is. */
export const STANDS = 0, TURNS = 1
/** From where to where a spoke carries leds, from the axle. */
const LIT = { from: 1.3, to: WHEEL.radius - 0.2 } as const
/** Half the way in through the rail. */
const WAY = 2.1
/** How wide apart the spokes of the two sides are, so far from the axle. */
const asideAt = (r: number): number => SPOKE.wide + ((RIM.aside - SPOKE.wide) * (r - SPOKE.from)) / (RIM.outer - SPOKE.from)

/** A tube bent into a circle, or into a stretch of one. */
function hoop(clay: Clay, radius: number, thick: number, w: number, along: number, sides: number, from = 0, to = PI * 2): void {
  clay.net(along, sides, (i, j) => { const a = from + ((to - from) * i) / along, b = -(j / sides) * PI * 2, r = radius + cos(b) * thick; return { p: [cos(a) * r, sin(a) * r, w + sin(b) * thick], u: a * radius, v: (j / sides) * thick * 6.28 } }, true)
}

export function* layIron(clay: Clay, fine: boolean): Turns<void> {
  const sides = fine ? 10 : 7
  clay.what = TURNS
  for (const w of [-RIM.aside, RIM.aside]) {
    clay.who = OF.iron
    hoop(clay, RIM.outer, RIM.thick, w, fine ? 150 : 90, sides)
    hoop(clay, RIM.inner, RIM.thin, w, fine ? 120 : 90, fine ? 8 : 6)
    yield
    for (let i = 0; i < WHEEL.cabins; i += 1) {
      const a = (i + 0.5) * TURN, c = cos(a), s = sin(a), side = Math.sign(w), at = (r: number, off = 0): Vec3 => [c * r, s * r, side * (asideAt(r) + off)]
      clay.who = OF.iron
      clay.rod(at(SPOKE.from), at(RIM.outer - 0.05), SPOKE.thick, fine ? 9 : 6)
      // Stays, from where a spoke crosses the inner rim to the pins at its sides.
      for (const k of [i, i + 1]) clay.rod([c * RIM.inner, s * RIM.inner, w], [cos(k * TURN) * (RIM.outer - 0.05), sin(k * TURN) * (RIM.outer - 0.05), w], 0.008, fine ? 5 : 4)
      // The channel its leds sit in, before it and behind it.
      clay.who = OF.channel
      for (const off of [0.052, -0.052]) clay.rod(at(LIT.from, off), at(LIT.to, off), 0.016, 4)
      clay.who = OF.iron
      // Where the rim is joined: two flanges face to face, and the sleeve the spoke goes into.
      clay.within([c * RIM.outer, s * RIM.outer, w], [c, s, 0], [0, 0, 1], [s, -c, 0], () => {
        for (const o of [-0.013, 0.013]) collar(clay, o, 0.022, RIM.thick + 0.062, 0, 0, fine ? 20 : 14)
        for (const o of [-0.17, 0.17]) collar(clay, o, 0.07, RIM.thick + 0.014, 0, 0, fine ? 20 : 14)
      })
      clay.within([c * RIM.inner, s * RIM.inner, w], [c, s, 0], [0, 0, 1], [s, -c, 0], () => collar(clay, 0, 0.16, RIM.thin + 0.014, 0, 0, fine ? 14 : 8))
      clay.rod(at(RIM.outer - 0.34), at(RIM.outer - 0.06), SPOKE.thick + 0.02, fine ? 12 : 6)
      if (fine) {
        clay.who = OF.bolt
        const u: Vec3 = [-s, c, 0], n: Vec3 = [c, s, 0]
        for (let k = 0; k < 6; k += 1) { const b = (k / 6) * PI * 2 + 0.3, r = RIM.thick + 0.038, p: Vec3 = [n[0] * (RIM.outer + cos(b) * r), n[1] * (RIM.outer + cos(b) * r), w + sin(b) * r]; clay.rod([p[0] - u[0] * 0.042, p[1] - u[1] * 0.042, p[2]], [p[0] + u[0] * 0.042, p[1] + u[1] * 0.042, p[2]], 0.011, 6) }
      }
      if (i % 4 === 3) yield
    }
  }
  // The pins the cabins hang by, from rim to rim, each with its bearings.
  for (let i = 0; i < WHEEL.cabins; i += 1) {
    const u = cos(i * TURN) * RIM.outer, y = sin(i * TURN) * RIM.outer
    clay.who = OF.iron
    clay.rod([u, y, -RIM.aside], [u, y, RIM.aside], 0.044, fine ? 12 : 7)
    for (const w of [-0.86, 0.86]) collar(clay, w, 0.05, 0.074, u, y, fine ? 14 : 8)
  }
  yield
  // The hub: a drum with its flanges, and what the spokes are bolted to.
  clay.rod([0, 0, -1.9], [0, 0, 1.9], 0.62, 28)
  for (const w of [-1.72, 1.72]) collar(clay, w, 0.16, 1.02, 0, 0, 32)
  clay.who = OF.bolt
  for (const w of [-1.82, 1.82]) for (let i = 0; i < 24; i += 1) collar(clay, w, 0.05, 0.03, cos((i / 24) * PI * 2) * 0.84, sin((i / 24) * PI * 2) * 0.84, 6)
  yield

  // --- What stands ------------------------------------------------------------------------------------------------------------
  clay.what = STANDS
  const H = WHEEL.hub
  for (const { from, to, thick } of LEGS) {
    const a: Vec3 = [from[0], from[1] - H, from[2]], b: Vec3 = [to[0], to[1] - H, to[2]], at = (t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    clay.who = OF.iron
    clay.rod(a, b, thick, fine ? 24 : 14)
    for (const t of [0.34, 0.68]) clay.rod(at(t - 0.003), at(t + 0.003), thick + 0.07, fine ? 24 : 14)
    clay.box(b[0] - 0.55, b[0] + 0.55, PLATFORM - H, PLATFORM - H + 0.05, b[2] - 0.5, b[2] + 0.5, 'y')
    if (thick < 0.25) continue
    // A ladder up one of its sides, for whoever changes the bulbs.
    clay.who = OF.bolt
    const out = Math.sign(b[2]) * (thick + 0.14)
    for (const s of [-0.18, 0.18]) clay.rod([at(0.04)[0] + s, at(0.04)[1], at(0.04)[2] + out], [at(0.9)[0] + s, at(0.9)[1], at(0.9)[2] + out], 0.018, 5)
    for (let k = 0; k < (fine ? 38 : 19); k += 1) { const p = at(0.05 + (k / (fine ? 38 : 19)) * 0.84); clay.rod([p[0] - 0.18, p[1], p[2] + out], [p[0] + 0.18, p[1], p[2] + out], 0.011, 4) }
  }
  // The platform: chequered plate, a skirt round it, a rail with a way in on the side of the river, and the steps up to it.
  const top = PLATFORM - H, ground = 0.02 - H, wide = 8.2, long = 4.7
  clay.who = OF.deck
  clay.quad([-wide, top, long], [wide, top, long], [wide, top, -long], [-wide, top, -long], [0, 0])
  for (let k = 1; k <= 4; k += 1) { const y = top - k * 0.19; clay.quad([-WAY, y, long + k * 0.32], [WAY, y, long + k * 0.32], [WAY, y, long + (k - 1) * 0.32], [-WAY, y, long + (k - 1) * 0.32], [0, 0]) }
  clay.who = OF.channel
  clay.box(-wide, wide, ground, top, -long, long, 'yY')
  for (let k = 0; k <= 4; k += 1) { const y = top - k * 0.19, w = long + k * 0.32; clay.quad([-WAY, y - 0.19, w + 0.001], [WAY, y - 0.19, w + 0.001], [WAY, y, w + 0.001], [-WAY, y, w + 0.001]) }
  yield
  for (const w of [-4.5, 4.5]) for (const [a, b] of w > 0 ? [[-8, -WAY], [WAY, 8]] as const : [[-8, 8]] as const) {
    clay.who = OF.iron
    clay.rod([a, 1.95 - H, w], [b, 1.95 - H, w], 0.03, fine ? 10 : 6)
    for (const y of [1.28, 1.62]) clay.rod([a, y - H, w], [b, y - H, w], 0.014, fine ? 8 : 5)
    for (let u = a; u <= b + 0.01; u += (b - a) / Math.round((b - a) / 1.5)) clay.rod([u, top, w], [u, 1.95 - H, w], 0.024, fine ? 8 : 5)
  }
  clay.who = OF.iron
  for (const s of [-1, 1]) clay.rod([-3.5, 7.9 - H, s * 3], [3.5, 7.9 - H, s * 3], 0.13, 14)
  for (const s of [-1, 1]) collar(clay, s * 2.08, 0.34, 0.86, 0, 0, 28)
}

/** Its leds, `[x, y, z]` and `[what it moves with, the spoke it is on or less than nothing, how strong, how big]`. */
export function strew(fine: boolean): THREE.BufferGeometry {
  const at: number[] = [], look: number[] = [], every = fine ? 0.13 : 0.2, dot = (x: number, y: number, z: number, moves: number, spoke: number, strong: number, big = 1): void => { at.push(x, y, z); look.push(moves, spoke, strong * (big > 1 ? 1 : every / 0.13), big) }
  for (const s of [-1, 1]) {
    const many = Math.round((PI * 2 * RIM.outer) / every)
    for (let i = 0; i < many; i += 1) for (const off of [RIM.thick + 0.012, -RIM.thick - 0.006]) { const a = ((i + (off > 0 ? 0 : 0.5)) / many) * PI * 2; dot(cos(a) * RIM.outer, sin(a) * RIM.outer, s * (RIM.aside + off), TURNS, -1, off > 0 ? 1 : 0.55) }
    for (let i = 0; i < WHEEL.cabins; i += 1) {
      const a = (i + 0.5) * TURN, c = cos(a), n = sin(a)
      for (let r = LIT.from, k = 0; r < LIT.to; r += every, k += 1) for (const off of [0.07, -0.07]) { const q = r + (off > 0 ? 0 : every / 2); dot(c * q, n * q, s * (asideAt(q) + off), TURNS, i, off > 0 ? 1 : 0.7) }
      dot(c * RIM.outer, n * RIM.outer, s * (RIM.aside + 0.14), TURNS, -2, 1, 2.4)
    }
    // Down the legs, and along the edge of the platform.
    for (const u of [-6.4, 6.4]) for (let k = 0, n = Math.round(15.8 / every); k <= n; k += 1) { const t = k / n; dot(u * 0.03 + u * 0.97 * t, -(WHEEL.hub - 1.2) * t, s * (2.4 + 1.85 * t), STANDS, -3, 0.8) }
    for (let u = -8; u <= 8; u += every * 1.3) if (s < 0 || Math.abs(u) > WAY + 0.1) dot(u, 0.95 - WHEEL.hub, s * 4.73, STANDS, -2, 0.55)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3))
  geometry.setAttribute('aLed', new THREE.BufferAttribute(new Float32Array(look), 4))
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 18)
  return geometry
}
