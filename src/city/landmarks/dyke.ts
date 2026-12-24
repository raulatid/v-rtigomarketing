/**
 * The Paseo del Malecón: the dyke that kept the river out of the market gardens,
 * a metre and more over the street and the garden, walled in rubble, paved, and
 * entered from the city by a round flight of marble and two yellow gates. Behind
 * it, the sandy clearings of its garden.
 */
import { DYKE, DYKE_LINE, DYKE_NORTH, DYKE_SOUTH } from '../grounds'
import { type Mason, paint, type Paint, type Point } from './mason'
import { weathered } from './weather'

type Local = readonly [number, number, number]
const RUBBLE = paint(0xa8947a), COPING = paint(0xcfc5b2, 'plaster'), OCHRE = paint(0xd6bd8a, 'plaster'), CREAM = paint(0xc9b698), BAND = paint(0x8d8a85), MARBLE = paint(0xd6d3cc, 'plaster')
const BARS = paint(0x15171a, 'rail'), SAND = paint(0xc2a064, 'plaster'), BRICK = paint(0xa77a68, 'plaster'), TIMBER = paint(0x3d322c, 'plaster'), IRON = paint(0x15171a, 'iron')
const TRODDEN: readonly [Local, Local, Local, Local] = [[0.35, 0.8, 0.49], [0.35, 0.8, 0.49], [0.35, 0.8, 0.49], [0.35, 0.8, 0.49]]
/** Where steps go down from it, in metres from its country end. */
const STEPS = { south: [38, 91, 127, 188, 273, 303, 324, 368, 405], north: [10, 69, 132, 213, 243, 384] }
const TREADS = 8, FLIGHT = 2.4, GAP = 2.6

export function dyke(m: Mason): void {
  let before = 0
  DYKE_LINE.forEach((b, i) => {
    const a = DYKE_LINE[i - 1]
    if (!a) return
    const l = Math.hypot(b[0] - a[0], b[1] - a[1])
    stretch(m, a, b, l, before)
    before += l
  })
  entrance(m)
  garden(m)
}

