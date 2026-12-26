/**
 * The way into the Teatro de Romea, from its photographs: three arches, black
 * iron gates in them, a vaulted porch with a lantern hanging in each, and the
 * white glazed doors behind. The landmark is built with it, and the visit
 * (`theatre.ts`) opens the ones in the middle, so both speak the same metres:
 * `u` along the façade, `d` out of it.
 */
import { type Flood, IRON, type Mason, type Opening, paint, type Paint, type Point, type Wear } from '../landmarks/mason'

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

const STONE = paint(0xcabda4, 'plaster'), COURSED = paint(0xbcb0a0, 'ashlar'), CREAM = paint(0xcfc4b0), PLASTER = paint(0xa87260, 'plaster'), DADO = paint(0x6e2f28, 'plaster'), WOOD = paint(0x66422a, 'lacquer'), BRASS = paint(0xd0a048, 'metal'), LAMP = paint(0xe8b06a, 'glow'), ZINC = paint(0xc3cad0, 'metal')
const GLAZED = paint(0xe8e2d4, 'pane'), GRANITE = paint(0x8f8c88), SLATE = paint(0x8a8076, 'slate'), MAT = paint(0x7d6142, 'plaster'), SNOW = paint(0xdfe6f0, 'plaster')

type Local = readonly [number, number, number]
/** The lantern of a bay, and the round lamp under the canopy in front of it. */
const LANTERN = { y: 3.55, d: -0.45 } as const, GLOBE = { y: 5.5, d: PORCH.out + 1.7 } as const

/** What reaches a spot of the porch: little of the sky, less of the floodlights the deeper it is, and its own lanterns. */
export function sheltered(c: number, bounce: number): (u: number, y: number, d: number, facing: Local) => Wear {
  return (u, y, d, [nu, ny, nd]) => {
    let lamp = 0
    /** A lamp at that distance: little of it goes round a corner. */
    const from = (x: number, h: number, z: number, power: number, near: number, reach = 1): number => { const far = x * x + h * h + z * z; return (power * (0.16 + 0.84 * Math.max(0, x * nu + h * ny + z * nd) / Math.sqrt(far + 0.01))) / (near + far * reach) }
    for (const bay of PORCH.bays) {
      // The wall between two bays keeps the light of each to itself.
      const x = c + bay - u
      lamp += (Math.abs(x) > PORCH.w / 2 + 0.05 && d < PORCH.out - 0.05 ? 0 : from(x, LANTERN.y + 0.2 - y, LANTERN.d - d, 1.25, 0.3)) + (d < 0 ? 0.35 : 1) * from(x, GLOBE.y - y, GLOBE.d - d, 1.9, 0.9, 0.4)
    }
    const deep = Math.max(0, Math.min(1, (PORCH.out - d) / 2.4)), out = y < 5.9 ? Math.max(0, Math.min(1, Math.max((d - PORCH.out - 2.2) / 2.2, (Math.abs(u - c) - 6.6) / 2.2))) : 1, shade = 0.24 - 0.08 * deep + 0.76 * out * out * (3 - 2 * out)
    return { light: (0.8 - 0.62 * deep) / shade, shade, faded: 0, lamp: bounce + lamp * 0.62 }
  }
}
/** Draws what is under the lanterns of the porch that has its middle at `c`. */
function lamplit(m: Mason, c: number, draw: () => void, bounce = 0.06): void {
  const was = m.weather
  m.weather = { cell: 0.5, at: sheltered(c, bounce) }
  draw()
  m.weather = was
}

