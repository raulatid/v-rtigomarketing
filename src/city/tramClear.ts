/** Room for the tram. Apart from `tram.ts`, which arrives with the city already open, because the trees are planted before. */
import type { CityData } from './cityWorker'
import { MAP_MIN } from './format'
import { Line } from './tramLine'
import { INBOUND, OUTBOUND } from './tramRoute'
import type { Turns } from './turns'

/** Trees and lamps that the map has too near the rails for a tram to go by. Before they are planted. */
export function* clearTramway(data: CityData): Turns<void> {
  const lines = [new Line(OUTBOUND), new Line(INBOUND)], cells = new Map<number, number[]>()
  const key = (x: number, z: number): number => Math.floor(x / 8) * 4096 + Math.floor(z / 8)
  for (const [l, line] of lines.entries()) for (let s = 0; s <= line.length; s += 1) {
    const at = key(line.x[s]!, line.z[s]!), cell = cells.get(at)
    if (cell) cell.push(l, s)
    else cells.set(at, [l, s])
  }
  yield
  const away = [0, 0], from = [0, 0]
  const measure = (x: number, z: number): void => {
    away.fill(Infinity)
    for (const dx of [-8, 0, 8]) for (const dz of [-8, 0, 8]) {
      const cell = cells.get(key(x + dx, z + dz))
      if (cell) for (let i = 0; i < cell.length; i += 2) {
        const l = cell[i]!, s = cell[i + 1]!, d = Math.hypot(lines[l]!.x[s]! - x, lines[l]!.z[s]! - z)
        if (d < away[l]!) { away[l] = d; from[l] = s }
      }
    }
  }
  /** Out to `room` metres of the nearest track, on the side it is; between two of them, to the middle. False if there is no place there. */
  const push = (list: Float32Array, o: number, room: number): boolean => {
    measure(list[o]!, list[o + 1]!)
    const near = away[0]! < away[1]! ? 0 : 1, line = lines[near]!, s = from[near]!, d = away[near]!
    if (d >= room) return true
    const nx = d > 0.05 ? (list[o]! - line.x[s]!) / d : 0, nz = d > 0.05 ? (list[o + 1]! - line.z[s]!) / d : 1
    list[o] = line.x[s]! + nx * room
    list[o + 1] = line.z[s]! + nz * room
    const other = 1 - near
    measure(list[o]!, list[o + 1]!)
    if (away[other]! >= room - 0.05) return true
    const a = lines[near]!, b = lines[other]!, sa = from[near]!, sb = from[other]!
    list[o] = (a.x[sa]! + b.x[sb]!) / 2
    list[o + 1] = (a.z[sa]! + b.z[sb]!) / 2
    return Math.hypot(a.x[sa]! - b.x[sb]!, a.z[sa]! - b.z[sb]!) / 2 > Math.min(room, 1.6)
  }
  for (let i = 0; i < data.lamps.length; i += 5) { push(data.lamps, i, 1.8); if (i % 160 === 0) yield }
  // A tree with nowhere to go is planted in the corner of the map, where nobody is.
  for (let i = 0; i < data.trees.length; i += 4) {
    if (!push(data.trees, i, 2.2)) data.trees.set([MAP_MIN.x + 3, MAP_MIN.z + 3], i)
    if (i % 128 === 0) yield
  }
}
