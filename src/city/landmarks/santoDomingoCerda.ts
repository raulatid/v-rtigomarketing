/**
 * Casa Cerdá, the white tower block of 1936 that closes the square to the north:
 * two floors of dark stone, a balcony on great brackets all round, giant
 * pilasters over three storeys, two more behind paired columns, and a ribbed
 * dome of zinc on a ring of columns over its rounded corner.
 */
import { facade, type Skin } from './facade'
import { type Mason, type Opening, paint, type Point } from './mason'
import { bow, closer } from './santoDomingoKit'
import { weathered } from './weather'

const WHITE = paint(0xefebe1, 'plaster'), RED = paint(0x9c4a36, 'brick'), DARK = paint(0x6f6d66, 'ashlar'), TRIM = paint(0x7d7a72), SASH = paint(0xe9e5da, 'lacquer'), BLACK = paint(0x22262a, 'metal'), ZINC = paint(0x8d9aa5, 'metal'), RIB = paint(0x6c7883, 'metal'), ROOF = paint(0xcfccc4)
/** The great balcony, the second one, and the foot of the last balustrade. */
const LEDGE = 8.5, UPPER = 18.4, TOP = 25.7
/** Its floors over the ledge: where each starts. */
const NOBLE = [8.6, 12, 15.2] as const, HIGH = [18.9, 22.3] as const
/** The rounded corner: its middle and its reach. */
const TURN: Point = [-83.5, -347.5], REACH = 3.05
const FLOOD = { colour: [1, 0.87, 0.68], from: [0, LEDGE, UPPER], reach: 6.5 } as const
const round = (k: number, r = REACH): Point => { const a = ((167.5 - (k * 78.5) / 5) * Math.PI) / 180; return [TURN[0] + Math.cos(a) * r, TURN[1] + Math.sin(a) * r] }

export function casaCerda(m: Mason): void {
  const south: Point = [-65.6, -344.9], back: Point = [-72.5, -370.7], north: Point = [-89.5, -369.9], west: Point = [-91.1, -367.7]
  front(m, west, round(0), 6)
  for (let k = 0; k < 5; k += 1) facet(m, round(k), round(k + 1), k)
  front(m, round(5), south, 5)
  // The corner to the avenue, cut straight, and the two sides nobody dressed up.
  front(m, north, west, 1)
  const plain: Skin = {
    wall: WHITE, trim: WHITE, joinery: SASH, bay: 3.6, frame: 0, flood: FLOOD, cornice: { h: 0.6, out: 0.5 },
    storeys: [{ y: 0, h: LEDGE, sill: 1.4, head: 3.8, w: 1.6, wall: DARK }, ...[LEDGE, 12, 15.2, 18.7, 22.2].map((y, i) => ({ y, h: i === 4 ? 3.5 : i === 2 ? 3.5 : i === 1 ? 3.2 : 3.5, sill: 0.9, head: 2.6, w: 1.4 }))],
  }
  m.weather = { cell: 2.6, at: weathered({ lamps: [3, 9, 15], levels: [0, LEDGE], ledges: [TOP], dirt: 1.1 }) }
  facade(m, back, north, plain)
  facade(m, south, back, { ...plain, bay: 9 })
  m.weather = null
  m.slab([west, round(0), round(2), round(5), south, back, north], TOP + 0.05, ROOF)
  roof(m)
  lanternOver(m)
}

