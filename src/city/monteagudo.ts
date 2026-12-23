/**
 * Monteagudo: a rock that comes straight up out of the flat vega, the rammed earth castle of the kings of Murcia round
 * its crown in two tiers, and on top, since 1951, the Christ with his arms open. Rock from the national elevation model
 * up to where its filter shaves the crag off, and from photographs over that; walls from the aerial photograph.
 *
 * Built once in metres of its own (x east, z south, y over the vega, the Christ at the origin), with its floodlights
 * already on it, and drawn where it stands: the only thing out there that needs to hide parts of itself.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import type { Shared } from './materials'
import { seeded } from './shape'

/** Metres east and south of the cathedral's tower. */
const PLACE = { x: 2697, z: -4032 }
/**
 * Times its real size, standing on the same spot. As it is, the Christ would be two pixels of a laptop: whoever looks at
 * Monteagudo from Murcia sees nothing else out there, and remembers it as big as this.
 */
const SCALE = 2.2
/** From the rock to the cathedral the needle says 213.8. Murcia keeps seeing the face it knows, wherever PLACE puts it. */
const TURN = Math.atan2(-PLACE.x, PLACE.z) - (213.8 * Math.PI) / 180
/** Where the Christ looks: south, a little towards the city. The plinth and the wall under it are square to him. */
const FACING = (194 * Math.PI) / 180
/** Metres from the eye: farther than any house, nearer than where the rest of the horizon is drawn. */
const PAST = 3620

type Vec = readonly [number, number, number]
const ROCK = 0, EARTH = 1, BRICK = 2, CONCRETE = 3, STATUE = 4, HOUSE = 5, LAMP = 6, IRON = 7

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, t: number): number => a + (b - a) * t
const bell = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2))

const cell = (x: number, y: number, z: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 873357470)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k)
  const near = mix(mix(cell(i, j, k), cell(i + 1, j, k), u), mix(cell(i, j + 1, k), cell(i + 1, j + 1, k), u), v), l = k + 1
  return mix(near, mix(mix(cell(i, j, l), cell(i + 1, j, l), u), mix(cell(i, j + 1, l), cell(i + 1, j + 1, l), u), v), w)
}

// --- The rock ---------------------------------------------------------------------------------
const LEVELS = [104, 96, 88, 80, 70, 62, 55, 45, 35, 25, 16, 8, 0] as const
/** How far from the Christ the ground goes under each level, every 15 degrees from the north. */
const REACH: readonly (readonly number[])[] = [
  [18, 21, 25, 41, 51, 70, 84, 104, 122, 150, 178, 205, 235], [19, 22, 26, 43, 53, 70, 82, 102, 120, 141, 166, 200, 228],
  [21, 24, 30, 46, 57, 69, 82, 103, 121, 144, 168, 200, 228], [25, 28, 37, 53, 62, 72, 82, 101, 118, 144, 172, 193, 225],
  [27, 30, 40, 58, 69, 77, 83, 93, 112, 138, 168, 190, 220], [26, 29, 36, 51, 64, 73, 78, 84, 96, 120, 146, 178, 215],
  [25, 28, 32, 39, 51, 64, 69, 74, 81, 98, 126, 160, 210], [20, 24, 28, 33, 42, 53, 60, 65, 74, 96, 124, 156, 203],
  [14, 19, 24, 29, 34, 39, 46, 59, 78, 100, 121, 147, 190], [12, 16, 21, 25, 29, 33, 39, 51, 73, 89, 124, 145, 183],
  [11, 13, 18, 22, 25, 28, 34, 47, 66, 87, 107, 136, 178], [10, 12, 16, 20, 23, 26, 32, 45, 64, 82, 116, 140, 190],
  [10, 12, 15, 19, 22, 25, 31, 45, 65, 85, 120, 152, 200], [10, 12, 16, 20, 23, 26, 32, 47, 68, 85, 124, 152, 200],
  [12, 14, 18, 22, 26, 30, 36, 51, 74, 97, 123, 155, 188], [15, 18, 22, 27, 32, 37, 43, 58, 79, 102, 127, 159, 193],
  [20, 23, 26, 30, 37, 47, 58, 69, 84, 112, 132, 164, 201], [25, 28, 30, 34, 43, 59, 72, 80, 93, 118, 148, 178, 220],
  [26, 29, 31, 35, 47, 66, 80, 86, 98, 126, 158, 188, 235], [26, 29, 31, 36, 48, 67, 82, 89, 104, 132, 164, 196, 235],
  [25, 28, 31, 37, 48, 61, 78, 91, 111, 140, 172, 202, 235], [22, 25, 31, 41, 53, 64, 75, 94, 117, 146, 178, 205, 235],
  [20, 23, 29, 43, 57, 68, 79, 99, 121, 148, 180, 205, 235], [18, 21, 25, 41, 52, 70, 84, 105, 130, 158, 184, 208, 236],
]
/** Reach of a level (a whole one or between two) on a bearing in degrees. */
function reach(bearing: number, level: number): number {
  const a = (((bearing % 360) + 360) % 360) / 15, i = Math.floor(a), t = smooth(0, 1, a - i), row = Math.min(11, Math.floor(level)), s = level - row
  const p = REACH[i % 24]!, q = REACH[(i + 1) % 24]!
  return mix(mix(p[row]!, q[row]!, t), mix(p[row + 1]!, q[row + 1]!, t), s)
}
const heightOf = (level: number): number => { const i = Math.min(11, Math.floor(level)); return mix(LEVELS[i]!, LEVELS[i + 1]!, level - i) }
/** Height of the ground at a point. */
function groundAt(x: number, z: number): number {
  const bearing = (Math.atan2(x, -z) * 180) / Math.PI, far = Math.hypot(x, z)
  for (let level = 0; level < 12; level += 0.25) if (reach(bearing, level + 0.25) >= far) return heightOf(level + 0.25)
  return 0
}

// --- The light ----------------------------------------------------------------------------------
interface Flood { at: Vec; far: number; power: number }
const AMBER: Vec = [1, 0.47, 0.13], PEARL: Vec = [1, 0.81, 0.53]
/** How much of them each thing gets, in the order of its names. */
const GAIN = [0.5, 0.32, 0.46, 0.42, 0.56, 0, 0, 0.4] as const
/** From the plinth's own axes to the map's. */
const square = (x: number, z: number): readonly [number, number] => [-x * Math.cos(FACING) + z * Math.sin(FACING), -x * Math.sin(FACING) - z * Math.cos(FACING)]

