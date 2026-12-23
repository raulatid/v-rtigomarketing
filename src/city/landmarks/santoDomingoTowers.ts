/**
 * The front of Santo Domingo over its square: ashlar to the height of a house
 * and brick over it, five bays in two storeys that hide the choir, two towers
 * of two bodies and a curved gable with the saint. Measured on photographs of
 * 2009 to 2025; the brick is all of one colour, its orders included.
 */
import { type Mason, type Opening, paint, RAIL } from './mason'
import { bow, closer, curtain, type Frame, glazed, strip } from './santoDomingoKit'
import { type Weathering, weathered } from './weather'

export const BRICK = paint(0xc09c86, 'brick'), MOULD = paint(0xcfb296), ASHLAR = paint(0xbd9269), FOOT = paint(0xb5a78f), VOID = paint(0x0d0b0a, 'plaster'), PALE = paint(0xd9d2c4), WOOD = paint(0x3b2414, 'wood')
export const GLAZE = paint(0x33506b, 'tile'), GLAZE_PALE = paint(0xaab4bf, 'tile'), AFAR = paint(0x6f8495, 'tile'), LEAD = paint(0x3d4650, 'metal')
const BRONZE = paint(0x3a2c1c, 'metal')
/** What the floodlights inside the belfries leave on their vaults. */
const EMBER = paint(0x9c5a26, 'glow')
/** Where each storey starts: the brick, the second order, the towers' first body, the second, and their eaves. */
export const BASE = 6.3, SECOND = 11.3, CROWN = 16.7, BELLS = 21.7, EAVES = 26.4
/** Width of the front and of each tower, and how deep the body under them goes before the transept. */
export const FRONT = 19.8, TOWER = 5.4, DEEP = 8.7
/** How far the middle of the front stands behind its towers. */
const STEP = 0.4
const LEVELS = [0, BASE, SECOND, CROWN, BELLS]

const WARM = { colour: [1.0, 0.72, 0.42], from: LEVELS, reach: 5 } as const
const aged = (lamps: readonly number[], more: Partial<Weathering> = {}): { cell: number; at: ReturnType<typeof weathered> } =>
  ({ cell: 1.45, at: weathered({ lamps, levels: LEVELS, ledges: [BASE - 0.1, SECOND - 0.1, CROWN - 0.8, BELLS - 0.5, EAVES - 0.3], dirt: 0.95, ...more }) })

/** Which ends of a wall turn a corner of the building, the left one and the right one. */
type Turns = readonly [boolean, boolean]
/** The ledge between two storeys, broken forward over whatever pilasters it crosses, and cut on the slant where it turns a corner. */
function ledge(m: Mason, u0: number, u1: number, y: number, h: number, out: number, d: number, over: readonly number[] = [], turns: Turns = [false, false]): void {
  const steps = [[0, 0], [out * 0.35, h * 0.2], [out * 0.4, h * 0.45], [out * 0.9, h * 0.6], [out, h * 0.85], [out, h], [0, h * 1.05]] as const
  const run = (a: number, b: number, e: number, [left, right]: Turns): void => {
    if (!left && !right) { m.mould(a, b, y, steps, MOULD, e); return }
    for (let i = 0; i + 1 < steps.length; i += 1) {
      const [d0, h0] = steps[i]!, [d1, h1] = steps[i + 1]!, n0 = e + d0, n1 = e + d1
      m.quad([left ? a - n0 : a, y + h0, n0], [right ? b + n0 : b, y + h0, n0], [right ? b + n1 : b, y + h1, n1], [left ? a - n1 : a, y + h1, n1], MOULD, 0)
      closer(m, 1, () => {
        if (!left) m.quad([a, y + h0, e], [a, y + h0, n0], [a, y + h1, n1], [a, y + h1, e], MOULD)
        if (!right) m.quad([b, y + h0, n0], [b, y + h0, e], [b, y + h1, e], [b, y + h1, n1], MOULD)
      })
    }
  }
  run(u0, u1, d, turns)
  closer(m, 1, () => { for (const u of over) { const left = turns[0] && u - 0.42 <= u0, right = turns[1] && u + 0.42 >= u1; run(left ? u0 : u - 0.42, right ? u1 : u + 0.42, d + 0.14, [left, right]) } })
}
/** A pilaster of brick: base, shaft and a cap of three courses. */
function pier(m: Mason, u: number, w: number, y0: number, y1: number, d: number, out = 0.2): void {
  m.box(u - w / 2, u + w / 2, y0 + 0.4, y1 - 0.42, d, d + out, BRICK)
  closer(m, 1, () => {
    m.box(u - w / 2 - 0.06, u + w / 2 + 0.06, y0, y0 + 0.4, d, d + out + 0.07, MOULD)
    m.mould(u - w / 2 - 0.05, u + w / 2 + 0.05, y1 - 0.42, [[out + 0.02, 0], [out + 0.09, 0.08], [out + 0.04, 0.14], [out + 0.05, 0.24], [out + 0.17, 0.36], [out + 0.17, 0.42], [0, 0.42]], MOULD, d)
  })
}
const grille = (m: Mason, o: Opening, d: number): void => m.panel(o.u - o.w / 2, o.u + o.w / 2, o.y0, o.y1, d, RAIL, 0.2)

