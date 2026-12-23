/**
 * The old railway station of Zaraíche, on the north-west of the Plaza Circular:
 * the head office of the city's water company. Brick and yellow render under an
 * iron canopy, after the photographs of 2020 (at night) and 2022, over the plan
 * of the cadastre.
 */
import { ZARAICHE } from './dials'
import { GLASS, IRON, type Mason, type Opening, paint, type Point } from './mason'

const YELLOW = paint(0xe9c57c, 'plaster'), BRICK = paint(0x9c6a55, 'brick'), LILAC = paint(0x756b7c, 'plaster'), CREAM = paint(0xf0dca6, 'plaster'), FOOT = paint(0xa08a70, 'ashlar')
const JOINERY = paint(0x262330, 'metal'), SHUTTER = paint(0x4d4f56, 'metal'), ZINC = paint(0x9fa3a8, 'metal'), SHEET = paint(0x54585e, 'metal'), CLAY = paint(0xa05c42, 'tile'), HOLE = paint(0x17110f, 'plaster')
const LAMP = paint(0xffd08a, 'glow'), BLUE = paint(0x1f7fb4, 'plaster'), WHITE = paint(0xf4f6f6, 'glow'), GREY = paint(0x54565c, 'metal')

/** The canopy meets the wall here; the upper storey, its cornice and the parapet end at the next ones. */
const CANOPY = 5.5, CORNICE = 9.45, PARAPET = 11.0
const WARM = [1.0, 0.66, 0.31] as const, COLD = [0.72, 0.86, 1.0] as const

/** Strokes of the capitals it needs, in shares of their height. */
const STROKES: Record<string, readonly (readonly number[])[]> = {
  A: [[0, 0, 0.32, 1, 0.64, 0], [0.12, 0.36, 0.52, 0.36]], C: [[0.56, 0.82, 0.32, 1, 0.08, 0.8, 0, 0.5, 0.08, 0.2, 0.32, 0, 0.56, 0.18]], D: [[0, 0, 0, 1, 0.3, 1, 0.54, 0.76, 0.54, 0.24, 0.3, 0, 0, 0]],
  E: [[0.5, 0, 0, 0, 0, 1, 0.5, 1], [0, 0.52, 0.42, 0.52]], G: [[0.56, 0.82, 0.32, 1, 0.08, 0.8, 0, 0.5, 0.08, 0.2, 0.32, 0, 0.58, 0.16, 0.58, 0.46, 0.34, 0.46]], I: [[0.04, 0, 0.04, 1]],
  M: [[0, 0, 0, 1, 0.36, 0.3, 0.72, 1, 0.72, 0]], R: [[0, 0, 0, 1, 0.34, 1, 0.52, 0.86, 0.52, 0.64, 0.34, 0.5, 0, 0.5], [0.28, 0.5, 0.54, 0]], S: [[0.5, 0.84, 0.28, 1, 0.04, 0.84, 0.06, 0.6, 0.46, 0.42, 0.5, 0.18, 0.26, 0, 0, 0.16]], U: [[0, 1, 0, 0.2, 0.26, 0, 0.52, 0.2, 0.52, 1]],
}
const wide = (word: string): number => [...word].reduce((n, letter) => n + (STROKES[letter] ? Math.max(...STROKES[letter].flatMap((line) => line.filter((_, i) => i % 2 === 0))) : 0.2) + 0.2, -0.2)
/** A bar on the wall between two points of it. */
function stroke(m: Mason, [x0, y0]: Point, [x1, y1]: Point, thick: number, d0: number, d1: number, p: ReturnType<typeof paint>): void {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, a = (-(y1 - y0) / l) * thick * 0.5, b = ((x1 - x0) / l) * thick * 0.5
  m.quad([x0 - a, y0 - b, d1], [x1 - a, y1 - b, d1], [x1 + a, y1 + b, d1], [x0 + a, y0 + b, d1], p)
  if (d1 - d0 < 0.05) return
  m.quad([x0 + a, y0 + b, d1], [x1 + a, y1 + b, d1], [x1 + a, y1 + b, d0], [x0 + a, y0 + b, d0], p)
  m.quad([x0 - a, y0 - b, d0], [x1 - a, y1 - b, d0], [x1 - a, y1 - b, d1], [x0 - a, y0 - b, d1], p)
}
function letters(m: Mason, word: string, u: number, y: number, h: number, d: number, p: ReturnType<typeof paint>): void {
  let x = u - (wide(word) * h) / 2
  for (const letter of word) {
    const lines = STROKES[letter]
    if (!lines) { x += 0.4 * h; continue }
    for (const line of lines) for (let i = 0; i + 3 < line.length; i += 2) stroke(m, [x + line[i]! * h, y + line[i + 1]! * h], [x + line[i + 2]! * h, y + line[i + 3]! * h], h * 0.17, d, d, p)
    x += (Math.max(...lines.flatMap((line) => line.filter((_, i) => i % 2 === 0))) + 0.2) * h
  }
}