function stretch(m: Mason, a: Point, b: Point, l: number, before: number): void {
  m.at(a, b)
  const floor = (u0: number, u1: number, d0: number, d1: number, y: number, p: Paint): void => m.quad([u0, y, d1], [u1, y, d1], [u1, y, d0], [u0, y, d0], p, 0.5, 1, TRODDEN)
  m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
  // Cream slabs between two grey borders, crossed by a grey band every fifteen metres.
  floor(0, l, DYKE_NORTH + FLIGHT, DYKE_SOUTH - FLIGHT, DYKE, CREAM)
  for (let u = 15 - (before % 15); u < l; u += 15) floor(u - 0.45, u + 0.45, DYKE_NORTH + FLIGHT, DYKE_SOUTH - FLIGHT, DYKE + 0.015, BAND)
  for (const south of [true, false]) {
    const edge = south ? DYKE_SOUTH : DYKE_NORTH, out = south ? 1 : -1, inner = edge - out * FLIGHT
    const cuts = STEPS[south ? 'south' : 'north'].map((s) => s - before).filter((u) => u > GAP && u < l - GAP)
    let from = 0
    for (const cut of [...cuts, l + GAP / 2]) {
      const to = Math.min(l, cut - GAP / 2)
      if (to - from > 0.5) {
        const [d0, d1] = south ? [inner, edge] : [edge, inner], strip = out * 0.9
        floor(from, to, Math.min(d0, d1), Math.max(d0, d1), DYKE, BAND)
        floor(from, to, Math.min(inner, inner + strip), Math.max(inner, inner + strip), DYKE + 0.012, CREAM)
        m.flood = { colour: [0.1, 0.075, 0.045], from: [0], reach: 4 }
        side(m, from, to, 0, DYKE, edge, out, RUBBLE)
        // On both hands a low yellow wall to sit on, its coping, and the bars on it.
        const top = DYKE + 0.52
        side(m, from, to, DYKE, top - 0.12, edge, out, south ? OCHRE : RUBBLE)
        side(m, from, to, DYKE, top - 0.12, edge - out * 0.18, -out, OCHRE)
        m.block(from, to, top - 0.12, top, edge - 0.24, edge + 0.24, COPING)
        railing(m, from + 0.4, to - 0.4, top, 0.62, edge)
        for (const u of [from, to]) if (u > 0.1 && u < l - 0.1) pier(m, u, edge)
      }
      if (cut < l) flight(m, cut, inner, out)
      from = cut + GAP / 2
    }
  }
  // Benches of iron and wood, backs to the garden.
  for (let u = 9 - (before % 23) + 23; u < l - 2; u += 23) { m.box(u - 1, u + 1, DYKE + 0.4, DYKE + 0.46, DYKE_NORTH + 0.5, DYKE_NORTH + 0.95, TIMBER); for (const s of [-0.75, 0.75]) m.box(u + s - 0.05, u + s + 0.05, DYKE, DYKE + 0.4, DYKE_NORTH + 0.52, DYKE_NORTH + 0.93, IRON) }
}
/** Plain upright bars: under a tone of a third the iron has no scrolls. */
export function bars(m: Mason, u0: number, u1: number, y: number, h: number, d: number): void {
  m.quad([u0, y, d], [u1, y, d], [u1, y + h - 0.05, d], [u0, y + h - 0.05, d], BARS, 0.2)
  m.quad([u0, y + h - 0.05, d], [u1, y + h - 0.05, d], [u1, y + h, d], [u0, y + h, d], BARS, 0)
}
/** Plain bars between posts, off the ground by a hand. In one piece as far as its wall goes: the posts and the rails are for who walks by. */
function railing(m: Mason, u0: number, u1: number, y: number, h: number, d: number): void {
  m.quad([u0, y + 0.09, d], [u1, y + 0.09, d], [u1, y + h - 0.03, d], [u0, y + h - 0.03, d], BARS, 0.2)
  close(m, () => {
    m.box(u0, u1, y + 0.08, y + 0.11, d - 0.016, d + 0.016, IRON)
    m.box(u0, u1, y + h - 0.035, y + h, d - 0.028, d + 0.028, IRON)
    const n = Math.max(1, Math.round((u1 - u0) / 2.4))
    for (let i = 0; i <= n; i += 1) { const u = u0 + ((u1 - u0) * i) / n; m.box(u - 0.02, u + 0.02, y, y + h, d - 0.02, d + 0.02, IRON) }
  })
}
/** What only shows from the walk itself. */
function close(m: Mason, draw: () => void): void { const { least } = m; m.least = 2; draw(); m.least = least }
/** A face of the wall, looking out to one hand or the other. */
function side(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, out: number, p: Paint): void {
  if (out > 0) m.quad([u0, y0, d], [u1, y0, d], [u1, y1, d], [u0, y1, d], p)
  else m.quad([u1, y0, d], [u0, y0, d], [u0, y1, d], [u1, y1, d], p)
}
/** Yellow, with a stone hat: one each side of every flight. */
function pier(m: Mason, u: number, d: number): void {
  m.box(u - 0.34, u + 0.34, 0, DYKE + 1, d - 0.34, d + 0.34, OCHRE)
  m.quad([u + 0.34, 0, d - 0.34], [u - 0.34, 0, d - 0.34], [u - 0.34, DYKE + 1, d - 0.34], [u + 0.34, DYKE + 1, d - 0.34], OCHRE)
  m.box(u - 0.42, u + 0.42, DYKE + 1, DYKE + 1.13, d - 0.42, d + 0.42, COPING)
}
/** Steps sunk in the walk, down to the street or the garden. */
function flight(m: Mason, u: number, inner: number, out: number): void {
  const l = u - GAP / 2, r = u + GAP / 2, rise = DYKE / TREADS, go = FLIGHT / TREADS
  for (let k = 0; k < TREADS; k += 1) {
    const y = DYKE - (k + 1) * rise, d0 = inner + out * k * go, d1 = d0 + out * go
    side(m, l, r, y, y + rise, d0, out, COPING)
    m.quad([l, y, Math.max(d0, d1)], [r, y, Math.max(d0, d1)], [r, y, Math.min(d0, d1)], [l, y, Math.min(d0, d1)], COPING, 0.5, 1, TRODDEN)
  }
  const [near, far] = [Math.min(inner, inner + out * FLIGHT), Math.max(inner, inner + out * FLIGHT)]
  m.quad([l, 0, far], [l, 0, near], [l, DYKE, near], [l, DYKE, far], RUBBLE)
  m.quad([r, 0, near], [r, 0, far], [r, DYKE, far], [r, DYKE, near], RUBBLE)
  // Bars, so that nobody falls into it from the walk, and a handrail down each side.
  close(m, () => {
    const edge = inner + out * (FLIGHT - 0.34), y = DYKE + 0.96
    for (const s of [-1, 1]) {
      const u = s < 0 ? l : r, hand = u - s * 0.09, slope = (d: number): number => DYKE * (1 - Math.abs(d - inner) / FLIGHT) + 0.9
      m.quad([u, DYKE + 0.09, inner], [u, DYKE + 0.09, edge], [u, y, edge], [u, y, inner], BARS, 0.2)
      const [a, b] = [Math.min(inner, edge), Math.max(inner, edge)]
      m.box(u - 0.028, u + 0.028, y, y + 0.035, a, b, IRON)
      m.box(u - 0.016, u + 0.016, DYKE + 0.08, DYKE + 0.11, a, b, IRON)
      for (const d of [inner, (inner + edge) / 2]) m.box(u - 0.02, u + 0.02, DYKE, y, d - 0.02, d + 0.02, IRON)
      m.quad([hand, slope(a), a], [hand, slope(b), b], [hand, slope(b) + 0.045, b], [hand, slope(a) + 0.045, a], IRON)
      m.quad([hand - 0.022, slope(b) + 0.045, b], [hand + 0.022, slope(b) + 0.045, b], [hand + 0.022, slope(a) + 0.045, a], [hand - 0.022, slope(a) + 0.045, a], IRON, 0.5, 1, WIPED)
      for (const d of [inner + out * 0.06, edge - out * 0.1]) m.box(hand - 0.018, hand + 0.018, slope(d) - 0.9, slope(d), d - 0.018, d + 0.018, IRON)
    }
  })
}