function floods(): { amber: Flood[]; pearl: Flood[] } {
  const amber: Flood[] = [], pearl: Flood[] = []
  // From the road that goes round it, up the cliffs; and closer, from the foot of the crag.
  const rock = (bearing: number, out: number, over: number, far: number, power: number): void => {
    const a = (bearing * Math.PI) / 180, x = Math.sin(a) * out, z = -Math.cos(a) * out
    amber.push({ at: [x, groundAt(x, z) + over, z], far, power })
  }
  for (const [bearing, out, power] of [[168, 60, 2.2], [192, 62, 2.6], [214, 66, 2.6], [236, 72, 2.6], [258, 82, 2.4], [284, 88, 1.6]] as const) rock(bearing, out, 3, 40, power)
  for (const [bearing, out, power] of [[178, 36, 1.5], [204, 38, 1.8], [228, 46, 1.8], [250, 58, 1.8], [122, 48, 1.2]] as const) rock(bearing, out, 2, 17, power)
  // Under each tier of towers.
  for (const [x, z, y] of [[-14, -30, 84], [2, -30, 82], [19, -30, 83], [0, -58, 66], [15, -60, 64], [33, -60, 62], [52, -50, 60], [72, -30, 58], [55, 10, 50], [-36, -4, 80], [-27, 9, 90]] as const) amber.push({ at: [x, y, z], far: 11, power: 3.6 })
  const at = (x: number, y: number, z: number, far: number, power: number): Flood => { const [a, b] = square(x, z); return { at: [a, y, b], far, power } }
  // On the wall and the plinth.
  for (const [x, y, z] of [[-9, 101, 19], [6, 101, 19], [-6.5, 109.4, 9.5], [6.5, 109.4, 9.5], [-10, 108.6, -2], [10, 107, 2], [0, 106.5, -10]] as const) amber.push(at(x, y, z, 7.5, 3.4))
  // His own, at the four corners he stands between; and two from the towers, for his face and his arms.
  pearl.push(at(-3, 124.2, 4.4, 8, 2.1), at(3, 124.2, 4.4, 8, 1.1), at(-3.3, 124.2, -3.3, 5.5, 1.5), at(3.3, 124.2, -3.3, 5.5, 1.2))
  pearl.push(at(-26, 116, 30, 40, 1.5), at(20, 111, 34, 40, 0.5))
  return { amber, pearl }
}

interface Block { x: number; z: number; wide: number; deep: number; turn?: number; from: number; to: number; kind: number; batter?: number; ragged?: number; share?: number }
interface Cloth { kind: number; flip?: boolean; wrap?: boolean; thin?: number; share?: (i: number, j: number, p: Vec) => number }

/** Points there is room for. */
const ROOM = 17500
const TURN_X = Math.cos(TURN), TURN_Z = Math.sin(TURN)
const packed = (light: number): number => Math.min(255, Math.sqrt(light / 6) * 255)

/** Everything in one piece, turned and packed as the card wants it. */
class Model {
  count = 0
  readonly at = new Float32Array(ROOM * 3)
  readonly face = new Int8Array(ROOM * 4)
  readonly lit = new Uint8Array(ROOM * 4)
  readonly index: number[] = []
  private readonly lamps = floods()

  /** What every lamp in reach leaves on a point, `share` of it past what stands in the way. */
  private light(p: Vec, nx: number, ny: number, nz: number, kind: number, share: number): Vec {
    const his = kind === STATUE || kind === IRON, tint = his ? PEARL : AMBER
    let sum = 0
    const lamps = his ? this.lamps.pearl : this.lamps.amber
    for (let i = 0; i < lamps.length; i += 1) {
      const { at, far, power } = lamps[i]!, dx = at[0] - p[0], dy = at[1] - p[1], dz = at[2] - p[2], d2 = dx * dx + dy * dy + dz * dz
      const fall = 1 + d2 / (far * far)
      if (fall > 40) continue // too far to tell
      const facing = (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2) + (his ? 0.18 : 0.06)
      if (facing <= 0) continue
      sum += (facing * power) / (fall * Math.sqrt(fall))
    }
    sum *= GAIN[kind]! * share
    return [tint[0] * sum, tint[1] * sum, tint[2] * sum]
  }

  private vertex(p: Vec, nx: number, ny: number, nz: number, kind: number, share: number, thin: number, own?: Vec): number {
    const id = this.count, light = own ?? this.light(p, nx, ny, nz, kind, share), { at, face, lit } = this, i = id * 3, k = id * 4
    this.count += 1
    at[i] = p[0] * TURN_X - p[2] * TURN_Z
    at[i + 1] = p[1]
    at[i + 2] = p[0] * TURN_Z + p[2] * TURN_X
    face[k] = (nx * TURN_X - nz * TURN_Z) * 127
    face[k + 1] = ny * 127
    face[k + 2] = (nx * TURN_Z + nz * TURN_X) * 127
    face[k + 3] = kind
    lit[k] = packed(light[0])
    lit[k + 1] = packed(light[1])
    lit[k + 2] = packed(light[2])
    lit[k + 3] = Math.min(255, thin * 100)
    return id
  }

