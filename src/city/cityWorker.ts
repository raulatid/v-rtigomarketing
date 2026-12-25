/**
 * Everything heavy, off the main thread: it reads the packed city and answers
 * with buffers ready for the GPU, the light of its streets seen from above and
 * the mask of where a scooter fits.
 */
import {
  FACADE_BYTES,
  confess, gunzip, heightOf, packed, MAP_MIN, MAP_SIZE, PARAPET, WALL_BYTES, WALL_FIELDS, type CityIndex,
} from './format'
import { putBack } from './columns'
import { ownLamps, setByHand } from './grounds'
import { standLandmarks } from './landmarks/footings'
import { floorsKept, REFACED, refaced } from './landmarks/remade'
import { type Blocks, intoBlocks } from './blocks'
import { raster } from './raster'

export interface Mesh {
  position: Float32Array
  /** Walls: u, run length (cm). Roofs and ground: absent. */
  run?: Uint16Array
  /** Walls: base, top, hidden, style. Roofs: style, floors, seed, 1 if of tile. Ground: class. */
  info: Uint8Array
  /** Walls: seed, year - 1800, roof colour is the roof's. Roofs: r, g, b, and which way the building is laid. */
  tint?: Uint8Array
  normal?: Int8Array
  index: Uint32Array
  /** The index goes by blocks: of the ground, first the level parts and then the kerbs. */
  blocks?: Blocks
  bounds: [number, number, number, number, number, number]
}
/** `bare`: its roofs are drawn with those of the whole city, and are here for what is set on them. */
export interface CityTile { key: string; walls: Mesh | null; roofs: Mesh | null; ground: Mesh | null; bare?: boolean }
export interface CityData {
  index: CityIndex
  tiles: CityTile[]
  /** x, z, kind, seed */
  trees: Float32Array
  /** How wide the crown of each is, from its trunk, in metres; nought if nobody knows. */
  crowns: Float32Array
  /** x, z, facing x, facing z, kind */
  lamps: Float32Array
  crossings: Float32Array
  /** Front of every kind, `FACADE_BYTES` each: see facades.ts. */
  facades: Uint8Array
  /** RGBA, square, as many cells across as was asked for: lamplight in RGB, open sky in A. It comes by itself, a little after the rest: nothing is built with it. */
  light: Uint8Array
  /** 1 m per cell: 0 free, 1 wall, 2 water, 3 roadway. */
  mask: Uint8Array
  /** Walls again, for the things hung on them: x0 z0 x1 z1 u L base top hidden style seed facade. */
  wallList: Float32Array
}

/** Cells across the map that says how much sky each spot sees: it is blurred to some fifteen metres, so three to a cell are plenty. */
const SKY_SIZE = 1024
/** Metres across the blocks that are left out when they are not in the picture. */
const SIDE = 80
/** Packed tiles merged per side into one drawn tile. */
const MERGE = 3

export type Reply = { type: 'progress'; share: number } | { type: 'city'; data: CityData } | { type: 'light'; light: Uint8Array }

const post = (message: Reply, transfer: Transferable[] = []): void =>
  (self as unknown as Worker).postMessage(message, transfer)

confess()
self.onmessage = async (event: MessageEvent<{ base: string; bytes: number; light: number; modest?: boolean }>) => {
  const { base, bytes, light, modest = false } = event.data
  const [json, bin] = await Promise.all([
    gunzip(packed(base, 'json')),
    gunzip(packed(base, 'bin'), (seen) => post({ type: 'progress', share: Math.min(1, seen / bytes) })),
  ])
  const index = JSON.parse(new TextDecoder().decode(json)) as CityIndex
  const { data, paint } = build(index, putBack(bin, index), light, modest)
  post({ type: 'city', data }, transfers(data))
  const painted = paint()
  post({ type: 'light', light: painted }, [painted.buffer])
}

function transfers(data: CityData): Transferable[] {
  const buffers = new Set<ArrayBufferLike>()
  const add = (a?: { buffer: ArrayBufferLike }): void => { if (a) buffers.add(a.buffer) }
  for (const tile of data.tiles) {
    for (const mesh of [tile.walls, tile.roofs, tile.ground]) {
      if (mesh) [mesh.position, mesh.run, mesh.info, mesh.tint, mesh.normal, mesh.index].forEach(add)
    }
  }
  ;[data.trees, data.crowns, data.lamps, data.crossings, data.facades, data.mask, data.wallList].forEach(add)
  return [...buffers] as ArrayBuffer[]
}

