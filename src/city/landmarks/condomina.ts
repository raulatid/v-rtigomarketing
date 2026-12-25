/**
 * The old football ground of La Condomina, beside the bullring, from the aerial
 * photograph and its pictures: the great stand to the west, on white concrete,
 * its roof reaching out over two tiers of blue seats from a rust-red truss; low
 * open terraces on the other three sides, and the canvas slope to the south.
 * Its own canvases carry the names of others: here they are plain.
 */
import { type Flood, GLASS, type Mason, paint, type Paint, type Point, RAIL } from './mason'
import { halfway } from './publicKit'

type Local = readonly [number, number, number]

/** The grass: its four corners, and which way it runs. Metres, on the ground. */
const NW: Point = [572.3, -251.7], NE: Point = [638.3, -275], SE: Point = [677.3, -176.7], SW: Point = [614.3, -150.7]
/** The wall round the plot, from the street's corner. */
const PLOT: readonly Point[] = [
  [540.2, -257.7], [549.1, -260.6], [567.4, -272.8], [608.8, -293.4], [646.5, -300.1], [695.8, -196.4], [707.5, -165.8], [599.3, -123.6], [589.9, -142.6], [570.2, -188.3],
]

const CONCRETE = paint(0xd9d7d0, 'plaster'), STEP = paint(0xb9b7b0, 'plaster'), WALL = paint(0xd6d1c6, 'plaster'), DOOR = paint(0x1d2f55, 'plaster')
const BLUE = paint(0x24427f, 'plaster'), CANVAS = paint(0x1b2f5e, 'plaster'), YELLOW = paint(0xc99b2e, 'plaster'), WHITE = paint(0xc9ccd2, 'plaster')
const RUST = paint(0x8a4630, 'plaster'), SHEET = paint(0x8d8676, 'plaster'), UNDER = paint(0x5d3a2e, 'plaster'), DARK = paint(0x15171c, 'plaster')
const TURF = [paint(0x38482a, 'plaster'), paint(0x485a34, 'plaster')] as const, LINE = paint(0xf4f6f2, 'plaster'), TRACK = paint(0x6d6a63, 'plaster')
const LAMP = paint(0xe8f0ff, 'glow')

const NIGHT: Flood = { colour: [0, 0, 0], from: [0], reach: 1 }
/** What the lamps on the roof's edge leave: white, stronger on the great stand and on the grass before it. */
const MATCH: Flood = { colour: [0.95, 1.02, 1.14], from: [0], reach: 13 }, FAR: Flood = { colour: [0.7, 0.76, 0.86], from: [0], reach: 9 }
const STREET: Flood = { colour: [0.62, 0.5, 0.34], from: [0], reach: 7 }

/** Level, and yet it takes the lamps and keeps the snow off, or in patches. */
const SHELTERED: Local = [0, 0.42, 0.907], TRODDEN: Local = [0, 0.56, 0.83]
const flat = (m: Mason, u0: number, u1: number, y: number, d0: number, d1: number, p: Paint, n: Local, tone = 0.5): void =>
  m.quad([u0, y, d1], [u1, y, d1], [u1, y, d0], [u0, y, d0], p, tone, 1, [n, n, n, n])

export function condomina(m: Mason): void {
  grass(m)
  greatStand(m, m.at(SW, NW))
  terrace(m, m.at(NE, SE), { rows: 13, tread: 0.95, rise: 0.42, foot: 1.1, block: 6.4 })
  bleachers(m, m.at(NW, NE))
  canvasSlope(m, m.at(SE, SW))
  corner(m, NE, -1.91, -0.378, 11, true)
  corner(m, SE, -0.378, 1.18, 8, false)
  wallRound(m)
}