/** One leaf of iron: a solid foot, bars with their scrolls, and spears along the top. `to` is the way it goes from its hinge. */
export function gateLeaf(m: Mason, hinge: number, to: 1 | -1, d: number): void {
  const w = PORCH.w / 2 - 0.02, y0 = PORCH.step + 0.03, y1 = PORCH.gateHigh, box = (a: number, b: number, low: number, high: number, t = 0.022, p: Paint = IRON): void => { const l = hinge + to * a, r = hinge + to * b; m.box(Math.min(l, r), Math.max(l, r), low, high, d - t, d + t, p) }
  lamplit(m, hinge + to * (PORCH.w / 2), () => {
    box(0, 0.055, y0, y1 + 0.12, 0.035)
    m.turned(hinge + to * 0.028, d, y1 + 0.12, [[0.03, 0], [0.045, 0.05], [0.02, 0.09], [0.035, 0.13], [0, 0.2]], BRASS, 8)
    box(w - 0.045, w, y0, y1 + 0.04, 0.03)
    for (const y of [y0, 0.92, 2.2, y1 - 0.05]) box(0.055, w - 0.045, y, y + 0.045, 0.028)
    // The foot: a sheet with a panel standing out of it, and a rosette in its middle.
    box(0.05, w - 0.045, y0 + 0.045, 0.92, 0.008)
    for (const [a, b, low, high] of [[0.17, w - 0.16, 0.22, 0.26], [0.17, w - 0.16, 0.74, 0.78], [0.17, 0.21, 0.26, 0.74], [w - 0.2, w - 0.16, 0.26, 0.74]] as const) box(a, b, low, high, 0.024)
    const middle = hinge + to * (w / 2)
    for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2, x = middle + Math.cos(a) * 0.1, y = 0.5 + Math.sin(a) * 0.1; m.quad([x - 0.035, y, d + 0.022], [x, y - 0.035, d + 0.022], [x + 0.035, y, d + 0.022], [x, y + 0.035, d + 0.022], IRON) }
    m.turned(middle, d + 0.012, 0.45, [[0, 0], [0.028, 0.006], [0.045, 0.022], [0.05, 0.05], [0.045, 0.078], [0.028, 0.094], [0, 0.1]], BRASS, 14, 0, 0.6)
    const bars = 9, at = (k: number): number => hinge + to * (0.05 + ((w - 0.095) * k) / bars)
    for (let i = 1; i < bars; i += 1) {
      const u = at(i)
      m.box(u - 0.011, u + 0.011, 0.965, y1 - 0.05, d - 0.011, d + 0.011, IRON)
      m.quad([u - 0.03, y1, d], [u + 0.03, y1, d], [u, y1 + 0.17, d], [u, y1 + 0.17, d], IRON)
      m.box(u - 0.018, u + 0.018, 1.03, 1.09, d - 0.018, d + 0.018, IRON)
      if (i % 2) m.ring(u, 2.4, 0.066, 0.018, d - 0.008, d + 0.008, IRON)
    }
    // Three wheels, each with a flower of four petals, and a knot of brass where they meet the bars.
    for (let i = 0; i < 3; i += 1) {
      const u = at(i * 3 + 1.5)
      m.ring(u, 1.58, 0.185, 0.024, d - 0.01, d + 0.01, IRON)
      for (let k = 0; k < 4; k += 1) { const a = (k + 0.5) * (Math.PI / 2); m.ring(u + Math.cos(a) * 0.085, 1.58 + Math.sin(a) * 0.085, 0.052, 0.014, d - 0.007, d + 0.007, IRON) }
      m.turned(u, d, 1.555, [[0, 0], [0.024, 0.01], [0.024, 0.04], [0, 0.05]], BRASS, 6)
    }
    // What the wind has left on it: a thread of snow along every bar, broken here and there.
    const least = m.least
    m.least = 2
    for (const [y, t, k] of [[0.965, 0.028, 1], [2.245, 0.028, 2.3], [y1 - 0.005, 0.028, 3.7]] as const) {
      const n = 26, thick = (i: number): number => Math.max(0, 0.006 + 0.012 * Math.sin(i * 1.9 * k + hinge) + 0.009 * Math.sin(i * 0.73 + k * 5)) * (i % n ? 1 : 0)
      for (let i = 0; i < n; i += 1) {
        const p = hinge + to * (0.055 + ((w - 0.1) * i) / n), q = hinge + to * (0.055 + ((w - 0.1) * (i + 1)) / n), [l, r, hl, hr] = to > 0 ? [p, q, thick(i), thick(i + 1)] : [q, p, thick(i + 1), thick(i)]
        if (hl + hr < 0.004) continue
        m.quad([l, y, d + t], [r, y, d + t], [r, y + hr, d + t * 0.5], [l, y + hl, d + t * 0.5], SNOW)
        m.quad([l, y + hl, d + t * 0.5], [r, y + hr, d + t * 0.5], [r, y, d - t], [l, y, d - t], SNOW)
      }
    }
    m.least = least
    // Its lock.
    box(w - 0.16, w - 0.02, 1.16, 1.34, 0.034)
    m.turned(hinge + to * (w - 0.1), d + 0.045, 1.22, [[0, 0], [0.018, 0.01], [0.018, 0.05], [0, 0.06]], BRASS, 6)
  })
}

/** Glass between four edges, cut on the slant all round. */
function pane(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number): void {
  const e = 0.028, z = d - 0.006, a: Local = [u0, y0, z], b: Local = [u1, y0, z], c: Local = [u1, y1, z], f: Local = [u0, y1, z], i: Local = [u0 + e, y0 + e, d], j: Local = [u1 - e, y0 + e, d], k: Local = [u1 - e, y1 - e, d], l: Local = [u0 + e, y1 - e, d]
  m.quad(i, j, k, l, GLAZED, 0.5)
  m.quad(a, i, l, f, GLAZED, 0.1)
  m.quad(j, b, c, k, GLAZED, 0.3)
  m.quad(l, k, c, f, GLAZED, 0.7)
  m.quad(a, b, j, i, GLAZED, 0.9)
}
/** The door of a bay as its glass knows it: from its middle and the pavement. */
const opening = (u: number): Opening => ({ u, y0: 0, y1: PORCH.top, w: PORCH.door * 2 })

