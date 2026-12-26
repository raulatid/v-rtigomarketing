/**
 * What Monteagudo is built with: the shape of its ground, the light its lamps leave on it, and the one piece everything
 * goes into, which the sierra of the south uses too. Metres of its own: x east, z south, y over the vega, the Christ at
 * the origin.
 */

/** Metres east and south of the cathedral's tower. */
export const PLACE = { x: 2697, z: -4032 }
/** From the rock to the cathedral the needle says 213.8. Murcia keeps seeing the face it knows, wherever PLACE puts it. */
export const TURN = Math.atan2(-PLACE.x, PLACE.z) - (213.8 * Math.PI) / 180

export type Vec = readonly [number, number, number]
export const ROCK = 0, EARTH = 1, BRICK = 2, CONCRETE = 3, STATUE = 4, HOUSE = 5, LAMP = 6, IRON = 7, TREE = 8, TILE = 9, PANE = 10

export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t

export const cell = (x: number, y: number, z: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 873357470)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k)
  const near = mix(mix(cell(i, j, k), cell(i + 1, j, k), u), mix(cell(i, j + 1, k), cell(i + 1, j + 1, k), u), v), l = k + 1
  return mix(near, mix(mix(cell(i, j, l), cell(i + 1, j, l), u), mix(cell(i, j + 1, l), cell(i + 1, j + 1, l), u), v), w)
}

// --- The ground -------------------------------------------------------------------------------
const LEVELS = [104, 96, 88, 80, 70, 62, 55, 45, 35, 25, 16, 8, 0] as const
/**
 * How far from the Christ the ground goes under each level, every 15 degrees from the north. The elevation model gives the
 * slopes; its filter rounds the crag off, so the two cliffs, the shelf of the lower ward to the east and the shoulder to the
 * west come from photographs taken from the city, where all that is a skyline.
 */
const REACH: readonly (readonly number[])[] = [
  [11, 20, 25, 41, 51, 70, 84, 104, 122, 150, 178, 205, 235], [11, 21, 26, 43, 53, 70, 82, 102, 120, 141, 166, 200, 228],
  [12, 23, 30, 45, 56, 70, 82, 103, 121, 144, 168, 200, 228], [13, 26, 36, 49, 61, 76, 83, 101, 118, 144, 172, 193, 225],
  [14, 28, 37, 45, 60, 82, 88, 95, 112, 138, 168, 190, 220], [14, 27, 34, 41, 56, 85, 91, 95, 102, 124, 148, 178, 214],
  [14, 26, 31, 34, 44, 81, 87, 90, 94, 108, 130, 162, 208], [14, 23, 28, 31, 36, 62, 74, 78, 82, 98, 124, 154, 203],
  [14, 19, 25, 29, 33, 41, 50, 64, 78, 96, 116, 142, 190], [12, 16, 21, 25, 29, 33, 39, 51, 73, 89, 118, 142, 183],
  [11, 13, 18, 22, 25, 28, 34, 47, 66, 87, 107, 136, 178], [10, 13, 17, 20, 23, 26, 32, 45, 64, 82, 116, 140, 190],
  [10, 14, 18, 20, 23, 26, 31, 45, 65, 85, 120, 152, 200], [10, 16, 20, 22, 24, 27, 33, 47, 68, 85, 124, 152, 200],
  [11, 17, 21, 23, 26, 30, 38, 53, 74, 97, 123, 155, 188], [11, 19, 23, 26, 29, 37, 48, 60, 79, 102, 127, 159, 193],
  [11, 21, 25, 27, 32, 47, 62, 70, 84, 112, 132, 164, 201], [11, 24, 27, 29, 38, 60, 75, 80, 91, 118, 146, 176, 214],
  [11, 25, 28, 31, 44, 67, 82, 86, 97, 124, 152, 182, 220], [11, 25, 28, 31, 46, 70, 84, 88, 100, 125, 152, 180, 218],
  [11, 24, 27, 31, 45, 69, 82, 87, 97, 122, 148, 178, 215], [10, 23, 28, 35, 48, 64, 75, 85, 99, 125, 152, 182, 218],
  [10, 21, 27, 39, 52, 66, 77, 91, 108, 134, 162, 190, 224], [10, 20, 24, 40, 51, 69, 82, 100, 120, 148, 175, 200, 230],
]
/** Reach of a level (a whole one or between two) on a bearing in degrees. */
export function reach(bearing: number, level: number): number {
  const a = (((bearing % 360) + 360) % 360) / 15, i = Math.floor(a), t = smooth(0, 1, a - i), row = Math.min(11, Math.floor(level)), s = level - row
  const p = REACH[i % 24]!, q = REACH[(i + 1) % 24]!
  return mix(mix(p[row]!, q[row]!, t), mix(p[row + 1]!, q[row + 1]!, t), s)
}
export const heightOf = (level: number): number => { const i = Math.min(11, Math.floor(level)); return mix(LEVELS[i]!, LEVELS[i + 1]!, level - i) }
/** Height of the ground at a point. */
export function groundAt(x: number, z: number): number {
  const bearing = (Math.atan2(x, -z) * 180) / Math.PI, far = Math.hypot(x, z)
  for (let level = 0; level < 12; level += 0.25) if (reach(bearing, level + 0.25) >= far) return heightOf(level + 0.25)
  return 0
}

