/** The city hall, the bishop's palace, Moneo's annexe, the theatre and the houses everybody knows, measured on their photographs. */
import { facade, heightOf, type Skin } from './facade'
import { GLASS, IRON, type Flood, type Mason, paint, type Paint, type Point, sides } from './mason'
import { palaceRoof, townHallRoof } from './roofs'
import { weathered } from './weather'
import { bowl } from '../venues/arenaBowl'
import { canopy, FLOOD, porch } from '../venues/theatreDoors'

const WARM = [1.0, 0.72, 0.42] as const, WHITE = [1.0, 0.86, 0.66] as const
const flood = (colour: Flood['colour'], power: number, from: readonly number[] = [0], reach = 9): Flood =>
  ({ colour: [colour[0] * power, colour[1] * power, colour[2] * power], from, reach })

const ROOF = paint(0x8d7b68), TILE = paint(0x8a5638, 'tile'), WHITE_WOOD = paint(0xe9e5da, 'wood'), DARK_WOOD = paint(0x3a2618, 'wood')

export interface Built { mason: Mason; ring: readonly Point[] }
const near = (p: Point, q: Point): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.6
/** The side that goes from `a` to `b`, more or less. */
const isSide = ([a, b]: readonly [Point, Point], from: Point, to: Point): boolean => near(a, from) && near(b, to)

/** Without the corners that make no corner. */
function tidy(ring: readonly Point[]): Point[] {
  return ring.filter((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!
    const area = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]))
    return area / Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.5
  })
}