/** One leaf of the doors: varnished walnut with its mouldings, a raised panel below, bevelled glass above and brass where it is touched. */
export function doorLeaf(m: Mason, hinge: number, to: 1 | -1, d: number): void {
  const w = PORCH.door - 0.01, y0 = PORCH.step + 0.01, y1 = PORCH.doorHigh, t = 0.032
  const span = (a: number, b: number): [number, number] => { const p = hinge + to * a, q = hinge + to * b; return [Math.min(p, q), Math.max(p, q)] }
  const box = (a: number, b: number, low: number, high: number, thick: number, p: Paint): void => { const [l, r] = span(a, b); m.box(l, r, low, high, d - thick, d + thick, p) }
  /** Timber carries how far from the hinge it is, and which way its grain runs: it has to turn with the leaf. */
  const timber = (a: number, b: number, low: number, high: number, thick: number, across = b - a > high - low): void => {
    const [l, r] = span(a, b), tone = (u: number): number => (across ? 0.5 : 0) + 0.44 * Math.max(0, Math.min(1, (to * (u - hinge)) / 1.1)), [p, q] = [tone(l), tone(r)], [back, front] = [d - thick, d + thick]
    m.quad([l, low, front], [r, low, front], [r, high, front], [l, high, front], WOOD, [p, q, q, p])
    m.quad([l, low, back], [l, low, front], [l, high, front], [l, high, back], WOOD, p)
    m.quad([r, low, front], [r, low, back], [r, high, back], [r, high, front], WOOD, q)
    m.quad([l, high, front], [r, high, front], [r, high, back], [l, high, back], WOOD, [p, q, q, p])
    m.quad([l, low, back], [r, low, back], [r, low, front], [l, low, front], WOOD, [p, q, q, p], 0.7)
  }
  const ring = (a: number, b: number, low: number, high: number, e: number, thick: number): void => { timber(a, a + e, low, high, thick); timber(b - e, b, low, high, thick); timber(a + e, b - e, low, low + e, thick); timber(a + e, b - e, high - e, high, thick) }
  /** A field that rises from its edges to a flat middle. */
  const raised = (a: number, b: number, low: number, high: number, e: number, foot: number, top: number): void => {
    const [l, r] = span(a, b), tone = (u: number): number => 0.44 * Math.max(0, Math.min(1, (to * (u - hinge)) / 1.1)), [A, B, C, D] = [tone(l), tone(l + e), tone(r - e), tone(r)], [f, g] = [d + foot, d + top]
    m.quad([l + e, low + e, g], [r - e, low + e, g], [r - e, high - e, g], [l + e, high - e, g], WOOD, [B, C, C, B])
    m.quad([l, low, f], [l + e, low + e, g], [l + e, high - e, g], [l, high, f], WOOD, [A, B, B, A])
    m.quad([r - e, low + e, g], [r, low, f], [r, high, f], [r - e, high - e, g], WOOD, [C, D, D, C])
    m.quad([l, low, f], [r, low, f], [r - e, low + e, g], [l + e, low + e, g], WOOD, [A, D, C, B])
    m.quad([l + e, high - e, g], [r - e, high - e, g], [r, high, f], [l, high, f], WOOD, [B, C, D, A])
  }
  lamplit(m, hinge + to * PORCH.door, () => {
    for (const [a, b, low, high] of [[0, 0.12, y0, y1], [w - 0.12, w, y0, y1], [0.12, w - 0.12, y0, y0 + 0.2], [0.12, w - 0.12, 0.92, 1.06], [0.12, w - 0.12, y1 - 0.13, y1]] as const) timber(a, b, low, high, t)
    // Below, a raised field inside two mouldings; above, a bead round the glass.
    ring(0.12, w - 0.12, y0 + 0.2, 0.92, 0.014, 0.026)
    ring(0.134, w - 0.134, y0 + 0.214, 0.906, 0.016, 0.014)
    raised(0.15, w - 0.15, y0 + 0.23, 0.89, 0.085, 0.004, 0.026)
    ring(0.12, w - 0.12, 1.06, y1 - 0.13, 0.016, 0.022)
    const cols = [0.136, w / 2, w - 0.136], rows = [1.076, 1.575, 2.07, y1 - 0.146]
    m.glaze(opening(hinge + to * PORCH.door), () => { for (let i = 0; i < 2; i += 1) for (let j = 0; j < 3; j += 1) { const [l, r] = span(cols[i]! + 0.01, cols[i + 1]! - 0.01); pane(m, l, r, rows[j]! + 0.01, rows[j + 1]! - 0.01, d + 0.002) } })
    timber(w / 2 - 0.013, w / 2 + 0.013, 1.076, y1 - 0.146, 0.016)
    for (const y of [1.575, 2.07]) timber(0.136, w - 0.136, y - 0.013, y + 0.013, 0.0155)
    // A plate against kicks, and a pull on two feet.
    box(0.05, w - 0.05, y0 + 0.02, y0 + 0.17, t + 0.003, BRASS)
    const pull = hinge + to * (w - 0.062)
    m.box(pull - 0.032, pull + 0.032, 1.0, 1.5, d + t, d + t + 0.006, BRASS)
    m.turned(pull, d + t + 0.06, 1.06, [[0.008, 0], [0.013, 0.02], [0.011, 0.1], [0.015, 0.19], [0.011, 0.28], [0.013, 0.36], [0.008, 0.38]], BRASS, 8)
    for (const y of [1.08, 1.4]) m.box(pull - 0.01, pull + 0.01, y, y + 0.022, d + t, d + t + 0.06, BRASS)
    for (const y of [0.4, 1.3, 2.3]) box(-0.006, 0.014, y, y + 0.13, t + 0.008, BRASS)
  })
}