// --- The light --------------------------------------------------------------------------------
export interface Flood { at: Vec; far: number; power: number }
export interface Lights { castle: readonly Flood[]; christ: readonly Flood[]; street: readonly Flood[]; streetTop?: number }
const AMBER: Vec = [1, 0.56, 0.21], PEARL: Vec = [1, 0.9, 0.74], SODIUM: Vec = [1, 0.5, 0.17]
/** How much of them each thing gets, in the order of its names. */
const GAIN = [0.42, 0.5, 0.62, 0.5, 0.56, 0.5, 0, 0.4, 0.3, 0.4, 0] as const
/** Nothing over this is reached by a street lamp. */
const STREET_TOP = 48

export interface Block { x: number; z: number; wide: number; deep: number; turn?: number; from: number; to: number; kind: number; batter?: number; ragged?: number; share?: number }
export interface Cloth {
  kind: number; flip?: boolean; wrap?: boolean; thin?: number
  /** How much of the floodlights gets there, and how much of the sky. */
  share?: (i: number, j: number, p: Vec) => number; open?: (i: number, j: number) => number
}

/** Points there is room for. */
const ROOM = 26000
const packed = (light: number): number => Math.min(255, Math.sqrt(light / 6) * 255)

/** Everything in one piece, turned and packed as the card wants it. */
export class Model {
  count = 0
  /** Its cloths with half as many threads each way, for whoever will never see them larger than a finger. */
  coarse = false
  readonly at: Float32Array
  readonly face: Int8Array
  readonly lit: Uint8Array
  readonly index: number[] = []
  /** The same with every other thread of its cloths, between corners of the fine ones: it is lit just as they are. */
  readonly plain: number[] = []
  private readonly cos: number
  private readonly sin: number
  constructor(private readonly lights: Lights, room = ROOM, turn = TURN) {
    this.at = new Float32Array(room * 3)
    this.face = new Int8Array(room * 4)
    this.lit = new Uint8Array(room * 4)
    this.cos = Math.cos(turn)
    this.sin = Math.sin(turn)
  }

  /** What the lamps of a kind leave on a point. */
  private sum(lamps: readonly Flood[], p: Vec, nx: number, ny: number, nz: number, soft: number): number {
    let sum = 0
    for (let i = 0; i < lamps.length; i += 1) {
      const { at, far, power } = lamps[i]!, dx = at[0] - p[0], dy = at[1] - p[1], dz = at[2] - p[2], d2 = dx * dx + dy * dy + dz * dz
      const fall = 1 + d2 / (far * far)
      if (fall > 40) continue // too far to tell
      const facing = (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2) + soft
      if (facing > 0) sum += (facing * power) / (fall * Math.sqrt(fall))
    }
    return sum
  }