// --- Casa Consistorial, on the Glorieta ----------------------------------------------------
export function townHall(m: Mason, plan: readonly Point[]): void {
  // Salmon and cream, with joinery so green that it is black: Street View of 2019 and 2026.
  const red = paint(0xc8745e, 'plaster'), cream = paint(0xe2d8b6, 'plaster'), stone = paint(0xdccfa6, 'plaster'), dark = paint(0x1c2723, 'iron'), plinth = paint(0x8b8a88, 'plaster')
  const skin: Skin = {
    wall: red, trim: cream, joinery: dark, bay: 4.09, frame: 0.36, bands: true,
    storeys: [
      { y: 0, h: 5, sill: 1.15, head: 4, w: 1.5, arch: 0.4 },
      { y: 5, h: 5.1, sill: 0.12, head: 3.05, w: 1.5, hood: 'carved' },
      { y: 10.1, h: 4, sill: 0.12, head: 2.45, w: 1.35, balcony: 0.5, hood: 'flat' },
      { y: 14.1, h: 1.5, sill: 0, head: 1, w: 99 },
    ],
    cornice: { h: 1.0, out: 0.85, dentils: true }, base: { h: 1.15, paint: plinth }, flood: flood([1, 0.9, 0.76], 0.88, [0, 5], 7.5),
  }
  const ring = tidy(plan), top = heightOf(skin)
  for (const side of sides(ring)) {
    const front = side[0][1] > 112 && side[1][1] > 112
    if (!front) { facade(m, side[0], side[1], skin); m.balustrade(0.4, Math.hypot(side[1][0] - side[0][0], side[1][1] - side[0][1]) - 0.4, top + 0.9, 1.35, 0.2, cream, 4.1, 0.5); continue }
    const length = Math.hypot(side[1][0] - side[0][0], side[1][1] - side[0][1]), c = length / 2, half = 7.1
    const every = (c - half) / 5, lamps = Array.from({ length: 6 }, (_, i) => [i * every, length - i * every]).flat()
    m.weather = { cell: 0.75, at: weathered({ lamps: [...lamps, c - 2.35, c + 2.35], levels: [0, 5.1], ledges: [4.86, 9.94, 13.9, 8.6, 3.9], dirt: 1.35 }) }
    facade(m, side[0], side[1], skin, [c - half, c + half])
    // One balcony from the portico to each corner, and the toothed stones of the ground floor.
    for (const [a, b] of [[1.15, c - half], [c + half, length - 1.15]] as const) m.balcony((a + b) / 2, b - a, 5.12, 0.62, 0, cream)
    for (const [u, s] of [[0, 1], [length, -1]] as const) for (let k = 0; k < 7; k += 1) { const w = k % 2 ? 1.15 : 1.5; m.box(Math.min(u, u + s * w), Math.max(u, u + s * w), 1.15 + k * 0.53, 1.63 + k * 0.53, 0, 0.14, stone, 0.93 + 0.1 * m.random()) }
    // Giant pilasters at both ends.
    for (const u of [0.55, length - 0.55]) { m.pilaster(u, 1, 5, 14.1, 0, 0.22, cream, 1) }
    // The portico: a rusticated ground floor and four Corinthian columns on it.
    const out = 1.15
    m.wall(c - half, c + half, 0, 5, out, red, [
      { u: c - 4.7, y0: 1.15, y1: 4, w: 1.5, arch: 0.4, joinery: dark }, { u: c, y0: 0.05, y1: 4.3, w: 2.5, arch: 0.5, depth: 0.9, back: DARK_WOOD, joinery: null },
      { u: c + 4.7, y0: 1.15, y1: 4, w: 1.5, arch: 0.4, joinery: dark },
    ])
    for (const u of [c - 4.7, c + 4.7]) m.surround({ u, y0: 1.15, y1: 4, w: 1.5, arch: 0.4 }, 0.42, out, 0.12, cream, false)
    for (const [a, b] of [[c - half, c - 1.7], [c + 1.7, c + half]] as const) m.box(a, b, 0, 1.15, out, out + 0.07, plinth)
    for (const u of [c - half, c + half]) m.quad([u, 0, 0], [u, 0, out], [u, 5, out], [u, 5, 0], red)
    m.surround({ u: c, y0: 0.05, y1: 4.3, w: 2.5, arch: 0.5 }, 0.45, out, 0.14, cream, false)
    for (const o of [-6.3, -2.35, 2.35, 6.3]) m.box(c + o - 0.8, c + o + 0.8, 1.15, 4.7, out, out + 0.05, cream, 0.6)
    for (const o of [-6.3, -2.35, 2.35, 6.3]) for (let y = 1.15; y < 4.5; y += 0.59) m.box(c + o - 0.82, c + o + 0.82, y, y + 0.53, out, out + 0.16, stone, 0.92 + 0.12 * m.random())
    m.mould(c - half - 0.2, c + half + 0.2, 4.7, [[0, 0], [0.3, 0.12], [0.75, 0.2], [0.75, 0.42], [0, 0.42]], cream, out)
    m.quad([c - half, 5.05, out + 0.6], [c + half, 5.05, out + 0.6], [c + half, 5.05, 0], [c - half, 5.05, 0], paint(0xa9a294))
    m.railing(c - half - 0.1, c + half + 0.1, 5.1, 1.02, 0, out + 0.62)
    const bays = [c - 4.7, c, c + 4.7]
    m.wall(c - half, c + half, 5, 10.1, 0, red, bays.map((u, i) => ({ u, y0: 5.12, y1: i === 1 ? 8.6 : 8.05, w: i === 1 ? 1.8 : 1.5, joinery: dark })))
    for (const [i, u] of bays.entries()) {
      m.surround({ u, y0: 5.12, y1: i === 1 ? 8.6 : 8.05, w: i === 1 ? 1.8 : 1.5 }, 0.32, 0, 0.12, cream, false)
      m.cornice(u - 1.4, u + 1.4, i === 1 ? 9.1 : 8.6, 0.3, 0.35, cream)
      if (i !== 1) m.palmette(u, 8.9, 0.5, 0.06, cream)
    }
    // Arched light and coat of arms in the middle, an oculus at each side.
    m.wall(c - half, c + half, 10.1, 14.1, 0, red, [{ u: c, y0: 10.4, y1: 12.6, w: 2.7, arch: 1.35, joinery: dark }])
    m.arch(c, 11.25, 1.35, 1.35, 0.55, 0, 0.2, cream)
    m.box(c - 1.95, c + 1.95, 10.1, 10.45, 0, 0.3, cream)
    m.arms(c, 9.35, 1.5, 2.1, 0.3, stone)
    for (const u of [bays[0]!, bays[2]!]) { m.disc(u, 11.9, 0.72, 0.05, GLASS, 0.3); m.ring(u, 11.9, 0.7, 0.34, 0, 0.2, cream) }
    for (const o of [-6.3, -2.35, 2.35, 6.3]) {
      m.box(c + o - 0.6, c + o + 0.6, 5, 5.9, out - 0.75, out + 0.42, cream)
      m.column(c + o, out - 0.16, 5.9, 14.1, 0.47, cream, 20)
      m.pilaster(c + o, 0.85, 5.1, 14.1, 0, 0.12, cream, 1)
    }
    // A lantern on an arm at each side of the door.
    for (const o of [-2.35, 2.35]) {
      m.box(c + o - 0.03, c + o + 0.03, 3.42, 3.48, out + 0.16, out + 0.85, IRON)
      m.turned(c + o, out + 0.85, 3.45, [[0.05, 0], [0.13, 0.1]], IRON, 6)
      m.turned(c + o, out + 0.85, 3.55, [[0.12, 0], [0.21, 0.42]], paint(0xffd9a0, 'glow'), 6)
      m.turned(c + o, out + 0.85, 3.97, [[0.26, 0], [0.14, 0.16], [0.04, 0.32], [0, 0.34]], IRON, 6)
    }
    // Entablature, pediment and its clock, and the stepped attic behind.
    m.box(c - half - 0.1, c + half + 0.1, 14.1, 15.3, 0, out + 0.35, cream)
    for (const [w, h] of [[6.6, 1.0]] as const) m.box(c - w / 2, c + w / 2, 14.35, 14.35 + h * 0.6, out + 0.35, out + 0.4, red)
    m.cornice(c - half - 0.55, c + half + 0.55, 15.3, 0.75, 0.75, cream, out + 0.3, true)
    m.pediment(c - half - 0.45, c + half + 0.45, 16.05, 2.75, out + 0.32, 0.72, cream, red)
    m.disc(c, 17.05, 0.78, out + 0.42, paint(0xf3efe2, 'glow'))
    m.ring(c, 17.05, 0.78, 0.17, out + 0.32, out + 0.56, cream)
    m.box(c - 0.035, c + 0.035, 17.05, 17.62, out + 0.43, out + 0.46, IRON)
    m.box(c, c + 0.42, 17.02, 17.08, out + 0.43, out + 0.46, IRON)
    m.quad([c - half, 15.9, out + 0.3], [c + half, 15.9, out + 0.3], [c + half, 15.9, -4], [c - half, 15.9, -4], ROOF)
    for (const [w, y0, y1] of [[6.6, 15.8, 18], [4.6, 18, 19.2], [2.6, 19.2, 20.2]] as const) { m.box(c - w, c + w, y0, y1, -1.4, -0.2, red); m.cornice(c - w, c + w, y1 - 0.1, 0.32, 0.28, cream, -0.2) }
    for (const u of [c - 2.4, c + 2.4]) m.turned(u, -0.7, 20.5, [[0.22, 0], [0.12, 0.2], [0.3, 0.5], [0.22, 0.9], [0, 1.2]], cream, 8)
    m.balustrade(0.4, c - half + 0.2, top + 0.9, 1.35, 0.2, cream, 4.1, 0.6)
    m.balustrade(c + half - 0.2, length - 0.4, top + 0.9, 1.35, 0.2, cream, 4.1, 0.6)
    m.weather = null
    // The three flags over the door.
    for (const [i, hex] of [[0, 0xb01c22], [1, 0xc8202a], [2, 0x1f3c96]] as const) {
      const u = c + (i - 1) * 0.9
      m.box(u - 0.03, u + 0.03, 5.6, 8.9, out + 0.75, out + 0.81, paint(0xb8b8b4, 'iron'))
      // It hangs from its pole in three folds.
      const cloth = paint(hex, 'plaster'), gold = paint(0xe8b21c, 'plaster'), at = (t: number, k: number): readonly [number, number, number] => [u + 0.62 * t, 6.4 - 0.4 * t + k * (2.3 - 0.4 * t), out + 0.8 + 0.09 * Math.sin(t * 9 + i) * (1 - k * 0.5) + t * 0.1]
      for (let f = 0; f < 6; f += 1) {
        const t0 = f / 6, t1 = (f + 1) / 6, slope = (t: number): readonly [number, number, number] => { const g = -1.3 * Math.cos(t * 9 + i), l = Math.hypot(g, 1); return [g / l, 0, 1 / l] }, n0 = slope(t0), n1 = slope(t1)
        for (const [k0, k1, p] of i === 1 ? [[0, 0.25, cloth], [0.25, 0.75, gold], [0.75, 1, cloth]] as const : [[0, 1, cloth]] as const) m.quad(at(t0, k0), at(t1, k0), at(t1, k1), at(t0, k1), p, 0.5, 1, [n0, n1, n1, n0])
      }
    }
  }
  townHallRoof(m, top + 0.5)
}

