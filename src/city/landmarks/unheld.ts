/**
 * For the tests: the edges of the flat roofs and floors that nothing holds up.
 * From each step along an edge, just under it, one looks down into the building
 * as from a flight: a wall has to be met before the depth of a good eave. Where
 * something else stands in front, or the edge is indoors, nobody sees it.
 */
import { type CityIndex, heightOf, PARAPET, WALL_BYTES } from '../format'
import type { Landmark } from './index'
import { floorsKept } from './remade'
import { within as holds } from './roofs'

type Spot = readonly [number, number, number]
export interface Unheld { name: string; x: number; y: number; z: number; metres: number }

/** Metres of eave with nothing under them that are still an eave; how far below the edge one looks; and how wide a street has to be to fly along it. */
const EAVE = 1.55, UNDER = 0.55, ACROSS = 12
/** The slope of the look: the one with which the flights look at a roof far ahead. */
const DOWN = Math.sin((22 * Math.PI) / 180), ALONG = Math.cos((22 * Math.PI) / 180)
const CELL = 4, REACH = 40
/** Of what is carved, how much counts: what is there from afar, or every bit of it. */
type Fine = 0 | 3

/**
 * Everything that stands, houses and landmarks: two million faces in long arrays, and the ones of each square of four
 * metres one after another, so that a look goes only through the squares it crosses.
 */
class City {
  private readonly spots: Float32Array
  private readonly ways: Float32Array
  private readonly low: Float32Array
  private readonly high: Float32Array
  /** Which landmark it is of, from 1 on, or 0 for a house; and whether only who stands near sees it. */
  private readonly whose: Uint8Array
  private readonly near: Uint8Array
  /** Half of the wall of a house, that knows of the whole. */
  private readonly sheet: Uint8Array
  private readonly from: Uint32Array
  private readonly list: Uint32Array
  private count = 0
  private x0 = Infinity
  private z0 = Infinity
  private wide = 0
  private deep = 0
  /** What `above` found. */
  readonly tops: number[] = []
  readonly owners: number[] = []

