/**
 * The iron of the wheel for whoever goes round among it: tubes that are round, spokes with their channel of leds, stays, sleeves
 * with their bolts, and legs with their flanges and a ladder. And its lights one by one: from a street away they are lines
 * (`../trace.ts`), and at arm's length each is a small dome that shines. Everything from the hub; `x` along the avenue, `y` up.
 */
import * as THREE from 'three'
import type { Turns } from '../turns'
import type { Clay, Vec3 } from './belfryClay'
import { collar, OF } from './wheelCabin'
import { DECK, LED, LEGS, LIT, PLATFORM, RIM, SPOKE, TURN, WHEEL } from './wheelPlan'

const { cos, sin, abs, sign, round, PI } = Math
/** Goes round with it, or stands where it is. */
export const STANDS = 0, TURNS = 1
/** The hub: half of what its drum is long, its flanges, and how far out the legs hold the axle. */
const DRUM = { half: 2.8, thick: 1.15, flange: 2, held: 3.5 } as const
/** The steps up to the platform: how tall and how deep each. */
const STEP = { tall: 0.18, deep: 0.3 } as const
/** Of the blocks the legs stand on, half a side. */
const BLOCK = 1.35
/** How wide apart the spokes of the two sides are, so far from the axle. */
const asideAt = (r: number): number => SPOKE.wide + ((RIM.aside - SPOKE.wide) * (r - SPOKE.from)) / (RIM.outer - SPOKE.from)

/** A tube bent into a circle, or into a stretch of one. */
function hoop(clay: Clay, radius: number, thick: number, w: number, along: number, sides: number, from = 0, to = PI * 2): void {
  clay.net(along, sides, (i, j) => { const a = from + ((to - from) * i) / along, b = -(j / sides) * PI * 2, r = radius + cos(b) * thick; return { p: [cos(a) * r, sin(a) * r, w + sin(b) * thick], u: a * radius, v: (j / sides) * thick * 6.28 } }, true)
}

