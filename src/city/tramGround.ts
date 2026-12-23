/**
 * The ground of the tramway, for everybody else: nobody strolls between the
 * rails nor leaves a motorcycle or a bin on them, and where a footpath crosses
 * them those on foot wait while a tram goes by. The scooter rides over all of it.
 */
import type { CityData } from './cityWorker'
import { MAP_MIN, MAP_SIZE } from './format'
import { along, isRoad, readPaths } from './paths'
import type { Line, TrackSpot } from './tramLine'
import { LONG, type Tram } from './tramTrain'

/** What `Terrain.kind` says of it: neither free for those on foot (0, `crowds.ts`) nor in the way of a wheel (1 and 2). */
const TRAMWAY = 4
/** To each side of a track, and of the line of whoever crosses it. */
const WIDE = 1.6, CROSSING = 2.4
/** The class of a cycle lane, where `furniture.ts` puts nothing. */
const KEEP_CLEAR = 4
interface Gate { line: Line; s: number; cells: number[]; shut: boolean }

const cellAt = (x: number, z: number): number => Math.floor(z - MAP_MIN.z) * MAP_SIZE + Math.floor(x - MAP_MIN.x)

export function reserveTramway(data: CityData, lines: readonly Line[]) {
  const { mask } = data, at: TrackSpot = { x: 0, z: 0, dx: 0, dz: 1, y: 0 }, owner = new Map<number, number>(), gates: Gate[] = []
  for (const [l, line] of lines.entries()) {
    const position = new Float32Array((line.length + 1) * 6), info = new Uint8Array((line.length + 1) * 8), index: number[] = []
    for (let s = 0; s <= line.length; s += 1) {
      line.at(s, at)
      for (let u = -WIDE; u <= WIDE; u += 0.4) {
        const cell = cellAt(at.x + at.dz * u, at.z - at.dx * u)
        if (mask[cell] !== 0 && mask[cell] !== TRAMWAY) continue
        mask[cell] = TRAMWAY
        owner.set(cell, l * 4096 + s)
      }
      position.set([at.x + at.dz * WIDE, 0, at.z - at.dx * WIDE, at.x - at.dz * WIDE, 0, at.z + at.dx * WIDE], s * 6)
      info[s * 8] = info[s * 8 + 4] = KEEP_CLEAR
      if (s) index.push(s * 2 - 2, s * 2 - 1, s * 2 + 1, s * 2 - 2, s * 2 + 1, s * 2)
    }
    // Drawn by nobody: the city's tiles are up by now, and only the furniture reads them again.
    data.tiles.push({ key: `tramway-${l}`, walls: null, roofs: null, ground: { position, info, index: Uint32Array.from(index), bounds: [0, 0, 0, 0, 0, 0] } })
  }
  // Where a footpath cuts across, the way is open.
  const spot = { x: 0, z: 0, dx: 0, dz: 1 }
  for (const path of readPaths(data.index)) {
    if (isRoad(path)) continue
    for (let d = 0; d < path.length; d += 0.7) {
      along(path, d, spot)
      const own = owner.get(cellAt(spot.x, spot.z))
      if (own === undefined) continue
      const line = lines[own >> 12]!, s = own & 4095
      line.at(s, at)
      if (Math.abs(at.dx * spot.dz - at.dz * spot.dx) < 0.5) continue
      let gate = gates.find((other) => other.line === line && Math.abs(other.s - s) < 5)
      if (!gate) gates.push((gate = { line, s, cells: [], shut: false }))
      for (let dx = -CROSSING; dx <= CROSSING; dx += 0.8) for (let dz = -CROSSING; dz <= CROSSING; dz += 0.8) {
        const cell = cellAt(spot.x + dx, spot.z + dz)
        if (mask[cell] !== TRAMWAY || (owner.get(cell)! >> 12) !== own >> 12) continue
        mask[cell] = 0
        gate.cells.push(cell)
      }
    }
  }
  /** Shuts the crossings that a tram is about to reach, in time for whoever is on them to get off, and those it is on. */
  const watch = (trams: readonly Tram[]): void => {
    for (const gate of gates) {
      const shut = trams.some((tram) => tram.line === gate.line && tram.s > gate.s - 5 - tram.speed * 6 && tram.s - LONG < gate.s + 3)
      if (shut === gate.shut) continue
      gate.shut = shut
      for (const cell of gate.cells) mask[cell] = shut ? TRAMWAY : 0
    }
  }
  return { gates, watch }
}