  constructor(landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer, kept: Uint8Array) {
    const room = landmarks.reduce((sum, { stone }) => sum + stone.upTo[3] / 3, 0) + index.tiles.reduce((sum, tile) => sum + tile[3]! * 2 + tile[7]! / 3, 0), view = new DataView(buffer)
    this.spots = new Float32Array(room * 9)
    this.ways = new Float32Array(room * 3)
    this.low = new Float32Array(room)
    this.high = new Float32Array(room)
    this.whose = new Uint8Array(room)
    this.near = new Uint8Array(room)
    this.sheet = new Uint8Array(room)
    landmarks.forEach(({ stone: { position: p, index: corners, upTo } }, k) => {
      for (let i = 0; i < upTo[3]; i += 3) {
        const a = corners[i]! * 3, b = corners[i + 1]! * 3, c = corners[i + 2]! * 3
        this.put(p[a]!, p[a + 1]!, p[a + 2]!, p[b]!, p[b + 1]!, p[b + 2]!, p[c]!, p[c + 1]!, p[c + 2]!, k + 1, i < upTo[0] ? 0 : 1)
      }
    })
    for (const tile of index.tiles) {
      for (let i = 0; i < tile[3]!; i += 1) {
        const at = tile[2]! + i * WALL_BYTES, low = view.getUint8(at + 14), top = Math.min(view.getUint8(at + 15), kept[view.getUint16(at + 12, true)]!)
        if (low >= top) continue
        const y0 = heightOf(low), y1 = heightOf(top) + PARAPET, x0 = view.getInt16(at, true) / 10, z0 = view.getInt16(at + 2, true) / 10, x1 = view.getInt16(at + 4, true) / 10, z1 = view.getInt16(at + 6, true) / 10
        this.sheet[this.count] = 1
        this.put(x0, y0, z0, x1, y1, z1, x1, y0, z1, 0, 0)
        this.put(x0, y0, z0, x0, y1, z0, x1, y1, z1, 0, 0)
      }
      const roof = new Uint16Array(buffer, tile[6]!, tile[7]!), x = (k: number): number => view.getInt16(tile[4]! + roof[k]! * 8, true) / 10, z = (k: number): number => view.getInt16(tile[4]! + roof[k]! * 8 + 2, true) / 10
      const y = (k: number): number => { const at = tile[4]! + roof[k]! * 8, floors = Math.min(view.getUint8(at + 6), kept[view.getUint16(at + 4, true)]!); return floors ? heightOf(floors) : 0 }
      for (let i = 0; i < roof.length; i += 3) if (y(i) > 0) this.put(x(i), y(i), z(i), x(i + 1), y(i + 1), z(i + 1), x(i + 2), y(i + 2), z(i + 2), 0, 0)
    }
    // Into its squares each: first how many there are in every one, and then where.
    const { spots: s, count } = this
    let x1 = -Infinity, z1 = -Infinity
    for (let i = 0; i < count * 9; i += 3) { this.x0 = Math.min(this.x0, s[i]!); x1 = Math.max(x1, s[i]!); this.z0 = Math.min(this.z0, s[i + 2]!); z1 = Math.max(z1, s[i + 2]!) }
    this.wide = Math.floor((x1 - this.x0) / CELL) + 1
    this.deep = Math.floor((z1 - this.z0) / CELL) + 1
    this.from = new Uint32Array(this.wide * this.deep + 1)
    const each = (then: (square: number, face: number) => void): void => {
      for (let f = 0; f < count; f += 1) {
        const o = f * 9, i0 = this.square(Math.min(s[o]!, s[o + 3]!, s[o + 6]!) - this.x0), i1 = this.square(Math.max(s[o]!, s[o + 3]!, s[o + 6]!) - this.x0), j0 = this.square(Math.min(s[o + 2]!, s[o + 5]!, s[o + 8]!) - this.z0), j1 = this.square(Math.max(s[o + 2]!, s[o + 5]!, s[o + 8]!) - this.z0)
        for (let i = i0; i <= i1; i += 1) for (let j = j0; j <= j1; j += 1) then(i * this.deep + j, f)
      }
    }
    each((square) => { this.from[square + 1]! += 1 })
    for (let k = 1; k < this.from.length; k += 1) this.from[k]! += this.from[k - 1]!
    this.list = new Uint32Array(this.from[this.from.length - 1]!)
    const next = this.from.slice()
    each((square, face) => { this.list[next[square]!++] = face })
  }
  private square(v: number): number { return Math.floor(v / CELL) }
  private put(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, whose: number, near: number): void {
    const ex = bx - ax, ey = by - ay, ez = bz - az, fx = cx - ax, fy = cy - ay, fz = cz - az, x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx, l = Math.sqrt(x * x + y * y + z * z)
    if (l < 1e-6) return
    const { spots, ways, count } = this, o = count * 9, n = count * 3
    spots[o] = ax; spots[o + 1] = ay; spots[o + 2] = az; spots[o + 3] = bx; spots[o + 4] = by; spots[o + 5] = bz; spots[o + 6] = cx; spots[o + 7] = cy; spots[o + 8] = cz
    ways[n] = x / l; ways[n + 1] = y / l; ways[n + 2] = z / l
    this.low[count] = Math.min(ay, by, cy)
    this.high[count] = Math.max(ay, by, cy)
    this.whose[count] = whose
    this.near[count] = near
    this.count += 1
  }
  private within(face: number, x: number, y: number, z: number): boolean {
    const { spots: s, ways } = this, nx = ways[face * 3]!, ny = ways[face * 3 + 1]!, nz = ways[face * 3 + 2]!, o = face * 9
    for (let k = 0; k < 9; k += 3) {
      const p = o + k, q = o + (k === 6 ? 0 : k + 3), ex = s[q]! - s[p]!, ey = s[q + 1]! - s[p + 1]!, ez = s[q + 2]! - s[p + 2]!, fx = x - s[p]!, fy = y - s[p + 1]!, fz = z - s[p + 2]!
      if ((ey * fz - ez * fy) * nx + (ez * fx - ex * fz) * ny + (ex * fy - ey * fx) * nz <= -0.02) return false
    }
    return true
  }
  /** How high the face is over that spot of the plan. */
  private over(face: number, x: number, z: number): number {
    const { spots: s, ways } = this, o = face * 9, n = face * 3
    return s[o + 1]! - ((x - s[o]!) * ways[n]! + (z - s[o + 2]!) * ways[n + 2]!) / ways[n + 1]!
  }
  /** Goes from `p` along `d` until something stands in the way, no farther than `reach`: how far that is, or Infinity; and whether one sees it from inside its house. */
  look([px, py, pz]: Spot, [dx, dy, dz]: Spot, reach: number, fine: Fine, own = -1): readonly [far: number, inside: boolean] {
    const { spots: s, ways, low, high, from, list } = this
    let i = this.square(px - this.x0), j = this.square(pz - this.z0), best = Infinity, inside = false, s0 = 0
    const stepX = Math.sign(dx), stepZ = Math.sign(dz), overX = CELL / Math.abs(dx), overZ = CELL / Math.abs(dz)
    let sx = stepX ? ((i + (stepX > 0 ? 1 : 0)) * CELL + this.x0 - px) / dx : Infinity, sz = stepZ ? ((j + (stepZ > 0 ? 1 : 0)) * CELL + this.z0 - pz) / dz : Infinity
    while (s0 <= reach && s0 <= best && i >= 0 && j >= 0 && i < this.wide && j < this.deep) {
      const s1 = Math.min(sx, sz, reach), y0 = Math.min(py + dy * s0, py + dy * s1) - 0.05, y1 = Math.max(py + dy * s0, py + dy * s1) + 0.05, square = i * this.deep + j
      for (let k = from[square]!; k < from[square + 1]!; k += 1) {
        const face = list[k]!
        if (high[face]! < y0 || low[face]! > y1 || (!fine && this.near[face]!)) continue
        const n = face * 3, o = face * 9, nx = ways[n]!, ny = ways[n + 1]!, nz = ways[n + 2]!, v = dx * nx + dy * ny + dz * nz
        if (Math.abs(v) < 0.02) continue
        const t = ((s[o]! - px) * nx + (s[o + 1]! - py) * ny + (s[o + 2]! - pz) * nz) / v
        if (t < 0 || t >= best || t > reach || !this.within(face, px + dx * t, py + dy * t, pz + dz * t)) continue
        best = t
        inside = this.whose[face] === own || (!this.whose[face] && v > 0)
      }
      s0 = Math.min(sx, sz)
      if (sx < sz) { sx += overX; i += stepX } else { sz += overZ; j += stepZ }
    }
    return [best, inside]
  }
  /**
   * The walls of houses between that spot of the plan and `reach` metres along `d`: in `tops`, two by two, from which height to
   * which. One goes from side to side, so for every floor at once.
   */
  walls(x: number, z: number, dx: number, dz: number, reach: number): void {
    const { spots: s, from, list, tops } = this, i0 = this.square(x - this.x0), j0 = this.square(z - this.z0), i1 = this.square(x + dx * reach - this.x0), j1 = this.square(z + dz * reach - this.z0)
    tops.length = 0
    for (let i = Math.max(0, Math.min(i0, i1)); i <= Math.max(i0, i1) && i < this.wide; i += 1) for (let j = Math.max(0, Math.min(j0, j1)); j <= Math.max(j0, j1) && j < this.deep; j += 1) {
      const square = i * this.deep + j
      for (let k = from[square]!; k < from[square + 1]!; k += 1) {
        const face = list[k]!
        if (!this.sheet[face]!) continue
        const o = face * 9, ex = s[o + 3]! - s[o]!, ez = s[o + 5]! - s[o + 2]!, fx = s[o]! - x, fz = s[o + 2]! - z, area = dx * ez - dz * ex, l = Math.sqrt(ex * ex + ez * ez)
        if (Math.abs(area) < 0.02 * l) continue
        const t = (fx * ez - fz * ex) / area, u = (fx * dz - fz * dx) / area
        if (t >= 0 && t <= reach && u * l > -0.005 && u * l < l + 0.005) tops.push(this.low[face]!, this.high[face]!)
      }
    }
  }
  /** What there is over and under a spot of the plan: heights in `tops`, and of whom in `owners`. */
  above(x: number, z: number, fine: Fine): void {
    this.tops.length = this.owners.length = 0
    const i = this.square(x - this.x0), j = this.square(z - this.z0)
    if (i < 0 || j < 0 || i >= this.wide || j >= this.deep) return
    const square = i * this.deep + j
    for (let k = this.from[square]!; k < this.from[square + 1]!; k += 1) {
      const face = this.list[k]!
      if ((!fine && this.near[face]!) || Math.abs(this.ways[face * 3 + 1]!) < 0.02) continue
      const y = this.over(face, x, z)
      if (this.within(face, x, y, z)) { this.tops.push(y); this.owners.push(this.whose[face]!) }
    }
  }
  /** Whether the roof goes on at this spot, half a metre up or down. */
  goesOn(x: number, y: number, z: number): boolean {
    const i = this.square(x - this.x0), j = this.square(z - this.z0)
    if (i < 0 || j < 0 || i >= this.wide || j >= this.deep) return false
    const square = i * this.deep + j
    for (let k = this.from[square]!; k < this.from[square + 1]!; k += 1) {
      const face = this.list[k]!
      if (this.high[face]! < y - 0.5 || this.low[face]! > y + 0.5 || Math.abs(this.ways[face * 3 + 1]!) < 0.3) continue
      const at = this.over(face, x, z)
      if (Math.abs(at - y) <= 0.5 && this.within(face, x, at, z)) return true
    }
    return false
  }
  /** The corners of the level faces of one landmark, but for its pavements: nine numbers each. */
  level(whose: number): number[] {
    const flat: number[] = []
    for (let f = 0; f < this.count; f += 1) if (this.whose[f] === whose && Math.abs(this.ways[f * 3 + 1]!) > 0.97 && this.spots[f * 9 + 1]! > 2.4) for (let k = 0; k < 9; k += 1) flat.push(this.spots[f * 9 + k]!)
    return flat
  }
}