/** Mown in stripes, with its lines: seen from the pitch's west side, `d` runs away from the great stand. */
function grass(m: Mason): void {
  const length = m.at(SW, NW), wide = 67
  m.flood = MATCH
  // The two ends are not quite square to the sides; the track under them hides it.
  flat(m, -3, length + 3, 0.1, -2, wide + 6, TRACK, TRODDEN)
  const stripes = 18, w = length / stripes
  for (let i = 0; i < stripes; i += 1) for (const [a, b] of [[0, wide / 2], [wide / 2, wide]] as const) flat(m, i * w, (i + 1) * w, 0.16, a, b, TURF[i % 2]!, TRODDEN)
  const Y = 0.2, t = 0.16, e = 1.6, L = length - e, D = wide - e, mid = length / 2, across = wide / 2
  const along = (u0: number, u1: number, d: number): void => flat(m, u0, u1, Y, d - t / 2, d + t / 2, LINE, SHELTERED)
  const over = (u: number, d0: number, d1: number): void => flat(m, u - t / 2, u + t / 2, Y, d0, d1, LINE, SHELTERED)
  for (const d of [e, D]) along(e, L, d)
  for (const u of [e, mid, L]) over(u, e, D)
  for (const [end, way] of [[e, 1], [L, -1]] as const) {
    for (const [half, deep] of [[20.16, 16.5], [9.16, 5.5]] as const) {
      const far = end + way * deep
      over(far, across - half, across + half)
      for (const d of [across - half, across + half]) along(Math.min(end, far), Math.max(end, far), d)
    }
    goal(m, end, way, across)
  }
  for (let i = 0; i < 40; i += 1) {
    const at = (k: number, r: number): Local => { const a = (k / 40) * Math.PI * 2; return [mid + Math.cos(a) * r, Y, across + Math.sin(a) * r] }
    m.quad(at(i, 9.15 - t / 2), at(i + 1, 9.15 - t / 2), at(i + 1, 9.15 + t / 2), at(i, 9.15 + t / 2), LINE, 0.5, 1, [SHELTERED, SHELTERED, SHELTERED, SHELTERED])
  }
}

function goal(m: Mason, end: number, way: number, across: number): void {
  const back = end - way * 1.9, [a, b] = [across - 3.66, across + 3.66]
  for (const d of [a, b]) m.box(end - 0.06, end + 0.06, 0.16, 2.6, d - 0.06, d + 0.06, LINE)
  m.box(end - 0.06, end + 0.06, 2.48, 2.6, a, b, LINE)
  const net: Paint = { rgb: LINE.rgb, kind: RAIL.kind }
  m.quad([back, 0.16, a], [back, 0.16, b], [end, 2.5, b], [end, 2.5, a], net)
  m.quad([back, 0.16, b], [back, 0.16, a], [end, 2.5, a], [end, 2.5, b], net)
}

/** Rows of folding seats on concrete steps, in blocks with an aisle between them. `d` is where the front row's step begins. */
function rows(m: Mason, u0: number, u1: number, d: number, y: number, n: number, tread: number, rise: number, block: number, tint: (b: number, r: number) => Paint, roofed: boolean): void {
  const blocks = Math.max(1, Math.round((u1 - u0) / block)), w = (u1 - u0) / blocks, aisle = 0.55
  for (let r = 0; r < n; r += 1) {
    const front = d - r * tread, level = y + r * rise
    m.panel(u0, u1, level - rise, level, front, STEP)
    // A step in the open is white with snow; under the roof it stays concrete.
    if (roofed) flat(m, u0, u1, level, front - tread, front, STEP, SHELTERED)
    else m.quad([u0, level, front], [u1, level, front], [u1, level, front - tread], [u0, level, front - tread], STEP)
    for (let b = 0; b < blocks; b += 1) {
      const a = u0 + b * w + aisle, z = u0 + (b + 1) * w - aisle, seat = front - tread * 0.42, p = tint(b, r)
      m.panel(a, z, level + 0.12, level + 0.62, seat - 0.1, p)
      m.quad([a, level + 0.42, seat + 0.3], [z, level + 0.42, seat + 0.3], [z, level + 0.4, seat - 0.1], [a, level + 0.4, seat - 0.1], p, 0.5, 1, roofed ? [SHELTERED, SHELTERED, SHELTERED, SHELTERED] : undefined)
    }
  }
}