/** One front of `n` bays from the pavement to the last balustrade. */
function front(m: Mason, a: Point, b: Point, n: number): void {
  const l = m.at(a, b), step = l / n, bays = Array.from({ length: n }, (_, i) => (i + 0.5) * step), piers = Array.from({ length: n + 1 }, (_, i) => Math.min(l - 0.32, Math.max(0.32, i * step)))
  m.flood = FLOOD
  m.weather = { cell: 1.5, at: weathered({ lamps: piers, levels: [0, LEDGE, UPPER], ledges: [LEDGE - 0.9, UPPER - 0.2, TOP - 0.4], dirt: 0.8 }) }
  const wide = Math.min(2.3, step - 1.1), narrow = Math.min(1.4, step - 1.5)
  // --- Stone: shops, and a mezzanine of arches behind iron ---
  m.wall(0, l, 0, 4.7, 0, DARK, bays.map((u): Opening => ({ u, y0: 0.25, y1: 4, w: wide, depth: 0.45, joinery: BLACK })))
  const arches = bays.map((u): Opening => ({ u, y0: 5, y1: 7.6, w: wide * 0.9, arch: wide * 0.45, depth: 0.5, joinery: BLACK }))
  m.wall(0, l, 4.7, LEDGE, 0, DARK, arches)
  closer(m, 1, () => {
    for (const o of arches) { m.arch(o.u, o.y1 - o.arch!, o.w / 2, o.arch!, 0.22, 0, 0.1, TRIM); m.box(o.u - 0.16, o.u + 0.16, o.y1 - 0.05, o.y1 + 0.42, 0, 0.24, TRIM); m.railing(o.u - o.w / 2, o.u + o.w / 2, 5, 0.95, -0.2, 0.08) }
    m.mould(0, l, 4.55, [[0, 0], [0.1, 0.05], [0.16, 0.2], [0, 0.26]], TRIM)
    for (const u of piers) { m.box(u - 0.32, u + 0.32, 0, 7.3, 0, 0.16, TRIM); for (const [y0, y1, out] of [[6.9, 7.4, 0.4], [7.4, 7.9, 0.75], [7.9, LEDGE - 0.2, 1.05]] as const) m.box(u - 0.27, u + 0.27, y0, y1, 0, out, TRIM) }
  })
  // --- The balcony that runs round it ---
  m.mould(-0.1, l + 0.1, LEDGE - 0.22, [[0, 0], [0.95, 0], [1.1, 0.08], [1.18, 0.24], [0, 0.26]], WHITE)
  m.balustrade(0, l, LEDGE + 0.05, 1, 1.1, WHITE, step)
  // --- Three storeys of red brick between giant pilasters ---
  NOBLE.forEach((y, f) => {
    const y1 = NOBLE[f + 1] ?? UPPER, doors = bays.map((u): Opening => ({ u, y0: y + 0.15, y1: y + 2.55, w: narrow, arch: f === 2 ? 0.35 : undefined, joinery: SASH }))
    m.wall(0, l, y, y1, 0, RED, doors)
    for (const o of doors) {
      // White round every window from floor to floor, as wide as the brick lets it.
      m.panel(o.u - narrow / 2 - 0.3, o.u - narrow / 2, y, y1, 0.04, WHITE)
      m.panel(o.u + narrow / 2, o.u + narrow / 2 + 0.3, y, y1, 0.04, WHITE)
      m.panel(o.u - narrow / 2, o.u + narrow / 2, o.y1, y1, 0.04, WHITE)
      if (f) m.balcony(o.u, narrow + 0.9, y + 0.12, 0.6, 0, WHITE, 0.95)
      closer(m, 1, () => { if (f === 0) m.pediment(o.u - narrow / 2 - 0.4, o.u + narrow / 2 + 0.4, o.y1 + 0.2, 0.36, 0.04, 0.26, WHITE, WHITE); else if (f === 1) m.cornice(o.u - narrow / 2 - 0.35, o.u + narrow / 2 + 0.35, o.y1 + 0.22, 0.24, 0.26, WHITE); else bow(m, o.u, o.y1 + 0.12, narrow / 2 + 0.25, 0.3, 0, 0.24, WHITE) })
    }
  })
  for (const u of piers) { m.box(u - 0.31, u + 0.31, LEDGE, UPPER - 0.2, 0, 0.26, WHITE); closer(m, 1, () => m.pilaster(u, 0.62, LEDGE, UPPER - 0.1, 0, 0.28, WHITE, 1)) }
  m.cornice(-0.3, l + 0.3, UPPER - 0.25, 0.7, 0.85, WHITE)
  m.balustrade(0, l, UPPER + 0.48, 0.9, 0.72, WHITE, step)
  // --- Two storeys of arches behind columns in pairs ---
  HIGH.forEach((y, f) => {
    const y1 = HIGH[f + 1] ?? TOP - 0.1, open = bays.map((u): Opening => ({ u, y0: y + 0.15, y1: y + 2.75, w: narrow + 0.25, arch: (narrow + 0.25) / 2, joinery: SASH }))
    m.wall(0, l, y - (f ? 0 : 0.6), y1, 0, RED, open)
    for (const o of open) { m.arch(o.u, o.y1 - o.arch!, o.w / 2, o.arch!, 0.26, 0, 0.12, WHITE, 6); if (f) m.balcony(o.u, o.w + 0.4, y + 0.1, 0.45, 0, WHITE, 0.95) }
    for (const u of piers) {
      m.box(u - 0.42, u + 0.42, y1 - 0.42, y1, 0, 0.5, WHITE)
      for (const e of [-0.2, 0.2]) { m.turned(u + e, 0.3, y + 0.1, [[0.15, 0], [0.13, y1 - y - 0.62]], WHITE, 6); closer(m, 1, () => { m.box(u + e - 0.19, u + e + 0.19, y - 0.05, y + 0.22, 0.05, 0.5, WHITE); m.box(u + e - 0.19, u + e + 0.19, y1 - 0.62, y1 - 0.4, 0.05, 0.5, WHITE) }) }
    }
    m.box(0, l, y1 - 0.3, y1, 0, 0.14, WHITE)
  })
  m.cornice(-0.4, l + 0.4, TOP - 0.2, 0.7, 0.9, WHITE)
  closer(m, 1, () => { for (let u = 0; u < l; u += 0.5) m.box(u, u + 0.24, TOP - 0.1, TOP + 0.14, 0, 0.55, WHITE) })
  m.balustrade(0, l, TOP + 0.52, 1.05, 0.5, WHITE, step, 0.8)
  if (n === 1) scrolled(m, l)
}

