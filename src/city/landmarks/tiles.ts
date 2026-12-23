/**
 * Roofs of tile over houses that the packed city takes for terraces: it only
 * believes in tile on what was built before 1950 (`tiled` in `build_city.py`),
 * and the aerial photograph shows more. Outlines and floors are the cadastre's;
 * how deep each slope goes, the photograph's; how steep, a guess. The houses
 * stay as they are underneath, parapet included, and each group goes in the
 * mesh of what stands beside it.
 */
import { heightOf, PARAPET } from '../format'
import { type Mason, paint, type Paint, type Point } from './mason'
import { closer, type Local } from './santoDomingoKit'

const CLAY = paint(0x94573a, 'tile'), SAND = paint(0x9c7c5c, 'tile'), WALL = paint(0xc9b79a, 'plaster'), BOARD = paint(0xb9ab95, 'plaster')
/** Metres the eaves stand out, and how much a slope rises in one. */
const OUT = 0.45, PITCH = 0.38

interface Tiled { floors: number; deep: number; tile: Paint; pitch?: number
  /** Only the slopes to the street, with a terrace behind: from one end of the front to the other. Else all round, up to a ridge. */
  street?: boolean
  /** Clockwise on a map. */
  line: readonly Point[]
  /** Where the ridge passes from each of those corners, on houses of uneven width. */
  ridge?: readonly Point[] }

/** By the bridge: the corner over the square of Martínez Tornel, and the house beside the town hall. */
export const TORNEL_TILES: readonly Tiled[] = [
  { floors: 5, deep: 8.5, tile: CLAY, pitch: 0.24, street: true, line: [[-215.6, 20.5], [-184.2, 15.4], [-181.8, 39.3]] },
  { floors: 6, deep: 3.6, tile: CLAY, street: true, line: [[-183.4, 111.8], [-198.7, 110.5], [-198.6, 96.2], [-183.4, 91.4]] },
]
/** Behind the old Hacienda and La Convalecencia. */
const RIVER_TILES: readonly Tiled[] = [
  { floors: 5, deep: 6.5, tile: CLAY, pitch: 0.62, street: true, line: [[112, 47.2], [130.4, 44.3], [136.4, 63], [119.4, 67.5]] },
  { floors: 5, deep: 7, tile: SAND, pitch: 0.28, street: true, line: [[173.3, 170], [187.8, 158.7], [209.3, 171.3], [220.9, 163]] },
  { floors: 5, deep: 2.9, tile: CLAY, street: true, line: [[224.8, 126], [203.1, 142], [193.6, 131]] },
]
/**
 * The two long houses between the seminary and the Glorieta, with one ridge each
 * and a floor more on one side than on the other: from west to east, the northern
 * eaves, the ridge and the southern ones, and the floors under each pair of eaves.
 */
interface Ridged { eaves: readonly [Point, Point, number]; ridge: readonly [Point, Point, number]; south: readonly [Point, Point, number] }
const top = (floors: number, over = 0): number => heightOf(floors) + PARAPET + 0.08 + over
const HOUSES: readonly Ridged[] = [
  { eaves: [[14.4, 73.2], [30.4, 63.5], top(6)], ridge: [[20.4, 83.2], [38.2, 72.4], top(7, 1.8)], south: [[23.4, 88.1], [41.2, 77.3], top(7)] },
  { eaves: [[23.9, 92.8], [40.8, 82.6], top(7)], ridge: [[26, 96.3], [43.3, 85.8], top(7, 1.6)], south: [[32, 106.9], [50.3, 96], top(6)] },
]
/** On the way to the bullring: the flats round a garden and the ones behind the Ronda de Garay. */
export const RING_TILES: readonly Tiled[] = [
  { floors: 5, deep: 4.3, tile: SAND, line: [[423.3, 14.4], [439, 6.1], [443.2, 13.9], [435.1, 18.2], [451.3, 48.7], [459.3, 44.4], [463.3, 52.1], [447.7, 60.4]] },
  { floors: 5, deep: 4.3, tile: SAND, line: [[447.8, 1.5], [464, -7.1], [488.5, 38.7], [472, 47.5], [467.9, 39.8], [476.5, 35.2], [460.3, 4.8], [451.8, 9.3]] },
  { floors: 6, deep: 5.2, tile: SAND, street: true, line: [[566.6, -1.7], [573.3, 11.3], [553.3, 21.1], [545.1, 4.5], [529.2, 12.3], [524, 2]] },
]
/** Before the Torres Fuertes. */
export const TOWERS_TILES: readonly Tiled[] = [
  { floors: 5, deep: 4.3, tile: CLAY, line: [[842.2, -571.4], [850.9, -571.9], [852.4, -554.5], [865.1, -555.5], [862.7, -585], [871.7, -585.7], [874.5, -549.2], [844.1, -546.3]],
    ridge: [[846.8, -567.2], [846.8, -567.2], [848.2, -550.8], [869.5, -552.3], [867.4, -581], [867.4, -581], [869.5, -552.3], [848.2, -550.8]] },
  { floors: 5, deep: 4.4, tile: CLAY, line: [[845.4, -590.3], [871.8, -637.9], [895.8, -631.1], [893.3, -622.3], [876.4, -627.4], [853.2, -585.9]] },
  { floors: 5, deep: 4.7, tile: CLAY, line: [[809.4, -645.5], [814.3, -654.5], [860.8, -641.3], [856.7, -631.9]] },
  { floors: 5, deep: 4.1, tile: CLAY, line: [[766.1, -533.9], [761.5, -594], [786.6, -595.9], [829.7, -574.8], [832.1, -544.4], [823.7, -543.1], [821.7, -568], [784.6, -586.2], [772.2, -585.1], [775.8, -535.5]],
    ridge: [[770.6, -539.6], [767, -589.2], [785.5, -591.1], [825.8, -571.4], [827.8, -548], [827.8, -548], [825.8, -571.4], [785.5, -591.1], [767, -589.2], [770.6, -539.6]] },
]