/** The one that both questions are asked of, for as long as the landmarks are the same ones. `kept` are the floors that the houses keep. */
const cities = new WeakMap<readonly Landmark[], { buffer: ArrayBuffer; kept: Uint8Array; city: City }>()
function stood(landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer): { kept: Uint8Array; city: City } {
  const known = cities.get(landmarks)
  if (known?.buffer === buffer) return known
  const kept = floorsKept(index, buffer), made = { buffer, kept, city: new City(landmarks, index, buffer, kept) }
  cities.set(landmarks, made)
  return made
}

/** Every edge with its metres, a row for each stretch. The houses beside hold up some roofs and hide others. */
export function unheld(landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer): Unheld[] {
  const { city } = stood(landmarks, index, buffer)
  return landmarks.flatMap(({ name }, own) => edges(city.level(own + 1)).flatMap(([a, b, c]): Unheld[] => {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.5))
    let [ox, oz] = [(b[2] - a[2]) / l, (a[0] - b[0]) / l], bare = 0
    if ((c[0] - a[0]) * ox + (c[2] - a[2]) * oz > 0) [ox, oz] = [-ox, -oz]
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t, p: Spot = [x + ox * 0.05, y - UNDER, z + oz * 0.05]
      if (city.goesOn(x + ox * 0.12, y, z + oz * 0.12)) continue
      // Straight in, and to both sides: by a corner the wall is there, on the slant. Before the long look, that most never need.
      if (TURNS.some(([s, k]) => city.look(p, [-(ox * k - oz * s) * ALONG, -DOWN, -(ox * s + oz * k) * ALONG], EAVE / ALONG / k, 3)[0] < Infinity)) continue
      const [far, inside] = city.look(p, [ox * ALONG, DOWN, oz * ALONG], REACH, 3, own + 1)
      if (far >= (inside ? REACH : ACROSS)) bare += 1
    }
    return bare ? [{ name, x: (a[0] + b[0]) / 2, y: a[1], z: (a[2] + b[2]) / 2, metres: (bare / n) * l }] : []
  }))
}
const TURNS = [0, 0.9, -0.9].map((turn) => [Math.sin(turn), Math.cos(turn)] as const)