/** The city, and what paints the light of its streets: with lists of its own, for the city is gone by then. */
function build(index: CityIndex, bin: ArrayBuffer, lightSize: number, modest: boolean): { data: CityData; paint: () => Uint8Array<ArrayBuffer> } {
  const view = new DataView(bin)
  const [buildingsAt] = index.sections.buildings
  const buildings = new Uint8Array(bin, buildingsAt, index.sections.buildings[1] * 8)
  /** What `landmarks/` builds anew keeps its shops, or nothing. */
  const kept = floorsKept(index, bin)
  /** Which way each building is laid, 0 to 255 for a quarter turn: that of its longest wall. */
  const lie = new Uint8Array(index.sections.buildings[1]), longest = new Float32Array(lie.length)
  for (const tile of index.tiles) for (let i = 0; i < tile[3]!; i += 1) {
    const at = tile[2]! + i * WALL_BYTES, b = view.getUint16(at + 12, true)
    const dx = view.getInt16(at + 4, true) - view.getInt16(at, true), dz = view.getInt16(at + 6, true) - view.getInt16(at + 2, true), long = dx * dx + dz * dz
    if (long <= longest[b]!) continue
    longest[b] = long
    lie[b] = Math.floor(((Math.atan2(dz, dx) / (Math.PI / 2) + 4) % 1) * 256)
  }

  /** Where walls are drawn by hand instead: nobody asks about the others. */
  const drawn = [0, 1, 2, 3].map((k) => REFACED.reduce((far, f) => k < 2 ? Math.min(far, f[k]!, f[k + 2]!) : Math.max(far, f[k - 2]!, f[k]!), k < 2 ? Infinity : -Infinity))

  // --- Tiles -----------------------------------------------------------------
  const groups = new Map<string, number[][]>()
  for (const tile of index.tiles) {
    const key = `${Math.floor(tile[0]! / MERGE)},${Math.floor(tile[1]! / MERGE)}`
    const group = groups.get(key)
    if (group) group.push(tile)
    else groups.set(key, [tile])
  }
  const wallList = new Float32Array(index.tiles.reduce((n, t) => n + t[3]!, 0) * WALL_FIELDS)
  let listed = 0
  const mask = new Uint8Array(MAP_SIZE * MAP_SIZE)
  const roadAt = (x: number, z: number): boolean => mask[Math.floor(z - MAP_MIN.z) * MAP_SIZE + Math.floor(x - MAP_MIN.x)] === 3
  const heights = new Float32Array(SKY_SIZE * SKY_SIZE)
  const tiles: CityTile[] = []
  if (modest) {
    // A telephone draws all of it with the same three materials: one mesh of each, of which only the blocks in sight are asked for.
    const all = [...groups.values()].flat()
    tiles.push({ key: 'all', walls: walls(all), roofs: roofs(all), ground: ground(all) })
    for (const [key, group] of groups) tiles.push({ key, walls: null, roofs: roofs(group, true), ground: null, bare: true })
  } else for (const [key, group] of groups) {
    tiles.push({ key, walls: walls(group), roofs: roofs(group), ground: ground(group) })
  }

  function walls(group: number[][]): Mesh | null {
    const count = group.reduce((n, t) => n + t[3]!, 0)
    if (!count) return null
    const position = new Float32Array(count * 12)
    const run = new Uint16Array(count * 8)
    const info = new Uint8Array(count * 16)
    const tint = new Uint8Array(count * 16)
    const normal = new Int8Array(count * 16)
    const indices = new Uint32Array(count * 6)
    let w = 0
    for (const tile of group) {
      for (let i = 0; i < tile[3]!; i += 1, w += 1) {
        const at = tile[2]! + i * WALL_BYTES
        const x0 = view.getInt16(at, true) / 10, z0 = view.getInt16(at + 2, true) / 10
        const x1 = view.getInt16(at + 4, true) / 10, z1 = view.getInt16(at + 6, true) / 10
        const u = view.getUint16(at + 8, true), length = view.getUint16(at + 10, true)
        const b = view.getUint16(at + 12, true) * 8
        const baseFloor = view.getUint8(at + 14), topFloor = Math.min(view.getUint8(at + 15), kept[b / 8]!), hidden = view.getUint8(at + 16)
        const p = w * 12
        if (baseFloor >= topFloor || (Math.min(x0, x1) < drawn[2]! && Math.max(x0, x1) > drawn[0]! && Math.min(z0, z1) < drawn[3]! && Math.max(z0, z1) > drawn[1]! && refaced(x0, z0, x1, z1))) {
          for (let k = p; k < p + 12; k += 3) { position[k] = x0; position[k + 2] = z0 }
          continue
        }
        const style = buildings[b]!, seed = buildings[b + 1]!, low = buildings[b + 2]!, high = buildings[b + 7]!, facade = low + high * 256
        const y0 = heightOf(baseFloor), y1 = heightOf(topFloor) + (topFloor > 1 ? PARAPET : 0.35)
        const dx = x1 - x0, dz = z1 - z0, span = Math.sqrt(dx * dx + dz * dz), nx = Math.round((dz / (span || 1)) * 127), nz = Math.round((-dx / (span || 1)) * 127)
        const u1 = Math.min(65535, u + Math.round(span * 100))
        for (let k = 0; k < 4; k += 1) {
          const far = k === 1 || k === 2, o = p + k * 3, r = w * 8 + k * 2, q = w * 16 + k * 4
          position[o] = far ? x1 : x0
          position[o + 1] = k > 1 ? y1 : y0
          position[o + 2] = far ? z1 : z0
          run[r] = far ? u1 : u
          run[r + 1] = length
          info[q] = baseFloor
          info[q + 1] = topFloor
          info[q + 2] = hidden
          info[q + 3] = style
          tint[q] = seed
          tint[q + 1] = low
          tint[q + 2] = high
          normal[q] = nx
          normal[q + 2] = nz
        }
        const v = w * 4
        const c = w * 6, o = listed * WALL_FIELDS
        indices[c] = indices[c + 3] = v
        indices[c + 1] = indices[c + 5] = v + 2
        indices[c + 2] = v + 1
        indices[c + 4] = v + 3
        wallList[o] = x0
        wallList[o + 1] = z0
        wallList[o + 2] = x1
        wallList[o + 3] = z1
        wallList[o + 4] = u / 100
        wallList[o + 5] = length / 100
        wallList[o + 6] = baseFloor
        wallList[o + 7] = topFloor
        wallList[o + 8] = hidden
        wallList[o + 9] = style
        wallList[o + 10] = seed
        wallList[o + 11] = facade
        listed += 1
      }
    }
    return { position, run, info, tint, normal, index: indices, blocks: intoBlocks(indices, position, [indices.length], SIDE, modest), bounds: boundsOf(position) }
  }

  /** `again`: they are on the maps already, and nobody draws these. */
  function roofs(group: number[][], again = false): Mesh | null {
    const count = group.reduce((n, t) => n + t[5]!, 0)
    const corners = group.reduce((n, t) => n + t[7]!, 0)
    if (!corners) return null
    const position = new Float32Array(count * 3)
    const info = new Uint8Array(count * 4)
    const tint = new Uint8Array(count * 4)
    const indices = new Uint32Array(corners)
    let v = 0, k = 0
    for (const tile of group) {
      const first = v
      for (let i = 0; i < tile[5]!; i += 1, v += 1) {
        const at = tile[4]! + i * 8
        const b = view.getUint16(at + 4, true) * 8, floors = Math.min(view.getUint8(at + 6), kept[b / 8]!), lift = floors < view.getUint8(at + 6) ? 0 : view.getUint8(at + 7)
        const x = view.getInt16(at, true) / 10, z = view.getInt16(at + 2, true) / 10
        position.set([x, floors ? heightOf(floors) + lift / 10 : -0.3, z], v * 3)
        info.set([buildings[b]!, floors, buildings[b + 1]!, lift > 0 ? 1 : 0], v * 4)
        tint.set([buildings[b + 4]!, buildings[b + 5]!, buildings[b + 6]!, lie[b / 8]!], v * 4)
      }
      const source = new Uint16Array(bin, tile[6]!, tile[7]!)
      for (let i = 0; i < source.length; i += 1) indices[k + i] = first + source[i]!
      k += source.length
    }
    if (!again) for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]! * 3, b = indices[i + 1]! * 3, c = indices[i + 2]! * 3
      raster(mask, MAP_SIZE, position, a, b, c, 1)
      raster(heights, SKY_SIZE, position, a, b, c, position[a + 1]!)
    }
    return { position, info, tint, index: indices, blocks: intoBlocks(indices, position, [indices.length], SIDE), bounds: boundsOf(position) }
  }

  function ground(group: number[][]): Mesh | null {
    const kerbs = group.reduce((n, t) => n + t[13]!, 0)
    const count = group.reduce((n, t) => n + t[9]!, 0) + kerbs * 8
    const corners = group.reduce((n, t) => n + t[11]!, 0) + kerbs * 12
    if (!corners) return null
    const position = new Float32Array(count * 3)
    const info = new Uint8Array(count * 4)
    const indices = new Uint32Array(corners)
    let v = 0, k = 0
    for (const tile of group) {
      const first = v
      for (let i = 0; i < tile[9]!; i += 1, v += 1) {
        const at = tile[8]! + i * 6
        const kind = view.getUint8(at + 4)
        position.set([view.getInt16(at, true) / 10, kind === 0 ? -KERB : 0, view.getInt16(at + 2, true) / 10], v * 3)
        info[v * 4] = kind
      }
      const source = new Uint16Array(bin, tile[10]!, tile[11]!)
      for (let i = 0; i < source.length; i += 1) indices[k + i] = first + source[i]!
      k += source.length
    }
    for (let i = 0; i < k; i += 3) {
      const a = indices[i]!
      if (info[a * 4] === 0) raster(mask, MAP_SIZE, position, a * 3, indices[i + 1]! * 3, indices[i + 2]! * 3, 3, true)
    }
    const flat = k
    for (const tile of group) {
      for (let i = 0; i < tile[13]!; i += 1, v += 8, k += 12) {
        const at = tile[12]! + i * 8
        const x0 = view.getInt16(at, true) / 10, z0 = view.getInt16(at + 2, true) / 10
        const x1 = view.getInt16(at + 4, true) / 10, z1 = view.getInt16(at + 6, true) / 10
        const span = Math.hypot(x1 - x0, z1 - z0) || 1, onRoad = roadAt((x0 + x1) / 2 + (z1 - z0) / span, (z0 + z1) / 2 - (x1 - x0) / span)
        const out = onRoad ? KERB_WIDTH : -KERB_WIDTH, nx = ((z1 - z0) / span) * out, nz = (-(x1 - x0) / span) * out
        position.set([x0, 0.004, z0, x1, 0.004, z1, x1 + nx, 0.004, z1 + nz, x0 + nx, 0.004, z0 + nz,
          x0 + nx, 0.004, z0 + nz, x1 + nx, 0.004, z1 + nz, x1 + nx, -KERB, z1 + nz, x0 + nx, -KERB, z0 + nz], v * 3)
        for (let c = 0; c < 8; c += 1) {
          const run = c % 4 === 1 || c % 4 === 2 ? Math.min(65535, Math.round(span * 100)) : 0
          info.set([5, run & 255, run >> 8, 0], (v + c) * 4)
        }
        indices.set([v, v + 1, v + 2, v, v + 2, v + 3, v + 4, v + 5, v + 6, v + 4, v + 6, v + 7], k)
      }
    }
    return { position, info, index: indices, blocks: intoBlocks(indices, position, [flat, indices.length], SIDE), bounds: boundsOf(position) }
  }

  // --- Points ------------------------------------------------------------------
  const points = (section: 'trees' | 'lamps' | 'crossings', stride: number, fields: number,
    read: (at: number, out: Float32Array, o: number) => void): Float32Array => {
    const [offset, count] = index.sections[section]
    const out = new Float32Array(count * fields)
    for (let i = 0; i < count; i += 1) read(offset + i * stride, out, i * fields)
    return out
  }
  const xz = (at: number, out: Float32Array, o: number): void => {
    out[o] = view.getInt16(at, true) / 10
    out[o + 1] = view.getInt16(at + 2, true) / 10
  }
  const trees = points('trees', 6, 4, (at, out, o) => { xz(at, out, o); out[o + 2] = view.getUint8(at + 4) & 7; out[o + 3] = view.getUint8(at + 5) })
  const crowns = points('trees', 6, 1, (at, out, o) => { out[o] = (view.getUint8(at + 4) >> 3) / 4 })
  const directed = (at: number, out: Float32Array, o: number): void => {
    xz(at, out, o)
    out[o + 2] = view.getInt8(at + 4) / 127
    out[o + 3] = view.getInt8(at + 5) / 127
    out[o + 4] = view.getUint8(at + 6)
  }
  const lamps = setLamps(points('lamps', 8, 5, directed))
  const crossings = points('crossings', 8, 5, directed)

  // Water the scooter does not cross, bridges left open.
  for (const [polygons, value] of [[index.river, 2], [index.decks, 0]] as const) {
    for (const polygon of polygons) fillPolygon(mask, polygon, value)
  }
  standLandmarks(index, mask)
  const standing = wallList.subarray(0, listed * WALL_FIELDS), own = lamps.slice()

  const data: CityData = {
    index, tiles, trees, crowns, lamps, crossings, mask, wallList: standing.slice(),
    facades: new Uint8Array(bin.slice(index.sections.facades[0], index.sections.facades[0] + index.sections.facades[1] * FACADE_BYTES)),
    light: new Uint8Array(0),
  }
  return { data, paint: () => paintLight(index, own, standing, heights, lightSize) }
}

