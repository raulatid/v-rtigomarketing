/**
 * Everything heavy, off the main thread: it reads the packed city and answers
 * with buffers ready for the GPU, the light of its streets seen from above and
 * the mask of where a scooter fits.
 */
import {
  FACADE_BYTES,
  confess, gunzip, heightOf, packed, LIGHT_SIZE, MAP_MIN, MAP_SIZE, PARAPET, WALL_BYTES, WALL_FIELDS, type CityIndex,
} from './format'
import { ownLamps, setByHand } from './grounds'
import { onZaraiche, ZARAICHE } from './landmarks/dials'
import { standLandmarks } from './landmarks/footings'
import { floorsKept } from './landmarks/remade'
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
  /** Ground: its kerbs come last, from this one on. */
  kerbs?: number
  bounds: [number, number, number, number, number, number]
}
export interface CityTile { key: string; walls: Mesh | null; roofs: Mesh | null; ground: Mesh | null }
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
  /** RGBA, `LIGHT_SIZE` square: lamplight in RGB, open sky in A. */
  light: Uint8Array
  /** 1 m per cell: 0 free, 1 wall, 2 water, 3 roadway. */
  mask: Uint8Array
  /** Walls again, for the things hung on them: x0 z0 x1 z1 u L base top hidden style seed facade. */
  wallList: Float32Array
}

/** Packed tiles merged per side into one drawn tile. */
const MERGE = 3

type Reply = { type: 'progress'; share: number } | { type: 'city'; data: CityData }

const post = (message: Reply, transfer: Transferable[] = []): void =>
  (self as unknown as Worker).postMessage(message, transfer)

confess()
self.onmessage = async (event: MessageEvent<{ base: string; bytes: number }>) => {
  const { base, bytes } = event.data
  const [json, bin] = await Promise.all([
    gunzip(packed(base, 'json')),
    gunzip(packed(base, 'bin'), (seen) => post({ type: 'progress', share: Math.min(1, seen / bytes) })),
  ])
  const index = JSON.parse(new TextDecoder().decode(json)) as CityIndex
  const data = build(index, bin)
  post({ type: 'city', data }, transfers(data))
}

function transfers(data: CityData): Transferable[] {
  const buffers = new Set<ArrayBufferLike>()
  const add = (a?: { buffer: ArrayBufferLike }): void => { if (a) buffers.add(a.buffer) }
  for (const tile of data.tiles) {
    for (const mesh of [tile.walls, tile.roofs, tile.ground]) {
      if (mesh) [mesh.position, mesh.run, mesh.info, mesh.tint, mesh.normal, mesh.index].forEach(add)
    }
  }
  ;[data.trees, data.crowns, data.lamps, data.crossings, data.facades, data.light, data.mask, data.wallList].forEach(add)
  return [...buffers] as ArrayBuffer[]
}