/** Lanterns on the piers under the canopy, and lamps along the cornice that wash the upper storey: warm, both, and strongest close by. */
function lit(m: Mason, piers: readonly number[]): void {
  m.flood = { colour: WARM, from: [0], reach: 0.6 }
  m.weather = {
    cell: 1.15,
    at: (u, y, d, [, up]) => {
      let lamp = 0.05
      if (y < CANOPY) for (const pier of piers) lamp += 0.95 * Math.exp(-((u - pier) ** 2) * 1.5 - (y > 3.7 ? (y - 3.7) ** 2 * 1.1 : (3.7 - y) * 0.62))
      else if (y < CORNICE + 0.7) lamp += 0.20 + 0.85 * Math.exp(-(CORNICE - Math.min(y, CORNICE)) * 0.62) + 0.22 * Math.exp(-(y - CANOPY) * 0.9)
      return { light: 0, shade: 0.72 + 0.28 * Math.min(1, y / 1.5), faded: 0, lamp: lamp * (up > 0.5 ? 0.35 : 1) * (d < -0.05 && y < CANOPY ? 0.5 : 1) }
    },
  }
}

interface Run { from: number; to: number; d: number; bays: number; door: number; pane: number }
/** One stretch of wall between two stout pilasters: doors below, arched windows above. */
function stretch(m: Mason, { from, to, d, bays, door, pane }: Run, name = false): void {
  const step = (to - from) / bays, at = Array.from({ length: bays }, (_, i) => from + (i + 0.5) * step), entrance = name ? (bays - 1) / 2 : -1
  lit(m, [from, ...at.map((u) => u + step / 2)])
  const doors = at.map((u, i): Opening => ({ u, y0: 0.12, y1: 3.85, w: door, arch: 0.42, depth: 0.42, back: i === entrance ? GREY : SHUTTER, joinery: JOINERY }))
  m.wall(from, to, 0, 3.42, d, YELLOW, doors.map((o) => ({ ...o, y1: 3.42, arch: 0 })))
  m.wall(from, to, 3.42, 4.45, d, BRICK, doors.map((o) => ({ ...o, y0: 3.42, back: i0(o, entrance, at) ? GREY : GLASS, depth: 0.42, joinery: null })))
  m.panel(from, to, 4.45, CANOPY + 0.1, d, LILAC)
  m.least = 1 // from across the city one tells the walls, their openings and the canopy
  for (const [i, u] of at.entries()) {
    m.arch(u, 3.43, door / 2, 0.42, 0.52, d, d + 0.09, BRICK, 10)
    m.box(u - 0.2, u + 0.2, 3.86, 4.78, d, d + 0.24, CREAM)
    m.box(u - 0.27, u + 0.27, 4.72, 4.86, d, d + 0.28, CREAM)
    // Slats of the rolling shutters.
    m.least = 2
    if (i !== entrance) for (let y = 0.5; y < 3.3; y += 0.36) m.box(u - door / 2 + 0.08, u + door / 2 - 0.08, y, y + 0.05, d - 0.42, d - 0.37, JOINERY)
    m.least = 1
  }
  const piers = [from, ...at.map((u) => u + step / 2)]
  for (const u of piers) {
    const w = (step - door) / 2, l = Math.max(from, u - w), r = Math.min(to, u + w)
    m.box(l, r, 0, 0.62, d, d + 0.11, FOOT)
    m.box(l + 0.02, r - 0.02, 3.3, 3.44, d, d + 0.08, CREAM)
    if (r - l > w * 1.5) lantern(m, u, d)
  }
  // The upper storey.
  m.least = 0
  const windows = at.map((u): Opening => ({ u, y0: 6.3, y1: 8.45, w: pane, arch: 0.3, depth: 0.3, joinery: JOINERY }))
  m.box(from, to, CANOPY, 6.02, d, d + 0.05, BRICK)
  m.wall(from, to, 6.02, 8.02, d, YELLOW, windows.map((o) => ({ ...o, y1: 8.02, arch: 0 })))
  m.wall(from, to, 8.02, CORNICE, d, LILAC, windows.map((o) => ({ ...o, y0: 8.02, y1: 8.45, joinery: null })))
  m.least = 1
  for (const o of windows) {
    const l = o.u - pane / 2, r = o.u + pane / 2
    m.box(l - 0.12, r + 0.12, 6.16, 6.3, d, d + 0.15, CREAM)
    for (const s of [-1, 1]) {
      const u = o.u + s * (pane / 2 + 0.16)
      m.box(u - 0.16, u + 0.16, 6.02, 7.86, d, d + 0.08, BRICK)
      m.box(u - 0.2, u + 0.2, 7.86, 8.04, d, d + 0.13, CREAM)
    }
    m.arch(o.u, 8.15, pane / 2, 0.3, 0.36, d, d + 0.12, BRICK, 8)
    m.box(o.u - 0.12, o.u + 0.12, 8.42, 9.02, d, d + 0.2, CREAM)
  }
  // A checked band of brick between the windows, brackets in pairs, and the cornice they hold.
  for (const u of piers) {
    const w = (step - pane) / 2 - 0.4, l = Math.max(from, u - w), r = Math.min(to, u + w)
    m.box(l, r, 7.78, 7.98, d, d + 0.05, BRICK)
    m.least = 2
    for (let x = l + 0.06; x < r - 0.1; x += 0.24) m.panel(x, x + 0.12, 7.83, 7.93, d + 0.055, HOLE)
    m.least = 1
    for (const s of [-0.3, 0.3]) if (u + s > from && u + s < to) { m.box(u + s - 0.1, u + s + 0.1, 8.72, CORNICE, d, d + 0.3, CREAM); m.box(u + s - 0.07, u + s + 0.07, 8.42, 8.72, d, d + 0.14, CREAM) }
  }
  m.least = 0
}
const i0 = (o: Opening, entrance: number, at: readonly number[]): boolean => at[entrance] === o.u

