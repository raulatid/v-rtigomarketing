/**
 * What stands in the plaza de Santa Isabel: the pergola of white steel that zigzags along it for seventy metres, the arch
 * of the Vizconde in its wall of terracotta, the benches with painted oranges between them, the walk of columns and
 * wooden beams on the other side, and the column to the illustrious sons of Murcia among its four clipped trees. Lines
 * and lengths are the aerial photograph's; heights, from photographs from the ground.
 */
import { IRON, type Mason, paint, type Paint, type Point } from './mason'
import { beam, closer, facing, limb, person, plinth, ROUND, type Spot, sweep } from './sculpt'

const STEEL = paint(0xddd8c9, 'plaster'), TERRACOTTA = paint(0xa8705e, 'ashlar'), GREY = paint(0xa8a196, 'plaster'), OLD = paint(0xb39a74), SHADE = paint(0x241d17, 'plaster')
const SEAT = paint(0xc9c4b8, 'plaster'), GLAZE = paint(0xdfdcd2, 'lacquer'), ORANGE = paint(0xd2621e, 'plaster'), LEMON = paint(0xe0b51f, 'plaster'), LEAF = paint(0x2f3b2a, 'plaster')
const BUSH = [0x3c5626, 0x46622a].map((hex) => paint(hex, 'leaf')), BLOOM = paint(0xb3202c, 'leaf')
const LIME = paint(0xdbd4c6, 'plaster'), BEAM = paint(0x5b3d28, 'wood'), BOUGAINVILLEA = paint(0xb51a5c, 'leaf')
const STONE = paint(0xcfc4ae), DRESSED = paint(0xd6ccb8, 'plaster'), BRONZE = paint(0x3d3a33, 'metal')

/** The line it follows, from the north. */
const HEAD: Point = [-346.7, -226], TAIL: Point = [-337.3, -160]
const COLUMN: Point = [-356.4, -213.4]

export function santaIsabel(m: Mason): void {
  m.flood = { colour: [0.2, 0.17, 0.12], from: [0], reach: 9 }
  const l = m.at(HEAD, TAIL)
  zigzag(m, l)
  benches(m, l)
  viscount(m)
  walk(m)
  illustrious(m)
}

/** Half across. Five times over: a low flat piece, and a long gable that climbs over what follows. */
const HALF = 3.1, LOW = 4.6, EAVE = 5.2, RIDGE = 7.4, FLAT = 3.4
function zigzag(m: Mason, length: number): void {
  const step = length / 5, bar = 0.15
  for (let k = 0; k < 5; k += 1) {
    const a = k * step, b = a + FLAT, top = (b + a + step) / 2, end = a + step
    for (const d of [-HALF, 0.55, HALF]) {
      beam(m, [a, LOW, d], [b, LOW, d], bar, 0.2, STEEL)
      beam(m, [b, EAVE, d], [top, RIDGE, d], bar, 0.2, STEEL)
      beam(m, [top, RIDGE, d], [end, EAVE, d], bar, 0.2, STEEL)
    }
    for (let i = 0; i <= 4; i += 1) { const u = a + (FLAT * i) / 4; beam(m, [u, LOW + 0.12, -HALF - 0.25], [u, LOW + 0.12, HALF + 0.25], 0.1, 0.16, STEEL) }
    for (const [from, to] of [[b, top], [end, top]] as const) for (let i = 0; i < 4; i += 1) {
      const u = from + ((to - from) * i) / 4, y = EAVE + ((RIDGE - EAVE) * i) / 4 + 0.12
      beam(m, [u, y, -HALF - 0.25], [u, y, HALF + 0.25], 0.1, 0.16, STEEL)
    }
    beam(m, [top, RIDGE + 0.12, -HALF - 0.25], [top, RIDGE + 0.12, HALF + 0.25], 0.12, 0.18, STEEL)
    // Its posts come in pairs, and one of each two stops short.
    for (const d of [-HALF, HALF]) for (const [u, y] of [[a + 0.06, LOW], [a - 0.46, EAVE], [b - 0.06, LOW], [b + 0.46, EAVE + 0.2], [top - 0.25, RIDGE], [top + 0.25, RIDGE - 0.1]] as const) if (u > 0) {
      beam(m, [u, 0, d], [u, y, d], 0.17, 0.17, STEEL)
      closer(m, 2, () => m.block(u - 0.14, u + 0.14, 0, 0.7, d - 0.14, d + 0.14, GREY))
    }
  }
  for (const d of [-HALF, HALF]) beam(m, [length - 0.1, 0, d], [length - 0.1, EAVE, d], 0.17, 0.17, STEEL)
}