  /** `share`: what is left of it past whatever stands in the way. */
  private light(p: Vec, nx: number, ny: number, nz: number, kind: number, share: number): Vec {
    const his = kind === STATUE || kind === IRON, tint = his ? PEARL : AMBER, gain = GAIN[kind]! * share
    const near = this.sum(his ? this.lights.christ : this.lights.castle, p, nx, ny, nz, his ? 0.18 : 0.06) * gain
    const street = p[1] < (this.lights.streetTop ?? STREET_TOP) ? this.sum(this.lights.street, p, nx, ny, nz, 0.12) * gain : 0
    return [tint[0] * near + SODIUM[0] * street, tint[1] * near + SODIUM[1] * street, tint[2] * near + SODIUM[2] * street]
  }

  /** `last`: half its thickness if it is his or a lamp, which never get thinner than a pixel; for the rest, how much sky it sees. */
  vertex(p: Vec, nx: number, ny: number, nz: number, kind: number, share: number, last: number, own?: Vec): number {
    const id = this.count, light = own ?? this.light(p, nx, ny, nz, kind, share), { at, face, lit, cos, sin } = this, i = id * 3, k = id * 4
    this.count += 1
    at[i] = p[0] * cos - p[2] * sin
    at[i + 1] = p[1]
    at[i + 2] = p[0] * sin + p[2] * cos
    face[k] = (nx * cos - nz * sin) * 127
    face[k + 1] = ny * 127
    face[k + 2] = (nx * sin + nz * cos) * 127
    face[k + 3] = kind
    lit[k] = packed(light[0])
    lit[k + 1] = packed(light[1])
    lit[k + 2] = packed(light[2])
    lit[k + 3] = Math.min(255, last * 100)
    return id
  }