/** The half round light over the doors, and the white frame they hang from. */
function fanlight(m: Mason, u: number, d: number): void {
  const r = PORCH.door, y = PORCH.doorHigh + 0.1
  for (const s of [-1, 1]) { m.box(u + s * (r + 0.07) - 0.07, u + s * (r + 0.07) + 0.07, PORCH.step, y, d - 0.05, d + 0.07, WOOD); m.box(u + s * (r + 0.2) - 0.07, u + s * (r + 0.2) + 0.07, PORCH.step, y, d - 0.05, d + 0.02, CREAM) }
  m.box(u - r, u + r, PORCH.doorHigh, y, d - 0.05, d + 0.075, WOOD)
  m.mould(u - r - 0.14, u + r + 0.14, y - 0.045, [[0.07, 0], [0.1, 0.02], [0.12, 0.06], [0, 0.09]], WOOD, d)
  m.arch(u, y, r, r, 0.14, d - 0.05, d + 0.07, WOOD, STEPS)
  m.arch(u, y, r + 0.13, r + 0.13, 0.14, d - 0.05, d + 0.02, CREAM, STEPS)
  const at = (a: number, k: number, z = 0): Local => [u + Math.cos(a) * r * k, y + Math.sin(a) * r * k, d + z], rays = 6, hub = 0.34
  // Six panes round a half moon, each with its bevel towards the spokes.
  m.glaze(opening(u), () => {
    for (let i = 0; i < rays; i += 1) {
      const from = Math.PI * (1 - i / rays), to = Math.PI * (1 - (i + 1) / rays), n = 3, e = 0.05
      for (let k = 0; k < n; k += 1) {
        const a = from + ((to - from) * k) / n, b = from + ((to - from) * (k + 1)) / n
        m.quad(at(a, hub + 0.03), at(b, hub + 0.03), at(b, 0.93), at(a, 0.93), GLAZED, 0.5)
        m.quad(at(a, 0.93), at(b, 0.93), at(b, 1), at(a, 1), GLAZED, 0.7)
        m.quad(at(a, 0), at(b, hub), at(a, hub), at(a, hub), GLAZED, 0.5)
      }
      m.quad(at(from, hub, 0.003), at(from - e, hub, 0.003), at(from - e * 0.5, 0.96, 0.003), at(from, 0.96, 0.003), GLAZED, 0.1)
      m.quad(at(to + e, hub, 0.003), at(to, hub, 0.003), at(to, 0.96, 0.003), at(to + e * 0.5, 0.96, 0.003), GLAZED, 0.3)
    }
  })
  m.arch(u, y, r * hub, r * hub, 0.045, d, d + 0.035, WOOD)
  for (let i = 1; i < rays; i += 1) {
    const a = (Math.PI * i) / rays, c = Math.cos(a), s = Math.sin(a), p = (k: number, e: number, z: number): Local => [u + c * k - s * e, y + s * k + c * e, d + z]
    m.quad(p(0.38, 0.018, 0.035), p(0.38, -0.018, 0.035), p(r, -0.018, 0.035), p(r, 0.018, 0.035), WOOD)
    m.quad(p(0.38, -0.018, 0.035), p(0.38, -0.018, 0), p(r, -0.018, 0), p(r, -0.018, 0.035), WOOD)
    m.quad(p(0.38, 0.018, 0), p(0.38, 0.018, 0.035), p(r, 0.018, 0.035), p(r, 0.018, 0), WOOD)
  }
}

/** The wall the doors are in, with the hole they leave: red up to the height of a hand, and a paler rose over it. */
function doorway(m: Mason, u: number, d: number): void {
  const { w, top, arch, step, door, doorHigh } = PORCH, half = w / 2, y = doorHigh + 0.1, spring = top - arch
  for (const s of [-1, 1]) {
    const a = Math.min(u + s * half, u + s * door), b = Math.max(u + s * half, u + s * door)
    m.panel(a, b, step, 1.0, d, DADO)
    m.box(a, b, step, 0.24, d, d + 0.04, GRANITE)
    m.mould(a, b, 1.0, [[0, 0], [0.03, 0.015], [0.035, 0.05], [0, 0.07]], CREAM, d)
    for (const [low, high] of [[1.0, 1.6], [1.6, 2.2], [2.2, y]] as const) m.panel(a, b, low, high, d, PLASTER)
    const inner: Local = [u + s * door, y, d], outer: Local = [u + s * half, y, d], over: Local = [u + s * half, spring, d]
    if (s > 0) m.quad(inner, outer, over, over, PLASTER)
    else m.quad(outer, inner, over, over, PLASTER)
  }
  for (let i = 0; i < STEPS; i += 1) {
    const inner = (k: number): Local => { const a = Math.PI * (1 - k / STEPS); return [u + Math.cos(a) * door, y + Math.sin(a) * door, d] }, outer = (k: number): Local => { const [a, h] = onArch(k); return [u + a, h, d] }
    m.quad(inner(i), inner(i + 1), outer(i + 1), outer(i), PLASTER)
  }
}