/**
 * A stretch of the outline of a plain house that has neither a wall nor another house against it, and between which
 * floors; in the units of its records. `tiled`: its roof stands out of the wall.
 */
export interface Gap { body: number; line: readonly [number, number, number, number]; low: number; top: number; metres: number; tiled: boolean }
/** How far a wall may be from the outline of its roof, and how far in one starts to look; and how short is too short to look for. */
const SHY = 0.45, IN = 0.75, STEP = 0.5, SHORT = 1
/** An outline by its edges: where each starts and ends in decimetres, and the third corner of its triangle, that says which side is in. */
interface Rim { floors: number; tiled: boolean; edges: Map<number, readonly [x0: number, z0: number, x1: number, z1: number, rx: number, rz: number]> }

export function gaps(landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer): Gap[] {
  const { kept, city } = stood(landmarks, index, buffer), view = new DataView(buffer), rims = new Map<number, Rim>(), ids = new Map<number, number>()
  const id = (x: number, z: number): number => { const key = (x + 32768) * 65536 + z + 32768, known = ids.get(key); if (known !== undefined) return known; ids.set(key, ids.size); return ids.size - 1 }
  for (const tile of index.tiles) {
    const roof = new Uint16Array(buffer, tile[6]!, tile[7]!), at = (k: number): number => tile[4]! + roof[k]! * 8
    for (let i = 0; i < roof.length; i += 3) {
      const body = view.getUint16(at(i) + 4, true)
      if (!kept[body]) continue
      let rim = rims.get(body)
      if (!rim) rims.set(body, rim = { floors: Math.min(kept[body]!, view.getUint8(at(i) + 6)), tiled: view.getUint8(at(i) + 7) > 0, edges: new Map() })
      const x = [0, 1, 2].map((k) => view.getInt16(at(i + k), true)), z = [0, 1, 2].map((k) => view.getInt16(at(i + k) + 2, true)), own = x.map((v, k) => id(v, z[k]!))
      // An edge that two triangles share is no edge of the roof.
      for (let p = 0; p < 3; p += 1) { const q = (p + 1) % 3, r = (p + 2) % 3; if (!rim.edges.delete(own[q]! * 2 ** 24 + own[p]!)) rim.edges.set(own[p]! * 2 ** 24 + own[q]!, [x[p]!, z[p]!, x[q]!, z[q]!, x[r]!, z[r]!]) }
    }
  }
  return [...rims].flatMap(([body, { floors, tiled, edges: rim }]) => [...rim.values()].flatMap(([x0, z0, x1, z1, rx, rz]): Gap[] => {
    const l = Math.hypot(x1 - x0, z1 - z0) / 10, n = Math.round(l / STEP)
    if (l < SHORT) return []
    // As the walls go: with the street on the same hand.
    const back = (rx - x0) * (z1 - z0) > (rz - z0) * (x1 - x0), side = back ? -10 : 10, [ox, oz] = [(z1 - z0) / l / side, (x0 - x1) / l / side]
    const at = (i: number): readonly [number, number] => [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]
    const bare = Array.from({ length: n }, (_, i): readonly [low: number, top: number] => {
      const [xd, zd] = at(i + 0.5), x = xd / 10, z = zd / 10, inX = x - ox * IN, inZ = z - oz * IN
      // Above a floor that has its wall there is air: what one meets up there is an eave, and not the house next door.
      let low = floors, top = 0, air = Infinity, asked = false
      city.above(x + ox * 0.3, z + oz * 0.3, 0)
      const over = city.tops.slice(), owners = city.owners.slice()
      for (let floor = floors - 1; floor >= 0; floor -= 1) {
        const y = floor ? heightOf(floor) + 1.5 : 2
        let up = Infinity, whose = 0
        for (let k = 0; k < over.length; k += 1) if (over[k]! >= y && over[k]! < up) { up = over[k]!; whose = owners[k]! }
        if (up < Infinity && !whose) break // into the house next door
        if (!asked) { city.walls(inX, inZ, ox, oz, IN + SHY); asked = true }
        let walled = false
        for (let k = 0; k < city.tops.length && !walled; k += 2) walled = city.tops[k]! <= y && city.tops[k + 1]! >= y
        if (walled || city.look([inX, y, inZ], [ox, 0, oz], IN + SHY, 0)[0] < Infinity) { air = y; continue }
        if (up < air) break
        low = Math.min(low, floor)
        top = Math.max(top, floor + 1)
      }
      return [low, top]
    })
    const runs: Gap[] = []
    for (let i = 0, j = 0; i < n; i = j) {
      const [low, top] = bare[i]!
      while (j < n && bare[j]![0] === low && bare[j]![1] === top) j += 1
      const [a, b] = [at(i), at(j)].map(([x, z]) => [Math.round(x), Math.round(z)] as const) as [readonly [number, number], readonly [number, number]], metres = ((j - i) / n) * l
      if (low < top && metres >= SHORT) runs.push({ body, line: back ? [...b, ...a] : [...a, ...b], low, top, metres, tiled })
    }
    return runs
  }))
}