/** Off the middle of the pergola, towards the street: a seat with its back, and fruit painted on it. */
const BENCH = -6.25
function benches(m: Mason, l: number): void {
  for (const [u0, u1] of [[2.5, 23], [29.6, l - 3]] as const) {
    m.at(HEAD, TAIL)
    const n = Math.round((u1 - u0) / 4)
    m.block(u0, u1, 0, 0.44, BENCH - 0.55, BENCH, SEAT)
    // The back leans, and looks at the street. That is the far side of this frame.
    const low = BENCH - 0.1, high = BENCH + 0.12
    m.quad([u1, 0.44, low], [u0, 0.44, low], [u0, 1.02, high], [u1, 1.02, high], GLAZE)
    m.quad([u0, 0, high + 0.12], [u1, 0, high + 0.12], [u1, 1.02, high + 0.12], [u0, 1.02, high + 0.12], SEAT)
    m.quad([u0, 1.02, high + 0.12], [u1, 1.02, high + 0.12], [u1, 1.02, high], [u0, 1.02, high], SEAT)
    closer(m, 2, () => {
      for (let i = 0; u0 + 0.7 + i * 0.85 < u1 - 0.4; i += 1) {
        const u = u0 + 0.7 + i * 0.85, lemon = i % 5 > 2, r = lemon ? 0.13 : 0.16
        fruit(m, u, 0.75, r, lemon ? 1.35 : 1, lemon ? LEMON : ORANGE, low, high)
        for (const [du, dy] of [[-0.3, 0.12], [0.28, -0.13], [0.34, 0.13]] as const) fruit(m, u + du, 0.75 + dy, 0.055, 2.2, LEAF, low, high)
      }
    })
    // Bushes behind it, and red flowers against the pergola.
    m.flood = { colour: [0.1, 0.09, 0.06], from: [0], reach: 5 }
    for (let i = 0; i < n; i += 1) {
      const a = u0 + ((u1 - u0) * i) / n, b = u0 + ((u1 - u0) * (i + 1)) / n, y = 0.5 + 0.12 * m.random()
      m.block(a, b, 0, y, BENCH + 1.6, BENCH + 2.7, BUSH[i % 2]!)
      closer(m, 1, () => m.block(a + 0.1, b - 0.1, 0, y * 0.75, BENCH + 0.5, BENCH + 1.5, BLOOM))
    }
    m.flood = { colour: [0.2, 0.17, 0.12], from: [0], reach: 9 }
  }
}

/** One of the painted ones, on the slant of the back. */
function fruit(m: Mason, u: number, y: number, r: number, long: number, p: Paint, low: number, high: number): void {
  const at = (k: number): Spot => { const a = (k / 8) * ROUND, v = y + Math.sin(a) * r; return [u + Math.cos(a) * r * long, v, low + ((v - 0.44) / 0.58) * (high - low) - 0.012] }
  // Seen from behind the frame, so the other way round.
  m.quad(at(6), at(4), at(2), at(0), p)
  for (const k of [0, 2, 4, 6]) m.quad(at(k + 2), at(k + 1), at(k), at(k), p)
}