function lantern(m: Mason, u: number, d: number): void {
  m.box(u - 0.035, u + 0.035, 3.62, 3.68, d, d + 0.3, IRON)
  m.box(u - 0.09, u + 0.09, 3.68, 3.98, d + 0.16, d + 0.34, LAMP)
}

/** Brick from the ground to the parapet, and over it a chimney of a pinnacle, that a cold lamp picks out at night. */
function pilaster(m: Mason, u: number, w: number, d: number, tall: boolean): void {
  lit(m, [u])
  m.box(u - w / 2, u + w / 2, 0, CORNICE, d, d + 0.16, BRICK)
  m.box(u - w / 2 - 0.07, u + w / 2 + 0.07, 0, 0.66, d, d + 0.25, FOOT)
  for (const y of [3.3, 6.1, 8.02]) m.box(u - w / 2 - 0.04, u + w / 2 + 0.04, y, y + 0.14, d, d + 0.21, CREAM)
  if (!tall) return
  m.weather = null
  m.flood = { colour: COLD, from: [PARAPET - 0.4], reach: 2.2 }
  const b = d - 0.62, side = (y0: number, y1: number, out: number, p: typeof BRICK): void => {
    m.box(u - 0.36 - out, u + 0.36 + out, y0, y1, b - out, b + 0.72 + out, p)
    m.quad([u + 0.36 + out, y0, b - out], [u - 0.36 - out, y0, b - out], [u - 0.36 - out, y1, b - out], [u + 0.36 + out, y1, b - out], p)
  }
  side(CORNICE + 0.6, 11.3, 0.03, BRICK); side(11.3, 11.44, 0.10, CREAM); side(11.44, 12.2, 0, BRICK); side(12.2, 12.36, 0.12, CREAM); side(12.36, 12.5, 0.22, CREAM); side(12.5, 12.72, 0.08, CREAM)
}