/** The map's lamps, less those that would stand where a square has been set out by hand, and its own. */
function setLamps(mapped: Float32Array): Float32Array {
  const kept: number[] = []
  for (let i = 0; i < mapped.length; i += 5) if (!setByHand(mapped[i]!, mapped[i + 1]!)) kept.push(...mapped.subarray(i, i + 5))
  return new Float32Array([...kept, ...ownLamps()])
}

/** How far the roadway lies under the pavement. */
const KERB = 0.13, KERB_WIDTH = 0.16

function boundsOf(position: Float32Array): Mesh['bounds'] {
  const b: Mesh['bounds'] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < position.length; i += 3) {
    for (let c = 0; c < 3; c += 1) {
      const value = position[i + c]!
      if (value < b[c]!) b[c] = value
      if (value > b[c + 3]!) b[c + 3] = value
    }
  }
  return b
}

function fillPolygon(mask: Uint8Array, polygon: [number, number][], value: number): void {
  const ys = polygon.map((p) => p[1] - MAP_MIN.z)
  const y0 = Math.max(0, Math.floor(Math.min(...ys))), y1 = Math.min(MAP_SIZE - 1, Math.ceil(Math.max(...ys)))
  for (let y = y0; y <= y1; y += 1) {
    const cuts: number[] = []
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
      const ay = ys[i]!, by = ys[j]!, at = y + 0.5
      if (ay > at === by > at) continue
      cuts.push(polygon[i]![0] + ((at - ay) / (by - ay)) * (polygon[j]![0] - polygon[i]![0]) - MAP_MIN.x)
    }
    cuts.sort((a, b) => a - b)
    for (let c = 0; c + 1 < cuts.length; c += 2) {
      for (let x = Math.max(0, Math.round(cuts[c]!)); x < Math.min(MAP_SIZE, Math.round(cuts[c + 1]!)); x += 1) {
        const at = y * MAP_SIZE + x
        if (mask[at] !== 1) mask[at] = value
      }
    }
  }
}

