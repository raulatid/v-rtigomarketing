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
interface Face { a: Spot; b: Spot; c: Spot; n: Spot; whose: string }
export interface Unheld { name: string; x: number; y: number; z: number; metres: number }

/** Metres of eave with nothing under them that are still an eave; how far below the edge one looks; and how wide a street has to be to fly along it. */
const EAVE = 1.55, UNDER = 0.55, ACROSS = 12
/** The slope of the look: the one with which the flights look at a roof far ahead. */
const DOWN = Math.sin((22 * Math.PI) / 180), ALONG = Math.cos((22 * Math.PI) / 180)
const CELL = 4, SPAN = 4096, REACH = 40

const cell = (v: number): number => Math.floor((v + 4000) / CELL)
function face(whose: string, a: Spot, b: Spot, c: Spot): Face | null {
  const [ex, ey, ez] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [fx, fy, fz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx, l = Math.hypot(x, y, z)
  return l < 1e-6 ? null : { a, b, c, n: [x / l, y / l, z / l], whose }
}
function within([x, y, z]: Spot, { a, b, c, n }: Face): boolean {
  const side = (p: Spot, q: Spot): boolean => {
    const [ex, ey, ez] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], [fx, fy, fz] = [x - p[0], y - p[1], z - p[2]]
    return (ey * fz - ez * fy) * n[0] + (ez * fx - ex * fz) * n[1] + (ex * fy - ey * fx) * n[2] > -0.02
  }
  return side(a, b) && side(b, c) && side(c, a)
}

class City {
  private readonly cells = new Map<number, Face[]>()
  put(one: Face): void {
    const { a, b, c } = one
    for (let i = cell(Math.min(a[0], b[0], c[0])); i <= cell(Math.max(a[0], b[0], c[0])); i += 1) for (let j = cell(Math.min(a[2], b[2], c[2])); j <= cell(Math.max(a[2], b[2], c[2])); j += 1) {
      const list = this.cells.get(i * SPAN + j)
      if (list) list.push(one)
      else this.cells.set(i * SPAN + j, [one])
    }
  }
  /** How far the first face is from `p` along `d`, or Infinity; and whether one sees it from inside its house. */
  look(p: Spot, d: Spot, own = '', reach = REACH): readonly [far: number, inside: boolean] {
    let best = Infinity, inside = false, last = -1
    const seen = new Set<Face>()
    for (let s = 0; s <= reach && s <= best + CELL; s += CELL / 4) {
      const at = cell(p[0] + d[0] * s) * SPAN + cell(p[2] + d[2] * s)
      if (at === last) continue
      last = at
      for (const one of this.cells.get(at) ?? []) {
        if (seen.has(one)) continue
        seen.add(one)
        const { a, n } = one, v = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
        if (Math.abs(v) < 0.02) continue
        const t = ((a[0] - p[0]) * n[0] + (a[1] - p[1]) * n[1] + (a[2] - p[2]) * n[2]) / v
        if (t >= 0 && t < best && within([p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t], one)) [best, inside] = [t, one.whose === own || (!one.whose && v > 0)]
      }
    }
    return [best, inside]
  }
  /** Whether the roof goes on at this spot, half a metre up or down. */
  goesOn(x: number, y: number, z: number): boolean {
    return (this.cells.get(cell(x) * SPAN + cell(z)) ?? []).some((one) => {
      if (Math.abs(one.n[1]) < 0.3) return false
      const at = one.a[1] - ((x - one.a[0]) * one.n[0] + (z - one.a[2]) * one.n[2]) / one.n[1]
      return Math.abs(at - y) <= 0.5 && within([x, at, z], one)
    })
  }
}

/** From one x to another: the whole city at once takes a gigabyte. */
type Strip = readonly [from: number, to: number]
const STRIP = 256
function strips({ tiles, tile, origin }: CityIndex): Strip[] {
  const xs = tiles.map((one) => one[0]! * tile - origin[0]!), first = Math.min(...xs) - STRIP
  return Array.from({ length: Math.ceil((Math.max(...xs) + STRIP - first) / STRIP) }, (_, i): Strip => [first + i * STRIP, first + (i + 1) * STRIP])
}
const about = ([from, to]: Strip, by: number): Strip => [from - by, to + by]
const touches = ([from, to]: Strip, a: number, b: number, c: number): boolean => Math.max(a, b, c) > from && Math.min(a, b, c) < to