  /**
   * A cloth of points, `cols` across and `rows` down. Its outside is where across x down points, or the other side
   * if `flip`. `wrap`: its last column is its first one. `thin`: half of what it measures at its narrowest.
   */
  cloth(cols: number, rows: number, point: (i: number, j: number) => Vec, { kind, flip = false, wrap = false, thin = 1, share, open }: Cloth): void {
    if (this.coarse) {
      // Every other thread of it, where there are enough: the same cloth, asked for the same points.
      const some = (all: number): number => (all < 6 ? all : Math.ceil(all / 2)), c = some(cols), r = some(rows)
      if (c < cols || r < rows) {
        const x = (i: number): number => Math.round((i * cols) / c), y = (j: number): number => Math.round((j * rows) / r)
        this.coarse = false
        this.cloth(c, r, (i, j) => point(x(i), y(j)), { kind, flip, wrap, thin, ...(share && { share: (i, j, at) => share(x(i), y(j), at) }), ...(open && { open: (i, j) => open(x(i), y(j)) }) })
        this.coarse = true
        return
      }
    }
    const p: Vec[] = []
    for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= cols; i += 1) p.push(point(wrap ? i % cols : i, j))
    const at = (i: number, j: number): Vec => p[j * (cols + 1) + i]!
    const first = this.count, sign = flip ? -1 : 1
    for (let j = 0; j <= rows; j += 1) for (let i = 0; i <= cols; i += 1) {
      const a = at(i > 0 ? i - 1 : wrap ? cols - 1 : 0, j), b = at(i < cols ? i + 1 : wrap ? 1 : cols, j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(rows, j + 1))
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2]
      const nx = (uy * vz - uz * vy) * sign, ny = (uz * vx - ux * vz) * sign, nz = (ux * vy - uy * vx) * sign, long = Math.sqrt(nx * nx + ny * ny + nz * nz)
      const here = at(i, j), lamp = share ? share(i, j, here) : 1, last = open ? open(i, j) : thin
      if (long > 1e-9) { this.vertex(here, nx / long, ny / long, nz / long, kind, lamp, last); continue }
      // Where a whole row meets in a point, it looks away from the rows before it.
      let ax = 0, ay = 0, az = 0
      for (let k = 0; k < cols; k += 1) { const q = at(k, j ? Math.max(0, j - 3) : Math.min(rows, 3)); ax += q[0] / cols; ay += q[1] / cols; az += q[2] / cols }
      const away = Math.hypot(here[0] - ax, here[1] - ay, here[2] - az) || 1
      this.vertex(here, (here[0] - ax) / away, (here[1] - ay) / away, (here[2] - az) / away, kind, lamp, last)
    }
    const weave = (into: number[], across: readonly number[], down: readonly number[]): void => {
      for (let j = 0; j + 1 < down.length; j += 1) for (let i = 0; i + 1 < across.length; i += 1) {
        const top = first + down[j]! * (cols + 1), foot = first + down[j + 1]! * (cols + 1), a = top + across[i]!, b = top + across[i + 1]!, c = foot + across[i]!, d = foot + across[i + 1]!
        if (flip) into.push(a, d, b, a, c, d)
        else into.push(a, b, d, a, d, c)
      }
    }
    const some = (all: number, n: number): number[] => Array.from({ length: n + 1 }, (_, k) => Math.round((k * all) / n)), half = (all: number): number[] => some(all, all < 6 ? all : Math.ceil(all / 2))
    weave(this.index, some(cols, cols), some(rows, rows))
    weave(this.plain, half(cols), half(rows))
  }

  /** A flat face with three or four corners. `last`, as in a vertex. */
  face4(corners: readonly Vec[], kind: number, share = 1, last = 1): void {
    const [a, b] = corners as readonly [Vec, Vec], d = corners[corners.length - 1]!
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, one = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    const first = this.count
    for (const corner of corners) this.vertex(corner, nx * one, ny * one, nz * one, kind, share, last)
    for (let i = 2; i < corners.length; i += 1) for (const into of [this.index, this.plain]) into.push(first, first + i - 1, first + i)
  }

  /** Eight faces round a middle: a tree in a yard; or, if it burns by itself, a street lamp, which far away is still a whole pixel and does not blink. */
  gem([x, y, z]: Vec, wide: number, high: number, kind: number, power = 0): void {
    const own: Vec | undefined = power ? [SODIUM[0] * power, SODIUM[1] * power, SODIUM[2] * power] : undefined, first = this.count
    for (const [nx, ny, nz] of [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]] as const) this.vertex([x + nx * wide, y + ny * (power || ny > 0 ? high : high * 0.3), z + nz * wide], nx, ny, nz, kind, 1, power ? wide : 1, own)
    for (let k = 1; k <= 4; k += 1) for (const into of [this.index, this.plain]) into.push(first, first + (k % 4) + 1, first + k, first + 5, first + k, first + (k % 4) + 1)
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
      const cols = ragged ? Math.max(2, Math.min(8, Math.round(long / 2))) : 1, rows = ragged || to - from > 6 ? 4 : 1
      this.cloth(cols, rows, (i, j) => on(mix(u0, u1, i / cols), mix(v0, v1, i / cols), 1 - j / rows), { kind, flip: true, share: (_i, _j, p) => share * (ragged ? mix(0.7, 1.2, noise(p[0] * 0.3, p[1] * 0.22, p[2] * 0.3)) : 1) })
    }
    // The top, somewhat sunk between its edges.
    const cols = ragged ? 3 : 1
    this.cloth(cols, cols, (i, j) => { const u = (i / cols) * 2 - 1, v = (j / cols) * 2 - 1, p = on(u, v, 1); return ragged && Math.max(Math.abs(u), Math.abs(v)) < 0.9 ? [p[0], p[1] - 0.9, p[2]] : p }, { kind, flip: true, share: () => share })
  }
}