/** The ashlar stands a hand's breadth out of the brick: where it turns a corner it goes on until it meets the other side. */
function base(m: Mason, l: number, holes: readonly Opening[], [left, right]: Turns): void {
  m.wall(left ? -0.1 : 0, right ? l + 0.1 : l, 0, BASE, 0.1, ASHLAR, holes)
  m.box(left ? -0.2 : 0, right ? l + 0.2 : l, 0, 0.95, 0.1, 0.2, FOOT)
}
function ledges(m: Mason, l: number, piers: readonly number[], turns: Turns): void {
  ledge(m, 0, l, BASE - 0.12, 0.42, 0.34, 0, [], turns)
  ledge(m, 0, l, SECOND - 0.05, 0.42, 0.32, 0, piers, turns)
  ledge(m, 0, l, CROWN - 0.75, 0.8, 0.7, 0, piers, turns)
}
/** A side of the body under the towers, `l` long, with its own openings and its piers. */
function flank(m: Mason, l: number, holes: { base: readonly Opening[]; first: readonly Opening[]; second: readonly Opening[] }, piers: readonly number[], turns: Turns): void {
  base(m, l, holes.base, turns)
  m.wall(0, l, BASE, SECOND, 0, BRICK, holes.first)
  m.wall(0, l, SECOND, CROWN - 0.6, 0, BRICK, holes.second)
  for (const u of piers) { pier(m, u, 0.62, BASE + 0.3, SECOND, 0); pier(m, u, 0.62, SECOND + 0.35, CROWN - 0.65, 0) }
  ledges(m, l, piers, turns)
}