function build(index: CityIndex, bin: ArrayBuffer): CityData {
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
  const heights = new Float32Array(LIGHT_SIZE * LIGHT_SIZE)
  const tiles: CityTile[] = []
  for (const [key, group] of groups) {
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
        if (baseFloor >= topFloor) { for (let k = 0; k < 4; k += 1) position.set([x0, 0, z0], w * 12 + k * 3); continue }
        // The old station is built by hand (`landmarks/zaraiche.ts`): of the packed one nothing is left but a point.
        if (onZaraiche((x0 + x1) / 2, (z0 + z1) / 2)) { for (let k = 0; k < 4; k += 1) position.set([x0, 0, z0], w * 12 + k * 3); continue }
        const style = buildings[b]!, seed = buildings[b + 1]!, facade = buildings[b + 2]! + buildings[b + 7]! * 256
        const y0 = heightOf(baseFloor), y1 = heightOf(topFloor) + (topFloor > 1 ? PARAPET : 0.35)
        const span = Math.hypot(x1 - x0, z1 - z0)
        const nx = (z1 - z0) / (span || 1), nz = -(x1 - x0) / (span || 1)
        const u1 = Math.min(65535, u + Math.round(span * 100))
        position.set([x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0], w * 12)
        run.set([u, length, u1, length, u1, length, u, length], w * 8)
        for (let k = 0; k < 4; k += 1) {
          info.set([baseFloor, topFloor, hidden, style], w * 16 + k * 4)
          tint.set([seed, buildings[b + 2]!, buildings[b + 7]!, 0], w * 16 + k * 4)
          normal.set([Math.round(nx * 127), 0, Math.round(nz * 127), 0], w * 16 + k * 4)
        }
        const v = w * 4
        indices.set([v, v + 2, v + 1, v, v + 3, v + 2], w * 6)
        wallList.set([x0, z0, x1, z1, u / 100, length / 100, baseFloor, topFloor, hidden, style, seed, facade], listed * WALL_FIELDS)
        listed += 1
      }
    }
    return { position, run, info, tint, normal, index: indices, bounds: boundsOf(position) }
  }

  function roofs(group: number[][]): Mesh | null {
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
        position.set(onZaraiche(x, z) ? [ZARAICHE.west[0], 0, ZARAICHE.west[1]] : [x, floors ? heightOf(floors) + lift / 10 : -0.3, z], v * 3)
        info.set([buildings[b]!, floors, buildings[b + 1]!, lift > 0 ? 1 : 0], v * 4)
        tint.set([buildings[b + 4]!, buildings[b + 5]!, buildings[b + 6]!, lie[b / 8]!], v * 4)
      }
      const source = new Uint16Array(bin, tile[6]!, tile[7]!)
      for (let i = 0; i < source.length; i += 1) indices[k + i] = first + source[i]!
      k += source.length
    }
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]! * 3, b = indices[i + 1]! * 3, c = indices[i + 2]! * 3
      raster(mask, MAP_SIZE, position, a, b, c, 1)
      raster(heights, LIGHT_SIZE, position, a, b, c, position[a + 1]!)
    }
    return { position, info, tint, index: indices, bounds: boundsOf(position) }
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
    return { position, info, index: indices, kerbs: flat, bounds: boundsOf(position) }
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
  const standing = wallList.slice(0, listed * WALL_FIELDS)

  return {
    index, tiles, trees, crowns, lamps, crossings, mask, wallList: standing,
    facades: new Uint8Array(bin.slice(index.sections.facades[0], index.sections.facades[0] + index.sections.facades[1] * FACADE_BYTES)),
    light: paintLight(index, lamps, standing, heights),
  }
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
function paintLight(index: CityIndex, lamps: Float32Array, walls: Float32Array, heights: Float32Array): Uint8Array {
  const S = LIGHT_SIZE, metre = S / MAP_SIZE
  const rgb = new Float32Array(S * S * 3)
  const pool = (x: number, z: number, radius: number, r: number, g: number, b: number): void => {
    const px = (x - MAP_MIN.x) * metre, py = (z - MAP_MIN.z) * metre, pr = radius * metre
    for (let j = Math.max(0, Math.floor(py - pr)); j <= Math.min(S - 1, py + pr); j += 1) {
      for (let i = Math.max(0, Math.floor(px - pr)); i <= Math.min(S - 1, px + pr); i += 1) {
        const d = Math.hypot(i + 0.5 - px, j + 0.5 - py) / pr
        if (d >= 1) continue
        const fall = (1 - d * d) ** 2 / (1 + 7 * d * d)
        const at = (j * S + i) * 3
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
  const near = blur(blur(heights, S, 5), S, 5)
  const light = new Uint8Array(S * S * 4)
  for (let i = 0; i < S * S; i += 1) {
    for (let c = 0; c < 3; c += 1) {
      const value = rgb[i * 3 + c]!
      // Rounded up or down by chance: a wall has no other way to a smooth fall of light.
      light[i * 4 + c] = Math.min(255, 255 * Math.sqrt(Math.min(1, (value / (1 + value)) * 1.25)) + Math.random())
    }
    light[i * 4 + 3] = Math.round(255 / (1 + near[i]! * 0.11))
  }
  return light
}

function blur(source: Float32Array, size: number, radius: number): Float32Array {
  const pass = (from: Float32Array, step: number, line: number): Float32Array => {
    const to = new Float32Array(from.length)
    for (let l = 0; l < size; l += 1) {
      const start = l * line
      let sum = 0
      for (let i = -radius; i < size; i += 1) {
        if (i + radius < size) sum += from[start + (i + radius) * step]!
        if (i - radius - 1 >= 0) sum -= from[start + (i - radius - 1) * step]!
        if (i >= 0) to[start + i * step] = sum / (radius * 2 + 1)
      }
    }
    return to
  }
  return pass(pass(source, 1, size), size, 1)
}