/** The cornice, and over it the parapet of openwork brick. */
function crown(m: Mason, from: number, to: number, d: number, left: number, right: number): void {
  lit(m, [])
  m.cornice(from - left, to + right, CORNICE, 0.55, 0.5, CREAM, d)
  m.weather = null
  m.flood = { colour: WARM, from: [CORNICE + 0.5], reach: 1.2 }
  const y0 = CORNICE + 0.55
  m.box(from, to, y0, y0 + 0.16, d - 0.24, d, BRICK)
  m.box(from, to, y0 + 0.16, PARAPET - 0.16, d - 0.2, d - 0.04, BRICK)
  m.box(from - left * 0.2, to + right * 0.2, PARAPET - 0.16, PARAPET, d - 0.3, d + 0.09, CREAM)
  m.panel(from, to, y0, PARAPET, d - 0.26, BRICK)
  // Its holes, in quincunx.
  const n = Math.max(2, Math.round((to - from) / 0.36)), step = (to - from) / n
  for (let row = 0; row < 3; row += 1) for (let i = 0; i < n - (row % 2); i += 1) {
    const u = from + (i + 0.5 + (row % 2) * 0.5) * step, y = y0 + 0.32 + row * 0.22
    m.quad([u - 0.12, y, d - 0.035], [u, y - 0.12, d - 0.035], [u + 0.12, y, d - 0.035], [u, y + 0.12, d - 0.035], HOLE)
  }
}

/** The gable of the clock: a low block with its scrolls, a second one between two pinnacles, and the round head over the dial. */
function gable(m: Mason, u: number, d: number): void {
  m.weather = null
  m.flood = { colour: [0.95, 0.92, 0.86], from: [CORNICE + 0.4], reach: 4 }
  const y = CORNICE + 0.55, b = d - 0.55
  const half: Point[] = [[3.8, y], [3.95, y + 0.35], [3.9, y + 0.72], [3.62, y + 0.98], [3.2, y + 1.12], [2.35, y + 1.2], [2.35, y + 2.2], [1.45, y + 2.32], [1.18, y + 2.95], [0.72, y + 3.36], [0, y + 3.5]]
  const outline = [...half.map(([x, h]): Point => [u + x, h]), ...half.slice(0, -1).reverse().map(([x, h]): Point => [u - x, h])]
  m.figure([outline], d + 0.12, BRICK)
  // Its edge, all round, in cream; and its back, that one sees from the air.
  for (let i = 0; i + 1 < outline.length; i += 1) {
    const p = outline[i]!, q = outline[i + 1]!
    stroke(m, p, q, 0.22, b, d + 0.24, CREAM)
    if (q[0] < p[0]) m.quad([p[0], y, b], [q[0], y, b], [q[0], q[1], b], [p[0], p[1], b], BRICK)
  }
  for (const s of [-1, 1]) {
    m.ring(u + s * 3.42, y + 0.56, 0.26, 0.14, d + 0.1, d + 0.24, CREAM)
    m.box(u + s * 2.35 - 0.3, u + s * 2.35 + 0.3, y + 1.2, y + 2.5, b, d + 0.26, BRICK)
    m.box(u + s * 2.35 - 0.42, u + s * 2.35 + 0.42, y + 2.5, y + 2.78, b - 0.08, d + 0.36, CREAM)
    m.box(u + s * 1.62 - 0.17, u + s * 1.62 + 0.17, y + 1.2, y + 2.3, d + 0.1, d + 0.2, LILAC)
  }
  m.box(u - 3.1, u + 3.1, y + 1.12, y + 1.26, d + 0.1, d + 0.24, CREAM)
  m.box(u - 0.3, u + 0.3, y + 3.4, y + 3.8, b, d + 0.28, BRICK)
  m.box(u - 0.46, u + 0.46, y + 3.8, y + 4.1, b - 0.08, d + 0.38, CREAM)
  const { radius } = ZARAICHE
  m.disc(u, ZARAICHE.y, radius + 0.06, d + 0.17, WHITE)
  m.ring(u, ZARAICHE.y, radius + 0.04, 0.16, d + 0.12, d + 0.3, CREAM)
  m.arch(u, ZARAICHE.y, radius + 0.2, radius + 0.2, 0.34, d + 0.12, d + 0.2, BRICK, 12)
}

