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

export const CLAY = paint(0x94573a, 'tile')
const SAND = paint(0x9c7c5c, 'tile'), WALL = paint(0xc9b79a, 'plaster'), BOARD = paint(0xb9ab95, 'plaster')
/** Metres the eaves stand out, and how much a slope rises in one. */
const OUT = 0.45, PITCH = 0.38

interface Tiled { floors: number; deep: number; tile: Paint; pitch?: number
  /** Only the slopes to the street, with a terrace behind: from one end of the front to the other. Else all round, up to a ridge. */
  street?: boolean
  /** Clockwise on a map. */
  line: readonly Point[]
  /** Where the ridge passes from each of those corners, on houses of uneven width. */
  ridge?: readonly Point[] }

/** By the bridge: the corner over the square of Martínez Tornel, and the house beside the town hall. Then six in the old town, west and north of the Cathedral. */
export const TORNEL_TILES: readonly Tiled[] = [
  { floors: 5, deep: 8.5, tile: CLAY, pitch: 0.24, street: true, line: [[-215.6, 20.5], [-184.2, 15.4], [-181.8, 39.3]] },
  { floors: 6, deep: 3.6, tile: CLAY, street: true, line: [[-183.4, 111.8], [-198.7, 110.5], [-198.6, 96.2], [-183.4, 91.4]] },
  { floors: 5, deep: 3.5, tile: SAND, street: true, line: [[-136.5, 29.2], [-137, 25.9], [-135.6, 8.1], [-121.2, 6.4]] },
  { floors: 5, deep: 4.1, tile: SAND, line: [[-124.2, -31.6], [-116.4, -33.3], [-103.4, 0.7], [-111.3, 2.3]],
    ridge: [[-120.3, -32.4], [-120.3, -32.4], [-108.9, -2.7], [-108.9, -2.7]] },
  // The palace behind the Romea: three streets, and the yard open to the south.
  { floors: 6, deep: 5.7, tile: SAND, pitch: 0.34, street: true, line: [[-262, -244.4], [-259, -274], [-234.3, -267.5], [-232.9, -237.8]] },
  // By the Malecon, round its yard: the line starts and ends halfway along a side.
  { floors: 4, deep: 6, tile: CLAY, pitch: 0.34, street: true, line: [[-311, 258.7], [-326, 259.4], [-326.9, 233.1], [-298.1, 221.4], [-296.6, 257.9], [-311, 258.7]] },
  { floors: 5, deep: 5, tile: SAND, street: true, line: [[-35.1, -153.1], [-54.9, -147.1], [-57.5, -148.2], [-60.3, -159.8]] },
  // Before the tower.
  { floors: 4, deep: 4.9, tile: SAND, pitch: 0.36, line: [[-54.2, 16.6], [-61, -7.9], [-35.7, -17.3], [-28.8, 0.9], [-38.8, 4.9], [-40.8, -2.7], [-49.8, 0.7], [-46.5, 9.8]],
    ridge: [[-51.4, 9.3], [-55.3, -3.7], [-38.2, -10], [-35.4, -1.3], [-35.4, -1.3], [-38.2, -10], [-55.3, -3.7], [-51.4, 9.3]] },
  // A palace round its yard: the line starts and ends halfway along the south side.
  { floors: 3, deep: 5, tile: SAND, pitch: 0.36, street: true, line: [[-122.4, -32], [-135.6, -26.9], [-142.5, -46], [-118.4, -56], [-109.3, -37], [-122.4, -32]] },
  { floors: 4, deep: 4.3, tile: SAND, line: [[-165.8, -147.9], [-143.3, -153.9], [-140, -142.7], [-145.3, -140.7], [-146.1, -145.6], [-156.6, -142.6], [-157, -138], [-162.4, -136.5]],
    ridge: [[-161.3, -144], [-146, -148.4], [-143.5, -144.5], [-143.5, -144.5], [-146, -148.4], [-161.3, -144], [-160.2, -140], [-160.2, -140]] },
]
/** Behind the old Hacienda and La Convalecencia; the great house round a yard east of the Cathedral, but for its two western wings (`HOUSES`); and the cloister by the ring road, with the block at its foot. */
const RIVER_TILES: readonly Tiled[] = [
  { floors: 5, deep: 6.5, tile: CLAY, pitch: 0.62, street: true, line: [[112, 47.2], [130.4, 44.3], [136.4, 63], [119.4, 67.5]] },
  { floors: 5, deep: 7, tile: SAND, pitch: 0.28, street: true, line: [[173.3, 170], [187.8, 158.7], [209.3, 171.3], [220.9, 163]] },
  { floors: 5, deep: 2.9, tile: CLAY, street: true, line: [[224.8, 126], [203.1, 142], [193.6, 131]] },
  { floors: 5, deep: 6.75, tile: SAND, pitch: 0.34, line: [[140.8, -83.6], [153.2, -89], [168.1, -55], [155.7, -49.6]],
    ridge: [[149, -81.7], [149, -81.7], [159.5, -57.8], [159.5, -57.8]] },
  { floors: 5, deep: 9, tile: SAND, pitch: 0.3, line: [[136, -40.7], [155.7, -49.6], [161, -49.3], [169.5, -40], [175, -28.2], [149.9, -18.4]],
    ridge: [[148.5, -32], [162.5, -37.5], [162.5, -37.5], [162.5, -37.5], [162.5, -37.5], [148.5, -32]] },
  // Its stairheads, a floor above.
  { floors: 6, deep: 1.9, tile: SAND, line: [[122.2, -83.4], [126.5, -85.2], [129.6, -78], [125.2, -75.9]], ridge: [[125.2, -82.2], [125.2, -82.2], [126.6, -79], [126.6, -79]] },
  { floors: 6, deep: 1.9, tile: SAND, line: [[142.1, -78], [146.8, -80.1], [148.8, -75.7], [143.9, -73.5]], ridge: [[145.1, -77.4], [145.1, -77.4], [145.8, -76], [145.8, -76]] },
  { floors: 6, deep: 1.9, tile: SAND, line: [[145.5, -38.1], [149.1, -39.7], [152.2, -32.9], [148.6, -31.2]], ridge: [[148.1, -37], [148.1, -37], [149.6, -34], [149.6, -34]] },
  { floors: 4, deep: 2.1, tile: CLAY, line: [[104, -22.2], [108, -23.6], [115.4, -1.4], [114.2, 1.7], [109.6, 3.5], [108.3, 0.8], [111.2, -0.9]],
    ridge: [[106.6, -20.8], [106.6, -20.8], [112.7, -0.2], [112.7, -0.2], [110.4, 1.6], [110.4, 1.6], [112.7, -0.2]] },
  // East of the Cathedral, and the storey over its stairs.
  { floors: 4, deep: 4, tile: CLAY, pitch: 0.34, street: true, line: [[63.1, -30.6], [46.1, -23.3], [41, -32.5], [40, -44], [49.7, -50.2]] },
  { floors: 5, deep: 2.9, tile: CLAY, line: [[44.5, -41.9], [49.3, -45.2], [52.7, -40.3], [47.9, -37]], ridge: [[48.6, -41.1], [48.6, -41.1], [48.6, -41.1], [48.6, -41.1]] },
  { floors: 5, deep: 4.2, tile: CLAY, pitch: 0.34, street: true, line: [[196.1, 198.5], [203.7, 211.1], [194.6, 221.9], [181.8, 216.4]] },
  { floors: 2, deep: 5.4, tile: SAND, line: [[304.7, 207.7], [338, 213], [337.2, 219.8], [313.8, 220.2], [311, 238.6], [300.1, 240]],
    ridge: [[309.2, 214.3], [334, 216.4], [334, 216.4], [309.2, 214.3], [306.2, 236], [306.2, 236]] },
  { floors: 3, deep: 5.3, tile: SAND, line: [[300.1, 240], [333.7, 244.9], [332.3, 256.2], [298.5, 251]],
    ridge: [[305.3, 246.4], [327.5, 249.7], [327.5, 249.7], [305.3, 246.4]] },
]
/**
 * Roofs of two slopes between end walls, which can have a floor more on one side
 * than on the other: the eaves on the left as one walks the ridge, the ridge and
 * the eaves on the right. First, the two long houses between the seminary and the
 * Glorieta; then the western wings of the great house; last, a corner behind it.
 */