/** How much of each plan of the data, but for its courts, has something built over it: 0 to 1, on a grid of a metre. */
export function covered(landmarks: readonly Landmark[], index: CityIndex): { name: string; part: number }[] {
  const over = new Set<number>(), key = (x: number, z: number): number => (x + 4096) * 16384 + z + 4096
  for (const { stone } of landmarks) for (let i = 0; i < stone.upTo[3]; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k): Spot => { const o = stone.index[i + k]! * 3; return [stone.position[o]!, stone.position[o + 1]!, stone.position[o + 2]!] }) as [Spot, Spot, Spot]
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]), side = (p: Spot, q: Spot, x: number, z: number): boolean => ((q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0])) / area > -1e-3
    if (Math.abs(area) < 0.05 || Math.max(a[1], b[1], c[1]) < 2.4) continue
    for (let x = Math.ceil(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x += 1) for (let z = Math.ceil(Math.min(a[2], b[2], c[2])); z <= Math.max(a[2], b[2], c[2]); z += 1) if (side(a, b, x, z) && side(b, c, x, z) && side(c, a, x, z)) over.add(key(x, z))
  }
  return Object.entries(index.plans).flatMap(([name, rings]) => rings.map((ring) => {
    const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])]
    let all = 0, built = 0
    for (let x = Math.ceil(Math.min(...xs)); x <= Math.max(...xs); x += 1) for (let z = Math.ceil(Math.min(...zs)); z <= Math.max(...zs); z += 1) if (holds(ring, x, z) && !index.courts[name]?.some((court) => holds(court, x, z))) { all += 1; if (over.has(key(x, z))) built += 1 }
    return { name, part: built / all }
  }))
}