  /**
   * A cloth of points, `cols` across and `rows` down. Its outside is where across x down points, or the other side
   * if `flip`. `wrap`: its last column is its first one. `thin`: half of what it measures at its narrowest.
   */
  cloth(cols: number, rows: number, point: (i: number, j: number) => Vec, { kind, flip = false, wrap = false, thin = 9, share }: Cloth): void {
    const p: Vec[] = []
    for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= cols; i += 1) p.push(point(wrap ? i % cols : i, j))
    const at = (i: number, j: number): Vec => p[j * (cols + 1) + i]!
    const first = this.count, sign = flip ? -1 : 1
    for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= cols; i += 1) {
      const a = at(i > 0 ? i - 1 : wrap ? cols - 1 : 0, j), b = at(i < cols ? i + 1 : wrap ? 1 : cols, j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(rows, j + 1))
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]
      const nx = (uy * vz - uz * vy) * sign, ny = (uz * vx - ux * vz) * sign, nz = (ux * vy - uy * vx) * sign, long = Math.sqrt(nx * nx + ny * ny + nz * nz)
      const here = at(i, j), lamp = share ? share(i, j, here) : 1
      if (long > 1e-9) { this.vertex(here, nx / long, ny / long, nz / long, kind, lamp, thin); continue }
      // Where a whole row meets in a point, it looks away from the rows before it.
      let ax = 0, ay = 0, az = 0
      for (let k = 0; k < cols; k += 1) { const q = at(k, j ? Math.max(0, j - 3) : Math.min(rows, 3)); ax += q[0] / cols; ay += q[1] / cols; az += q[2] / cols }
      const away = Math.hypot(here[0] - ax, here[1] - ay, here[2] - az) || 1
      this.vertex(here, (here[0] - ax) / away, (here[1] - ay) / away, (here[2] - az) / away, kind, lamp, thin)
    }
    for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) {
      const a = first + j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1
      this.index.push(a, b, d, a, d, c)
    }
  }

  /** A flat face with four corners, and what light each has if it is not for the floods to say. */
  quad(corners: readonly [Vec, Vec, Vec, Vec], kind: number, thin = 9, own?: readonly [Vec, Vec, Vec, Vec], share = 1): void {
    const [a, b, , d] = corners
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, one = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    const first = this.count
    corners.forEach((corner, i) => this.vertex(corner, nx * one, ny * one, nz * one, kind, share, thin, own?.[i]))
    this.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }

  /** A street lamp: it grows from its middle, so that far away it is still a whole pixel and does not blink. */
  lamp(x: number, y: number, z: number, power: number): void {
    const own: Vec = [0.8 * power, 0.43 * power, 0.17 * power], first = this.count, r = 0.5
    for (const [nx, ny, nz] of [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]] as const) this.vertex([x + nx * r, y + ny * r, z + nz * r], nx, ny, nz, LAMP, 1, r, own)
    for (let k = 1; k <= 4; k += 1) this.index.push(first, first + k, first + (k % 4) + 1, first + 5, first + (k % 4) + 1, first + k)
  }

  /** Upright, on a rectangle turned `turn`, narrower at the top by `batter` and as worn as `ragged` metres there. */
  block({ x, z, wide, deep, turn = 0, from, to, kind, batter = 0, ragged = 0, share = 1 }: Block): void {
    const c = Math.cos(turn), s = Math.sin(turn)
    const on = (u: number, v: number, t: number): Vec => {
      const a = u * (wide / 2 - batter * t), b = v * (deep / 2 - batter * t), px = x + a * c - b * s, pz = z + a * s + b * c
      const worn = ragged ? ((noise(px * 0.42, to, pz * 0.42) - 0.5) * 2 + (noise(px * 1.3, to + 9, pz * 1.3) - 0.5) * 0.8) * ragged : 0
      return [px, mix(from, to + worn, t), pz]
    }
    for (const [u0, v0, u1, v1, long] of [[-1, 1, 1, 1, wide], [1, 1, 1, -1, deep], [1, -1, -1, -1, wide], [-1, -1, -1, 1, deep]] as const) {
      const cols = ragged ? Math.max(2, Math.min(9, Math.round(long / 1.7))) : 1, rows = ragged || to - from > 6 ? 4 : 1
      this.cloth(cols, rows, (i, j) => on(mix(u0, u1, i / cols), mix(v0, v1, i / cols), 1 - j / rows), { kind, flip: true, share: (_, j, p) => share * (ragged ? mix(0.55, 1.3, noise(p[0] * 0.3, p[1] * 0.22, p[2] * 0.3)) * mix(1.15, 0.8, 1 - j / rows) : 1) })
    }
    // The top, somewhat sunk between its edges.
    const cols = ragged ? 3 : 1
    this.cloth(cols, cols, (i, j) => { const u = (i / cols) * 2 - 1, v = (j / cols) * 2 - 1, p = on(u, v, 1); return ragged && Math.max(Math.abs(u), Math.abs(v)) < 0.9 ? [p[0], p[1] - 0.9, p[2]] : p }, { kind, flip: true, share: () => share })
  }
}

function crag(m: Model): void {
  // More of it on the side the city sees.
  const cols = 124, bearing = (i: number): number => { const t = (i / cols) * 2 - 1; return 214 + 180 * (t - 0.15 * Math.sin(Math.PI * t)) }
  const rows: number[] = [-2, -1]
  for (let level = 0; level < 7; level += 0.27) rows.push(level)
  for (let level = 7; level <= 12; level += 0.5) rows.push(level)
  const cracks: number[] = []
  m.cloth(cols, rows.length - 1, (i, j) => {
    const level = rows[j]!, b = bearing(i), a = (b * Math.PI) / 180, sx = Math.sin(a), sz = -Math.cos(a)
    if (level < 0) { const r = level === -2 ? 0 : reach(b, 0) * 0.5; return [sx * r, level === -2 ? 106 : 105, sz * r] }
    const y = heightOf(level), r = reach(b, level), x = sx * r, z = sz * r, over = Math.max(0, level - 0.6), under = Math.min(12, level + 0.6)
    const steep = smooth(1.5, 0.55, (reach(b, under) - reach(b, over)) / (heightOf(over) - heightOf(under)))
    // Pillars side by side, deep cracks between them, and a shelf wherever one of them broke.
    const cliff = steep > 0.02, crack = cliff ? 1 - Math.abs(noise(x * 0.17 + 3, y * 0.035, z * 0.17) * 2 - 1) : 0, split = cliff ? 1 - Math.abs(noise(x * 0.42, y * 0.07 + 8, z * 0.42) * 2 - 1) : 0
    const shelf = cliff ? (y + noise(x * 0.11, 4, z * 0.11) * 26) / 8.5 : 0, broken = shelf - Math.floor(shelf)
    const lump = noise(x * 0.085, y * 0.085, z * 0.085) - 0.5, grain = noise(x * 0.3, y * 0.3, z * 0.3) - 0.5
    const cut = smooth(0.8, 1, crack) * 4.2 + smooth(0.82, 1, split) * 1.6
    cracks[j * cols + i] = Math.min(1, smooth(0.72, 1, crack) * 0.75 + smooth(0.8, 1, split) * 0.4) * mix(0.25, 1, steep)
    const out = (lump * 9 + mix(grain * 3, grain * 2.6 - cut + (0.5 - broken) * 2.6, steep)) * smooth(0, 0.8, level) * smooth(12, 9.5, level)
    // Neither its rows nor its columns run straight: nothing here was laid by anybody.
    const lift = (noise(x * 0.33 + 20, y * 0.33, z * 0.33) - 0.5) * 3.4 * smooth(0, 1, level) * smooth(12, 11, level), slide = (noise(x * 0.36, y * 0.36 + 50, z * 0.36) - 0.5) * 0.04
    return [Math.sin(a + slide) * (r + out), y + lift * mix(0.45, 1, steep), -Math.cos(a + slide) * (r + out)]
  }, { kind: ROCK, wrap: true, share: (i, j, p) => (1 - 0.86 * (cracks[j * cols + (i % cols)] ?? 0)) * mix(0.5, 1, smooth(0.25, 0.65, noise(p[0] * 0.05, p[1] * 0.05 + 40, p[2] * 0.05))) })
}