/**
 * The streets' light from above. Lamps warm and white by turns of district,
 * shop windows spilling on the pavement, Christmas over the avenues that wear
 * it; and in A how much sky a point sees, which is what tells an alley from a
 * square before any lamp is lit.
 */
function paintLight(index: CityIndex, lamps: Float32Array, walls: Float32Array, heights: Float32Array, S: number): Uint8Array<ArrayBuffer> {
  const metre = S / MAP_SIZE
  const rgb = new Float32Array(S * S * 3)
  const pool = (x: number, z: number, radius: number, r: number, g: number, b: number): void => {
    const px = (x - MAP_MIN.x) * metre - 0.5, py = (z - MAP_MIN.z) * metre - 0.5, pr = radius * metre, one = 1 / (pr * pr)
    const i0 = Math.max(0, Math.ceil(px - pr)), i1 = Math.min(S - 1, Math.floor(px + pr))
    for (let j = Math.max(0, Math.ceil(py - pr)), end = Math.min(S - 1, Math.floor(py + pr)); j <= end; j += 1) {
      const dy = (j - py) * (j - py) * one
      for (let i = i0, at = (j * S + i0) * 3; i <= i1; i += 1, at += 3) {
        const d = (i - px) * (i - px) * one + dy
        if (d >= 1) continue
        const fall = ((1 - d) * (1 - d)) / (1 + 7 * d)
        rgb[at]! += r * fall
        rgb[at + 1]! += g * fall
        rgb[at + 2]! += b * fall
      }
    }
  }
  for (let i = 0; i < lamps.length; i += 5) {
    const x = lamps[i]! + lamps[i + 2]! * 0.8, z = lamps[i + 1]! + lamps[i + 3]! * 0.8
    if (lamps[i + 4] === 0) pool(x, z, 21, 0.62, 0.44, 0.27)
    else pool(x, z, 15, 0.62, 0.36, 0.15)
  }
  for (let i = 0; i < walls.length; i += WALL_FIELDS) {
    if (walls[i + 6] !== 0 || walls[i + 8] !== 0 || walls[i + 9]! > 3 || walls[i + 5]! < 5) continue
    const x0 = walls[i]!, z0 = walls[i + 1]!, x1 = walls[i + 2]!, z1 = walls[i + 3]!
    const span = Math.hypot(x1 - x0, z1 - z0)
    if (span < 3) continue
    const nx = (z1 - z0) / span, nz = -(x1 - x0) / span
    for (let d = 2.5; d < span; d += 5) {
      pool(x0 + ((x1 - x0) * d) / span + nx * 1.4, z0 + ((z1 - z0) * d) / span + nz * 1.4, 6, 0.15, 0.115, 0.08)
    }
  }
  for (const [, festive, , , line] of index.streets) {
    if (!festive) continue
    for (let i = 0; i + 3 < line.length; i += 2) {
      const span = Math.hypot(line[i + 2]! - line[i]!, line[i + 3]! - line[i + 1]!)
      for (let d = 0; d < span; d += 9) {
        const t = d / span
        pool(line[i]! + (line[i + 2]! - line[i]!) * t, line[i + 1]! + (line[i + 3]! - line[i + 1]!) * t, 13, 0.17, 0.12, 0.075)
      }
    }
  }

  // Sky seen: one over the height that stands within some ten metres.
  const near = blur(blur(heights, SKY_SIZE, 2), SKY_SIZE, 3), finer = S / SKY_SIZE
  const light = new Uint8Array(S * S * 4)
  // Where each cell falls between those of the heights: the same for every row.
  const cell = new Int32Array(S), part = new Float64Array(S)
  for (let k = 0; k < S; k += 1) {
    const x = Math.max(0, Math.min(SKY_SIZE - 1.001, (k + 0.5) / finer - 0.5))
    cell[k] = Math.floor(x)
    part[k] = x - cell[k]!
  }
  let seed = 1
  for (let j = 0, i = 0, at = 0, from = 0; j < S; j += 1) {
    const y0 = cell[j]!, fy = part[j]!, row = y0 * SKY_SIZE
    for (let k = 0; k < S; k += 1, i += 4) {
      for (const end = i + 3; from < end; from += 1, at += 1) {
        const value = rgb[at]!
        if (!value) continue
        // Rounded up or down by chance: a wall has no other way to a smooth fall of light. What is left over 2^31 - 1, without dividing.
        const next = seed * 16807, high = Math.floor(next / 2147483648)
        seed = next - high * 2147483648 + high
        if (seed >= 2147483647) seed -= 2147483647
        light[from] = Math.min(255, 255 * Math.sqrt(Math.min(1, (value / (1 + value)) * 1.25)) + seed / 2147483647)
      }
      from += 1
      const fx = part[k]!, x = row + cell[k]!
      const height = (near[x]! * (1 - fx) + near[x + 1]! * fx) * (1 - fy) + (near[x + SKY_SIZE]! * (1 - fx) + near[x + SKY_SIZE + 1]! * fx) * fy
      light[i + 3] = Math.round(255 / (1 + height * 0.11))
    }
  }
  return light
}

/** The mean of a square, by rows and then by columns; the second goes along the rows too, or it would leap about in memory. */
function blur(source: Float32Array, size: number, radius: number): Float32Array {
  const across = new Float32Array(source.length), out = new Float32Array(source.length), sum = new Float32Array(size), share = 1 / (radius * 2 + 1)
  for (let row = 0; row < source.length; row += size) {
    let total = 0
    for (let i = -radius; i < size; i += 1) {
      if (i + radius < size) total += source[row + i + radius]!
      if (i - radius - 1 >= 0) total -= source[row + i - radius - 1]!
      if (i >= 0) across[row + i] = total * share
    }
  }
  for (let j = -radius; j < size; j += 1) {
    const more = (j + radius) * size, less = (j - radius - 1) * size, to = j * size
    for (let i = 0; i < size; i += 1) {
      if (j + radius < size) sum[i]! += across[more + i]!
      if (less >= 0) sum[i]! -= across[less + i]!
      if (j >= 0) out[to + i] = sum[i]! * share
    }
  }
  return out
}