// --- Palacio Episcopal ---------------------------------------------------------------------------
export function bishopsPalace(m: Mason, plan: readonly Point[]): void {
  const almagra = paint(0x9c4a38, 'plaster'), stone = paint(0xc3a27a), cream = paint(0xdcc9a6, 'plaster'), green = paint(0x3d7f74, 'wood'), brick = paint(0xb98a63, 'brick')
  const base = {
    trim: stone, joinery: green, frame: 0.34, quoins: true, cornice: { h: 0.95, out: 0.95, dentils: true }, base: { h: 1.0, paint: paint(0x9b8a72) },
  }
  const painted: Skin = {
    ...base, wall: almagra, bay: 5.45, bands: true, flood: flood(WARM, 0.95, [0, 5.6], 9),
    storeys: [
      { y: 0, h: 5.6, sill: 3.1, head: 4.9, w: 1.2 },
      { y: 5.6, h: 5.4, sill: 0.12, head: 3.2, w: 1.45, balcony: 0.6, hood: 'gable', shutters: undefined },
      { y: 11, h: 4.2, sill: 0.12, head: 2.6, w: 1.3, balcony: 0.45, hood: 'flat' },
    ],
  }
  const plain: Skin = {
    ...base, wall: brick, bay: 5.2, flood: flood(WARM, 0.7, [0], 9),
    storeys: [
      { y: 0, h: 5.6, sill: 1.6, head: 4.4, w: 1.3 }, { y: 5.6, h: 5.4, sill: 0.12, head: 3.1, w: 1.35, balcony: 0.55, hood: 'gable' },
      { y: 11, h: 4.2, sill: 0.12, head: 2.6, w: 1.25, balcony: 0.4 },
    ],
  }
  const ring = tidy(plan), top = heightOf(painted)
  for (const side of sides(ring)) {
    const length = Math.hypot(side[1][0] - side[0][0], side[1][1] - side[0][1]), square = isSide(side, [-62, 74.2], [-111, 68.3])
    const garden = isSide(side, [-116.9, 117.1], [-67.4, 123])
    const skin = square || side[1][1] > 115 && side[0][1] < 70 ? painted : plain, c = length / 2
    const door = square || garden ? 3.1 : 0
    facade(m, side[0], side[1], skin, door ? [c - door, c + door] : undefined)
    if (skin === painted) {
      // The fresco: a pale frame and a shield between every two windows.
      const n = Math.round((door ? c - door : length) / skin.bay), step = (door ? c - door : length) / n
      for (const from of door ? [0, c + door] : [0]) for (let i = 0; i <= n; i += 1) {
        const u = from + i * step, l = Math.max(from + 0.95, u - step / 2 + 1.45), r = Math.min(from + n * step - 0.95, u + step / 2 - 1.45)
        for (const [y0, y1] of [[3, 5.1], [6.1, 10.3], [11.6, 14.4]] as const) {
          if (r - l < 0.9) continue
          for (const [a, b, p, q] of [[l, r, y0, y0 + 0.16], [l, r, y1 - 0.16, y1], [l, l + 0.16, y0, y1], [r - 0.16, r, y0, y1]] as const) m.panel(a, b, p, q, 0.025, cream)
          const w = Math.min(0.62, (r - l) * 0.3), h = Math.min(1.1, (y1 - y0) * 0.3), y = (y0 + y1) / 2
          for (let k = 0; k < 10; k += 1) { const a = (k / 10) * Math.PI * 2; m.disc((l + r) / 2 + Math.cos(a) * w * 0.8, y + Math.sin(a) * h * 0.85, 0.26, 0.03, cream, 0.5, 8) }
          m.disc((l + r) / 2, y, w * 0.55, 0.035, paint(0xe6dcc4, 'plaster'), 0.5, 10)
        }
      }
      for (const [l, r] of door ? [[0, c - door], [c + door, length]] as const : [[0, length]] as const) m.panel(l, r, 1, 2.75, 0.03, paint(0xd5c8b0, 'plaster'))
    }
    if (door) portal(m, c, door, skin, stone, garden)
    if (square) for (const u of [3.2, length - 3.2]) { m.box(u - 1.9, u + 1.9, 0, 5.4, 0, 0.35, stone); m.panel(u - 1.05, u + 1.05, 0, 3.3, 0.37, DARK_WOOD); m.cornice(u - 2, u + 2, 5.1, 0.5, 0.45, stone, 0.1) }
  }
  palaceRoof(m, top + 0.8)

  function portal(mason: Mason, c: number, half: number, skin: Skin, trim: Paint, garden: boolean): void {
    mason.wall(c - half, c + half, 0, 5.6, 0.32, trim, [{ u: c, y0: 0, y1: 5, w: 2.9, arch: 1.45, depth: 0.7, back: DARK_WOOD, joinery: null }])
    mason.arch(c, 3.55, 1.45, 1.45, 0.5, 0.32, 0.5, trim)
    for (const s of [-1, 1]) { mason.pilaster(c + s * 2.5, 0.8, 0, 5.3, 0.32, 0.3, trim); mason.relief(c + s * 2.5, 2.7, 0.7, 2.6, 0.62, trim, 10) }
    mason.cornice(c - half - 0.3, c + half + 0.3, 5.2, 0.6, 0.6, trim, 0.32, true)
    mason.railing(c - half, c + half, 5.8, 1, 0, 0.95)
    mason.wall(c - half, c + half, 5.6, 11, 0, garden ? trim : skin.wall, [{ u: c, y0: 5.8, y1: 9.2, w: 1.6, joinery: green }])
    for (const s of [-1, 1]) { mason.pilaster(c + s * 1.55, 0.6, 5.8, 9.4, 0, 0.3, trim); mason.statue(c + s * 2.45, 6, 0.4, 1.9, trim) }
    mason.relief(c, 10.1, 2.9, 1.5, 0.2, trim, 18)
    mason.wall(c - half, c + half, 11, 15.2, 0, skin.wall, [{ u: c, y0: 12.4, y1: 13.8, w: 1.4, joinery: green }])
    mason.surround({ u: c, y0: 12.4, y1: 13.8, w: 1.4 }, 0.3, 0, 0.1, trim)
    mason.cornice(c - half, c + half, 15.2 - 0.19, 0.95, 0.95, trim, 0, true)
  }
}