function castle(m: Model): void {
  const earth = { kind: EARTH, batter: 0.35, ragged: 1.5 }
  // The upper ward. To the north its towers stand almost shoulder to shoulder; between them the wall hides in the dark.
  m.block({ ...earth, x: 18.6, z: -15, wide: 8.4, deep: 8, from: 88, to: 109.6 })
  for (const [x, to] of [[9.6, 108.8], [1.4, 109.4], [-6.8, 108.6], [-15.4, 109.3]] as const) m.block({ ...earth, x, z: -16, wide: 5, deep: 6.4, from: 90, to })
  m.block({ ...earth, x: -21.6, z: -14.5, wide: 4.6, deep: 6, from: 90, to: 107.6 })
  m.block({ ...earth, x: 0, z: -14.2, wide: 43, deep: 3, from: 92, to: 107.6, share: 0.4 })
  m.block({ ...earth, x: 22, z: -6, wide: 2.6, deep: 14, from: 94, to: 106.4 })
  // Down the west: a bastion lower than the rest, and the wall that climbs from it to the plinth.
  m.block({ ...earth, x: -27, z: -8, wide: 7, deep: 7.4, turn: 0.1, from: 83, to: 97.5, ragged: 0.7 })
  for (const [x, z, to] of [[-22.6, -3, 100.6], [-20.4, 1.4, 104.2], [-18, 5.6, 107.6]] as const) m.block({ ...earth, x, z, wide: 5.2, deep: 5, turn: 0.5, from: 90, to, ragged: 0.8 })
  // The south wall, right under his feet, with one tower that comes forward.
  const wall = (across: number, forward: number, wide: number, deep: number, from: number, to: number): void => { const [x, z] = square(across, forward); m.block({ ...earth, x, z, wide, deep, turn: FACING - Math.PI, from, to, ragged: 0.6 }) }
  wall(-5.4, 7.6, 26.4, 2.4, 96, 109.2)
  wall(-9.6, 8.6, 5, 3.2, 95, 109.6)
  wall(9.4, 3.4, 3, 9, 97, 107.6)
  m.block({ ...earth, x: 27.5, z: -5, wide: 5.4, deep: 5, from: 86, to: 99, ragged: 1.6 })
  // The lower ward, a step down round the north and the east.
  for (const [x, z, wide, from, to, turn] of [[-0.6, -43, 9, 70, 91.5, 0], [8, -43.4, 6.4, 72, 92.6, 0], [15.4, -46, 6.4, 66, 86, 0.05], [32.4, -46, 6.6, 66, 85, 0.1], [44.5, -41.6, 6.2, 64, 86, 0.5], [54.5, -34.5, 6.4, 62, 85, 0.75], [64, -23, 4, 60, 81.5, 1]] as const) m.block({ ...earth, x, z, wide, deep: 6.2, turn, from, to })
  for (const [x, z, wide, deep, turn, to] of [[23.6, -43.8, 15, 2.8, 0, 84], [38.6, -42.6, 12, 2.8, 0.3, 84], [50, -37, 12, 2.8, 0.65, 84.4], [-3.4, -33, 3, 18, 0, 90]] as const) m.block({ ...earth, x, z, wide, deep, turn, from: 66, to, share: 0.45 })
  // What is left of it over the houses, to the south east.
  for (const [x, z, to] of [[47.5, -3.6, 70], [55, -1.8, 71.4], [62.4, -3.6, 69]] as const) m.block({ ...earth, x, z, wide: 5.4, deep: 5, from: 50, to, ragged: 1.5 })
  m.block({ ...earth, x: 55, z: -4.4, wide: 17, deep: 3, from: 50, to: 67.5, ragged: 1.2, share: 0.55 })
}

/** Brick at the corners, concrete between them, and on the front the Virgin with her child. */
function plinth(m: Model): void {
  const on = (x: number, y: number, z: number): Vec => { const [a, b] = square(x, z); return [a, y, b] }
  const turned = (x: number, z: number, wide: number, from: number, to: number, kind: number, batter = 0, share = 1): void => { const [a, b] = square(x, z); m.block({ x: a, z: b, wide, deep: wide, turn: FACING - Math.PI, from, to, kind, batter, share }) }
  const foot = 109, head = 123.1, low = 3.8, high = 2.95
  turned(0, 0, 11, 102, 106.4, BRICK, 0.5)
  for (const sx of [-4.2, 4.2]) for (const sz of [-4.2, 4.2]) {
    // Beams that cross at the corner, one course over another.
    turned(sx, sz, 3.5, 104, 109.8, BRICK)
    turned(sx, sz, 3, 109.8, 110.7, BRICK, 0, 0.1)
    turned(sx, sz, 3.7, 110.7, 112.5, BRICK)
  }
  turned(0, 0, 7.8, 104, foot, CONCRETE)
  // The shaft: four sides alike, each a panel sunk between two pillars.
  for (let side = 0; side < 4; side += 1) {
    const a = (side * Math.PI) / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a))
    const at = (u: number, t: number, sunk: number): Vec => { const half = mix(low, high, t), x = u * half, z = half - sunk; return on(x * c + z * s, mix(foot, head, t), -x * s + z * c) }
    for (const [u0, u1, sunk, kind] of [[-1, -0.56, 0, BRICK], [-0.56, 0.56, 0.4, CONCRETE], [0.56, 1, 0, BRICK]] as const) {
      m.cloth(2, 7, (i, j) => at(mix(u0, u1, i / 2), 1 - j / 7, sunk), { kind, flip: true })
    }
    for (const u of [-0.56, 0.56]) m.cloth(1, 5, (i, j) => at(u, 1 - j / 5, (u < 0 ? i : 1 - i) * 0.4), { kind: BRICK, flip: true, share: () => 0.6 })
    if (side) continue
    // Her veil and her halo, her lap, the child on it, and the cloud under them.
    for (const [u, t, wide, tall, thick] of [[0, 0.82, 0.31, 0.075, 0.25], [0.02, 0.8, 0.17, 0.058, 0.62], [-0.02, 0.68, 0.3, 0.11, 0.6], [0.19, 0.7, 0.12, 0.06, 0.78], [-0.05, 0.58, 0.38, 0.07, 0.66], [-0.22, 0.5, 0.2, 0.05, 0.5], [0.2, 0.51, 0.22, 0.05, 0.55], [0, 0.47, 0.2, 0.045, 0.6]] as const) m.cloth(10, 4, (i, j) => {
      const b = (i / 10) * Math.PI * 2, r = (j / 4) * Math.PI * 0.5
      return at(u + Math.sin(b) * Math.sin(r) * wide, t + Math.cos(b) * Math.sin(r) * tall, 0.4 - Math.cos(r) * thick)
    }, { kind: CONCRETE, wrap: true, flip: true, share: (_, j) => 1.35 - 0.2 * j })
    // The door, behind the wall.
    m.quad([at(-0.2, 0.02, 0.36), at(0.2, 0.02, 0.36), at(0.2, 0.22, 0.36), at(-0.2, 0.22, 0.36)], IRON, 9, undefined, 0.2)
  }
  turned(0, 0, 6.5, head, 123.8, CONCRETE)
}