/** The old doorway of the Vizconde, under a wall of courses the colour of clay. Seen from the avenue. */
function viscount(m: Mason): void {
  const w = 5.8, h = 6.4, deep = 2.1, door = { u: w / 2, w: 2.5, y0: 0, y1: 4.4, arch: 1.25 }
  const s = 0.1412, c = Math.sqrt(1 - s * s), at = (u: number, d: number): Point => [-335.4 + c * d - s * u, -200 - s * d - c * u]
  m.at(at(-w / 2, 0), at(w / 2, 0))
  m.flood = { colour: [0.4, 0.33, 0.24], from: [0], reach: 7 }
  m.wall(0, w, 0, h, 0, TERRACOTTA, [{ ...door, depth: 1.5, back: OLD, joinery: null }])
  m.quad([0, 0, -deep], [0, 0, 0], [0, h, 0], [0, h, -deep], TERRACOTTA)
  m.quad([w, 0, 0], [w, 0, -deep], [w, h, -deep], [w, h, 0], TERRACOTTA)
  m.back(0, w, 0, h, -deep, TERRACOTTA)
  m.quad([0, h, 0], [w, h, 0], [w, h, -deep], [0, h, -deep], TERRACOTTA)
  // The doorway itself, of older stone, with its lintel and what is dark behind it.
  m.panel(door.u - 0.72, door.u + 0.72, 0, 2.75, -1.47, SHADE)
  closer(m, 1, () => {
    for (const k of [-1, 1]) m.box(door.u + k * 0.92 - 0.2, door.u + k * 0.92 + 0.2, 0, 2.75, -1.5, -1.28, OLD)
    m.box(door.u - 1.2, door.u + 1.2, 2.75, 3.12, -1.5, -1.24, OLD)
    m.cornice(door.u - 1.24, door.u + 1.24, 3.12, 0.24, 0.24, OLD, -1.5)
    m.relief(door.u, 3.75, 0.55, 0.6, -1.5, OLD, 8)
  })
  // The grey passage that leads into it.
  m.block(0.3, w - 0.3, 0, 4.5, -deep - 3.4, -deep, GREY)
  m.block(0.1, w - 0.1, 4.5, 4.75, -deep - 3.6, -deep, GREY)
}

/** Round columns in two rows, beams along them and slats across, with a break where the plaza opens to its middle. */
const WALK = [[[-378.2, -218.6], [-373.2, -191.6]], [[-370.6, -178.4], [-367.6, -158]]] as const
function walk(m: Mason): void {
  m.flood = { colour: [0.16, 0.13, 0.09], from: [0], reach: 6 }
  for (const [from, to] of WALK) {
    const l = m.at(from, to), n = Math.round(l / 3), high = 3.35, wide = 4.6
    for (let i = 0; i <= n; i += 1) for (const d of [0, -wide]) {
      const u = 0.3 + ((l - 0.6) * i) / n, k = Math.hypot(to[0] - from[0], to[1] - from[1]), x = (to[0] - from[0]) / k, z = (to[1] - from[1]) / k
      sweep(m, [from[0] + x * u - z * d, from[1] + z * u + x * d], 0, ROUND, 10, [[0.24, 0], [0.23, high]], LIME)
    }
    m.at(from, to)
    for (const d of [0, -wide]) m.block(0, l, high, high + 0.26, d - 0.1, d + 0.1, BEAM)
    // From afar the slats are one brown sheet.
    for (let u = 0.2; u < l; u += 0.62) m.block(u - 0.05, u + 0.05, high + 0.26, high + 0.46, -wide - 0.55, 0.55, BEAM)
    m.block(0, l, 0, 0.32, -wide - 0.28, -wide + 0.02, SEAT)
    closer(m, 1, () => {
      for (let i = 0; i < 9; i += 1) {
        const u = 1 + (l - 2) * m.random(), d = -wide * (0.75 + 0.3 * m.random()), r = 0.5 + 0.5 * m.random()
        m.turned(u, d, high + 0.18, [[r * 0.5, -0.5], [r, 0.05], [r * 0.9, 0.42], [0, 0.6]], i % 3 ? BUSH[i % 2]! : BOUGAINVILLEA, 7, 0.14)
      }
    })
  }
}