/** The outline of the flat sheets of 12 m² or more, each side with the third corner of its triangle: a cornice or a capital is not one. */
function edges(flat: readonly number[]): (readonly [Spot, Spot, Spot])[] {
  // Corners a couple of centimetres apart are one, and have a number.
  const ids = new Map<number, number>(), corner = new Uint32Array(flat.length / 3), whole = (v: number): number => Math.round(v * 50)
  for (let i = 0; i < corner.length; i += 1) {
    const key = ((whole(flat[i * 3]!) + 2 ** 18) * 2 ** 19 + whole(flat[i * 3 + 2]!) + 2 ** 18) * 2 ** 13 + whole(flat[i * 3 + 1]!)
    let id = ids.get(key)
    if (id === undefined) ids.set(key, id = ids.size)
    corner[i] = id
  }
  const up = Uint32Array.from({ length: ids.size }, (_, i) => i), area = new Float64Array(ids.size), open = new Map<number, number>()
  const after = (i: number): number => (i % 3 === 2 ? i - 2 : i + 1)
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i }
  for (let i = 0; i < corner.length; i += 3) { up[top(corner[i + 1]!)] = top(corner[i]!); up[top(corner[i + 2]!)] = top(corner[i]!) }
  for (let i = 0; i < corner.length; i += 3) { const o = i * 3; area[top(corner[i]!)]! += Math.abs((flat[o + 3]! - flat[o]!) * (flat[o + 8]! - flat[o + 2]!) - (flat[o + 5]! - flat[o + 2]!) * (flat[o + 6]! - flat[o]!)) / 2 }
  for (let i = 0; i < corner.length; i += 1) {
    if (area[top(corner[i]!)]! < 12) continue
    const p = corner[i]!, q = corner[after(i)]!, key = Math.min(p, q) * ids.size + Math.max(p, q)
    if (!open.delete(key)) open.set(key, i)
  }
  const spot = (i: number): Spot => [flat[i * 3]!, flat[i * 3 + 1]!, flat[i * 3 + 2]!]
  // The end of a strip narrower than half a metre is the end of a moulding.
  return [...open.values()].map((i) => [spot(i), spot(after(i)), spot(after(after(i)))] as const)
    .filter(([a, b, c]) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); return l >= 0.3 && Math.abs((c[0] - a[0]) * (b[2] - a[2]) - (c[2] - a[2]) * (b[0] - a[0])) / l >= 0.5 })
}