/** Everything that stands, houses and landmarks. `buffer` is the packed city, `kept` the floors that its houses keep. */
function stood(landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer, kept: Uint8Array, strip: Strip, fineness: 0 | 3): { city: City; flats: Map<string, Face[]> } {
  const city = new City(), flats = new Map<string, Face[]>(), view = new DataView(buffer)
  const put = (one: Face | null): one is Face => { if (!one || !touches(strip, one.a[0], one.b[0], one.c[0])) return false; city.put(one); return true }
  for (const { name, stone } of landmarks) {
    const x = (i: number): number => stone.position[stone.index[i]! * 3]!, at = (i: number): Spot => { const k = stone.index[i]! * 3; return [stone.position[k]!, stone.position[k + 1]!, stone.position[k + 2]!] }, flat: Face[] = []
    for (let i = 0; i < stone.upTo[fineness]; i += 3) {
      const one = touches(strip, x(i), x(i + 1), x(i + 2)) ? face(name, at(i), at(i + 1), at(i + 2)) : null
      if (!put(one)) continue
      if (Math.abs(one.n[1]) > 0.97 && one.a[1] > 2.4) flat.push(one)
    }
    flats.set(name, flat)
  }
  for (const tile of index.tiles) {
    for (let i = 0; i < tile[3]!; i += 1) {
      const at = tile[2]! + i * WALL_BYTES, dm = (k: number): number => view.getInt16(at + k, true) / 10, low = view.getUint8(at + 14), top = Math.min(view.getUint8(at + 15), kept[view.getUint16(at + 12, true)]!)
      if (low >= top) continue
      const y0 = heightOf(low), y1 = heightOf(top) + PARAPET, [x0, z0, x1, z1] = [dm(0), dm(2), dm(4), dm(6)]
      for (const one of [face('', [x0, y0, z0], [x1, y1, z1], [x1, y0, z1]), face('', [x0, y0, z0], [x0, y1, z0], [x1, y1, z1])]) put(one)
    }
    const roof = new Uint16Array(buffer, tile[6]!, tile[7]!), corner = (k: number): Spot => {
      const at = tile[4]! + roof[k]! * 8, floors = Math.min(view.getUint8(at + 6), kept[view.getUint16(at + 4, true)]!)
      return [view.getInt16(at, true) / 10, floors ? heightOf(floors) : 0, view.getInt16(at + 2, true) / 10]
    }
    for (let i = 0; i < roof.length; i += 3) { const one = face('', corner(i), corner(i + 1), corner(i + 2)); if (one && one.a[1] > 0) put(one) }
  }
  return { city, flats }
}

/** Every edge with its metres, a row for each stretch. The houses beside hold up some roofs and hide others. */
export function unheld(landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer): Unheld[] {
  const kept = floorsKept(index, buffer)
  return strips(index).flatMap((strip) => unheldIn(strip, stood(landmarks, index, buffer, kept, about(strip, REACH + CELL), 3)))
}
function unheldIn(strip: Strip, { city, flats }: ReturnType<typeof stood>): Unheld[] {
  return [...flats].flatMap(([name, list]) => edges(list).flatMap(([a, b, c]): Unheld[] => {
    const middle = (a[0] + b[0]) / 2
    if (middle < strip[0] || middle >= strip[1]) return []
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 0.5))
    let [ox, oz] = [(b[2] - a[2]) / l, (a[0] - b[0]) / l], bare = 0
    if ((c[0] - a[0]) * ox + (c[2] - a[2]) * oz > 0) [ox, oz] = [-ox, -oz]
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t, p: Spot = [x + ox * 0.05, y - UNDER, z + oz * 0.05]
      if (city.goesOn(x + ox * 0.12, y, z + oz * 0.12)) continue
      const [far, inside] = city.look(p, [ox * ALONG, DOWN, oz * ALONG], name)
      if (far < (inside ? REACH : ACROSS)) continue
      // Straight in, and to both sides: by a corner the wall is there, on the slant.
      const held = [0, 0.9, -0.9].some((turn) => { const [s, k] = [Math.sin(turn), Math.cos(turn)]; return city.look(p, [-(ox * k - oz * s) * ALONG, -DOWN, -(ox * s + oz * k) * ALONG])[0] * ALONG * k < EAVE })
      if (!held) bare += 1
    }
    return bare ? [{ name, x: middle, y: a[1], z: (a[2] + b[2]) / 2, metres: (bare / n) * l }] : []
  }))
}

/**
 * A stretch of the outline of a plain house that has neither a wall nor another house against it, and between which
 * floors; in the units of its records. `tiled`: its roof stands out of the wall.
 */
