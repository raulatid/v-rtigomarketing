/**
 * The way into the Teatro de Romea, from its photographs: three arches, black
 * iron gates in them, a vaulted porch with a lantern hanging in each, and the
 * white glazed doors behind. The landmark is built with it, and the visit
 * (`theatre.ts`) opens the ones in the middle, so both speak the same metres:
 * `u` along the façade, `d` out of it.
 */
import { type Flood, IRON, type Mason, paint, type Paint, type Point } from '../landmarks/mason'

/** The middle of the façade, on the ground, and the way along it. */
export const FACADE = { x: -190.905, z: -293.955, ux: 0.99966, uz: 0.0262 } as const
export const PORCH = { bays: [-3.9, 0, 3.9], out: 0.9, deep: 2.5, step: 0.05, w: 3, top: 4.9, arch: 1.1, gate: 0.42, gateHigh: 2.62, door: 1.05, doorHigh: 2.7 } as const
/** The warm lamps at the foot of the façade: low, for its own doors are what has to shine. */
export const FLOOD: Flood = { colour: [0.56, 0.39, 0.23], from: [0, 6], reach: 7 }
/** Where the doors stand. */
export const DOORS = PORCH.out - PORCH.deep

/** The arches, left to right: as many steps for all that meets them, or the city shows through the seams. */
export const STEPS = 18
export const onArch = (i: number): Point => { const a = Math.PI * (1 - i / STEPS); return [Math.cos(a) * (PORCH.w / 2), PORCH.top - PORCH.arch + Math.sin(a) * PORCH.arch] }

const STONE = paint(0xa79f94, 'plaster'), PLASTER = paint(0xa0705a, 'plaster'), WHITE = paint(0xe6e0d2, 'wood'), WARM = paint(0x8f5a28, 'glow'), DIM = paint(0x6b4019, 'glow'), LAMP = paint(0xd8a05c, 'glow')

/** One leaf of iron: a solid foot, bars with their rings, and spears along the top. `to` is the way it goes from its hinge. */
export function gateLeaf(m: Mason, hinge: number, to: 1 | -1, d: number): void {
  const w = PORCH.w / 2 - 0.02, y0 = PORCH.step + 0.03, y1 = PORCH.gateHigh, box = (a: number, b: number, low: number, high: number, t = 0.022): void => { const p = hinge + to * a, q = hinge + to * b; m.box(Math.min(p, q), Math.max(p, q), low, high, d - t, d + t, IRON) }
  box(0, 0.05, y0, y1 + 0.12, 0.035)
  box(w - 0.045, w, y0, y1 + 0.04, 0.03)
  for (const y of [y0, 0.92, 2.2, y1 - 0.05]) box(0.05, w - 0.045, y, y + 0.05, 0.028)
  // The foot, with a panel standing out of it on both sides.
  box(0.05, w - 0.045, y0 + 0.05, 0.92, 0.01)
  box(0.2, w - 0.2, 0.26, 0.76, 0.022)
  const bars = 9
  for (let i = 1; i < bars; i += 1) {
    const a = 0.05 + ((w - 0.095) * i) / bars
    box(a - 0.011, a + 0.011, 0.97, y1 - 0.05, 0.011)
    const at = hinge + to * a
    m.quad([at - 0.03, y1, d], [at + 0.03, y1, d], [at, y1 + 0.16, d], [at, y1 + 0.16, d], IRON)
    if (i % 2) m.ring(at, 2.35 + 0.06, 0.07, 0.02, d - 0.008, d + 0.008, IRON)
  }
  for (let i = 0; i < 3; i += 1) { const at = hinge + to * (0.05 + ((w - 0.095) * (i * 3 + 1.5)) / bars); m.ring(at, 1.56, 0.19, 0.026, d - 0.01, d + 0.01, IRON); m.ring(at, 1.56, 0.07, 0.022, d - 0.01, d + 0.01, IRON) }
}

/** One leaf of the doors: white joinery, a panel below and lit glass above. */
export function doorLeaf(m: Mason, hinge: number, to: 1 | -1, d: number): void {
  const w = PORCH.door - 0.01, y0 = PORCH.step + 0.01, y1 = PORCH.doorHigh, t = 0.03
  const span = (a: number, b: number): [number, number] => { const p = hinge + to * a, q = hinge + to * b; return [Math.min(p, q), Math.max(p, q)] }
  const box = (a: number, b: number, low: number, high: number, thick: number, p: Paint): void => { const [l, r] = span(a, b); m.box(l, r, low, high, d - thick, d + thick, p) }
  for (const [a, b, low, high] of [[0, 0.12, y0, y1], [w - 0.12, w, y0, y1], [0.12, w - 0.12, y0, y0 + 0.2], [0.12, w - 0.12, 0.92, 1.06], [0.12, w - 0.12, y1 - 0.13, y1]] as const) box(a, b, low, high, t, WHITE)
  box(0.12, w - 0.12, y0 + 0.2, 0.92, 0.012, WHITE)
  box(0.22, w - 0.22, y0 + 0.3, 0.82, 0.024, WHITE)
  box(0.12, w - 0.12, 1.06, y1 - 0.13, 0.006, WARM)
  box(w / 2 - 0.014, w / 2 + 0.014, 1.06, y1 - 0.13, 0.018, WHITE)
  for (const y of [1.58, 2.08]) box(0.12, w - 0.12, y - 0.014, y + 0.014, 0.018, WHITE)
  box(w - 0.09, w - 0.05, 1.12, 1.42, 0.07, paint(0xc79a46, 'plaster'))
}