/** Feet at 0, crown of the head at 12.2; he looks to +z and his left hand is at +x. */
function christ(m: Model): void {
  const FEET = 125.5, LAP = Math.PI * 2
  const set = (x: number, y: number, z: number): Vec => { const [a, b] = square(x, z); return [a, FEET + y, b] }
  const flesh = { kind: STATUE, wrap: true, flip: true }
  // The clouds he stands on.
  m.cloth(26, 7, (i, j) => {
    const a = (i / 26) * LAP, t = j / 7, r = Math.sin(t * Math.PI * 0.5) * 1.85 * (1 + 0.08 * Math.sin(a * 6 + t * 5) + 0.05 * Math.sin(a * 11))
    return set(Math.sin(a) * r, 0.25 - (1 - Math.cos(t * Math.PI * 0.5)) * 1.95, Math.cos(a) * r)
  }, { ...flesh, thin: 1.4 })

  // Tunic and cloak. Angles go from his front to his left.
  const RINGS: readonly Vec[] = [[0, 1.28, 1.24], [0.5, 1.28, 1.22], [2.5, 1.22, 1.1], [5, 1.18, 1], [6.6, 1.17, 0.95], [8, 1.34, 1.02], [8.8, 1.5, 0.95], [9.35, 1.36, 0.78], [9.75, 0.72, 0.56], [10.3, 0.5, 0.5]] // height, across, deep
  const folds: number[] = [], COLS = 56, ROWS = 40
  m.cloth(COLS, ROWS, (i, j) => {
    const a = (i / COLS) * LAP, y = 10.2 * (1 - j / ROWS), sx = Math.sin(a), sz = Math.cos(a)
    const k = Math.max(1, RINGS.findIndex((ring) => ring[0] >= y)), under = RINGS[k - 1]!, over = RINGS[k]!, t = smooth(under[0], over[0], y)
    const across = mix(under[1], over[1], t), deep = mix(under[2], over[2], t), x = sx * across
    const skirt = smooth(7.4, 1.5, y), front = smooth(-0.1, 0.35, sz)
    // Long pleats that open towards the hem, and the knee that moves forward.
    let out = 0.1 * skirt * Math.sin(a * 10 + Math.sin(y * 0.5) * 0.7) + 0.045 * skirt * Math.sin(a * 17 + 2) + 0.2 * bell((a > Math.PI ? a - LAP : a) + 0.42, 0.42) * bell(y - 3.5, 1.5)
    // The cloak: over his left shoulder and straight down to the shin; round the back; gathered from the right hip up to the left.
    const stole = front * smooth(0.34, 0.46, x) * smooth(1.42, 1.2, x) * smooth(1.9, 2.2, y + Math.sin(x * 9) * 0.2) * smooth(9.9, 9.2, y)
    const back = smooth(-0.05, -0.4, sz) * smooth(1, 1.4, y)
    const rise = 6 + x * 0.75, gather = front * bell(y - rise, 0.95) * smooth(1.35, 0.9, x), hem = 0.5 * Math.sin(a * 14)
    const right = smooth(-0.55, -0.85, sx) * smooth(3.6 + hem, 4.2 + hem, y) * smooth(8.6, 7.6, y)
    out += stole * (0.27 + 0.06 * Math.sin(x * 15)) + back * (0.14 + 0.07 * Math.sin(a * 9)) + gather * (0.15 + 0.085 * Math.sin((y - rise) * 4.6)) + right * (0.24 + 0.1 * Math.sin(a * 17 + y * 1.2))
    // The heart, on his chest, and the fold of the neck over it.
    out += 0.17 * front * bell(x + 0.02, 0.2) * bell(y - 8.05, 0.26) - 0.1 * front * bell(Math.abs(x) - (y - 8.5) * 0.55, 0.12) * smooth(8.4, 8.7, y) * smooth(9.9, 9.5, y)
    folds[j * COLS + i] = smooth(-0.13, 0.12, out - 0.8 * (stole * 0.27 + back * 0.14 + gather * 0.15 + right * 0.24))
    return set(sx * (across + out), y, sz * (deep + out))
  }, { ...flesh, thin: 1.25, share: (i, j) => mix(0.22, 1.12, folds[j * COLS + (i % COLS)] ?? 1) })
  // Toes under the hem.
  for (const x of [-0.52, 0.52]) m.cloth(8, 4, (i, j) => { const a = (i / 8) * LAP, t = j / 4, r = Math.sin(t * Math.PI); return set(x + Math.cos(a) * 0.3 * r, 0.32 + 0.22 * Math.sin(a) * r, 0.7 + t * 0.95) }, { ...flesh, flip: false, thin: 0.4 })

  for (const s of [-1, 1]) {
    const limb = { ...flesh, flip: s > 0 }
    // The arm: level, a little forward; from it the sleeve hangs like a bell, wider at the cuff.
    const U = 20, V = 14, sleeve: number[] = []
    m.cloth(V, U, (i, j) => {
      const a = (i / V) * LAP, t = Math.min(1, j / (U - 2)), up = Math.sin(a), low = Math.max(0, -up), cuff = j > U - 2 ? (j === U ? 0 : 0.86) : 1
      const middle = mix(8.75, 9.08, smooth(0, 0.6, t)), top = mix(0.55, 0.34, t), drop = mix(1.65, 0.86, smooth(0.05, 0.75, t)) + 0.2 * smooth(0.75, 1, t)
      const pleat = up < 0 ? 0.09 * Math.sin(t * 17 + a * 2) * low : 0.03 * Math.sin(t * 23)
      const thick = mix(0.62, 0.42, t) * mix(1, 0.52, low) + pleat
      sleeve[j * V + i] = j >= U - 1 ? 0.22 : mix(0.5, 1.15, smooth(-0.07, 0.07, pleat))
      return set(s * (mix(0.5, 4.5, t) - 0.28 * t * low - (cuff === 1 ? 0 : 0.12)), middle + (up > 0 ? top : drop) * up * cuff, 0.3 * t * t + Math.cos(a) * thick * cuff)
    }, { ...limb, thin: 0.45, share: (i, j) => sleeve[j * V + (i % V)] ?? 1 })
    // Wrist and hand, open, its palm to the vega.
    m.cloth(8, 6, (i, j) => {
      const a = (i / 8) * LAP, t = j / 6, palm = smooth(0.35, 0.6, t), end = j === 6 ? 0.55 : 1
      return set(s * mix(4.2, 5.15, t), mix(9.02, 9.16, t) + Math.sin(a) * mix(0.24, 0.13, palm) * end, 0.3 + t * 0.05 + Math.cos(a) * mix(0.24, 0.34, palm) * end)
    }, { ...limb, thin: 0.2 })
    for (const [z, long, rise] of [[-0.25, 0.5, 0.06], [-0.08, 0.62, 0.1], [0.09, 0.6, 0.08], [0.25, 0.44, 0]] as const) m.cloth(5, 2, (i, j) => {
      const a = (i / 5) * LAP, t = j / 2, r = j === 2 ? 0.03 : 0.085
      return set(s * (5.08 + t * long), 9.16 + rise * t + Math.sin(a) * r, 0.35 + z * (1 + t * 0.22) + Math.cos(a) * r)
    }, { ...limb, thin: 0.16 })
    m.cloth(5, 2, (i, j) => { const a = (i / 5) * LAP, t = j / 2, r = j === 2 ? 0.03 : 0.09; return set(s * (4.72 + t * 0.3), 9.12 - t * 0.1 + Math.sin(a) * r, 0.6 + t * 0.36 + Math.cos(a) * r) }, { ...limb, thin: 0.16 })
  }

  // The head, bowed to those below: long hair parted in the middle, and a beard.
  const nod = 0.3, tilt = (x: number, y: number, z: number): Vec => set(x, 10.35 + (y - 10.35) * Math.cos(nod) - z * Math.sin(nod), 0.2 + z * Math.cos(nod) + (y - 10.35) * Math.sin(nod))
  const shades: number[] = []
  m.cloth(30, 22, (i, j) => {
    const a = (i / 30) * LAP, t = (j / 22) * Math.PI, turn = Math.abs(a > Math.PI ? a - LAP : a), h = Math.cos(t), around = Math.sin(t)
    const face = smooth(0.98, 0.7, turn) * smooth(0.72, 0.5, h), lock = Math.sin(a * 13 + h * 5) * (1 - face), eye = bell(turn - 0.36, 0.17) * bell(h - 0.2, 0.12)
    let r = 1 + (1 - face) * 0.1 + lock * 0.035 - 0.05 * face
    r += face * (0.2 * bell(turn, 0.14) * smooth(-0.32, -0.12, h) * smooth(0.4, 0.1, h) - 0.13 * eye + 0.06 * bell(h - 0.4, 0.08))
    r += smooth(0.8, 0.3, turn) * bell(h + 0.72, 0.34) * (0.2 + 0.03 * Math.sin(a * 17))
    shades[j * 30 + i] = mix(0.7 + 0.28 * lock, 1.25, face) - 0.85 * face * eye - 0.45 * bell(turn - 0.86, 0.13) * smooth(0.6, 0.3, h) - 0.35 * bell(turn, 0.3) * bell(h + 0.42, 0.06)
    return tilt(Math.sin(a) * around * 0.68 * r, 11.12 + h * 1.1 * (h < 0 ? mix(1, r, 0.5) : 1), Math.cos(a) * around * 0.8 * r)
  }, { ...flesh, thin: 0.75, share: (i, j) => shades[j * 30 + (i % 30)] ?? 1 })
  // The hair on his shoulders.
  m.cloth(18, 5, (i, j) => { const a = ((i / 18) * 2 - 1) * 2.35 + Math.PI, t = j / 5, r = mix(0.74, 1.02, smooth(0.2, 1, t)) + 0.05 * Math.sin(a * 9 + t * 2); return set(Math.sin(a) * r, mix(11.1, 9.15, t), mix(0.32, -0.08, t) + Math.cos(a) * r * 0.82) }, { kind: STATUE, flip: true, thin: 0.6, share: (i) => 0.62 + 0.3 * Math.sin(i * 2.4) })
  // Three sheaves of iron rays: one up, one to each side.
  for (const lean of [-1.35, 0, 1.35]) for (const k of [-1, 0, 1]) {
    const a = lean + k * 0.34, long = k ? 0.75 : 1, sx = Math.sin(a), sy = Math.cos(a)
    const ray = (along: number, side: number): Vec => tilt(sx * along + sy * side, 11.7 + sy * along - sx * side, -0.15)
    m.quad([ray(0.4, 0), ray(0.4 + long * 0.65, -0.12), ray(0.4 + long, 0), ray(0.4 + long * 0.65, 0.12)], IRON, 9, undefined, 0.35)
  }
}