export interface Gap { body: number; line: readonly [number, number, number, number]; low: number; top: number; metres: number; tiled: boolean }
/** How far a wall may be from the outline of its roof, and how far in one starts to look; and how short is too short to look for. */
const SHY = 0.45, IN = 0.75, STEP = 0.5, SHORT = 1
interface Rim { floors: number; tiled: boolean; edges: Map<string, readonly [x0: number, z0: number, x1: number, z1: number, rx: number, rz: number]> }

export function gaps(landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer): Gap[] {
  const kept = floorsKept(index, buffer)
  return strips(index).flatMap((strip) => gapsIn(strip, landmarks, index, buffer, kept))
}

function gapsIn(strip: Strip, landmarks: readonly Landmark[], index: CityIndex, buffer: ArrayBuffer, kept: Uint8Array): Gap[] {
  const wide = about(strip, CELL), { city } = stood(landmarks, index, buffer, kept, wide, 0), view = new DataView(buffer), rims = new Map<number, Rim>()
  for (const tile of index.tiles) {
    const roof = new Uint16Array(buffer, tile[6]!, tile[7]!), at = (k: number): number => tile[4]! + roof[k]! * 8, spot = (k: number): readonly [number, number] => [view.getInt16(at(k), true), view.getInt16(at(k) + 2, true)]
    for (let i = 0; i < roof.length; i += 3) {
      const body = view.getUint16(at(i) + 4, true), [a, b, c] = [spot(i), spot(i + 1), spot(i + 2)]
      if (!kept[body] || !touches(wide, a[0] / 10, b[0] / 10, c[0] / 10)) continue
      const rim = rims.get(body) ?? { floors: Math.min(kept[body]!, view.getUint8(at(i) + 6)), tiled: view.getUint8(at(i) + 7) > 0, edges: new Map() }
      rims.set(body, rim)
      // An edge that two triangles share is no edge of the roof.
      for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]] as const) if (!rim.edges.delete(`${q},${p}`)) rim.edges.set(`${p},${q}`, [...p, ...q, ...r])
    }
  }
  return [...rims].flatMap(([body, { floors, tiled, edges: rim }]) => [...rim.values()].flatMap(([x0, z0, x1, z1, rx, rz]): Gap[] => {
    const l = Math.hypot(x1 - x0, z1 - z0) / 10, n = Math.round(l / STEP)
    if (l < SHORT) return []
    // As the walls go: with the street on the same hand.
    const back = (rx - x0) * (z1 - z0) > (rz - z0) * (x1 - x0), side = back ? -10 : 10, [ox, oz] = [(z1 - z0) / l / side, (x0 - x1) / l / side]
    const at = (i: number): readonly [number, number] => [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n]
    const bare = Array.from({ length: n }, (_, i): readonly [low: number, top: number] => {
      const [x, z] = at(i + 0.5).map((v) => v / 10) as [number, number]
      let low = floors, top = 0
      // The rest of it is for the strip beside.
      if (x < strip[0] || x >= strip[1]) return [low, top]
      for (let floor = floors - 1; floor >= 0; floor -= 1) {
        const y = floor ? heightOf(floor) + 1.5 : 2
        if (city.look([x + ox * 0.3, y, z + oz * 0.3], [0, 1, 0])[0] < Infinity) break // into the house next door
        if (city.look([x - ox * IN, y, z - oz * IN], [ox, 0, oz], '', IN + SHY)[0] < IN + SHY) continue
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
function edges(list: readonly Face[]): (readonly [Spot, Spot, Spot])[] {
  const key = (p: Spot): string => p.map((v) => Math.round(v * 50)).join(), up = list.map((_, i) => i), first = new Map<string, number>(), area = new Map<number, number>()
  const top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]!]!; return i }
  list.forEach((one, i) => { for (const p of [one.a, one.b, one.c]) { const j = first.get(key(p)); if (j === undefined) first.set(key(p), i); else up[top(i)] = top(j) } })
  list.forEach(({ a, b, c }, i) => { const r = top(i); area.set(r, (area.get(r) ?? 0) + Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2) })
  const open = new Map<string, readonly [Spot, Spot, Spot]>()
  list.forEach(({ a, b, c }, i) => {
    if (area.get(top(i))! < 12) return
    for (const side of [[a, b, c], [b, c, a], [c, a, b]] as const) { const [p, q] = [key(side[0]), key(side[1])]; if (!open.delete(`${q}|${p}`) && !open.delete(`${p}|${q}`)) open.set(`${p}|${q}`, side) }
  })
  // The end of a strip narrower than half a metre is the end of a moulding.
  return [...open.values()].filter(([a, b, c]) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); return l >= 0.3 && Math.abs((c[0] - a[0]) * (b[2] - a[2]) - (c[2] - a[2]) * (b[0] - a[0])) / l >= 0.5 })
}