// --- Moneo's annexe: a stone altarpiece of loose pillars facing the cathedral -----------------------
export function moneo(m: Mason, plan: readonly Point[]): void {
  const lumaquela = paint(0xc9ad84), lit = paint(0xffb866, 'glow'), ring = tidy(plan), top = 19.6
  for (const side of sides(ring)) {
    const length = m.at(side[0], side[1])
    m.flood = flood(WHITE, 0.85, [0], 12)
    const square = side[0][0] > -132 && side[1][0] > -132 && length > 10
    if (!square) {
      const holes = length > 6 ? Array.from({ length: Math.floor(length / 5) }, (_, i) => ({ u: 3 + i * 5, y0: 0, y1: 0, w: 1.5 })) : []
      for (const [y0, y1, sill, h] of [[0, 5, 1.5, 1.6], [5, 10, 1.2, 1.7], [10, 15, 1.2, 1.7], [15, top, 1.2, 1.7]] as const) {
        m.wall(0, length, y0, y1, 0, lumaquela, holes.filter((_, i) => (i + Math.round(y0)) % 3 !== 1).map((o) => ({ ...o, y0: y0 + sill, y1: y0 + sill + h, depth: 0.5 })))
      }
      continue
    }
    m.wall(0, length, 0, 6.4, 0, lumaquela, [
      { u: 2.2, y0: 0, y1: 2.7, w: 2, depth: 0.9 }, { u: length - 4.4, y0: 3.2, y1: 5.2, w: 2.4, depth: 0.7 }, { u: length - 1.7, y0: 3.2, y1: 5.2, w: 1.5, depth: 0.7 },
    ])
    // Four galleries, each with its own rhythm of pillars.
    const floors = [[6.4, 9.4], [9.4, 12.6], [12.6, 15.8], [15.8, 19.1]] as const
    for (const [f, [y0, y1]] of floors.entries()) {
      m.panel(0, length, y0, y1, -1.7, lit)
      m.quad([0, y0, 0], [length, y0, 0], [length, y0, -1.7], [0, y0, -1.7], lumaquela)
      m.quad([0, y1 - 0.42, -1.7], [length, y1 - 0.42, -1.7], [length, y1 - 0.42, 0], [0, y1 - 0.42, 0], lumaquela)
      m.panel(0, length, y1 - 0.42, y1, 0, lumaquela)
      let u = 0
      const widths = [[0.5, 0.9, 1.5], [0.42, 1.4, 0.8], [0.4, 0.75, 1.25], [0.55, 1.0, 0.6]][f]!
      for (let i = 0; u < length; i += 1) {
        const w = Math.min(length - u, i % 5 === 3 ? 0.85 : widths[0]!)
        // The great window of the mayor's room breaks two floors.
        if (!(f < 2 && u > 4.1 && u < 7.4)) m.box(u, u + w, y0, y1 - 0.42, -1.2, 0, lumaquela)
        u += w + widths[1 + ((i * 7 + f) % 2)]!
      }
    }
    m.box(4, 7.6, 6.4, 12.2, -1.3, 0.05, lumaquela)
    m.panel(4.4, 7.2, 6.9, 11.8, 0.07, paint(0x23262a, 'glass'), 0.1)
    m.box(-0.02, length + 0.02, 19.1, top, -1.7, 0, lumaquela)
  }
  m.slab(ring, top - 0.9, ROOF)
  // On the roof: the parapet, the lift house and two long skylights.
  for (const [a, b] of sides(ring)) { const l = m.at(a, b); m.box(0, l, top - 0.9, top + 0.1, -0.45, 0, lumaquela) }
  m.at([-150, 71], [-136, 66])
  m.box(1, 6.5, top - 0.9, top + 2.1, -4.5, 0.5, lumaquela)
  for (const d of [-5.5, 0.5]) m.box(9, 16, top - 0.9, top - 0.1, d, d + 1.6, paint(0x3a4148, 'glass'))
}