/** The houses round its foot, most of them to the south and the east, and their street lamps. */
function village(m: Model): void {
  const random = seeded(1951), none: Vec = [0, 0, 0]
  for (let n = 0; n < 124; n += 1) {
    const bearing = n < 100 ? 62 + 1.8 * n + random() * 4 : 290 + random() * 100, a = (bearing * Math.PI) / 180
    const far = reach(bearing, 10.2) + 8 + 62 * random() ** 0.8, x = Math.sin(a) * far, z = -Math.cos(a) * far, floor = groundAt(x, z) - 1.5
    const wide = 6.5 + random() * 5, deep = 6 + random() * 4, high = 3.4 + Math.floor(random() * 2.6) * 2.7, turn = a + (random() - 0.5) * 0.5, c = Math.cos(turn), s = Math.sin(turn)
    // Some have a lamp at their door; the rest take what comes from the next street.
    const shine = random() < 0.4 ? 0.5 + random() * 0.55 : 0.08 + random() * 0.16
    const corner = (u: number, v: number, y: number): Vec => [x + (u * wide * c - v * deep * s) / 2, floor + y, z + (u * wide * s + v * deep * c) / 2]
    for (const [u0, v0, u1, v1] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]] as const) {
      const k = shine * (0.55 + random() * 0.6), low: Vec = [k, k * 0.6, k * 0.28], top: Vec = [k * 0.42, k * 0.25, k * 0.11]
      m.quad([corner(u0, v0, 0), corner(u1, v1, 0), corner(u1, v1, high), corner(u0, v0, high)], HOUSE, 9, [low, low, top, top])
    }
    m.quad([corner(-1, 1, high), corner(1, 1, high), corner(1, -1, high), corner(-1, -1, high)], HOUSE, 9, [none, none, none, none])
    if (n % 3 === 0) m.lamp(Math.sin(a + 0.05) * (far + 9), floor + 8, -Math.cos(a + 0.05) * (far + 9), 0.8 + random() * 0.5)
  }
}