/** The lantern of a bay: six panes with the light inside, in black iron with a crown. */
function lantern(m: Mason, u: number, y: number, d: number): void {
  m.turned(u, d, y + 0.62, [[0.009, 0], [0.009, PORCH.top - y - 0.68], [0.06, PORCH.top - y - 0.66], [0.06, PORCH.top - y - 0.62]], IRON, 6)
  for (let i = 0; i < 3; i += 1) m.ring(u, y + 0.68 + i * 0.09, 0.022, 0.008, d - 0.004, d + 0.004, IRON)
  m.turned(u, d, y, [[0.075, 0], [0.12, 0.03], [0.185, 0.42]], LAMP, 6)
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 0.011, p = (r: number, h: number, side: number): Local => [u + c * r - s * side * e, y + h, d + s * r + c * side * e]
    m.quad(p(0.126, 0.03, 1), p(0.126, 0.03, -1), p(0.195, 0.43, -1), p(0.195, 0.43, 1), IRON)
    m.turned(u + c * 0.2, d + s * 0.2, y + 0.45, [[0.014, 0], [0.02, 0.03], [0, 0.08]], BRASS, 5)
  }
  m.turned(u, d, y + 0.19, [[0.158, 0], [0.163, 0.016]], IRON, 6)
  m.turned(u, d, y + 0.42, [[0.205, 0], [0.215, 0.03], [0.19, 0.05], [0.1, 0.13], [0.085, 0.18], [0.045, 0.2], [0.02, 0.26]], IRON, 6)
  m.turned(u, d, y - 0.12, [[0, 0], [0.02, 0.03], [0.045, 0.07], [0.085, 0.12], [0.125, 0.15]], IRON, 6)
}

/** An arch in the front wall and the vault behind it, up to the wall of the doors; without `wall`, only what is seen through the arch. */
function tunnel(m: Mason, u: number, wall?: readonly [number, number]): void {
  // Half a metre each: the narrower ones are not told from afar (`Mason.quad`), and the street would show through the vault.
  const { out, step, w, top, arch } = PORCH, half = w / 2, spring = top - arch, high = 6, d = DOORS, cuts = [d, -1.1, -0.6, -0.1, 0.4, out]
  if (wall) {
    m.panel(wall[0], u - half, 0, high, out, COURSED)
    m.panel(u + half, wall[1], 0, high, out, COURSED)
    m.panel(u - half, u + half, 0, step, out, GRANITE)
  }
  for (let i = 0; i < STEPS; i += 1) {
    const [ua, ya] = onArch(i), [ub, yb] = onArch(i + 1)
    if (wall) m.quad([u + ua, ya, out], [u + ub, yb, out], [u + ub, high, out], [u + ua, high, out], COURSED)
    for (let k = 0; k + 1 < cuts.length; k += 1) m.quad([u + ua, ya, cuts[k]!], [u + ub, yb, cuts[k]!], [u + ub, yb, cuts[k + 1]!], [u + ua, ya, cuts[k + 1]!], STONE)
  }
  // The jambs: a foot of granite, stone to the impost, and a rib where the vault starts and where it ends.
  const rows = [step, 0.42, 1.1, 1.8, 2.5, 3.2, spring]
  for (let k = 0; k + 1 < cuts.length; k += 1) for (let j = 0; j + 1 < rows.length; j += 1) {
    const [d0, d1] = [cuts[k]!, cuts[k + 1]!], [y0, y1] = [rows[j]!, rows[j + 1]!], p = j ? CREAM : GRANITE
    m.quad([u - half, y0, d1], [u - half, y0, d0], [u - half, y1, d0], [u - half, y1, d1], p)
    m.quad([u + half, y0, d0], [u + half, y0, d1], [u + half, y1, d1], [u + half, y1, d0], p)
  }
  for (const s of [-1, 1]) { const x = u + s * half; m.box(Math.min(x, x - s * 0.05), Math.max(x, x - s * 0.05), spring - 0.16, spring, d, out, CREAM); m.box(Math.min(x, x - s * 0.03), Math.max(x, x - s * 0.03), spring - 0.24, spring - 0.16, d, out, CREAM) }
  for (const z of [d + 0.02, out - 0.32]) m.arch(u, spring, half - 0.07, arch - 0.07, 0.075, z, z + 0.3, CREAM, STEPS)
  const across = [-half, -0.75, 0, 0.75, half]
  for (let k = 0; k + 1 < cuts.length; k += 1) for (let j = 0; j + 1 < across.length; j += 1) m.quad([u + across[j]!, step, cuts[k + 1]!], [u + across[j + 1]!, step, cuts[k + 1]!], [u + across[j + 1]!, step, cuts[k]!], [u + across[j]!, step, cuts[k]!], SLATE)
  // A mat before the doors, in its frame of brass.
  m.box(u - 0.8, u + 0.8, step, step + 0.006, d + 0.34, d + 0.94, BRASS)
  m.box(u - 0.785, u + 0.785, step, step + 0.012, d + 0.355, d + 0.925, MAT)
}