/** One bay of the canopy: zinc over iron, with its scalloped edge. It leaves the wall at `d0` and ends at `d1`. */
function canopy(m: Mason, u0: number, u1: number, d0: number, d1: number, lift: number, ribs: number): void {
  const high = CANOPY + 0.28 + lift, low = CANOPY - 0.14 + lift
  m.weather = null
  m.flood = { colour: WARM, from: [3.4], reach: 2.4 }
  m.quad([u0, low, d1], [u1, low, d1], [u1, high, d0], [u0, high, d0], ZINC, 0.5, 0.9)
  m.quad([u0, high - 0.07, d0], [u1, high - 0.07, d0], [u1, low - 0.07, d1], [u0, low - 0.07, d1], SHEET, 0.5, 0.8)
  m.box(u0, u1, low - 0.16, low + 0.02, d1 - 0.05, d1 + 0.03, IRON)
  m.panel(u0, u1, low + 0.02, low + 0.14, d1 + 0.03, ZINC)
  m.least = 1
  for (let u = u0 + 0.14; u < u1 - 0.05; u += 0.28) m.quad([u - 0.13, low + 0.14, d1 + 0.03], [u + 0.13, low + 0.14, d1 + 0.03], [u + 0.05, low + 0.27, d1 + 0.03], [u - 0.05, low + 0.27, d1 + 0.03], ZINC)
  for (let i = 0; i <= ribs; i += 1) { const u = u0 + ((u1 - u0) * i) / ribs; m.quad([u - 0.04, low - 0.2, d1], [u + 0.04, low - 0.2, d1], [u + 0.04, high - 0.2, d0], [u - 0.04, high - 0.2, d0], IRON) }
  m.least = 0
}
/** What holds it: an arm that leaves the pier and curls under the sheet. */
function bracket(m: Mason, u: number, d0: number, d1: number): void {
  m.least = 1
  const path: Point[] = [[d0, 3.95], [d0 + 0.3, 4.55], [d0 + (d1 - d0) * 0.35, 5.0], [d0 + (d1 - d0) * 0.75, 5.2]], t = 0.05
  m.box(u - t, u + t, 3.7, CANOPY, d0, d0 + 0.1, IRON)
  for (let i = 0; i + 1 < path.length; i += 1) {
    const [a, y] = path[i]!, [b, z] = path[i + 1]!
    m.quad([u - t, y, a], [u - t, z, b], [u - t, z + 0.14, b], [u - t, y + 0.14, a], IRON)
    m.quad([u + t, y + 0.14, a], [u + t, z + 0.14, b], [u + t, z, b], [u + t, y, a], IRON)
    m.quad([u - t, y, a], [u + t, y, a], [u + t, z, b], [u - t, z, b], IRON)
  }
  m.least = 0
}