// --- Teatro de Romea ----------------------------------------------------------------------------------
/** `ajar`: its middle doors are somebody else's to draw, and to open (`venues/theatre.ts`). */
export function romea(m: Mason, plan: readonly Point[]): void {
  const pink = paint(0xe2a27e, 'plaster'), grey = paint(0xa79f94, 'plaster'), zinc = paint(0xb9c0c6, 'plaster'), sign = paint(0xd6c6ae, 'plaster')
  const skin: Skin = {
    wall: pink, trim: grey, joinery: WHITE_WOOD, bay: 4.4, frame: 0.3, bands: true,
    storeys: [
      { y: 0, h: 6, sill: 1.5, head: 4.6, w: 1.5, arch: 0.75, wall: grey }, { y: 6, h: 6.8, sill: 1.1, head: 4.4, w: 1.5, arch: 0.75, hood: 'gable' },
      { y: 12.8, h: 3.2, sill: 0.8, head: 2.5, w: 0.9, arch: 0.45 },
    ],
    cornice: { h: 0.9, out: 0.8, dentils: true }, base: { h: 1.2, paint: paint(0x8e8880) }, flood: FLOOD,
  }
  const top = heightOf(skin)
  for (const side of sides(plan)) {
    const length = Math.hypot(side[1][0] - side[0][0], side[1][1] - side[0][1])
    const front = side[0][1] > -300 && side[1][1] > -300, c = length / 2, half = 6
    facade(m, side[0], side[1], skin, front ? [c - half, c + half] : undefined)
    for (const u of front ? [0.6, c - half - 0.7, c + half + 0.7, length - 0.6] : [0.6, length - 0.6]) { m.pilaster(u, 1.1, 0, top, 0, 0.2, grey, 0.8); m.turned(u, 0.2, top + 0.8, [[0.4, 0], [0.4, 0.5], [0.2, 0.6], [0.3, 1], [0, 1.5]], zinc, 8) }
    if (!front) continue
    const bays = [c - 3.9, c, c + 3.9], out = 0.9
    porch(m, c)
    for (const u of [c - 5.7, c - 1.95, c + 1.95, c + 5.7]) m.pilaster(u, 0.6, 0, 5.4, out, 0.22, grey)
    canopy(m, c, zinc)
    for (const s of [-1, 1]) m.quad([c + s * half, 6, 0], [c + s * half, 6, out], [c + s * half, 0, out], [c + s * half, 0, 0], grey)
    for (const s of [-1, 1]) m.box(c + s * (half - 0.05) - 0.05, c + s * (half - 0.05) + 0.05, 6, 16.4, 0, 0.4, pink)
    m.wall(c - half, c + half, 6, 11.4, 0.4, pink, bays.map((u) => ({ u, y0: 7, y1: 10.4, w: 1.9, arch: 0.95, joinery: WHITE_WOOD })))
    for (const u of bays) m.arch(u, 9.45, 0.95, 0.95, 0.35, 0.4, 0.62, grey)
    m.wall(c - half, c + half, 11.4, 13, 0.4, sign)
    m.box(c - half + 0.6, c + half - 0.6, 11.65, 12.75, 0.4, 0.5, paint(0xc79c7a, 'plaster'))
    m.wall(c - half, c + half, 13, 16.3, 0.4, pink, bays.map((u) => ({ u, y0: 13.6, y1: 15.7, w: 1.25, arch: 0.6, joinery: WHITE_WOOD })))
    for (const u of [c - 5.7, c - 1.95, c + 1.95, c + 5.7]) m.pilaster(u, 0.62, 6.2, 16.2, 0.4, 0.2, grey)
    // Three crests, each a gable that swells over a bust and its rays.
    for (const u of bays) {
      m.arch(u, 16.1, 1.35, 1.6, 0.42, 0.1, 0.95, zinc)
      m.disc(u, 17.1, 1.25, 0.45, paint(0xcfd4d8, 'plaster'))
      m.ring(u, 17.1, 0.78, 0.16, 0.45, 0.7, zinc)
      m.statue(u, 16.5, 0.6, 1.15, zinc)
      for (let k = 0; k <= 10; k += 1) { const a = (k / 10) * Math.PI; m.turned(u + Math.cos(a) * 1.75, 0.6, 16.15 + Math.sin(a) * 2, [[0, 0], [0.13, 0.12], [0.13, 0.3], [0, 0.42]], zinc, 6) }
    }
    m.box(c - half, c + half, 15.9, 16.4, 0, 0.9, zinc)
  }
  m.slab(plan, top + 0.4, ROOF)
}