function greatStand(m: Mason, length: number): void {
  const u0 = -1, u1 = length + 0.5, back = -23.4, front = -1.6, eaves = 18.4, rear = 16.2, bay = 5.37
  m.flood = MATCH
  // The lower tier, the passage behind it with its yellow line, and the upper one.
  m.panel(u0, u1, 0, 1.25, front, BLUE)
  rows(m, u0, u1, front, 1.35, 10, 0.86, 0.36, 6.7, (b, r) => (r === 0 || (b % 4 === 2 && r > 3 && r < 7) ? YELLOW : BLUE), true)
  const lower = 1.35 + 9 * 0.36, ledge = front - 10 * 0.86
  m.panel(u0, u1, lower, lower + 0.9, ledge, DARK)
  m.box(u0, u1, lower + 0.9, lower + 2.1, ledge - 0.3, ledge + 0.5, CANVAS)
  m.box(u0, u1, lower + 1.95, lower + 2.12, ledge + 0.5, ledge + 0.56, YELLOW)
  rows(m, u0, u1, ledge - 0.4, lower + 2.4, 13, 0.82, 0.46, 6.7, (b, r) => (b % 4 === 0 && r > 4 && r < 9 ? WHITE : BLUE), true)
  const top = lower + 2.4 + 12 * 0.46, tail = ledge - 0.4 - 13 * 0.82
  m.panel(u0, u1, top, top + 2.2, tail, CONCRETE)

  // The roof: sheets falling to the back, a deep blue edge to the pitch, its lamps, and the truss under it.
  const over = front + 1.4, slope = (d: number): number => rear + ((d - back) / (over - back)) * (eaves - rear)
  const sky: Local = [0, 0.99, -0.1]
  m.quad([u0 - 1, eaves, over], [u1 + 1, eaves, over], [u1 + 1, rear, back - 1], [u0 - 1, rear, back - 1], SHEET, 0.5, 1, [sky, sky, sky, sky])
  m.quad([u0 - 1, rear - 0.25, back - 1], [u1 + 1, rear - 0.25, back - 1], [u1 + 1, eaves - 0.25, over], [u0 - 1, eaves - 0.25, over], UNDER, 0.5, 0.75)
  m.back(u0 - 1, u1 + 1, rear - 0.25, rear, back - 1, SHEET)
  m.box(u0 - 1, u1 + 1, eaves - 2.1, eaves + 0.1, over - 0.15, over, CANVAS)
  m.panel(u0 - 1, u1 + 1, eaves - 2.1, eaves - 1.9, over + 0.03, YELLOW)
  for (const u of [u0 - 1, u1 + 1]) {
    const facing = u > 0 ? [over, back - 1] as const : [back - 1, over] as const
    m.quad([u, slope(facing[0]) - 0.9, facing[0]], [u, slope(facing[1]) - 0.9, facing[1]], [u, slope(facing[1]) + 0.05, facing[1]], [u, slope(facing[0]) + 0.05, facing[0]], RUST)
  }
  const n = Math.round((u1 - u0) / bay), step = (u1 - u0) / n
  for (let i = 0; i <= n; i += 1) {
    const u = u0 + i * step
    halfway(m, () => truss(m, u, over - 0.2, tail, slope))
    if (i < n) for (let k = 0; k < 2; k += 1) lampRow(m, u + step * (0.3 + 0.4 * k), eaves - 2.35, over - 0.1)
  }

  behind(m, length, { u0, u1, back, rear, top, tail })
}

const lampRow = (m: Mason, u: number, y: number, d: number): void => m.box(u - 0.55, u + 0.55, y, y + 0.22, d - 0.1, d + 0.12, LAMP)