/** The half round light over the doors, and the white frame they hang from. */
function fanlight(m: Mason, u: number, d: number): void {
  const r = PORCH.door, y = PORCH.doorHigh + 0.1
  for (const s of [-1, 1]) m.box(u + s * (r + 0.07) - 0.07, u + s * (r + 0.07) + 0.07, PORCH.step, y, d - 0.05, d + 0.07, WHITE)
  m.box(u - r, u + r, PORCH.doorHigh, y, d - 0.05, d + 0.07, WHITE)
  m.arch(u, y, r, r, 0.14, d - 0.05, d + 0.07, WHITE)
  const at = (a: number, k: number): readonly [number, number, number] => [u + Math.cos(a) * r * k, y + Math.sin(a) * r * k, d]
  for (let i = 0; i < 10; i += 1) { const a = Math.PI * (1 - i / 10), b = Math.PI * (1 - (i + 1) / 10); m.quad(at(a, 0), at(b, 0.6), at(a, 0.6), at(a, 0.6), WARM); m.quad(at(a, 0.6), at(b, 0.6), at(b, 1), at(a, 1), DIM) }
  m.arch(u, y, 0.36, 0.36, 0.045, d, d + 0.03, WHITE)
  for (let i = 1; i < 6; i += 1) { const a = (Math.PI * i) / 6, c = Math.cos(a), s = Math.sin(a), p = (k: number, e: number, z: number): readonly [number, number, number] => [u + c * k - s * e, y + s * k + c * e, z]; m.quad(p(0.4, 0.018, d + 0.03), p(0.4, -0.018, d + 0.03), p(r, -0.018, d + 0.03), p(r, 0.018, d + 0.03), WHITE) }
}

/** The wall the doors are in, with the hole they leave. */
function doorway(m: Mason, u: number, d: number): void {
  const { w, top, arch, step, door, doorHigh } = PORCH, half = w / 2, y = doorHigh + 0.1, spring = top - arch
  for (const s of [-1, 1]) {
    m.panel(Math.min(u + s * half, u + s * door), Math.max(u + s * half, u + s * door), step, y, d, PLASTER)
    const inner: readonly [number, number, number] = [u + s * door, y, d], outer: readonly [number, number, number] = [u + s * half, y, d], over: readonly [number, number, number] = [u + s * half, spring, d]
    if (s > 0) m.quad(inner, outer, over, over, PLASTER)
    else m.quad(outer, inner, over, over, PLASTER)
  }
  for (let i = 0; i < STEPS; i += 1) {
    const inner = (k: number): readonly [number, number, number] => { const a = Math.PI * (1 - k / STEPS); return [u + Math.cos(a) * door, y + Math.sin(a) * door, d] }, outer = (k: number): readonly [number, number, number] => { const [a, h] = onArch(k); return [u + a, h, d] }
    m.quad(inner(i), inner(i + 1), outer(i + 1), outer(i), PLASTER)
  }
}

/** The lantern of a bay: black iron and four lit panes. */
function lantern(m: Mason, u: number, y: number, d: number): void {
  m.box(u - 0.008, u + 0.008, y + 0.5, PORCH.top - 0.05, d - 0.008, d + 0.008, IRON)
  m.turned(u, d, y, [[0.05, 0], [0.13, 0.05], [0.19, 0.42]], LAMP, 8)
  m.turned(u, d, y + 0.42, [[0.23, 0], [0.13, 0.12], [0.03, 0.2], [0.03, 0.27]], IRON, 8)
  m.turned(u, d, y - 0.1, [[0, 0], [0.05, 0.06], [0.05, 0.11]], IRON, 6)
}

/** An arch in the front wall and the vault behind it, up to the wall of the doors; without `wall`, only what is seen through the arch. */
function tunnel(m: Mason, u: number, skin: Paint, wall?: readonly [number, number]): void {
  const { out, step, w, top, arch } = PORCH, half = w / 2, spring = top - arch, high = 6, d = DOORS
  if (wall) {
    m.panel(wall[0], u - half, 0, high, out, skin)
    m.panel(u + half, wall[1], 0, high, out, skin)
    m.panel(u - half, u + half, 0, step, out, skin)
  }
  for (let i = 0; i < STEPS; i += 1) {
    const [ua, ya] = onArch(i), [ub, yb] = onArch(i + 1)
    if (wall) m.quad([u + ua, ya, out], [u + ub, yb, out], [u + ub, high, out], [u + ua, high, out], skin)
    m.quad([u + ua, ya, d], [u + ub, yb, d], [u + ub, yb, out], [u + ua, ya, out], skin, 0.5, [0.5, 0.5, 0.85, 0.85])
  }
  m.quad([u - half, step, out], [u - half, step, d], [u - half, spring, d], [u - half, spring, out], skin, 0.5, [0.8, 0.45, 0.45, 0.8])
  m.quad([u + half, step, d], [u + half, step, out], [u + half, spring, out], [u + half, spring, d], skin, 0.5, [0.45, 0.8, 0.8, 0.45])
  m.quad([u - half, step, out], [u + half, step, out], [u + half, step, d], [u - half, step, d], paint(0x9a9086), 0.5, [0.8, 0.8, 0.4, 0.4])
}