/** A handrail: whoever holds it leaves no snow on it. */
const WIPED: readonly [Local, Local, Local, Local] = [[0.8, 0.6, 0], [0.8, 0.6, 0], [0.8, 0.6, 0], [0.8, 0.6, 0]]
const SLABS = [0xa9a6a0, 0x9b9892, 0xb5b1a9, 0x94918c].map((hex) => paint(hex, 'plaster')), JOINT = paint(0x4a4742, 'plaster'), SHADE = paint(0x9c8257, 'plaster')
/** Swept by feet in the middle, where the snow melts first, and white towards the ends. */
const swept = (off: number): Local => { const t = Math.min(1, Math.max(0, (Math.abs(off) - 1.4) / 4)), up = 0.6 + 0.32 * t * t * (3 - 2 * t), side = Math.sqrt(1 - up * up); return [side * 0.58, up, side * 0.81] }

/** Its axis comes in from the city: five round steps, a landing, four straight ones and the gates. */
function entrance(m: Mason): void {
  const gate: Point = [-463.5, 185.4], mid: Point = [-449.6, 180.2], l = m.at(gate, mid), half = 6.9, first = 0.75, rise = 0.15, tread = 0.42
  const heading = Math.atan2(mid[1] - gate[1], mid[0] - gate[0])
  m.flood = { colour: [0.1, 0.09, 0.07], from: [0], reach: 3 }
  // Every step is laid in blocks, no two of the same grey, with the shade of the next one in its corner.
  const block = (w: number, y: number, r: number, off: number, flat: boolean): void => {
    const grey = 0.84 + 0.2 * m.random(), feet = swept(off), inner = flat ? w : w * (1 - tread / r)
    m.quad([-w, y - rise, r], [w, y - rise, r], [w, y, r], [-w, y, r], MARBLE, 0.5, [0.5 * grey, 0.5 * grey, 0.92 * grey, 0.92 * grey])
    m.quad([-w, y, r], [w, y, r], [inner, y, r - tread], [-inner, y, r - tread], MARBLE, 0.5, [grey, grey, 0.72 * grey, 0.72 * grey], [feet, feet, feet, feet])
    m.quad([w - 0.008, y - rise, r + 0.004], [w + 0.008, y - rise, r + 0.004], [w + 0.008, y, r + 0.004], [w - 0.008, y, r + 0.004], JOINT)
    m.quad([w - 0.008, y + 0.004, r], [w + 0.008, y + 0.004, r], [inner + 0.008, y + 0.004, r - tread], [inner - 0.008, y + 0.004, r - tread], JOINT)
  }
  for (let k = 0; k < 5; k += 1) {
    const r = half + (4 - k) * tread, n = Math.round((Math.PI * r) / 1.15) + (k % 2), step = Math.PI / n
    for (let i = 0; i < n; i += 1) { const a = heading - Math.PI / 2 + (i + 0.5) * step; m.at(mid, [mid[0] + Math.sin(a), mid[1] - Math.cos(a)]); block(r * Math.tan(step / 2), (k + 1) * rise, r, r * Math.sin(a - heading), false) }
  }
  // Up to the walk, facing the city: the same blocks in straight courses.
  const axis: Point = [Math.cos(heading), Math.sin(heading)], city = (): void => { m.at(gate, [gate[0] + axis[1], gate[1] - axis[0]]) }
  for (let k = 0; k < 4; k += 1) {
    const u = 4.6 - k * tread, n = 11 + (k % 2), w = half / n
    for (let i = 0; i < n; i += 1) { const off = -half + (2 * i + 1) * w, at: Point = [gate[0] + axis[1] * off, gate[1] - axis[0] * off]; m.at(at, [at[0] + axis[1], at[1] - axis[0]]); block(w, first + (k + 1) * rise, u, off, true) }
  }
  m.at(gate, mid)
  // Past the middle it is round, as far as the last step.
  const hem = (u: number, d: number): number => { const r = u < l ? half : Math.sqrt(Math.max(0, (half - tread) ** 2 - (u - l) ** 2)); return Math.max(-r, Math.min(r, d)) }
  const floor = (u0: number, u1: number, d0: number, d1: number, y: number, p: Paint, shade = 1): void => m.quad([u0, y, hem(u0, d1)], [u1, y, hem(u1, d1)], [u1, y, hem(u1, d0)], [u0, y, hem(u0, d0)], p, 0.5, shade, [swept(d1), swept(d1), swept(d0), swept(d0)])
  // Slabs of grey limestone, framed and crossed by ribbons of white marble.
  const paved = (u0: number, u1: number, y: number): void => {
    const nu = Math.max(1, Math.round((u1 - u0) / 0.86)), nd = 16, su = (u1 - u0) / nu, sd = (2 * half) / nd
    for (let i = 0; i < nu; i += 1) for (let j = 0; j < nd; j += 1) floor(u0 + i * su, u0 + (i + 1) * su, -half + j * sd, -half + (j + 1) * sd, y, SLABS[Math.floor(m.random() * 4)]!, 0.86 + 0.2 * m.random())
    for (let i = 1; i < nu; i += 1) floor(u0 + i * su - 0.008, u0 + i * su + 0.008, -half, half, y + 0.006, JOINT)
    for (let j = 1; j < nd; j += 1) floor(u0, u1, -half + j * sd - 0.008, -half + j * sd + 0.008, y + 0.006, JOINT)
  }
  const back = 4.6 - 3 * tread
  paved(4.6, l - 0.01, first)
  paved(l, l + half - tread, first)
  paved(-0.4, back - tread, first + 4 * rise + 0.02)
  for (const u of [5.2, l - 2.6, l + 1.4]) floor(u, u + 0.34, -half, half, first + 0.012, MARBLE)
  for (const d of [-half + 1.1, -0.17, half - 1.44]) floor(4.6, l + half - 4, d, d + 0.34, first + 0.014, MARBLE)
  for (const s of [-1, 1]) {
    // The rubble under the landing, the yellow walls that come down beside the steps and the blocks they end in.
    side(m, -0.4, l, 0, first, s * half, s, RUBBLE)
    rounded(m, 0, 5.4, first, DYKE + 0.62, s * (half - 0.35), 0.35)
    rounded(m, 5.4, l + 0.6, first, first + 0.42, s * (half - 0.25), 0.25)
    for (const u of [5.6, l + 0.6]) { rounded(m, u - 0.55, u + 0.55, 0, first + 0.82, s * (half - 0.3), 0.55); box4(m, u - 0.6, u + 0.6, 0, 0.24, s * (half - 0.3), 0.6, COPING) }
    m.at(gate, mid)
    gateAt(m, s, s * (half - 1.1), city)
    m.at(gate, mid)
  }
}
/** A low wall of yellow stone that ends in half a barrel. */
function rounded(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, half: number): void {
  const steps = 5, at = (i: number): Local => { const a = Math.PI * (i / steps); return [0, y1 + Math.sin(a) * half * 0.62, d + Math.cos(a) * half] }, n = (i: number): Local => { const a = Math.PI * (i / steps); return [0, Math.sin(a) * 0.86, Math.cos(a) * 0.86 + 0.02] }
  m.quad([u0, y0, d + half], [u1, y0, d + half], [u1, y1, d + half], [u0, y1, d + half], OCHRE, 0.5, [0.6, 0.6, 1, 1])
  m.quad([u1, y0, d - half], [u0, y0, d - half], [u0, y1, d - half], [u1, y1, d - half], OCHRE, 0.5, [0.6, 0.6, 1, 1])
  m.quad([u1, y0, d + half], [u1, y0, d - half], [u1, y1, d - half], [u1, y1, d + half], OCHRE, 0.5, [0.6, 0.6, 1, 1])
  m.quad([u0, y0, d - half], [u0, y0, d + half], [u0, y1, d + half], [u0, y1, d - half], OCHRE, 0.5, [0.6, 0.6, 1, 1])
  for (let i = 0; i < steps; i += 1) {
    const [, ya, da] = at(i), [, yb, db] = at(i + 1)
    m.quad([u0, ya, da], [u1, ya, da], [u1, yb, db], [u0, yb, db], OCHRE, 0.5, 1, [n(i), n(i), n(i + 1), n(i + 1)])
    m.quad([u1, y1, d], [u1, ya, da], [u1, yb, db], [u1, yb, db], OCHRE)
    m.quad([u0, y1, d], [u0, yb, db], [u0, ya, da], [u0, ya, da], OCHRE)
  }
}
/** All four sides and the top. */
function box4(m: Mason, u0: number, u1: number, y0: number, y1: number, d: number, half: number, p: Paint): void {
  m.box(u0, u1, y0, y1, d - half, d + half, p)
  m.quad([u1, y0, d - half], [u0, y0, d - half], [u0, y1, d - half], [u1, y1, d - half], p)
}
/** A post with an urn that ends in a curl of leaves, a wing in deep courses with a niche and its shell, and an obelisk at the end. */
function gateAt(m: Mason, s: number, d: number, city: () => void): void {
  const y = DYKE
  m.flood = { colour: [0.62, 0.5, 0.35], from: [DYKE - 0.4], reach: 7 }
  m.weather = { cell: 0.55, at: weathered({ lamps: [0, -d - s * 1.5, -d + 0.2], levels: [DYKE - 0.4], ledges: [y + 3.5, y + 2.1], dirt: 1.2 }) }
  box4(m, -0.75, 0.75, y, y + 0.5, d, 0.75, COPING)
  box4(m, -0.55, 0.55, y + 0.5, y + 3.5, d, 0.55, OCHRE)
  for (const [h, t, w] of [[0.5, 0.12, 0.64], [3.36, 0.14, 0.62], [3.5, 0.16, 0.7], [3.66, 0.16, 0.82]] as const) box4(m, -w, w, y + h, y + h + t, d, w, OCHRE)
  // A pineapple in its cup of leaves.
  m.turned(0, d, y + 3.82, [[0.52, 0], [0.5, 0.1], [0.24, 0.2], [0.22, 0.3], [0.48, 0.62], [0.5, 0.8], [0.4, 0.86], [0.36, 0.98]], OCHRE, 12)
  m.turned(0, d, y + 4.72, [[0.36, 0], [0.43, 0.24], [0.4, 0.5], [0.26, 0.8], [0.08, 1], [0, 1.02]], OCHRE, 12, 0.16)
  for (let k = 0; k < 6; k += 1) { const a = k * 1.047; m.turned(Math.cos(a) * 0.05, d + Math.sin(a) * 0.05, y + 5.66, [[0.07, 0], [0.12, 0.2], [0, 0.42]], OCHRE, 4) }
  // From here, as the city sees it: along the front, away from the walk.
  city()
  const from = (t: number): number => -(d + s * t), span = (a: number, b: number): readonly [number, number] => [Math.min(from(a), from(b)), Math.max(from(a), from(b))]
  const wing = [[0.55, 3], [0.8, 2.62], [1.1, 2.36], [1.45, 2.2], [1.8, 2.15], [2.25, 2.18], [2.7, 2.3]] as const, level = y + 2.05, niche = { u: from(1.68), y0: y + 0.72, y1: y + 1.86, w: 0.84, arch: 0.42, depth: 0.34, back: SHADE, joinery: null }
  const [w0, w1] = span(0.55, 2.7)
  m.wall(w0, w1, y - 0.6, level, 0.34, OCHRE, [niche])
  m.surround(niche, 0.13, 0.34, 0.06, OCHRE, false)
  // Its shell, and the bowl the water used to fall in.
  m.palmette(niche.u, y + 1.42, 0.38, 0.02, OCHRE, 7)
  m.turned(niche.u, 0.36, y + 0.42, [[0.08, 0], [0.2, 0.1], [0.44, 0.24], [0.5, 0.32], [0.46, 0.36], [0.4, 0.33], [0, 0.28]], OCHRE, 14)
  m.quad([w1, y - 0.6, -0.34], [w0, y - 0.6, -0.34], [w0, level, -0.34], [w1, level, -0.34], OCHRE)
  for (let i = 0; i + 1 < wing.length; i += 1) {
    const [ta, ya] = wing[i]!, [tb, yb] = wing[i + 1]!, [[a, ha], [b, hb]] = s > 0 ? [[from(tb), y + yb], [from(ta), y + ya]] as const : [[from(ta), y + ya], [from(tb), y + yb]] as const
    m.quad([a, level, 0.34], [b, level, 0.34], [b, hb, 0.34], [a, ha, 0.34], OCHRE)
    m.quad([b, level, -0.34], [a, level, -0.34], [a, ha, -0.34], [b, hb, -0.34], OCHRE)
    m.quad([a, ha - 0.1, 0.42], [b, hb - 0.1, 0.42], [b, hb + 0.02, 0.42], [a, ha + 0.02, 0.42], OCHRE)
    m.quad([a, ha + 0.02, 0.42], [b, hb + 0.02, 0.42], [b, hb + 0.02, -0.42], [a, ha + 0.02, -0.42], OCHRE)
  }
  for (let h = -0.26; h < 2.05; h += 0.33) {
    const cuts = h > 0.35 && h < 1.95 ? [span(0.55, 1.08), span(2.28, 2.7)] : [[w0, w1] as const]
    for (const [a, b] of cuts) { m.panel(a, b, y + h, y + h + 0.03, 0.345, SHADE, 0.5, 0.45); m.panel(a, b, y + h - 0.022, y + h, 0.345, OCHRE, 0.5, 1.25) }
  }
  scroll(m, from(0.86), y + 2.72, 0.34, s)
  m.box(from(2.7) - 0.46, from(2.7) + 0.46, y - 0.6, y + 2.45, -0.46, 0.46, OCHRE)
  m.quad([from(2.7) + 0.46, y - 0.6, -0.46], [from(2.7) - 0.46, y - 0.6, -0.46], [from(2.7) - 0.46, y + 2.45, -0.46], [from(2.7) + 0.46, y + 2.45, -0.46], OCHRE)
  for (const [h, w] of [[2.45, 0.56], [-0.6, 0.54]] as const) { m.box(from(2.7) - w, from(2.7) + w, y + h, y + h + 0.16, -w, w, OCHRE); m.quad([from(2.7) + w, y + h, -w], [from(2.7) - w, y + h, -w], [from(2.7) - w, y + h + 0.16, -w], [from(2.7) + w, y + h + 0.16, -w], OCHRE) }
  m.turned(from(2.7), 0, y + 2.61, [[0.5, 0], [0.42, 0.16], [0.34, 0.2], [0.17, 1.3], [0, 1.48]], OCHRE, 4)
  m.weather = null
}
/** The curl of stone that eases a post down to its wing. */
function scroll(m: Mason, u: number, y: number, r: number, s: number): void {
  const n = 18, at = (i: number, k: number): Point => { const a = (i / 12) * Math.PI * 2, q = r * (1 - i / 21) * k; return [u + s * Math.cos(a) * q, y + Math.sin(a) * q] }
  for (let i = 0; i < n; i += 1) {
    const [a, b, c, e] = [at(i, 1), at(i + 1, 1), at(i + 1, 0.66), at(i, 0.66)]
    if (s > 0) m.quad([...e, 0.44], [...a, 0.44], [...b, 0.44], [...c, 0.44], OCHRE)
    else m.quad([...a, 0.44], [...e, 0.44], [...c, 0.44], [...b, 0.44], OCHRE)
    if (s > 0) m.quad([...a, 0.44], [...a, -0.3], [...b, -0.3], [...b, 0.44], OCHRE, 0.5, 0.8)
    else m.quad([...a, -0.3], [...a, 0.44], [...b, 0.44], [...b, -0.3], OCHRE, 0.5, 0.8)
  }
  m.panel(u - r * 0.8, u + r * 0.8, y - r * 0.8, y + r * 0.6, 0.36, SHADE)
}