/** The whole front, in the church's own frame: `f` runs from its south corner to the north. */
export function towers(m: Mason, f: Frame): void {
  m.flood = WARM
  // --- The two tower bays, a step before the middle ---
  for (const s of [0, 1] as const) {
    const u0 = s ? FRONT - TOWER : 0
    f.stand(m, 'front', u0, u0 + TOWER, -TOWER, 0)
    const c = TOWER / 2, small: Opening = { u: s ? 2.2 : 3, y0: 3.1, y1: 4.2, w: 0.85, depth: 0.45, back: VOID, joinery: null }
    const low: Opening = { u: c, y0: 7, y1: 9.6, w: 1.5, joinery: WOOD }, high: Opening = { u: c, y0: 11.95, y1: 14.15, w: 1.5, depth: 0.7, back: VOID, joinery: null }
    m.weather = aged([0.5, c, TOWER - 0.5])
    flank(m, TOWER, { base: [small], first: [low], second: [high] }, [0.42, TOWER - 0.42], [true, true])
    grille(m, low, 0.05)
    grille(m, small, 0.02)
    for (const o of [low, high]) { closer(m, 1, () => m.surround(o, 0.2, 0, 0.1, MOULD)); bow(m, c, o.y1 + 0.55, 1.35, 0.5, 0, 0.3, MOULD) }
    // The side of that step.
    const l = f.stand(m, s ? 'left' : 'right', u0, u0 + TOWER, -STEP, 0), turns: Turns = [s === 0, s === 1]
    base(m, l, [], turns)
    m.panel(0, l, BASE, CROWN - 0.6, 0, BRICK)
    ledges(m, l, [], turns)
  }
  // --- The middle: three bays, the arches of the gallery over barred windows ---
  const wide = FRONT - 2 * TOWER, back = -STEP, bays = [wide / 2 - 2.75, wide / 2, wide / 2 + 2.75]
  f.stand(m, 'front', TOWER, FRONT - TOWER, 0, back)
  m.weather = aged([0.4, ...bays.map((u) => u - 1.35), wide - 0.4])
  const low = bays.map((u): Opening => ({ u, y0: 7, y1: 9.55, w: 1.2, joinery: WOOD })), high = bays.map((u): Opening => ({ u, y0: 11.85, y1: 14.95, w: 1.95, arch: 0.97, depth: 1.1, back: VOID, joinery: null }))
  flank(m, wide, { base: [{ u: wide / 2 + 0.1, y0: 3.1, y1: 4.2, w: 0.85, depth: 0.45, back: VOID, joinery: null }], first: low, second: high }, [0.3, bays[0]! + 1.375, bays[1]! + 1.375, wide - 0.3], [false, false])
  low.forEach((o, i) => {
    grille(m, o, 0.05)
    closer(m, 1, () => m.surround(o, 0.18, 0, 0.1, MOULD))
    if (i === 1) { bow(m, o.u, 10, 1.05, 0.42, 0, 0.3, MOULD); m.box(o.u - 0.75, o.u + 0.75, 6.8, 6.92, 0, 0.42, MOULD) }
    else m.pediment(o.u - 1.05, o.u + 1.05, 9.95, 0.45, 0.02, 0.28, MOULD, BRICK)
  })
  for (const o of high) {
    m.arch(o.u, o.y1 - o.arch!, o.w / 2, o.arch!, 0.22, 0, 0.12, MOULD)
    for (const e of [-1, 1]) m.mould(o.u + e * 1.085 - 0.115, o.u + e * 1.085 + 0.115, o.y1 - 1.07, [[0.1, 0], [0.16, 0.06], [0, 0.12]], MOULD)
  }
  // The slab that remembers who paid for it.
  m.box(wide / 2 - 1, wide / 2 + 1, 4.75, 5.85, 0.1, 0.18, PALE)
  gable(m, wide)
  // --- The sides of the body, and the towers on it ---
  for (const s of [0, 1] as const) {
    const u0 = s ? FRONT - TOWER : 0
    const l = f.stand(m, s ? 'right' : 'left', u0, u0 + TOWER, -DEEP, 0), c = s ? TOWER / 2 : l - TOWER / 2
    m.weather = aged(s ? [0.5, 5] : [l - 5, l - 0.5])
    const blind: Opening = { u: c, y0: 7.3, y1: 8.5, w: 1.15, depth: 0.5, back: VOID, joinery: null }, over: Opening = { ...blind, y0: 12.3, y1: 13.4 }, slit: Opening = { u: l - 5.6, y0: 7.2, y1: 8, w: 0.7, depth: 0.4, back: VOID, joinery: null }
    const door: Opening = { u: c, y0: 0, y1: 2.5, w: 1.35, arch: 0.6, depth: 0.45, back: WOOD, joinery: null }
    // To the north there is nothing but brick; to the south, over the way into the chapel, blind windows and the sexton's door.
    flank(m, l, s ? { base: [], first: [], second: [] } : { base: [door], first: [blind, slit], second: [over] }, s ? [0.42, l - 0.42] : [l - TOWER + 0.42, l - 0.42], [s === 1, s === 0])
    if (!s) {
      for (const o of [blind, over]) {
        closer(m, 1, () => { m.surround(o, 0.16, 0, 0.08, MOULD); for (const e of [-1, 1]) m.box(o.u + e * 1.25 - 0.16, o.u + e * 1.25 + 0.16, o.y0 - 0.5, o.y1 + 1.1, 0, 0.09, BRICK) })
        bow(m, o.u, o.y1 + 1.1, 1.5, 0.45, 0, 0.3, MOULD)
      }
      m.surround(door, 0.22, 0.1, 0.09, MOULD, false)
    }
    belfry(m, f, u0)
  }
  m.weather = null
  // The low roof between the towers, and the back of the gable over it.
  f.slope(m, [[-0.2, CROWN - 0.3, -DEEP], [FRONT + 0.2, CROWN - 0.3, -DEEP], [FRONT + 0.2, CROWN + 0.05, -0.6], [-0.2, CROWN + 0.05, -0.6]], paint(0x8a5638, 'tile'))
  f.stand(m, 'back', TOWER, FRONT - TOWER, -1, 0)
  const c = wide / 2
  m.wall(0, wide, CROWN - 0.2, CROWN + 0.8, 0, BRICK)
  for (const s of [-1, 1]) curtain(m, s < 0 ? wing(c, s).reverse() : wing(c, s), CROWN + 0.7, -0.05, BRICK)
}