/** What is seen through one of the arches, `u` metres along, once its leaves are gone, in a porch that has its middle at `c`. */
export function through(m: Mason, u: number, c = u): void {
  lamplit(m, c, () => {
    tunnel(m, u)
    doorway(m, u, DOORS)
    fanlight(m, u, DOORS + 0.05)
    lantern(m, u, LANTERN.y, LANTERN.d)
  })
}

/** The end of a bay in five sheets, just behind its doors: from far, and until their detail comes, it is all there is of them, and without it the square is seen through the theatre. */
function shut(m: Mason, u: number): void {
  const { w, step, top, door, doorHigh } = PORCH, { weather } = m, d = DOORS - 0.06
  if (weather) m.weather = { ...weather, cell: 1.1 }
  // Past the edges of the arch, that ends a little before it: seen aslant, the day would come in between the two.
  m.panel(u - w / 2 - 0.12, u + w / 2 + 0.12, 0, top + 0.1, d, PLASTER)
  m.panel(u - door, u + door, step, doorHigh, d + 0.02, WOOD)
  for (const s of [-1, 1]) m.panel(u + s * (door / 2) - 0.36, u + s * (door / 2) + 0.36, 1.08, doorHigh - 0.16, d + 0.03, GLAZED)
  m.panel(u - door * 0.72, u + door * 0.72, doorHigh + 0.16, doorHigh + 0.72, d + 0.03, GLAZED)
  m.weather = weather
}

/** The three bays, as the city shows them, and what stands before them. */
export function porch(m: Mason, c: number): void {
  const { bays, w, out, top, arch, door, gate } = PORCH, spring = top - arch
  m.least = 1
  lamplit(m, c, () => {
    for (const o of bays) {
      const u = c + o
      m.least = 0
      tunnel(m, u, [o < 0 ? c - 6 : u - 1.95, o > 0 ? c + 6 : u + 1.95])
      shut(m, u)
      m.least = 1
      doorway(m, u, DOORS)
      fanlight(m, u, DOORS + 0.05)
      lantern(m, u, LANTERN.y, LANTERN.d)
      // The arch: two rings, the outer one with a face of its own, and a keystone with a leaf.
      m.arch(u, spring, w / 2, arch, 0.2, out, out + 0.06, CREAM, STEPS)
      m.arch(u, spring, w / 2 + 0.2, arch + 0.2, 0.07, out, out + 0.12, CREAM, STEPS)
      m.box(u - 0.17, u + 0.17, top - 0.02, top + 0.42, out, out + 0.17, CREAM)
      m.palmette(u, top + 0.02, 0.36, out + 0.17, CREAM, 5)
    }
    // The pillars: a foot of granite, a face of stone and a capital that runs round.
    for (const [o, half] of [[-5.72, 0.27], [-1.95, 0.42], [1.95, 0.42], [5.72, 0.27]] as const) {
      const u = c + o
      m.box(u - half - 0.02, u + half + 0.02, 0, 0.42, out, out + 0.2, GRANITE)
      m.mould(u - half - 0.01, u + half + 0.01, 0.42, [[0.2, 0], [0.19, 0.05], [0.13, 0.09], [0, 0.1]], CREAM, out)
      m.box(u - half + 0.04, u + half - 0.04, 0.52, spring - 0.3, out, out + 0.12, CREAM)
      m.mould(u - half - 0.03, u + half + 0.03, spring - 0.3, [[0.12, 0], [0.15, 0.03], [0.12, 0.07], [0.12, 0.14], [0.2, 0.22], [0.22, 0.3], [0.22, 0.36], [0, 0.38]], CREAM, out)
      m.box(u - half + 0.08, u + half - 0.08, spring + 0.08, 5.3, out, out + 0.1, STONE)
      m.relief(u, 4.55, half * 1.3, 0.75, out + 0.1, CREAM, 6)
      m.mould(u - half, u + half, 5.3, [[0.1, 0], [0.18, 0.1], [0.24, 0.26], [0, 0.32]], CREAM, out)
    }
    for (const o of bays) for (const s of [-1, 1] as const) { doorLeaf(m, c + o + s * door, s === 1 ? -1 : 1, DOORS + 0.05); gateLeaf(m, c + o + (s * w) / 2, s === 1 ? -1 : 1, gate) }
    for (const o of [-5.72, -1.95, 1.95, 5.72]) orange(m, c + o, out + 0.62)
  })
  m.quad([c + 6, 0, out], [c + 6, 0, 0], [c + 6, 6, 0], [c + 6, 6, out], COURSED)
  m.quad([c - 6, 0, 0], [c - 6, 0, out], [c - 6, 6, out], [c - 6, 6, 0], COURSED)
  m.least = 0
}

