/**
 * The packed city travels column by column (`scripts/murcia-city/columns.py`), which halves what has to come down. This puts
 * its records back where `format.ts` says they are, to the bit.
 */
import type { CityIndex } from './format'
import { FACADE_BYTES, WALL_BYTES } from './format'

type Tile = CityIndex['tiles'][number]
/** Where a run of records starts in the file, and how many there are. */
type Run = readonly [at: number, count: number]

export function putBack(packed: ArrayBuffer, index: CityIndex): ArrayBuffer {
  const from = new Uint8Array(packed), { tiles, sections } = index
  const ends = (at: number, count: number, size: number): number => Math.max(...tiles.map((tile) => tile[at]! + tile[count]! * size))
  const size = Math.max(
    ends(2, 3, WALL_BYTES), ends(4, 5, 8), ends(6, 7, 2), ends(8, 9, 6), ends(10, 11, 2), ends(12, 13, 8),
    ...([['buildings', 8], ['trees', 6], ['lamps', 8], ['crossings', 8], ['facades', FACADE_BYTES]] as const).map(([name, bytes]) => sections[name][0] + sections[name][1] * bytes),
  )
  const file = new Uint8Array(size)
  let read = 0

  const runs = (at: number, count: number): Run[] => tiles.map((tile: Tile) => [tile[at]!, tile[count]!] as const)
  const total = (list: readonly Run[]): number => list.reduce((sum, [, count]) => sum + count, 0)
  /** The next column of sixteen bits, as the differences it holds. */
  const shorts = (count: number): Int32Array => {
    const out = new Int32Array(count), high = read + count
    for (let i = 0; i < count; i += 1) {
      const v = from[read + i]! | (from[high + i]! << 8)
      out[i] = (v >> 1) ^ -(v & 1)
    }
    read = high + count
    return out
  }
  const summed = (column: Int32Array): Int32Array => {
    for (let i = 1; i < column.length; i += 1) column[i] = column[i]! + column[i - 1]!
    return column
  }
  const write = (list: readonly Run[], stride: number, field: number, column: Int32Array): void => {
    let k = 0
    for (const [at, count] of list) for (let o = at + field, i = 0; i < count; i += 1, o += stride, k += 1) { const v = column[k]!; file[o] = v; file[o + 1] = v >> 8 }
  }
  const bytes = (list: readonly Run[], stride: number, field: number): void => {
    for (const [at, count] of list) for (let o = at + field, i = 0; i < count; i += 1, o += stride, read += 1) file[o] = from[read]!
  }
  /** Edges that start, most of them, where the last one ended. */
  const chained = (list: readonly Run[], stride: number, count: number): readonly [Int32Array, Int32Array] => {
    const x0 = shorts(count), z0 = shorts(count), dx = shorts(count), dz = shorts(count), x1 = new Int32Array(count), z1 = new Int32Array(count)
    for (let i = 0, x = 0, z = 0; i < count; i += 1) {
      x0[i] = x + x0[i]!
      z0[i] = z + z0[i]!
      x = x1[i] = x0[i]! + dx[i]!
      z = z1[i] = z0[i]! + dz[i]!
    }
    ;[x0, z0, x1, z1].forEach((column, k) => write(list, stride, k * 2, column))
    return [dx, dz]
  }

  const walls = runs(2, 3), many = total(walls), [dx, dz] = chained(walls, WALL_BYTES, many)
  const u = shorts(many), run = shorts(many)
  for (let i = 0; i < many; i += 1) {
    const x = (dx[i]! << 16) >> 16, z = (dz[i]! << 16) >> 16
    run[i] = (run[i]! + ((u[i]! & 65535) === 0 ? Math.floor(Math.sqrt(x * x + z * z) * 10 + 0.5) : i ? run[i - 1]! : 0)) & 65535
  }
  write(walls, WALL_BYTES, 8, u)
  write(walls, WALL_BYTES, 10, run)
  write(walls, WALL_BYTES, 12, summed(shorts(many)))
  for (const field of [14, 15, 16]) bytes(walls, WALL_BYTES, field)

  const roofs = runs(4, 5)
  for (const field of [0, 2, 4]) write(roofs, 8, field, summed(shorts(total(roofs))))
  for (const field of [6, 7]) bytes(roofs, 8, field)
  const tops = runs(6, 7)
  write(tops, 2, 0, summed(shorts(total(tops))))
  const ground = runs(8, 9)
  for (const field of [0, 2]) write(ground, 6, field, summed(shorts(total(ground))))
  for (const field of [4, 5]) bytes(ground, 6, field)
  const floors = runs(10, 11)
  write(floors, 2, 0, summed(shorts(total(floors))))
  const kerbs = runs(12, 13)
  chained(kerbs, 8, total(kerbs))
  for (const [name, stride] of [['buildings', 8], ['trees', 6], ['lamps', 8], ['crossings', 8], ['facades', FACADE_BYTES]] as const) {
    const list = [sections[name]], points = name === 'trees' || name === 'lamps' || name === 'crossings'
    if (points) for (const field of [0, 2]) write(list, stride, field, summed(shorts(sections[name][1])))
    for (let field = points ? 4 : 0; field < stride; field += 1) bytes(list, stride, field)
  }
  if (read !== from.length) throw new Error('[city] murcia.bin and murcia.json do not match')
  return file.buffer
}