// --- Palacio Almodóvar, Hotel Victoria and the bullring: façades of one single rhythm ------------------
export function almodovar(m: Mason, plan: readonly Point[]): void {
  const brick = paint(0xb7927a, 'brick'), stone = paint(0xcbbba4)
  const skin: Skin = {
    wall: brick, trim: stone, joinery: DARK_WOOD, bay: 3.6, frame: 0.28, bands: true,
    storeys: [
      { y: 0, h: 5.6, sill: 2.4, head: 4.8, w: 1.25, wall: stone }, { y: 5.6, h: 4.8, sill: 0.12, head: 3, w: 1.3, balcony: 0.6, hood: 'flat' },
      { y: 10.4, h: 3.9, sill: 0.12, head: 2.6, w: 1.2, balcony: 0.5, hood: 'flat' },
    ],
    cornice: { h: 0.7, out: 0.75, dentils: true }, base: { h: 0.9, paint: paint(0x9d9588) }, flood: flood(WARM, 0.6, [0], 9),
  }
  for (const side of sides(tidy(plan))) {
    const length = facade(m, side[0], side[1], skin)
    if (length < 25) continue
    const c = length / 2
    m.box(c - 2.4, c + 2.4, 0, 5.6, 0, 0.4, stone)
    m.wall(c - 1.8, c + 1.8, 0, 5.3, 0.45, stone, [{ u: c, y0: 0, y1: 4.6, w: 2.4, arch: 1.2, depth: 0.3, back: DARK_WOOD, joinery: null }])
    for (const s of [-1, 1]) m.statue(c + s * 1.75, 6, 0.55, 2.7, stone)
  }
  m.slab(plan, heightOf(skin) + 0.4, TILE)
}
export function victoria(m: Mason, plan: readonly Point[]): void {
  const brick = paint(0xb0603a, 'brick'), pale = paint(0xe3ddd0, 'plaster')
  const skin: Skin = {
    wall: brick, trim: pale, joinery: WHITE_WOOD, bay: 3.35, frame: 0.12, bands: true,
    storeys: [
      { y: 0, h: 5.2, sill: 0.1, head: 4.1, w: 2.1, arch: 0.5, wall: pale }, { y: 5.2, h: 4.1, sill: 0.1, head: 2.9, w: 1.25, balcony: 0.65 },
      { y: 9.3, h: 4, sill: 0.1, head: 2.8, w: 1.25, balcony: 0.65 }, { y: 13.3, h: 3.9, sill: 0.1, head: 2.7, w: 1.25, balcony: 0.6 },
    ],
    cornice: { h: 0.7, out: 0.8 }, flood: flood(WARM, 0.45, [0], 8),
  }
  for (const side of sides(plan)) {
    const length = facade(m, side[0], side[1], skin)
    for (const y of [8.6, 12.6, 16.4]) m.panel(0, length, y, y + 0.3, 0.03, paint(0x5f7fa6, 'plaster'))
    for (let u = 4; u < length - 3; u += 6.7) { m.wall(u - 0.8, u + 0.8, 17.6, 19.6, -1.6, brick, [{ u, y0: 18, y1: 19.2, w: 0.9, joinery: WHITE_WOOD }]); m.pediment(u - 1, u + 1, 19.6, 0.7, -1.6, 0.25, pale, brick) }
    m.quad([-0.8, 17.7, 0.8], [length + 0.8, 17.7, 0.8], [length, 20.6, -5], [0, 20.6, -5], TILE)
  }
  m.slab(plan, 20.3, TILE)
}
export function bullring(m: Mason, plan: readonly Point[]): void {
  const brick = paint(0xa9683f, 'brick'), stone = paint(0xc9ae84)
  const skin: Skin = {
    wall: brick, trim: stone, joinery: DARK_WOOD, bay: 4.4, frame: 0.3, bands: true,
    storeys: [{ y: 0, h: 5.2, sill: 0, head: 4, w: 2.2, arch: 1.1 }, { y: 5.2, h: 4.6, sill: 0.7, head: 3.5, w: 1.7, arch: 0.85 }, { y: 9.8, h: 3.6, sill: 0.7, head: 2.6, w: 1.4, arch: 0.7 }],
    cornice: { h: 0.6, out: 0.5, dentils: true }, flood: flood(WARM, 0.65, [0], 9),
  }
  const top = heightOf(skin)
  for (const [a, b] of sides(plan)) {
    const length = facade(m, a, b, skin)
    // The roof as the street has it; the galleries under it, the stands and the sand are the ring's own.
    m.quad([-0.2, top + 0.5, 0.4], [length + 0.2, top + 0.5, 0.4], [length, top + 1.6, -7], [0, top + 1.6, -7], TILE)
  }
  bowl(m)
}