export function tiles(m: Mason, roofs: readonly Tiled[]): void {
  m.flood = { colour: [0, 0, 0], from: [0], reach: 9 }
  for (const roof of roofs) lay(m, roof)
  m.at([0, 0], [1, 0])
}

export function riverTiles(m: Mason): void {
  tiles(m, RIVER_TILES)
  for (const { eaves, ridge, south } of HOUSES) {
    const at = ([x, z]: Point, y: number): Local => [x, y, z]
    // Each slope goes on past its wall as far as the others do.
    const past = (k: 0 | 1, side: Ridged['eaves']): Local => {
      const [rx, rz] = ridge[k], [x, z] = side[k], s = 1 + OUT / Math.hypot(x - rx, z - rz)
      return [rx + (x - rx) * s, ridge[2] + (side[2] - ridge[2]) * s, rz + (z - rz) * s]
    }
    const [w, e] = [at(ridge[0], ridge[2]), at(ridge[1], ridge[2])]
    m.quad(past(1, eaves), past(0, eaves), w, e, SAND)
    m.quad(past(0, south), past(1, south), e, w, SAND)
    // The two ends, down to where the walls of the packed house are sure to be.
    for (const [a, b, c, low] of [[eaves[0], ridge[0], south[0], eaves[2]], [south[1], ridge[1], eaves[1], south[2]]] as const) {
      const far = low === eaves[2] ? south[2] : eaves[2], foot = Math.min(low, far) - 1
      m.quad(at(a, foot), at(b, foot), at(b, ridge[2]), at(a, low), WALL)
      m.quad(at(b, foot), at(c, foot), at(c, far), at(b, ridge[2]), WALL)
    }
  }
}

/** The same line, pushed to its right. */
function pushed(line: readonly Point[], by: number, open: boolean): Point[] {
  const n = line.length
  const normal = (i: number): Point | null => {
    if (open && (i < 0 || i > n - 2)) return null
    const a = line[(i + n) % n]!, b = line[(i + 1) % n]!, l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(a[1] - b[1]) / l, (b[0] - a[0]) / l]
  }
  return line.map(([x, z], i) => {
    const p = normal(i - 1) ?? normal(i)!, q = normal(i) ?? p, k = by / (1 + p[0] * q[0] + p[1] * q[1])
    return [x + (p[0] + q[0]) * k, z + (p[1] + q[1]) * k]
  })
}

function lay(m: Mason, { line, floors, deep, tile, pitch = PITCH, street = false, ridge: uneven }: Tiled): void {
  const floor = heightOf(floors), wall = floor + PARAPET + 0.08, low = wall - OUT * pitch, high = wall + deep * pitch
  const eaves = pushed(line, -OUT, street), ridge = uneven ?? pushed(line, deep, street), n = line.length, sides = street ? n - 1 : n
  for (let i = 0; i < sides; i += 1) {
    const j = (i + 1) % n, a = eaves[i]!, b = eaves[j]!, c = ridge[i]!, d = ridge[j]!
    m.at([0, 0], [1, 0])
    m.quad([b[0], low, b[1]], [a[0], low, a[1]], [c[0], high, c[1]], [d[0], high, d[1]], tile)
    if (street) m.panel(0, m.at(c, d), floor, high, 0, WALL)
    closer(m, 2, () => {
      const l = m.at(b, a)
      m.panel(0, l, low - 0.2, low, 0, BOARD)
      m.quad([0, low - 0.2, -OUT], [l, low - 0.2, -OUT], [l, low - 0.2, 0], [0, low - 0.2, 0], BOARD)
    })
  }
  if (uneven) return
  if (!street) { m.at([0, 0], [1, 0]); m.slab(ridge, high, tile); return }
  const first = m.at(eaves[0]!, ridge[0]!)
  m.quad([first, floor, 0], [first, high, 0], [0, low, 0], [0, low, 0], WALL)
  const last = m.at(ridge[n - 1]!, eaves[n - 1]!)
  m.quad([0, floor, 0], [last, low, 0], [0, high, 0], [0, high, 0], WALL)
}