/** What is seen through the arch in the middle, `u` metres along, once its leaves are gone. */
export function through(m: Mason, u: number): void {
  tunnel(m, u, STONE)
  doorway(m, u, DOORS)
  fanlight(m, u, DOORS + 0.05)
  lantern(m, u, 3.55, -0.45)
}

/** The three bays, as the city shows them. */
export function porch(m: Mason, c: number): void {
  const { bays, w } = PORCH
  for (const o of bays) {
    const u = c + o
    tunnel(m, u, STONE, [o < 0 ? c - 6 : u - 1.95, o > 0 ? c + 6 : u + 1.95])
    doorway(m, u, DOORS)
    fanlight(m, u, DOORS + 0.05)
    lantern(m, u, 3.55, -0.45)
    for (const s of [-1, 1] as const) { doorLeaf(m, u + s * PORCH.door, s === 1 ? -1 : 1, DOORS + 0.05); gateLeaf(m, u + (s * w) / 2, s === 1 ? -1 : 1, PORCH.gate) }
  }
}

/** The zinc canopy on its iron brackets, scalloped all round. */
export function canopy(m: Mason, c: number, zinc: Paint): void {
  const { out } = PORCH, half = 7.6, y = 5.75, far = out + 3.1, under = paint(0x8d9298, 'plaster')
  m.box(c - half, c + half, y, y + 0.16, out, far, zinc)
  m.mould(c - half, c + half, y + 0.1, [[0, 0], [0.12, 0.05], [0.16, 0.2], [0.06, 0.28], [0, 0.32]], zinc, far)
  m.quad([c - half, y - 0.01, out], [c + half, y - 0.01, out], [c + half, y - 0.01, far], [c - half, y - 0.01, far], under)
  // Its hem: a scallop and a drop, over and over.
  const scallop = (a: (t: number) => readonly [number, number, number], n: number): void => {
    for (let i = 0; i < n; i += 1) {
      const at = (k: number, down: number): readonly [number, number, number] => { const [u, , d] = a((i + k) / n); return [u, y + 0.1 - down, d] }
      m.quad(at(0, 0.16), at(0.25, 0.36), at(0.25, 0), at(0, 0), zinc)
      m.quad(at(0.25, 0.36), at(0.5, 0.42), at(0.5, 0), at(0.25, 0), zinc)
      m.quad(at(0.5, 0.42), at(0.75, 0.36), at(0.75, 0), at(0.5, 0), zinc)
      m.quad(at(0.75, 0.36), at(1, 0.16), at(1, 0), at(0.75, 0), zinc)
    }
  }
  scallop((t) => [c - half + t * half * 2, 0, far + 0.01], 38)
  scallop((t) => [c - half, 0, out + t * (far - out)], 8)
  scallop((t) => [c + half, 0, far - t * (far - out)], 8)
  for (const u of [-5.85, -1.95, 1.95, 5.85]) {
    m.box(c + u - 0.05, c + u + 0.05, y - 0.1, y, out + 0.2, far - 0.1, IRON)
    // A quarter of a circle in iron, and a scroll in its corner.
    const n = 8, r = 1.7, p = (a: number, k: number): Point => [out + 0.24 + r - Math.cos(a) * k, y - 0.1 - r + Math.sin(a) * k]
    for (let i = 0; i < n; i += 1) {
      const a = (Math.PI / 2) * (i / n), b = (Math.PI / 2) * ((i + 1) / n), [d0, y0] = p(a, r), [d1, y1] = p(b, r), [e0, h0] = p(a, r - 0.07), [e1, h1] = p(b, r - 0.07)
      for (const s of [-1, 1]) m.quad([c + u + s * 0.03, y0, d0], [c + u + s * 0.03, y1, d1], [c + u + s * 0.03, h1, e1], [c + u + s * 0.03, h0, e0], IRON)
      m.quad([c + u - 0.03, h0, e0], [c + u + 0.03, h0, e0], [c + u + 0.03, h1, e1], [c + u - 0.03, h1, e1], IRON)
    }
  }
  // Round lamps under it, between the brackets.
  for (const u of PORCH.bays) m.turned(c + u, out + 1.7, y - 0.24, [[0, 0], [0.07, 0.02], [0.13, 0.06], [0.165, 0.13], [0.16, 0.2], [0.13, 0.24]], LAMP, 18)
}