/** The gable over the corner of the avenue: a curl at each side of a round head. */
function scrolled(m: Mason, l: number): void {
  const c = l / 2, line = [[-1.5, 0], [-1.3, 0.6], [-0.95, 0.9], [-0.9, 1.7], [-0.55, 2.3], [0, 2.55], [0.55, 2.3], [0.9, 1.7], [0.95, 0.9], [1.3, 0.6], [1.5, 0]] as const
  for (let i = 0; i + 1 < line.length; i += 1) {
    const [a, y] = line[i]!, [b, z] = line[i + 1]!, foot = TOP + 1.4
    m.quad([c + a, foot, 0.3], [c + b, foot, 0.3], [c + b, foot + z, 0.3], [c + a, foot + y, 0.3], WHITE)
    m.quad([c + b, foot, -0.1], [c + a, foot, -0.1], [c + a, foot + y, -0.1], [c + b, foot + z, -0.1], WHITE)
    m.quad([c + a, foot + y, 0.42], [c + b, foot + z, 0.42], [c + b, foot + z, -0.2], [c + a, foot + y, -0.2], WHITE)
  }
}

/** A fifth of the rounded corner: windows from pier to pier, one bay of glass over another. */
function facet(m: Mason, a: Point, b: Point, k: number): void {
  const l = m.at(a, b), c = l / 2
  m.flood = FLOOD
  m.weather = { cell: 1.6, at: weathered({ lamps: [0, l], levels: [0, LEDGE, UPPER], ledges: [LEDGE - 0.5, UPPER - 0.2, TOP - 0.4], dirt: 0.8 }) }
  m.wall(0, l, 0, 4.7, 0, DARK, k % 2 ? [] : [{ u: c, y0: 0.25, y1: 3.9, w: l - 0.2, depth: 0.3, joinery: BLACK }])
  m.wall(0, l, 4.7, LEDGE, 0, DARK, k % 2 ? [] : [{ u: c, y0: 5, y1: 7.5, w: l - 0.24, arch: 0.3, depth: 0.3, joinery: BLACK }])
  m.mould(-0.35, l + 0.35, LEDGE - 0.22, [[0, 0], [0.95, 0], [1.1, 0.08], [1.18, 0.24], [0, 0.26]], WHITE)
  m.box(-0.35, l + 0.35, LEDGE + 0.9, LEDGE + 1.08, 0.72, 1.1, WHITE)
  m.panel(-0.32, l + 0.32, LEDGE + 0.05, LEDGE + 0.9, 0.92, { rgb: WHITE.rgb, kind: BALUSTER })
  for (const [i, y] of [...NOBLE, ...HIGH].entries()) {
    const y1 = [...NOBLE, UPPER, HIGH[1], TOP - 0.1][i + 1] ?? TOP - 0.1
    // A finger more at each side: they stand forward of the corner's own line, and would let the sky through.
    m.wall(-0.025, l + 0.025, i === 3 ? y - 0.6 : y, Math.min(y1, i === 4 ? TOP - 0.1 : y1), 0.1, WHITE, [{ u: c, y0: y + 0.75, y1: y + 2.7, w: l - 0.16, depth: 0.12, joinery: SASH }])
  }
  m.cornice(-0.25, l + 0.25, UPPER - 0.25, 0.7, 0.85, WHITE)
  m.cornice(-0.25, l + 0.25, TOP - 0.2, 0.7, 0.9, WHITE)
  m.box(-0.12, l + 0.12, TOP + 1.4, TOP + 1.57, 0.08, 0.5, WHITE)
  m.panel(-0.12, l + 0.12, TOP + 0.52, TOP + 1.4, 0.26, { rgb: WHITE.rgb, kind: BALUSTER })
  m.weather = null
}
const BALUSTER = paint(0, 'baluster').kind