// --- Casa Cerdá, at the head of Alfonso X ---------------------------------------------------------------
export function casaCerda(m: Mason, plan: readonly Point[]): void {
  const white = paint(0xf0ece2, 'plaster'), red = paint(0x96412f, 'brick')
  const skin: Skin = {
    wall: red, trim: white, joinery: WHITE_WOOD, bay: 3.1, frame: 0.3, bands: true,
    storeys: [
      { y: 0, h: 4.8, sill: 0.1, head: 3.9, w: 2.1, wall: white }, { y: 4.8, h: 3.7, sill: 0.1, head: 2.7, w: 1.4, balcony: 0.7, wall: white },
      { y: 8.5, h: 3.6, sill: 0.1, head: 2.7, w: 1.4, balcony: 0.6 }, { y: 12.1, h: 3.6, sill: 0.1, head: 2.7, w: 1.4, balcony: 0.7, arch: 0.4 },
      { y: 15.7, h: 3.6, sill: 0.1, head: 2.7, w: 1.4, balcony: 0.6 }, { y: 19.3, h: 3.6, sill: 0.1, head: 2.7, w: 1.4, balcony: 0.6, arch: 0.7 },
    ],
    cornice: { h: 0.8, out: 0.9, dentils: true }, flood: flood(WHITE, 0.8, [0, 12.1], 9),
  }
  const top = heightOf(skin), ring = tidy(plan)
  for (const [a, b] of sides(ring)) {
    const length = facade(m, a, b, skin)
    if (length < 5) continue
    const n = Math.max(1, Math.round(length / skin.bay))
    for (let i = 0; i <= n; i += 1) { const u = (i * length) / n; m.pilaster(u, 0.5, 4.8, 12, 0, 0.35, white); m.column(u, 0.42, 12.4, 22.4, 0.24, white, 8, 0) }
    m.balustrade(0.3, length - 0.3, top + 0.75, 1.2, 0.2, white, 3.1, 0.7)
  }
  m.slab(ring, top + 0.5, ROOF)
  // The corner lantern towards the avenue: open columns, a ribbed dome and its spire.
  const corner = ring.reduce((best, p) => (p[0] * -1 + p[1] > best[0] * -1 + best[1] ? p : best))
  const cx = ring.reduce((n, p) => n + p[0], 0) / ring.length, cz = ring.reduce((n, p) => n + p[1], 0) / ring.length
  const at: Point = [corner[0] + (cx - corner[0]) * 0.28, corner[1] + (cz - corner[1]) * 0.28]
  m.at(at, [at[0] + 1, at[1]])
  m.flood = flood(WHITE, 1.0, [0, top + 1], 7)
  m.turned(0, 0, top + 0.6, [[3, 0], [3, 1.6], [3.25, 1.7], [3.25, 2.1], [0, 2.1]], white, 16)
  for (let k = 0; k < 8; k += 1) { const a = (k / 8) * Math.PI * 2; m.column(Math.cos(a) * 2.45, Math.sin(a) * 2.45, top + 2.7, top + 6.7, 0.24, white, 8, 0) }
  m.turned(0, 0, top + 6.7, [[2.9, 0], [3.2, 0.25], [3.2, 0.7], [2.7, 0.8], [2.65, 1.5], [2.3, 2.7], [1.5, 3.8], [0.7, 4.4], [0.62, 5.4], [0.8, 5.5], [0.4, 6.2], [0.08, 6.6], [0.05, 9], [0, 9]], paint(0xcfd2d0, 'plaster'), 16, 0.06)
}