interface Ridged { eaves: readonly [Point, Point, number]; ridge: readonly [Point, Point, number]; south: readonly [Point, Point, number] }
const top = (floors: number, over = 0): number => heightOf(floors) + PARAPET + 0.08 + over
const HOUSES: readonly Ridged[] = [
  { eaves: [[14.4, 73.2], [30.4, 63.5], top(6)], ridge: [[20.4, 83.2], [38.2, 72.4], top(7, 1.8)], south: [[23.4, 88.1], [41.2, 77.3], top(7)] },
  { eaves: [[23.9, 92.8], [40.8, 82.6], top(7)], ridge: [[26, 96.3], [43.3, 85.8], top(7, 1.6)], south: [[32, 106.9], [50.3, 96], top(6)] },
  { eaves: [[113.6, -83.7], [131.5, -92.1], top(5)], ridge: [[115.5, -79.3], [133.7, -87.3], top(5, 1.7)], south: [[117.4, -74.8], [136, -82.6], top(5)] },
  { eaves: [[118.6, -72.3], [146.3, -86.8], top(5)], ridge: [[122, -65.5], [149.7, -80], top(5, 2.3)], south: [[125.4, -58.7], [153.1, -73.2], top(5)] },
  { eaves: [[183.8, -103.7], [203.9, -70.5], top(3)], ridge: [[179.6, -102], [199.4, -68.2], top(3, 1.6)], south: [[175.5, -100.3], [194.8, -65.8], top(3)] },
  { eaves: [[190.6, -83.5], [218, -97], top(3)], ridge: [[192, -80.4], [219.6, -93.8], top(3, 1.6)], south: [[193.7, -77.2], [221.1, -90.7], top(3)] },
  { eaves: [[225.9, 167], [236.7, 159], top(6)], ridge: [[228.6, 170.6], [239.4, 162.6], top(6, 1.5)], south: [[231, 173.8], [241.6, 165.3], top(6)] },
]
/** By the Torres Fuertes, four houses in a row, each a step further back than the last. */
export const TOWERS_HOUSES: readonly Ridged[] = [
  { eaves: [[808.3, -631.1], [818.1, -625.9], top(7)], ridge: [[806, -626.9], [816, -621.7], top(7, 1.9)], south: [[802.7, -620.2], [812, -615.3], top(7)] },
  { eaves: [[819.1, -627.8], [827.3, -623.5], top(7)], ridge: [[816.7, -623.8], [825.1, -619.4], top(7, 1.9)], south: [[813, -617.3], [821.7, -612.5], top(7)] },
  { eaves: [[828.2, -625.3], [837.6, -620.4], top(7)], ridge: [[826, -621.1], [835.2, -616.3], top(7, 1.9)], south: [[822.6, -614.3], [831.4, -609.6], top(7)] },
  { eaves: [[838.4, -622], [846.8, -617.6], top(7)], ridge: [[835.9, -617.9], [844.5, -613.4], top(7, 1.9)], south: [[832.2, -611.4], [840.8, -606.8], top(7)] },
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
  { floors: 5, deep: 4.2, tile: CLAY, line: [[845.4, -590.3], [871.8, -637.9], [895.8, -631.1], [893.3, -622.3], [876.4, -627.4], [853.2, -585.9]] },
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
  ridged(m, HOUSES)
}