const VERTEX = /* glsl */ `
attribute vec4 aFace; // normal, and what it is made of
attribute vec4 aLit; // the floodlights on it, and half its thickness
uniform float uHeight;
uniform vec3 uFoot;
varying vec3 vP;
varying vec3 vN;
varying vec3 vLit;
varying float vFar;
flat varying float vKind;
void main() {
  vN = aFace.xyz;
  vKind = floor(aFace.w * 127.0 + 0.5);
  vLit = aLit.rgb * aLit.rgb * 6.0;
  vP = position;
  mat4 look = projectionMatrix * viewMatrix;
  float far = (look * vec4(uFoot, 1.0)).w;
  vFar = far;
  // An arm narrower than a pixel comes and goes as the eye moves: nothing of his gets thinner than that.
  float pixel = far * 2.0 / (uHeight * projectionMatrix[1][1]);
  vec3 p = position * ${SCALE.toFixed(2)} + normalize(aFace.xyz + 0.0001) * max(0.0, pixel * (vKind == ${LAMP}.0 ? 1.0 : 0.6) - aLit.w * ${(2.55 * SCALE).toFixed(3)}) * step(aLit.w, 0.99);
  // Except his crown: black and that thin, from afar it would only eat his head.
  if (vKind == ${IRON}.0) p = mix(p, vec3(0.0, ${(133 * SCALE).toFixed(1)}, 0.0), step(0.32, pixel));
  gl_Position = look * vec4(uFoot + p, 1.0);
  // The camera reaches 4200 metres and this is farther. It is drawn first of all, on a clean slate, with every depth there
  // is for itself.
  vec2 own = 1.0 / vec2(far - ${(245 * SCALE).toFixed(1)}, far + ${(245 * SCALE).toFixed(1)});
  gl_Position.z = mix(-0.95, 0.95, (own.x - 1.0 / gl_Position.w) / (own.x - own.y)) * gl_Position.w;
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vN;
varying vec3 vLit;
varying float vFar;
flat varying float vKind;
void main() {
  vec3 N = normalize(vN);
  int kind = int(vKind + 0.5);
  float px = max(length(dFdx(vP)), length(dFdy(vP))); // metres of it in a pixel
  float along = dot(vP.xz, abs(N.y) > 0.75 || kind == ${ROCK} ? vec2(0.83, 0.56) : normalize(vec2(-N.z, N.x) + 0.0001)), y = vP.y;
  vec2 uv = vec2(along, y);
  float close = 1.0 - smoothstep(0.35, 1.6, px), broad = 1.0 - smoothstep(1.5, 6.0, px);
  vec3 albedo, light = vLit, glow = vec3(0.0);
  float rough = fbm(uv * 0.21), fine = fbm(uv * 0.83 + 7.0), white = 1.0;
  if (kind == ${ROCK}) {
    // Grey limestone, rust where it broke lately, split from top to bottom; thorn and prickly pear on what is not a cliff.
    float slope = smoothstep(0.42, 0.62, N.y);
    albedo = mix(vec3(0.36, 0.28, 0.20), vec3(0.40, 0.25, 0.145), smoothstep(0.40, 0.62, rough)) * (0.66 + 0.68 * fine);
    float split = 1.0 - abs(fbm(uv * vec2(0.34, 0.075) + 3.0) * 2.0 - 1.0), chink = 1.0 - abs(fbm(uv * vec2(0.95, 0.24) + 11.0) * 2.0 - 1.0);
    light *= (1.0 - 0.72 * smoothstep(0.86, 0.98, split) * broad * (1.0 - slope)) * (1.0 - 0.45 * smoothstep(0.86, 0.98, chink) * close * (1.0 - slope));
    // What each facet turns to the lamps below, past what the smooth of it says.
    vec3 facet = normalize(cross(dFdx(vP), dFdy(vP)));
    light *= clamp(1.0 + 0.9 * close * (N.y - facet.y * sign(dot(facet, N))), 0.5, 1.6);
    albedo = mix(albedo, vec3(0.17, 0.135, 0.09) * (0.6 + 0.8 * fine), slope * 0.8);
    albedo = mix(albedo, vec3(0.050, 0.056, 0.034), slope * smoothstep(0.47, 0.56, fbm(vP.xz * 0.31)) * 0.9);
    // Every lump has its lamp below it.
    float relief = (fbm(uv * vec2(0.42, 0.30)) - fbm(uv * vec2(0.42, 0.30) + vec2(0.05, 0.30))) * broad + (fbm(uv * vec2(1.6, 1.1)) - fbm(uv * vec2(1.6, 1.1) + vec2(0.1, 0.35))) * close * 0.8;
    light *= clamp(1.0 + relief * 2.6, 0.2, 2.2) * mix(0.82, 1.0, close);
  } else if (kind == ${EARTH}) {
    // Rammed in courses, washed by nine centuries.
    float course = abs(fract(y / 0.88) - 0.5) * 2.0;
    light *= mix(1.45, 1.0, close); // smooth walls over broken rock: from afar only their light tells them apart
    albedo = vec3(0.50, 0.36, 0.235) * (0.45 + 1.1 * fbm(vec2(along * 0.55, y * 0.14))) * (0.72 + 0.56 * fine) * (1.0 - 0.30 * smoothstep(0.75, 0.97, course) * smoothstep(0.36, 0.60, fbm(vec2(along * 0.33, y * 0.7 + 3.0))) * close);
  } else if (kind == ${BRICK}) {
    albedo = vec3(0.46, 0.215, 0.115) * (0.85 + 0.3 * fine);
  } else if (kind == ${CONCRETE}) {
    albedo = vec3(0.52, 0.45, 0.36) * (0.85 + 0.3 * rough);
  } else if (kind == ${STATUE}) {
    albedo = vec3(0.80, 0.765, 0.70) * (0.94 + 0.12 * fbm(vec2(along * 0.9, y * 0.25)));
    white = 0.55;
    // A few pixels have to say it is him: from afar his folds even out and he shines more.
    light = mix(max(light, vec3(1.05, 0.87, 0.60)) * 1.35, light, 1.0 - smoothstep(0.5, 1.8, px));
  } else if (kind == ${HOUSE}) {
    albedo = mix(vec3(0.62, 0.56, 0.48), vec3(0.52, 0.34, 0.22), step(0.62, hash2(floor(vP.xz * 0.02))));
    vec2 room = uv / vec2(2.7, 2.7), hole = abs(fract(room) - 0.5);
    float window = step(hole.x, 0.2) * step(hole.y, 0.26) * step(abs(N.y), 0.5);
    glow = vec3(0.95, 0.56, 0.24) * mix(0.02, window * step(0.7, hash2(floor(room) + 3.0)), close);
    albedo *= mix(1.0, 1.0 - 0.7 * window, close);
  } else {
    albedo = vec3(0.035);
    white = 0.0;
  }
  // On the rock it only stays on ledges and between the bushes.
  float lies = fbm(vP.xz * 0.19 + y * 0.05) * 0.6 + fbm(vP.xz * 0.055 + 5.0) * 0.4 - 0.5;
  float snow = (kind == ${ROCK} ? smoothstep(0.60, 0.86, N.y + 1.5 * lies - 0.10) * 0.75 : smoothstep(0.48, 0.76, N.y + 0.62 * lies)) * uSnow * white;
  albedo = mix(albedo, vec3(0.74, 0.80, 0.90), snow);
  vec3 color = kind == ${LAMP} ? vLit : albedo * (light + uSkyLight * (0.62 + 0.38 * N.y)) + glow;
  // As much air before it as its neighbours have, and less before what shines. Its foot is lost in the breath of the plain.
  float shine = dot(vLit, vec3(0.3, 0.6, 0.1));
  float haze = (1.0 - exp(-vFar / 9500.0)) * mix(1.0, 0.32, smoothstep(0.05, 0.9, shine));
  haze = mix(haze, 1.0, exp(-max(y, 0.0) * 0.16));
  gl_FragColor = vec4(mix(color, uFogFar, haze), 1.0);
${OUTPUT}
}
`