/** The lion of 1785 or so, worn, over its great die of red stone; and what the garden has instead of grass. */
function garden(m: Mason): void {
  m.at([-421.9, 182.6], [-421.9 + 0.94, 182.6 - 0.34])
  m.flood = { colour: [0.42, 0.32, 0.2], from: [0], reach: 5 }
  const red = paint(0x96604a, 'plaster'), pale = paint(0xc3ad87, 'plaster')
  box4(m, -1.25, 1.25, 0, 0.75, 0, 1, red)
  box4(m, -1, 1, 0.75, 2.5, 0, 0.78, red)
  box4(m, -1.15, 1.15, 2.5, 2.72, 0, 0.92, red)
  m.turned(0.35, 0, 2.72, [[0.55, 0], [0.42, 0.3], [0.3, 0.75], [0.36, 1.05], [0.2, 1.4], [0, 1.45]], pale, 9, 0.12)
  m.turned(-0.45, 0, 2.72, [[0.55, 0], [0.5, 0.35], [0.25, 0.62], [0, 0.68]], pale, 9, 0, 0.7)
  m.turned(0.75, 0.1, 3.75, [[0, 0], [0.24, 0.1], [0.26, 0.3], [0.1, 0.46], [0, 0.48]], pale, 8)

  m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
  const patch = (x: number, z: number, rx: number, rz: number, p: Paint, turn = -0.3, y = 0.1, n = 14): void => {
    const c = Math.cos(turn), s = Math.sin(turn), at = (i: number): Local => { const a = (i / n) * Math.PI * 2, k = (Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3) ** -0.333 * (0.94 + 0.1 * Math.sin(i * 5.1)); const u = Math.cos(a) * k * rx, v = Math.sin(a) * k * rz; return [x + u * c - v * s, y, z + u * s + v * c] }
    m.at([0, 0], [1, 0])
    for (let i = 0; i < n; i += 2) m.quad([x, y, z], at(i + 2), at(i + 1), at(i), p, 0.5, 1, TRODDEN)
  }
  for (const [x, z, rx, rz] of [[-490, 180.5, 17, 5], [-487, 144, 11, 4.5], [-661, 186, 10, 11.5], [-725, 223, 23, 17], [-723, 199, 16, 7.5], [-817, 252, 14, 12], [-597, 169, 5.5, 9.5], [-592, 203, 5.5, 5.5], [-634, 198, 6, 6], [-613, 208, 6, 5], [-569, 210, 6.5, 6], [-678, 232, 7, 16], [-783, 272, 16, 5]] as const) patch(x, z, rx, rz, SAND)
  // Brick-paved walks: round the fountain and on towards the bandstand.
  for (const [x, z, rx, rz] of [[-530, 168, 19, 12], [-557, 176, 14, 3.4], [-588, 186, 18, 2.6], [-624, 187, 20, 2.6], [-652, 206, 4, 14]] as const) patch(x, z, rx, rz, BRICK, -0.12, 0.06)
}