/** An orange tree clipped to a ball, in its box, with a string of lights for Christmas. */
function orange(m: Mason, u: number, d: number): void {
  const BOX = paint(0x4a4f4c, 'metal'), LEAF = paint(0x567a35, 'leaf'), FRUIT = paint(0xd9761c, 'plaster'), BULB = paint(0xffd08a, 'glow'), y = 1.62, r = 0.42
  // Its four sides lean outwards.
  const a = 0.2, b = 0.25, h0 = 0.04, h1 = 0.46
  m.quad([u - a, h0, d + a], [u + a, h0, d + a], [u + b, h1, d + b], [u - b, h1, d + b], BOX)
  m.quad([u + a, h0, d + a], [u + a, h0, d - a], [u + b, h1, d - b], [u + b, h1, d + b], BOX)
  m.quad([u - a, h0, d - a], [u - a, h0, d + a], [u - b, h1, d + b], [u - b, h1, d - b], BOX)
  m.box(u - 0.27, u + 0.27, 0.46, 0.51, d - 0.27, d + 0.27, BOX)
  m.box(u - 0.22, u + 0.22, 0.51, 0.52, d - 0.22, d + 0.22, paint(0x3a2c1e, 'leaf'))
  m.turned(u, d, 0.5, [[0.035, 0], [0.026, 0.3], [0.03, 0.85]], paint(0x5a4632, 'wood'), 7)
  m.turned(u, d, y - r, Array.from({ length: 13 }, (_, i): Point => { const a = (i / 12) * Math.PI; return [Math.sin(a) * r * 0.96, r - Math.cos(a) * r * 0.96] }), LEAF, 22)
  // Close by, the leaves that the shears left standing.
  const was = m.least, greens = [LEAF, paint(0x6b9044, 'leaf'), paint(0x3f6030, 'leaf')] as const
  m.least = 2
  for (let i = 0; i < 520; i += 1) {
    const t = i * 2.39996, h = 1 - (2 * (i + 0.5)) / 520, k = Math.sqrt(1 - h * h), spin = i * 1.7, lift = 0.35 + 0.3 * Math.sin(i * 5.1), c = Math.cos(spin), q = Math.sin(spin)
    const n = [Math.cos(t) * k, h, Math.sin(t) * k] as const, e = [-Math.sin(t), 0, Math.cos(t)] as const, f = [n[1] * e[2], n[2] * e[0] - n[0] * e[2], -n[1] * e[0]] as const
    const at = (l: number, w: number): Local => {
      const spot = ([0, 1, 2] as const).map((j) => n[j] * r * 0.94 + ((e[j] * c + f[j] * q) * 0.9 + n[j] * lift) * l + (f[j] * c - e[j] * q) * w)
      return [u + spot[0]!, y + spot[1]!, d + spot[2]!]
    }
    m.quad(at(0, 0), at(0.038, 0.017), at(0.082, 0), at(0.038, -0.017), greens[i % 3]!)
  }
  m.least = was
  for (let i = 0; i < 22; i += 1) {
    const t = i * 2.39996, h = 1 - (2 * (i + 0.5)) / 22, k = Math.sqrt(1 - h * h) * r, x = u + Math.cos(t) * k, z = d + Math.sin(t) * k, fruit = i % 3 === 0, s = fruit ? 0.034 : 0.011
    m.turned(x, z, y + h * r - s, fruit ? [[0, 0], [s * 0.7, s * 0.3], [s, s], [s * 0.7, s * 1.7], [0, s * 2]] : [[0, 0], [s, s * 0.7], [s, s * 1.3], [0, s * 2]], fruit ? FRUIT : BULB, fruit ? 10 : 5)
  }
}

/** The zinc canopy on its iron brackets, scalloped all round and with a row of shells along its edge. */
export function canopy(m: Mason, c: number): void {
  const { out } = PORCH, half = 7.6, y = 5.75, far = out + 3.1
  // Over it, the sheets with their standing seams, under the snow.
  m.box(c - half, c + half, y, y + 0.16, out, far, ZINC)
  for (let u = -half + 0.6; u < half; u += 0.6) m.box(c + u - 0.012, c + u + 0.012, y + 0.16, y + 0.19, out, far - 0.1, ZINC)
  m.mould(c - half, c + half, y + 0.1, [[0, 0], [0.12, 0.05], [0.16, 0.2], [0.06, 0.28], [0, 0.32]], ZINC, far)
  m.least = 1
  for (let u = -half + 0.42; u < half; u += 0.75) m.palmette(c + u, y + 0.4, 0.34, far - 0.02, ZINC, 7)
  m.least = 0
  lamplit(m, c, () => {
    // From below: the corrugated sheet and its purlins, bright round each lamp.
    const nu = 26, nd = 7
    for (let i = 0; i < nu; i += 1) for (let j = 0; j < nd; j += 1) {
      const u0 = c - half + (i / nu) * half * 2, u1 = c - half + ((i + 1) / nu) * half * 2, d0 = out + (j / nd) * 3.1, d1 = out + ((j + 1) / nd) * 3.1
      m.quad([u0, y - 0.01, d0], [u1, y - 0.01, d0], [u1, y - 0.01, d1], [u0, y - 0.01, d1], ZINC)
    }
    m.least = 1
    for (const d of [out + 0.95, out + 1.85, far - 0.42]) m.box(c - half + 0.05, c + half - 0.05, y - 0.09, y - 0.01, d - 0.03, d + 0.03, IRON)
    for (const u of [-5.85, -1.95, 1.95, 5.85]) bracket(m, c + u, y, far)
    // Round lamps under it, between the brackets, each in its collar.
    for (const o of PORCH.bays) {
      m.turned(c + o, GLOBE.d, y - 0.3, [[0, 0], [0.07, 0.015], [0.13, 0.05], [0.165, 0.12], [0.16, 0.19], [0.12, 0.24]], LAMP, 18)
      m.turned(c + o, GLOBE.d, y - 0.075, [[0.125, 0], [0.15, 0.015], [0.15, 0.035], [0.07, 0.065]], BRASS, 14)
    }
    m.least = 0
  })
  // Its hem: a scallop and a drop, over and over.
  const scallop = (a: (t: number) => Local, n: number): void => {
    for (let i = 0; i < n; i += 1) {
      const at = (k: number, down: number): Local => { const [u, , d] = a((i + k) / n); return [u, y + 0.1 - down, d] }
      m.quad(at(0, 0.16), at(0.25, 0.36), at(0.25, 0), at(0, 0), ZINC)
      m.quad(at(0.25, 0.36), at(0.5, 0.42), at(0.5, 0), at(0.25, 0), ZINC)
      m.quad(at(0.5, 0.42), at(0.75, 0.36), at(0.75, 0), at(0.5, 0), ZINC)
      m.quad(at(0.75, 0.36), at(1, 0.16), at(1, 0), at(0.75, 0), ZINC)
    }
  }
  scallop((t) => [c - half + t * half * 2, 0, far + 0.01], 38)
  scallop((t) => [c - half, 0, out + t * (far - out)], 8)
  scallop((t) => [c + half, 0, far - t * (far - out)], 8)
}