export function zaraiche(m: Mason): void {
  const { west, east, back, home, centre } = ZARAICHE, length = m.at(west, east), [c0, c1] = centre, out = 1.6
  // The front: two wings and, a metre and a half before them, the body of the five doors.
  stretch(m, { from: 0.75, to: c0, d: 0, bays: 2, door: 1.35, pane: 1.1 })
  stretch(m, { from: c1, to: length - 0.75, d: 0, bays: 2, door: 1.35, pane: 1.1 })
  stretch(m, { from: c0 + 0.7, to: c1 - 0.7, d: out, bays: 5, door: 1.75, pane: 1.25 }, true)
  for (const u of [0.42, length - 0.42]) pilaster(m, u, 0.84, 0, true)
  for (const u of [c0 + 0.4, c1 - 0.4]) pilaster(m, u, 0.8, out, true)
  for (const [u, s] of [[c0, 1], [c1, -1]] as const) for (const [y0, y1, p] of [[0, 4.45, YELLOW], [4.45, CORNICE, BRICK]] as const) {
    // The cheeks of the body that stands forward.
    if (s > 0) m.quad([u, y0, 0], [u, y0, out], [u, y1, out], [u, y1, 0], p)
    else m.quad([u, y0, out], [u, y0, 0], [u, y1, 0], [u, y1, out], p)
  }
  crown(m, 0.8, c0, 0, 0.8, 0)
  crown(m, c1, length - 0.8, 0, 0, 0.8)
  const middle = (c0 + c1) / 2
  crown(m, c0 + 0.8, middle - 3.7, out, 0.8, 0)
  crown(m, middle + 3.7, c1 - 0.8, out, 0, 0.8)
  crown(m, middle - 3.7, middle + 3.7, out, 0, 0)
  gable(m, middle, out)

  // Whose house it is: on the panel over the door, as it is there, and on the long banner by the first window.
  m.flood = { colour: [1, 1, 1], from: [0], reach: 1 }
  letters(m, 'AGUAS DE MURCIA', middle, 3.12, 0.15, out - 0.33, WHITE)
  const banner = c0 + 0.7 + (c1 - c0 - 1.4) / 5
  m.flood = { colour: [0.9, 0.95, 1.0], from: [CANOPY + 0.3], reach: 9 }
  m.box(banner - 0.72, banner + 0.72, 6.2, 9.4, out + 0.3, out + 0.36, BLUE)
  for (const [i, word] of ['AGUAS', 'DE', 'MURCIA'].entries()) letters(m, word, banner, 8.42 - i * 0.58, 0.29, out + 0.375, WHITE)

  // The canopy goes round three of its sides.
  canopy(m, -3, c0 - 0.6, 0, 3.4, 0, 6)
  canopy(m, c1 + 0.6, length + 3, 0, 3.4, 0, 6)
  canopy(m, c0 - 0.6, c1 + 0.6, 0, out + 3.3, 0.16, 11)
  for (const u of [0.42, 3.4, length - 3.4, length - 0.42]) bracket(m, u, 0.16, 3.2)
  for (let i = 0; i <= 5; i += 1) bracket(m, c0 + 0.7 + ((c1 - c0 - 1.4) * i) / 5, out, out + 3.1)

  // Its two sides, and the back over the platforms.
  for (const [a, b] of [[home, west], [east, back]] as const) {
    const side = m.at(a, b)
    stretch(m, { from: 0.75, to: side - 0.75, d: 0, bays: 3, door: 1.4, pane: 1.1 })
    pilaster(m, 0.42, 0.84, 0, a === home)
    pilaster(m, side - 0.42, 0.84, 0, a !== home)
    crown(m, 0.4, side - 0.4, 0, 0.4, 0.4)
    canopy(m, a === home ? 0 : -3.4, a === home ? side + 3.4 : side, 0, 3, 0, 7)
    for (const u of [0.42, side / 2, side - 0.42]) bracket(m, u, 0.16, 2.8)
  }
  const rear = m.at(back, home)
  lit(m, [])
  m.wall(0, rear, 0, CORNICE, 0, YELLOW, Array.from({ length: 7 }, (_, i): Opening => ({ u: ((i + 0.5) * rear) / 7, y0: 6.3, y1: 8.45, w: 1.1, arch: 0.3, joinery: JOINERY })))
  crown(m, 0.4, rear - 0.4, 0, 0.4, 0.4)

  const { long: away } = ZARAICHE.platforms, deep = Math.hypot(back[0] - east[0], back[1] - east[1]), dx = (back[0] - east[0]) / deep, dz = (back[1] - east[1]) / deep
  platform(m, [home[0] + dx * away, home[1] + dz * away], [home[0], home[1]])
  platform(m, [back[0], back[1]], [back[0] + dx * away, back[1] + dz * away])

  // The roof one walks on, of clay tile, and the skylight along it.
  m.weather = null
  m.flood = { colour: [0, 0, 0], from: [0], reach: 1 }
  m.at(west, east)
  const roof = CORNICE + 0.62
  m.slab([west, east, back, home], roof, CLAY)
  m.at(ZARAICHE.lantern[0], ZARAICHE.lantern[1])
  const long = Math.hypot(ZARAICHE.lantern[1][0] - ZARAICHE.lantern[0][0], ZARAICHE.lantern[1][1] - ZARAICHE.lantern[0][1])
  m.box(0, long, roof, roof + 1.5, -3.7, 0, YELLOW)
  m.quad([long, roof, -3.7], [0, roof, -3.7], [0, roof + 1.5, -3.7], [long, roof + 1.5, -3.7], YELLOW)
  for (let i = 0; i < 6; i += 1) m.panel(0.7 + (i * long) / 6, 0.7 + (i * long) / 6 + 1.2, roof + 0.45, roof + 1.15, 0.02, GLASS)
}