/** «A los hijos ilustres»: three steps, a tall battered die, a shaft of eight sides in scalloped drums and a woman of bronze with a wreath. */
function illustrious(m: Mason): void {
  const south = Math.PI
  m.flood = { colour: [0.5, 0.43, 0.32], from: [0, 4.9], reach: 10 }
  plinth(m, COLUMN, south, [[2.15, 2.15, 0], [2.15, 2.15, 0.24], [1.85, 1.85, 0.26], [1.85, 1.85, 0.92], [1.55, 1.55, 0.94], [1.55, 1.55, 1.6], [1.14, 1.14, 1.62]], STONE)
  plinth(m, COLUMN, south, [[1.14, 1.14, 1.6], [0.98, 0.98, 4.35], [1.02, 1.02, 4.42], [1.2, 1.2, 4.6], [1.2, 1.2, 4.82], [0.8, 0.8, 4.86]], DRESSED)
  // The joints between its courses.
  closer(m, 1, () => { for (let y = 2.15; y < 4.3; y += 0.55) plinth(m, COLUMN, south, [[1.145 - (y - 1.6) * 0.0582, 1.145 - (y - 1.6) * 0.0582, y - 0.02], [1.145 - (y - 1.6) * 0.0582, 1.145 - (y - 1.6) * 0.0582, y + 0.02]], STONE, 0.4) })
  const eight = (profile: readonly Point[], p: Paint): void => sweep(m, COLUMN, Math.PI / 8, Math.PI / 8 + ROUND, 8, profile, p, false)
  const foot = 5.2, top = 8.8, r = (y: number): number => 0.56 - ((y - foot) / (top - foot)) * 0.17
  eight([[0.76, 4.84], [0.76, 5], [0.62, 5.12], [0.56, foot], [0.39, top], [0.5, top + 0.1], [0.5, top + 0.22], [0.34, top + 0.26]], DRESSED)
  closer(m, 1, () => { for (let i = 1; i < 8; i += 1) { const y = foot + ((top - foot) * i) / 8; eight([[r(y) + 0.005, y - 0.1], [r(y) + 0.045, y - 0.06], [r(y) + 0.03, y + 0.04], [r(y) - 0.01, y + 0.05]], STONE) } })
  sweep(m, COLUMN, 0, ROUND, 14, [[0.33, top + 0.24], [0.31, top + 0.85], [0.37, top + 0.92], [0.37, top + 1], [0, top + 1.02]], DRESSED)
  // Wings of bronze where the shaft ends.
  closer(m, 1, () => { for (let k = 0; k < 4; k += 1) {
    facing(m, COLUMN, south + Math.PI / 4 + (k * Math.PI) / 2)
    for (const s of [-1, 1]) {
      const wing = [[s * 0.03, top - 0.42, 0.36], [s * 0.05, top - 0.3, 0.68], [s * 0.3, top + 0.06, 0.74], [s * 0.05, top + 0.02, 0.4]] as const
      m.quad(wing[0], wing[1], wing[2], wing[3], BRONZE)
      m.quad(wing[3], wing[2], wing[1], wing[0], BRONZE)
    }
  } })
  facing(m, COLUMN, south)
  m.flood = { colour: [0.75, 0.62, 0.44], from: [top], reach: 8 }
  const h = 1.45, y = top + 1
  person(m, BRONZE, { h, y, robe: true, arms: [[[-0.125, 0.8, 0], [-0.2, 0.93, 0.05], [-0.13, 1.07, 0.09]], [[0.125, 0.8, 0], [0.19, 0.66, 0.02], [0.2, 0.54, 0.1]]] })
  // The trumpet in one hand, down to her feet, and the wreath in the other.
  limb(m, [0.29, y + 0.95, 0.12], [0.36, y + 0.12, 0.22], 0.012, 0.05, BRONZE, 5)
  m.ring(-0.17, y + 1.62, 0.1, 0.035, 0.12, 0.15, BRONZE)
  closer(m, 2, () => m.block(-0.02, 0.02, y + 1.42, y + 1.54, 0.1, 0.14, IRON))
}