/** The curve at one side of the saint: down from his niche, then up again into a scroll. */
const HALF = 1.45
const wing = (c: number, s: number): (readonly [number, number])[] =>
  Array.from({ length: 11 }, (_, i): readonly [number, number] => { const t = i / 10; return [c + s * (HALF + t * 2.05), CROWN + 0.9 + 2.5 * (1 - t) ** 2.1 + (t > 0.8 ? (t - 0.8) * 1.6 : 0)] })

/** Between the towers: a parapet, the saint in his niche under a round head, and at both sides a curve that falls to a ball of stone. */
function gable(m: Mason, wide: number): void {
  const c = wide / 2, y = CROWN + 0.05
  m.weather = aged([0.6, c - 1.4, c + 1.4, wide - 0.6], { ledges: [CROWN + 5.3] })
  m.wall(0, wide, y, y + 0.75, -0.1, BRICK)
  m.mould(0, wide, y + 0.7, [[0, 0], [0.14, 0.05], [0.18, 0.16], [0, 0.2]], MOULD, -0.1)
  for (const s of [-1, 1]) {
    const line = s < 0 ? wing(c, s).reverse() : wing(c, s)
    curtain(m, line, y + 0.7, -0.1, BRICK)
    strip(m, line, 0.26, -0.75, 0.12, MOULD)
    m.box(c + s * 3.75 - 0.3, c + s * 3.75 + 0.3, y + 0.75, y + 1.65, -0.6, 0.05, MOULD)
    m.turned(c + s * 3.75, -0.28, y + 1.65, [[0.18, 0], [0.12, 0.12], [0.3, 0.32], [0.33, 0.5], [0.24, 0.72], [0, 0.84]], MOULD, 9)
  }
  const niche: Opening = { u: c, y0: y + 1.05, y1: y + 3.15, w: 1.2, arch: 0.6, depth: 0.55, back: paint(0x7f6650, 'plaster'), joinery: null }
  m.wall(c - HALF, c + HALF, y + 0.7, y + 3.7, 0, BRICK, [niche])
  for (const s of [-1, 1]) m.quad([c + s * HALF, y + 0.7, s > 0 ? 0 : -0.8], [c + s * HALF, y + 0.7, s > 0 ? -0.8 : 0], [c + s * HALF, y + 4.2, s > 0 ? -0.8 : 0], [c + s * HALF, y + 4.2, s > 0 ? 0 : -0.8], BRICK)
  m.arch(c, niche.y1 - 0.6, 0.6, 0.6, 0.2, 0, 0.1, MOULD)
  m.box(c - 0.7, c + 0.7, y + 0.85, y + 1.05, 0, 0.25, MOULD)
  m.statue(c, y + 1.07, -0.18, 1.72, PALE)
  for (const s of [-1, 1]) pier(m, c + s * 1.15, 0.4, y + 0.8, y + 3.6, 0, 0.16)
  ledge(m, c - HALF - 0.08, c + HALF + 0.08, y + 3.6, 0.45, 0.4, 0)
  // The head: a drop at each side of a round arch.
  const head = Array.from({ length: 13 }, (_, i): readonly [number, number] => { const t = (i / 12) * 2 - 1, a = Math.abs(t); return [c + t * (HALF + 0.05), y + 4.05 + (a > 0.72 ? 0.12 : 0.35 + 0.75 * Math.sqrt(1 - (a / 0.74) ** 2))] })
  curtain(m, head, y + 4, 0, BRICK)
  strip(m, head, 0.24, -0.8, 0.22, MOULD)
  m.turned(c, -0.3, y + 5.38, [[0.22, 0], [0.14, 0.14], [0.26, 0.34], [0.16, 0.56], [0, 0.66]], MOULD, 8)
  m.quad([c + HALF, y + 0.7, -0.8], [c - HALF, y + 0.7, -0.8], [c - HALF, y + 4.4, -0.8], [c + HALF, y + 4.4, -0.8], BRICK)
}