const CONCRETE = paint(0xa39c8e, 'ashlar'), RIB = paint(0xcfc8b8, 'plaster'), RENDER = paint(0xe0c792, 'plaster')

/** One of the two covered platforms behind the head: `a` to `b` as seen from its street, blind on that side and open to the yard on the other. */
function platform(m: Mason, a: Point, b: Point): void {
  const { long, wide } = ZARAICHE.platforms, top = 4.45, bays = 16, step = long / bays
  m.at(a, b)
  m.weather = null
  m.flood = { colour: WARM, from: [0], reach: 0.6 }
  m.panel(0, long, 0, top + 0.3, 0, RENDER)
  m.box(0, long, 0, 0.55, 0, 0.1, FOOT)
  m.box(0, long, top + 0.3, top + 0.46, -0.3, 0.16, RIB)
  m.box(0, 0.35, 0, top + 0.46, -wide, 0.02, RENDER)
  m.box(long - 0.35, long, 0, top + 0.46, -wide, 0.02, RENDER)
  // The slab, its joints standing proud, and the gutter down the middle.
  m.quad([0, top, 0], [long, top, 0], [long, top, -wide], [0, top, -wide], CONCRETE)
  for (let i = 1; i < bays; i += 1) m.box(i * step - 0.14, i * step + 0.14, top, top + 0.2, -wide, 0, RIB)
  for (let i = 0; i <= bays; i += 1) m.box(Math.max(0, i * step - 0.22), Math.min(long, i * step + 0.22), 0.55, top + 0.3, 0, 0.09, BRICK)
  m.box(0, long, top, top + 0.12, -wide * 0.5 - 0.09, -wide * 0.5 + 0.09, RIB)
  // From the yard: a deep edge beam on posts, and lamps under it on the wall behind.
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), sx = ((b[1] - a[1]) / l) * wide, sz = (-(b[0] - a[0]) / l) * wide
  m.at([b[0] + sx, b[1] + sz], [a[0] + sx, a[1] + sz])
  m.box(0, long, top - 0.45, top + 0.26, -0.3, 0, RIB)
  m.weather = { cell: 1.6, at: (u, y) => ({ light: 0, shade: 0.8, faded: 0, lamp: 0.07 + 0.62 * Math.exp(-(top - y) * 0.5) * (0.45 + 0.55 * Math.cos((u / step) * Math.PI) ** 2) }) }
  m.panel(0.3, long - 0.3, 0, top - 0.4, 0.2 - wide, RENDER)
  m.box(0.3, long - 0.3, 0, 0.42, 0.2 - wide, -0.7, FOOT)
  m.weather = null
  m.flood = { colour: WARM, from: [3], reach: 3 }
  for (let i = 0; i <= bays; i += 1) { const u = Math.max(0.5, Math.min(long - 0.5, i * step)); m.box(u - 0.13, u + 0.13, 0, top - 0.45, -0.62, -0.36, IRON) }
  m.least = 1
  for (let i = 0; i < bays; i += 1) m.box((i + 0.5) * step - 0.5, (i + 0.5) * step + 0.5, top - 0.62, top - 0.52, -1.2, -1.0, LAMP)
  m.least = 0
}