/** Black iron from the wall to the canopy: a quarter of a circle with a scroll in its corner. */
function bracket(m: Mason, u: number, y: number, far: number): void {
  const { out } = PORCH, n = 9, r = 1.7
  m.box(u - 0.045, u + 0.045, y - 0.16, y - 0.09, out + 0.1, far - 0.1, IRON)
  m.box(u - 0.045, u + 0.045, y - 1.95, y - 0.16, out + 0.1, out + 0.17, IRON)
  /** A ribbon of iron along a curve on the plane that leaves the wall. */
  const ribbon = (at: (t: number) => Point, steps: number, t: number, w: number): void => {
    for (let i = 0; i < steps; i += 1) {
      const [a, b] = [at(i / steps), at((i + 1) / steps)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (-(b[1] - a[1]) / l) * t, ey = ((b[0] - a[0]) / l) * t
      for (const s of [-1, 1]) m.quad([u + s * w, a[1] - ey, a[0] - ex], [u + s * w, b[1] - ey, b[0] - ex], [u + s * w, b[1] + ey, b[0] + ex], [u + s * w, a[1] + ey, a[0] + ex], IRON)
      for (const s of [-1, 1]) m.quad([u - w, a[1] + ey * s, a[0] + ex * s], [u + w, a[1] + ey * s, a[0] + ex * s], [u + w, b[1] + ey * s, b[0] + ex * s], [u - w, b[1] + ey * s, b[0] + ex * s], IRON)
    }
  }
  ribbon((t) => [out + 0.2 + r - Math.cos((Math.PI / 2) * t) * r, y - 0.13 - r + Math.sin((Math.PI / 2) * t) * r], n, 0.03, 0.03)
  // Two scrolls that close on themselves.
  for (const [d, h, k, way] of [[out + 0.62, y - 0.52, 0.27, 1], [out + 0.36, y - 1.02, 0.16, -1]] as const) ribbon((t) => { const a = way * t * Math.PI * 2.7 + 0.6, q = k * (1 - 0.72 * t); return [d + Math.cos(a) * q, h + Math.sin(a) * q] }, 16, 0.013, 0.02)
}

/** The slabs before the door: a carpet of slate with its rim of granite, from one corner of the house to the other. */
export function forecourt(m: Mason, c: number, length: number): void {
  const n = 26, reach = (u: number): number => 3.2 + 5.6 * Math.sqrt(Math.max(0, 1 - ((u - c) / (length / 2 + 0.4)) ** 2)), y = 0.03, rim = 0.34
  m.least = 1
  lamplit(m, c, () => {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * length, b = ((i + 1) / n) * length, far = [reach(a), reach(b)] as const, cuts = [0, 0.12, 0.24, 0.36, 0.48, 0.62, 0.8, 1]
      for (let k = 0; k + 1 < cuts.length; k += 1) { const at = (u: number, f: number, t: number): Local => [u, y, 0.02 + (f - rim) * t]; m.quad(at(a, far[0], cuts[k + 1]!), at(b, far[1], cuts[k + 1]!), at(b, far[1], cuts[k]!), at(a, far[0], cuts[k]!), SLATE) }
      m.quad([a, y + 0.012, far[0]], [b, y + 0.012, far[1]], [b, y + 0.012, far[1] - rim], [a, y + 0.012, far[0] - rim], GRANITE)
      m.quad([a, -0.02, far[0]], [b, -0.02, far[1]], [b, y + 0.012, far[1]], [a, y + 0.012, far[0]], GRANITE)
    }
  }, 0.2)
  m.least = 0
}