/** An upright card where the rock stands, as deep as if it had been drawn nearer and smaller like the rest of the horizon. */
const card = (half: number, height: number, away: number): string => /* glsl */ `
uniform vec3 uFoot;
varying vec2 vUv;
void main() {
  vUv = position.xy;
  vec2 d = uFoot.xz - cameraPosition.xz;
  float far = length(d);
  vec3 p = uFoot + vec3(-d.y / far * position.x, position.y, d.x / far * position.x) * ${half.toFixed(1)} + vec3(0.0, ${height.toFixed(1)}, 0.0);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_Position.z = projectionMatrix[3][2] * far / ${away.toFixed(1)} - projectionMatrix[2][2] * gl_Position.w;
}
`
/** Whatever the rock covered ends up right past the last house, and nearer than anything else on the horizon. */
const SEAL_VERTEX = card(330 * SCALE, 0, PAST)
const SEAL_FRAGMENT = /* glsl */ `void main() { gl_FragColor = vec4(1.0); }`

/** What the floodlights leave in the falling snow round him: behind him, not over him. */
const HALO_VERTEX = card(23 * SCALE, 129 * SCALE, PAST + 20)
const HALO_FRAGMENT = /* glsl */ `
varying vec2 vUv;
void main() {
  float r = length(vUv * vec2(1.0, 0.92));
  gl_FragColor = vec4(vec3(0.95, 0.78, 0.52) * (0.075 * exp(-r * r * 11.0) + 0.032 * exp(-r * 3.4)) * smoothstep(1.0, 0.7, r), 1.0);
  #include <colorspace_fragment>
}
`

export function buildMonteagudo(shared: Shared): THREE.Group {
  const model = new Model()
  crag(model)
  castle(model)
  plinth(model)
  christ(model)
  village(model)

  const { count, at, face, lit, index } = model
  const geometry = new THREE.BufferGeometry(), sheet = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(at.slice(0, count * 3), 3))
  geometry.setAttribute('aFace', new THREE.BufferAttribute(face.slice(0, count * 4), 4, true))
  geometry.setAttribute('aLit', new THREE.BufferAttribute(lit.slice(0, count * 4), 4, true))
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1))
  sheet.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  sheet.setIndex([0, 1, 2, 0, 2, 3])
  const group = new THREE.Group(), uFoot = { value: new THREE.Vector3(PLACE.x, 0, PLACE.z) }
  const add = (shape: THREE.BufferGeometry, order: number, material: THREE.ShaderMaterial): void => {
    const mesh = new THREE.Mesh(shape, material)
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = order
    group.add(mesh)
  }
  add(geometry, -20, new THREE.ShaderMaterial({ uniforms: { ...shared, uFoot }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide }))
  // Only where it was drawn is there anything nearer than this.
  add(sheet, -19, new THREE.ShaderMaterial({ uniforms: { uFoot }, vertexShader: SEAL_VERTEX, fragmentShader: SEAL_FRAGMENT, colorWrite: false, depthFunc: THREE.GreaterDepth }))
  add(sheet, 7.1, new THREE.ShaderMaterial({ uniforms: { uFoot }, vertexShader: HALO_VERTEX, fragmentShader: HALO_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }))
  return group
}