/** A beam that thins out towards the pitch: two chords and what goes to and fro between them. */
function truss(m: Mason, u: number, d1: number, d0: number, slope: (d: number) => number): void {
  const low = (d: number): number => slope(d) - 0.35 - 2.9 * ((d1 - d) / (d1 - d0)) ** 0.8, t = 0.12
  const bar = (a: readonly [number, number], b: readonly [number, number]): void => {
    // Both faces of the bar, and its underside, which is the one the lamps find.
    m.quad([u - t, a[1] - t, a[0]], [u - t, b[1] - t, b[0]], [u - t, b[1] + t, b[0]], [u - t, a[1] + t, a[0]], RUST)
    m.quad([u + t, b[1] - t, b[0]], [u + t, a[1] - t, a[0]], [u + t, a[1] + t, a[0]], [u + t, b[1] + t, b[0]], RUST)
    m.quad([u - t, a[1] - t, a[0]], [u + t, a[1] - t, a[0]], [u + t, b[1] - t, b[0]], [u - t, b[1] - t, b[0]], RUST)
  }
  const n = 7, at = (i: number): number => d0 + ((d1 - d0) * i) / n
  for (let i = 0; i < n; i += 1) {
    bar([at(i), low(at(i))], [at(i + 1), low(at(i + 1))])
    bar([at(i), low(at(i))], [at(i + 0.5), slope(at(i + 0.5)) - 0.3])
    bar([at(i + 0.5), slope(at(i + 0.5)) - 0.3], [at(i + 1), low(at(i + 1))])
  }
}

/** To the car park: white frames, the doors between them, the great canvas over them and the truss above it. */
function behind(m: Mason, length: number, s: { u0: number; u1: number; back: number; rear: number; top: number; tail: number }): void {
  // The wall is seen from the other side, so left and right change hands.
  const way: Point = [(NW[0] - SW[0]) / length, (NW[1] - SW[1]) / length]
  const spot = (u: number, d: number): Point => [SW[0] + way[0] * u - way[1] * d, SW[1] + way[1] * u + way[0] * d]
  const wide = m.at(spot(s.u1, s.tail), spot(s.u0, s.tail)), deep = s.tail - s.back
  m.flood = STREET
  m.panel(0, wide, 0, s.top + 2.2, 0, CONCRETE, 0.5, 0.8)
  const n = Math.round(wide / 5.37), bay = wide / n
  for (let i = 0; i <= n; i += 1) {
    const u = i * bay
    // Each frame leans out as it goes up, as the stand it carries does.
    m.box(u - 0.3, u + 0.3, 0, 7.4, 0, deep * 0.55, CONCRETE)
    m.quad([u - 0.3, 7.4, deep * 0.55], [u + 0.3, 7.4, deep * 0.55], [u + 0.3, s.rear - 0.4, deep], [u - 0.3, s.rear - 0.4, deep], CONCRETE)
    m.quad([u - 0.3, 7.4, 0], [u - 0.3, 7.4, deep * 0.55], [u - 0.3, s.rear - 0.4, deep], [u - 0.3, s.rear - 0.4, 0], CONCRETE)
    m.quad([u + 0.3, 7.4, deep * 0.55], [u + 0.3, 7.4, 0], [u + 0.3, s.rear - 0.4, 0], [u + 0.3, s.rear - 0.4, deep], CONCRETE)
    if (i === n) break
    const l = u + 0.3, r = u + bay - 0.3
    m.panel(l + 0.5, r - 0.5, 0, 3, 0.06, i % 3 === 1 ? DOOR : DARK)
    m.box(l, r, 3.3, 3.75, 0, 0.5, CONCRETE)
    m.panel(l + 0.35, r - 0.35, 4.5, 6.3, 0.05, GLASS, m.random())
    m.box(l, r, 6.9, 7.4, 0, deep * 0.55, CONCRETE)
  }
  m.box(bay * 4, wide - bay * 4, 8.6, 14.4, deep - 0.2, deep + 0.15, CANVAS)
  m.box(bay * 4, wide - bay * 4, 8.6, 8.85, deep + 0.15, deep + 0.2, YELLOW)
  // The edge of the roof is a truss of its own.
  for (const y of [s.rear - 1.7, s.rear - 0.35]) m.box(-1, wide + 1, y, y + 0.22, deep + 0.3, deep + 0.55, RUST)
  for (let i = 0; i < n * 2; i += 1) {
    const a = (i * bay) / 2, b = a + bay / 2, [p, q] = i % 2 ? [s.rear - 0.35, s.rear - 1.6] : [s.rear - 1.6, s.rear - 0.35]
    m.quad([a, p, deep + 0.45], [b, q, deep + 0.45], [b, q + 0.18, deep + 0.45], [a, p + 0.18, deep + 0.45], RUST)
  }
  // The stairs at both ends, three flights to and fro in the open.
  for (const [u, side] of [[-0.6, -1], [wide + 0.6, 1]] as const) stairs(m, u, side, deep)
}