export function* layIron(clay: Clay, fine: boolean): Turns<void> {
  const sides = fine ? 12 : 7
  clay.what = TURNS
  for (const w of [-RIM.aside, RIM.aside]) {
    clay.who = OF.iron
    hoop(clay, RIM.outer, RIM.thick, w, fine ? 210 : 126, sides)
    hoop(clay, RIM.inner, RIM.thin, w, fine ? 168 : 126, fine ? 9 : 6)
    yield
    for (let i = 0; i < WHEEL.cabins; i += 1) {
      const a = (i + 0.5) * TURN, c = cos(a), s = sin(a), side = sign(w), at = (r: number, off = 0): Vec3 => [c * r, s * r, side * (asideAt(r) + off)]
      clay.who = OF.iron
      clay.rod(at(SPOKE.from), at(RIM.outer - 0.05), SPOKE.thick, fine ? 9 : 6)
      // Stays, from where a spoke crosses the inner rim to the pins at its sides: thin, for they pass before the windows.
      for (const k of [i, i + 1]) clay.rod([c * RIM.inner, s * RIM.inner, w], [cos(k * TURN) * (RIM.outer - 0.05), sin(k * TURN) * (RIM.outer - 0.05), w], 0.015, fine ? 5 : 4)
      // The channel its leds sit in, before it and behind it.
      clay.who = OF.channel
      for (const off of [SPOKE.thick + 0.012, -SPOKE.thick - 0.012]) clay.rod(at(LIT.from, off), at(LIT.to, off), 0.026, 4)
      clay.who = OF.iron
      // Where the rim is joined: two flanges face to face, and the sleeve the spoke goes into.
      clay.within([c * RIM.outer, s * RIM.outer, w], [c, s, 0], [0, 0, 1], [s, -c, 0], () => {
        for (const o of [-0.018, 0.018]) collar(clay, o, 0.03, RIM.thick + 0.085, 0, 0, fine ? 20 : 12)
        for (const o of [-0.24, 0.24]) collar(clay, o, 0.1, RIM.thick + 0.02, 0, 0, fine ? 20 : 12)
      })
      clay.within([c * RIM.inner, s * RIM.inner, w], [c, s, 0], [0, 0, 1], [s, -c, 0], () => collar(clay, 0, 0.26, RIM.thin + 0.022, 0, 0, fine ? 14 : 8))
      clay.rod(at(RIM.outer - 0.6), at(RIM.outer - 0.1), SPOKE.thick + 0.03, fine ? 12 : 6)
      // And one bar for the two sides, under the windows of whoever is at the top.
      if (side > 0) clay.rod([c * RIM.inner, s * RIM.inner, -w], [c * RIM.inner, s * RIM.inner, w], 0.07, fine ? 9 : 5)
      if (fine) {
        clay.who = OF.bolt
        const u: Vec3 = [-s, c, 0], n: Vec3 = [c, s, 0]
        for (let k = 0; k < 6; k += 1) { const b = (k / 6) * PI * 2 + 0.3, r = RIM.thick + 0.052, p: Vec3 = [n[0] * (RIM.outer + cos(b) * r), n[1] * (RIM.outer + cos(b) * r), w + sin(b) * r]; clay.rod([p[0] - u[0] * 0.058, p[1] - u[1] * 0.058, p[2]], [p[0] + u[0] * 0.058, p[1] + u[1] * 0.058, p[2]], 0.015, 6) }
      }
      if (i % 4 === 3) yield
    }
  }
  // The pins the cabins hang by, from rim to rim, each with its bearings.
  for (let i = 0; i < WHEEL.cabins; i += 1) {
    const u = cos(i * TURN) * RIM.outer, y = sin(i * TURN) * RIM.outer
    clay.who = OF.iron
    clay.rod([u, y, -RIM.aside], [u, y, RIM.aside], 0.062, fine ? 12 : 7)
    for (const w of [-1.08, 1.08]) collar(clay, w, 0.07, 0.1, u, y, fine ? 14 : 8)
  }
  yield
  // The hub: a drum with its flanges, and what the spokes are bolted to.
  clay.rod([0, 0, -DRUM.half], [0, 0, DRUM.half], DRUM.thick, 36)
  for (const w of [-SPOKE.wide, SPOKE.wide]) collar(clay, w, 0.24, DRUM.flange, 0, 0, 44)
  clay.rod([0, 0, -DRUM.held - 1], [0, 0, DRUM.held + 1], 0.5, 24)
  clay.who = OF.bolt
  for (const w of [-SPOKE.wide - 0.15, SPOKE.wide + 0.15]) for (let i = 0; i < 28; i += 1) collar(clay, w, 0.08, 0.05, cos((i / 28) * PI * 2) * 1.62, sin((i / 28) * PI * 2) * 1.62, 6)
  yield

  // --- What stands ------------------------------------------------------------------------------------------------------------
  clay.what = STANDS
  const H = WHEEL.hub, top = PLATFORM - H, ground = 0.02 - H
  for (const { from, to, thick } of LEGS) {
    const a: Vec3 = [from[0], from[1] - H, from[2]], b: Vec3 = [to[0], to[1] - H, to[2]], at = (t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    clay.who = OF.iron
    clay.rod(a, b, thick, thick > 0.5 ? (fine ? 28 : 16) : fine ? 14 : 8)
    if (thick < 0.5) continue
    // Of four lengths, each bolted to the next, and on a block that weighs more than what it holds.
    for (const t of [0.25, 0.5, 0.75]) clay.rod(at(t - 0.003), at(t + 0.003), thick + 0.12, fine ? 28 : 16)
    clay.box(b[0] - 0.95, b[0] + 0.95, b[1], b[1] + 0.09, b[2] - 0.95, b[2] + 0.95, 'y')
    clay.who = OF.channel
    clay.box(b[0] - BLOCK, b[0] + BLOCK, ground, b[1], b[2] - BLOCK, b[2] + BLOCK, 'y')
    // A ladder up one of its sides, for whoever changes the bulbs.
    clay.who = OF.bolt
    const out = sign(b[2]) * (thick + 0.16), rungs = fine ? 76 : 38
    for (const s of [-0.2, 0.2]) clay.rod([at(0.04)[0] + s, at(0.04)[1], at(0.04)[2] + out], [at(0.94)[0] + s, at(0.94)[1], at(0.94)[2] + out], 0.022, 5)
    for (let k = 0; k < rungs; k += 1) { const p = at(0.05 + (k / rungs) * 0.88); clay.rod([p[0] - 0.2, p[1], p[2] + out], [p[0] + 0.2, p[1], p[2] + out], 0.013, 4) }
  }
  clay.who = OF.iron
  // What the axle turns in, where the two legs of a side meet.
  for (const s of [-1, 1]) collar(clay, s * DRUM.held, 1.1, 1.3, 0, 0, 36)
  yield
  // The platform: chequered plate, a skirt round it, a rail with a way in on the side of the river, and the steps up to it.
  const { wide, long, way } = DECK, steps = round(PLATFORM / STEP.tall)
  clay.who = OF.deck
  clay.quad([-wide, top, long], [wide, top, long], [wide, top, -long], [-wide, top, -long], [0, 0])
  for (let k = 1; k < steps; k += 1) { const y = top - k * STEP.tall; clay.quad([-way, y, long + k * STEP.deep], [way, y, long + k * STEP.deep], [way, y, long + (k - 1) * STEP.deep], [-way, y, long + (k - 1) * STEP.deep], [0, 0]) }
  clay.who = OF.channel
  clay.box(-wide, wide, ground, top, -long, long, 'yY')
  for (let k = 0; k < steps; k += 1) { const y = top - k * STEP.tall, w = long + k * STEP.deep; clay.quad([-way, y - STEP.tall, w + 0.001], [way, y - STEP.tall, w + 0.001], [way, y, w + 0.001], [-way, y, w + 0.001]) }
  // Beside them, what one would see under them.
  for (const s of [-1, 1]) for (let k = 1; k < steps; k += 1) clay.box(s * way - 0.03, s * way + 0.03, ground, top - k * STEP.tall + 0.06, long + (k - 1) * STEP.deep, long + k * STEP.deep, 'y')
  yield
  const rail = long - 0.2, end = wide - 0.2
  for (const w of [-rail, rail]) for (const [a, b] of w > 0 ? [[-end, -way], [way, end]] as const : [[-end, end]] as const) {
    clay.who = OF.iron
    clay.rod([a, top + 1, w], [b, top + 1, w], 0.034, fine ? 10 : 6)
    for (const y of [0.34, 0.67]) clay.rod([a, top + y, w], [b, top + y, w], 0.016, fine ? 8 : 5)
    for (let u = a; u <= b + 0.01; u += (b - a) / round((b - a) / 1.5)) clay.rod([u, top, w], [u, top + 1, w], 0.026, fine ? 8 : 5)
  }
}

/** Its leds, `[x, y, z]` and `[what it moves with, the spoke it is on or less than nothing, how strong, how big]`. */
export function strew(fine: boolean): THREE.BufferGeometry {
  const at: number[] = [], look: number[] = [], every = fine ? LED : LED * 1.5, dot = (x: number, y: number, z: number, moves: number, spoke: number, strong: number, big = 1): void => { at.push(x, y, z); look.push(moves, spoke, strong * (big > 1 ? 1 : every / LED), big) }
  for (const s of [-1, 1]) {
    for (const [radius, thick, apart] of [[RIM.outer, RIM.thick, 1], [RIM.inner, RIM.thin, 2]] as const) {
      const many = round((PI * 2 * radius) / every / apart)
      for (let i = 0; i < many; i += 1) for (const off of [thick + 0.016, -thick - 0.008]) { const a = ((i + (off > 0 ? 0 : 0.5)) / many) * PI * 2; dot(cos(a) * radius, sin(a) * radius, s * (RIM.aside + off), TURNS, -1, off > 0 ? 1 : 0.55) }
    }
    for (let i = 0; i < WHEEL.cabins; i += 1) {
      const a = (i + 0.5) * TURN, c = cos(a), n = sin(a), lies = SPOKE.thick + 0.04
      for (let r = LIT.from as number; r < LIT.to; r += every) for (const off of [lies, -lies]) { const q = r + (off > 0 ? 0 : every / 2); dot(c * q, n * q, s * (asideAt(q) + off), TURNS, i, off > 0 ? 1 : 0.7) }
      dot(c * RIM.outer, n * RIM.outer, s * (RIM.aside + RIM.thick + 0.07), TURNS, -2, 1, 2.4)
    }
    // Along the edge of the platform.
    for (let u = -DECK.wide + 0.2; u < DECK.wide - 0.1; u += every * 1.3) if (s < 0 || abs(u) > DECK.way + 0.1) dot(u, PLATFORM - 0.05 - WHEEL.hub, s * (DECK.long + 0.03), STANDS, -2, 0.55)
  }
  // On the round of the hub, a star with a ring about it and another inside.
  for (const w of [-4.8, 4.8]) {
    for (const [radius, spoke] of [[2.7, -1], [1.05, -2]] as const) for (let i = 0, n = round((radius * PI * 2) / every); i < n; i += 1) dot(cos((i / n) * PI * 2) * radius, sin((i / n) * PI * 2) * radius, w, STANDS, spoke, 1)
    for (let i = 0; i < 14; i += 1) for (let r = 1.25; r < (i % 2 ? 1.8 : 2.55); r += every) dot(cos((i / 14) * PI * 2) * r, sin((i / 14) * PI * 2) * r, w, STANDS, -3, 1)
  }
  // Up the legs and across from one to the other, on their outer face.
  for (const { from, to, thick } of LEGS) {
    if (thick < 0.15) continue
    const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), n = round(long / every), out = sign(to[2]) * (thick + 0.02)
    for (let k = 0; k <= n; k += 1) { const t = k / n; dot(from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - WHEEL.hub, from[2] + (to[2] - from[2]) * t + out, STANDS, -3, 0.8) }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3))
  geometry.setAttribute('aLed', new THREE.BufferAttribute(new Float32Array(look), 4))
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), WHEEL.hub + 4)
  return geometry
}