export function ridged(m: Mason, houses: readonly Ridged[], tile = SAND): void {
  for (const { eaves, ridge, south } of houses) {
    const at = ([x, z]: Point, y: number): Local => [x, y, z]
    // Each slope goes on past its wall as far as the others do.
    const past = (k: 0 | 1, side: Ridged['eaves']): Local => {
      const [rx, rz] = ridge[k], [x, z] = side[k], s = 1 + OUT / Math.hypot(x - rx, z - rz)
      return [rx + (x - rx) * s, ridge[2] + (side[2] - ridge[2]) * s, rz + (z - rz) * s]
    }
    const [w, e] = [at(ridge[0], ridge[2]), at(ridge[1], ridge[2])]
    m.quad(past(1, eaves), past(0, eaves), w, e, tile)
    m.quad(past(0, south), past(1, south), e, w, tile)
    // The two ends, down to where the walls of the packed house are sure to be.
    for (const [a, b, c, low] of [[eaves[0], ridge[0], south[0], eaves[2]], [south[1], ridge[1], eaves[1], south[2]]] as const) {
      const far = low === eaves[2] ? south[2] : eaves[2], foot = Math.min(low, far) - 1
      m.quad(at(a, foot), at(b, foot), at(b, ridge[2]), at(a, low), WALL)
      m.quad(at(b, foot), at(c, foot), at(c, far), at(b, ridge[2]), WALL)
    }
  }
}

/** The same line, pushed to its right. */
export function pushed(line: readonly Point[], by: number, open: boolean): Point[] {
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