function stairs(m: Mason, u: number, side: number, deep: number): void {
  const w = 5.2, lo = Math.min(u, u + side * w), hi = Math.max(u, u + side * w)
  for (let k = 0; k < 3; k += 1) {
    const y = 0.4 + k * 3.3, half = (lo + hi) / 2, up = k % 2 === 0
    const [a, b] = up ? [y, y + 3.3] : [y + 3.3, y]
    // Two solid parapets with the slope of the flight, and the landing.
    for (const d of [deep * 0.95, deep * 0.45]) {
      m.quad([lo, a, d], [hi, b, d], [hi, b + 1.15, d], [lo, a + 1.15, d], CONCRETE)
      m.quad([hi, b, d - 0.18], [lo, a, d - 0.18], [lo, a + 1.15, d - 0.18], [hi, b + 1.15, d - 0.18], CONCRETE)
      m.quad([lo, a + 1.15, d], [hi, b + 1.15, d], [hi, b + 1.15, d - 0.18], [lo, a + 1.15, d - 0.18], CONCRETE)
    }
    m.quad([lo, a, deep * 0.95], [hi, b, deep * 0.95], [hi, b, deep * 0.45], [lo, a, deep * 0.45], STEP)
    m.quad([hi, b - 0.25, deep * 0.95], [lo, a - 0.25, deep * 0.95], [lo, a - 0.25, deep * 0.45], [hi, b - 0.25, deep * 0.45], STEP, 0.5, 0.6)
    m.box(half - 0.25, half + 0.25, 0, y + 1.6, deep * 0.6, deep * 0.8, CONCRETE)
  }
}

interface Rake { rows: number; tread: number; rise: number; foot: number; block: number }

/** Open steps along the east side, their seats in blue, white and yellow. */
function terrace(m: Mason, length: number, k: Rake): void {
  m.flood = FAR
  const front = -2.6, u0 = 0.3, u1 = length - 0.3, end = front - k.rows * k.tread, top = k.foot + (k.rows - 1) * k.rise
  m.panel(u0, u1, 0, k.foot - k.rise, front, BLUE)
  rows(m, u0, u1, front, k.foot, k.rows, k.tread, k.rise, k.block, (b, r) => (b % 5 === 1 && r > 2 && r < 10 ? YELLOW : b % 5 === 3 && r > 2 && r < 10 ? WHITE : BLUE), false)
  m.box(u0, u1, top, top + 1.5, end - 0.25, end, CANVAS)
  const saved = m.flood
  m.flood = NIGHT
  // Its back, to the school's yards.
  m.quad([u1, 0, end - 0.25], [u0, 0, end - 0.25], [u0, top + 1.5, end - 0.25], [u1, top + 1.5, end - 0.25], WALL)
  m.flood = saved
}

/** Seats bought by the lorry-load on the north side: four stands of their own, each a little further back. */
function bleachers(m: Mason, length: number): void {
  m.flood = FAR
  const n = 4, w = (length - 10) / n
  for (let i = 0; i < n; i += 1) {
    const u0 = 3 + i * w, u1 = u0 + w - 0.9, d = -3 - i * 0.7, top = 0.9 + 8 * 0.42
    m.panel(u0, u1, 0, 0.5, d, BLUE)
    rows(m, u0, u1, d, 0.9, 9, 0.8, 0.42, w / 2, (_, r) => (r % 5 === 2 ? WHITE : BLUE), false)
    m.quad([u1, 0, d - 7.4], [u0, 0, d - 7.4], [u0, top + 1.1, d - 7.4], [u1, top + 1.1, d - 7.4], BLUE)
    m.panel(u0, u1, top, top + 1.1, d - 7.3, BLUE)
  }
}