/** The well of the stairs, and the little temple of three windows at the far end of the south front. */
function roof(m: Mason): void {
  m.flood = { colour: [0.8, 0.7, 0.55], from: [TOP], reach: 5 }
  const l = m.at([-73.6, -346.6], [-67.4, -346.8])
  m.wall(0, l, TOP, TOP + 3.7, 0, WHITE, [1.35, l / 2, l - 1.35].map((u): Opening => ({ u, y0: TOP + 0.9, y1: TOP + 3, w: 1.05, arch: 0.52, joinery: SASH })))
  m.cornice(-0.3, l + 0.3, TOP + 3.6, 0.45, 0.5, WHITE)
  m.pediment(-0.2, l + 0.2, TOP + 4.05, 1.1, 0, 0.35, WHITE, WHITE)
  for (const [a, b] of [[[-67.4, -346.8], [-68.4, -351.2]], [[-68.4, -351.2], [-74.6, -351]], [[-74.6, -351], [-73.6, -346.6]]] as const) { const w = m.at(a, b); m.panel(0, w, TOP, TOP + 3.7, 0, WHITE) }
  // The stairs and the lift, with their windows and a rail round the terrace on top.
  for (const [a, b] of [[[-79, -355.6], [-74.4, -355.2]], [[-74.4, -355.2], [-75.6, -362]], [[-75.6, -362], [-80.3, -361.6]], [[-80.3, -361.6], [-79, -355.6]]] as const) {
    const w = m.at(a, b), n = w > 5.5 ? 2 : 1
    m.wall(0, w, TOP, TOP + 3.4, 0, WHITE, Array.from({ length: n }, (_, k): Opening => ({ u: ((k + 0.5) * w) / n, y0: TOP + 1.1, y1: TOP + 2.6, w: 1.1, joinery: SASH })))
    m.cornice(-0.2, w + 0.2, TOP + 3.25, 0.35, 0.3, WHITE)
    m.railing(0, w, TOP + 3.6, 0.9, -0.1, -0.05)
  }
  m.slab([[-73.6, -346.6], [-67.4, -346.8], [-68.4, -351.2], [-74.6, -351]], TOP + 3.75, ROOF)
  m.slab([[-79, -355.6], [-80.3, -361.6], [-75.6, -362], [-74.4, -355.2]], TOP + 3.5, ROOF)
}

function lanternOver(m: Mason): void {
  const y = TOP + 1.2
  m.at(TURN, [TURN[0] + 1, TURN[1]])
  m.flood = { colour: [1, 0.88, 0.7], from: [y], reach: 9 }
  m.turned(0, 0, TOP, [[2.75, 0], [2.75, 1.5], [2.95, 1.6], [2.95, 1.9], [0, 1.95]], WHITE, 16)
  const cols = 10
  for (let k = 0; k < cols; k += 1) {
    const a = (k / cols) * Math.PI * 2, u = Math.cos(a) * 2.3, d = Math.sin(a) * 2.3
    m.turned(u, d, y + 0.75, [[0.2, 0], [0.17, 3.7]], WHITE, 6)
    closer(m, 1, () => { m.turned(u, d, y + 0.7, [[0.3, 0], [0.26, 0.16], [0.2, 0.22]], WHITE, 8); m.turned(u, d, y + 4.15, [[0.19, 0], [0.3, 0.26], [0.3, 0.36]], WHITE, 8) })
  }
  // What stands behind the columns: a drum of glass, lit.
  m.turned(0, 0, y + 0.7, [[1.35, 0], [1.35, 3.8]], paint(0xe8b878, 'glow'), 10)
  m.turned(0, 0, y + 4.5, [[2.5, 0], [2.62, 0.2], [2.62, 0.55], [2.95, 0.7], [2.95, 0.95], [2.55, 1]], WHITE, 20)
  m.turned(0, 0, y + 5.5, [[2.5, 0], [2.46, 0.55], [2.26, 1.35], [1.85, 2.2], [1.25, 2.95], [0.62, 3.45]], ZINC, 20)
  closer(m, 1, () => {
    const curve = [[2.5, 0], [2.46, 0.55], [2.26, 1.35], [1.85, 2.2], [1.25, 2.95], [0.62, 3.45]] as const
    for (let k = 0; k < 10; k += 1) for (let i = 0; i + 1 < curve.length; i += 1) {
      const a = ((k + 0.5) / 10) * Math.PI * 2, [r0, y0] = curve[i]!, [r1, y1] = curve[i + 1]!, w = 0.075, at = (r: number, h: number, s: number): readonly [number, number, number] => [Math.cos(a) * (r + 0.07) - Math.sin(a) * w * s, y + 5.5 + h + 0.03, Math.sin(a) * (r + 0.07) + Math.cos(a) * w * s]
      m.quad(at(r0, y0, 1), at(r0, y0, -1), at(r1, y1, -1), at(r1, y1, 1), RIB)
    }
  })
  m.turned(0, 0, y + 8.9, [[0.72, 0], [0.72, 0.16], [0.42, 0.24], [0.42, 1], [0.62, 1.1], [0.5, 1.3], [0.14, 2], [0.07, 2.2], [0.05, 4.4], [0, 4.4]], RIB, 10)
}