/** Two bodies, each with its order at the corners and its arch; the bells hang in the upper one, and the roof is glazed. */
function belfry(m: Mason, f: Frame, u0: number): void {
  const inset = 0.15
  for (const [y0, y1, arch] of [[CROWN, BELLS, 2.15], [BELLS, EAVES, 2.4]] as const) for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, u0 + inset, u0 + TOWER - inset, -TOWER + inset, -inset), c = l / 2
    m.weather = aged([0.6, c, l - 0.6])
    const o: Opening = { u: c, y0: y0 + 1.35, y1: y0 + 1.35 + arch, w: 1.35, arch: 0.67, depth: 0.75, back: EMBER, joinery: null }
    m.wall(0, l, y0, y1, 0, BRICK, [o])
    closer(m, 1, () => m.box(0, l, y0, y0 + 0.5, 0, 0.12, BRICK))
    for (const [e, main] of [[0.36, true], [1.2, false], [l - 1.2, false], [l - 0.36, true]] as const) closer(m, 1, () => pier(m, e, main ? 0.62 : 0.4, y0 + 0.45, y1 - 0.45, 0, main ? 0.2 : 0.11))
    closer(m, 1, () => { m.arch(c, o.y1 - 0.67, 0.67, 0.67, 0.2, 0, 0.12, MOULD); m.box(c - 0.85, c + 0.85, o.y0 - 0.14, o.y0, 0, 0.2, MOULD) })
    if (y0 === CROWN) ledge(m, 0, l, y1 - 0.5, 0.62, 0.5, 0, [0.36, l - 0.36], [true, true])
    else {
      m.cornice(-0.75, l + 0.75, y1 - 0.45, 0.75, 0.75, MOULD)
      // A bell and its yoke.
      closer(m, 1, () => {
        for (let u = 0; u < l; u += 0.5) m.box(u, u + 0.24, y1 - 0.3, y1 - 0.1, 0, 0.42, MOULD)
        m.turned(c, -0.36, o.y0 + 0.35, [[0.43, 0], [0.38, 0.16], [0.27, 0.42], [0.24, 0.62], [0.1, 0.74], [0, 0.76]], BRONZE, 10)
        m.box(c - 0.55, c + 0.55, o.y0 + 1.1, o.y0 + 1.42, -0.46, -0.26, WOOD)
      })
    }
  }
  m.weather = null
  // The roof: four slopes of tile laid in lozenges of two glazes, a ball and the vane.
  const c: readonly [number, number] = [u0 + TOWER / 2, -TOWER / 2], reach = TOWER / 2 + 0.72, eaves = EAVES + 0.32, apex = eaves + 1.75
  for (const [cos, sin] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
    // From afar it is one slope of blue; its lozenges lie just over it.
    const foot = (s: number, r: number): readonly [number, number] => [c[0] + cos * s * r - sin * r, c[1] + sin * s * r + cos * r], [a, b] = [foot(-1, reach), foot(1, reach)]
    f.slope(m, [[a[0], eaves - 0.03, a[1]], [b[0], eaves - 0.03, b[1]], [c[0], apex - 0.03, c[1]], [c[0], apex - 0.03, c[1]]], AFAR, 0.5, 0.43)
    closer(m, 1, () => glazed(6, reach * 2, (s, t) => { const r = reach * (1 - t), x = (s * 2 - 1) * r; return [c[0] + cos * x - sin * r, eaves + (apex - eaves) * t, c[1] + sin * x + cos * r] }, (corners, pale) => f.slope(m, corners, pale ? GLAZE_PALE : GLAZE, 0.5, 0.43)))
  }
  m.at(f.at(...c), f.at(c[0] + 1, c[1]))
  m.turned(0, 0, apex - 0.2, [[0.3, 0], [0.16, 0.35], [0.12, 0.7], [0.27, 0.92], [0.3, 1.1], [0.2, 1.32], [0.05, 1.45], [0.04, 2.6], [0, 2.62]], LEAD, 8)
  m.box(-0.5, 0.42, apex + 1.75, apex + 1.8, -0.015, 0.015, LEAD)
  m.box(-0.03, 0.03, apex + 1.45, apex + 2.6, -0.02, 0.02, LEAD)
}