/** Nobody sits to the south: a slope under a blue canvas, in three lengths. */
function canvasSlope(m: Mason, length: number): void {
  m.flood = FAR
  const u0 = 5, w = (length - 14) / 3
  for (let i = 0; i < 3; i += 1) {
    const a = u0 + i * w, b = a + w - 0.7, lean: Local = [0, 0.3, 0.954]
    m.quad([a, 0.6, -3.2], [b, 0.6, -3.2], [b, 5.4, -10.5], [a, 5.4, -10.5], CANVAS, 0.5, 1, [lean, lean, lean, lean])
    m.quad([a, 1.4, -4.3], [b, 1.4, -4.3], [b, 1.75, -4.85], [a, 1.75, -4.85], YELLOW, 0.5, 1, [lean, lean, lean, lean])
    m.quad([b, 0, -10.5], [a, 0, -10.5], [a, 5.4, -10.5], [b, 5.4, -10.5], WALL)
  }
}

/** The steps going round a corner of the pitch, from one bearing to another (from east to south). */
function corner(m: Mason, at: Point, from: number, to: number, count: number, seats: boolean): void {
  m.flood = FAR
  const sides = 9, r0 = 3.4, tread = 0.95, rise = 0.42
  for (let i = 0; i < sides; i += 1) {
    const mid = from + ((to - from) * (i + 0.5)) / sides, half = Math.abs(to - from) / sides / 2
    const cos = Math.cos(mid), sin = Math.sin(mid), foot: Point = [at[0] + cos * 40, at[1] + sin * 40]
    // `d` looks to the corner of the pitch.
    m.at(foot, [foot[0] - sin, foot[1] + cos])
    const edge = (r: number): number => r * Math.sin(half), d = (r: number): number => 40 - r * Math.cos(half)
    for (let k = 0; k < count; k += 1) {
      const r = r0 + k * tread, y = 1.1 + k * rise, a = edge(r), b = edge(r + tread)
      m.panel(-a, a, y - rise, y, d(r), STEP)
      m.quad([-a, y, d(r)], [a, y, d(r)], [b, y, d(r + tread)], [-b, y, d(r + tread)], STEP)
      if (seats) m.panel(-b + 0.05, b - 0.05, y + 0.12, y + 0.62, d(r + tread * 0.6), i % 3 === 1 ? WHITE : BLUE)
    }
    const r = r0 + count * tread, y = 1.1 + (count - 1) * rise, e = edge(r)
    m.panel(-e, e, y, y + 1.5, d(r), seats ? CANVAS : CONCRETE)
    m.quad([e, 0, d(r) - 0.2], [-e, 0, d(r) - 0.2], [-e, y + 1.5, d(r) - 0.2], [e, y + 1.5, d(r) - 0.2], WALL)
    m.panel(-edge(r0), edge(r0), 0, 1.1 - rise, d(r0), seats ? BLUE : CONCRETE)
  }
}

function wallRound(m: Mason): void {
  PLOT.forEach((a, i) => {
    // To the west the great stand itself is the wall.
    if (i > 7) return
    const b = PLOT[(i + 1) % PLOT.length]!, length = m.at(b, a), high = 3, n = Math.max(1, Math.round(length / 4.5)), step = length / n
    // Going round from the west by the north, the street is on the left of each side: seen from there it runs the other way.
    m.flood = STREET
    m.panel(0, length, 0, high, 0.12, WALL)
    m.quad([length, 0, -0.12], [0, 0, -0.12], [0, high, -0.12], [length, high, -0.12], WALL)
    m.quad([0, high, 0.12], [length, high, 0.12], [length, high, -0.12], [0, high, -0.12], WALL)
    for (let k = 0; k <= n; k += 1) m.box(Math.max(0, k * step - 0.2), Math.min(length, k * step + 0.2), 0, high + 0.15, 0.12, 0.26, CONCRETE)
    if (i === 0 || i === 7) m.panel(length / 2 - 2.6, length / 2 + 2.6, 0, 2.7, 0.3, DOOR)
  })
}
